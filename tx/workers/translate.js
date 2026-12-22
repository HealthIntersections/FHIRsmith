//
// Translate Worker - Handles ConceptMap $translate operation
//
// GET /ConceptMap/$translate?{params}
// POST /ConceptMap/$translate
// GET /ConceptMap/{id}/$translate?{params}
// POST /ConceptMap/{id}/$translate
//

const { TerminologyWorker } = require('./worker');
const { TxParameters } = require('../params');
const { Parameters } = require('../library/parameters');
const { Issue, OperationOutcome, buildOperationOutcome, outcomeFromError } = require('../library/operation-outcome');
const {ConceptMap} = require("../library/conceptmap");
const {Extensions} = require("../library/extensions");
const { equivalenceOf, EXT_OLD_CONCEPTMAP_EQUIVALENCE } = require("../library/conceptmap");

// the modifier extensions $translate understands, and the one element each is understood on
const CONCEPTMAP_KNOWN_MODIFIERS = [['ConceptMap.group.element.target', EXT_OLD_CONCEPTMAP_EQUIVALENCE]];
const {VersionUtilities} = require("../../library/fhir/version-utilities");
const {debugLog} = require("../operation-context");
const {ValueSetChecker, ValidationCheckMode} = require("./validate");
const {ValueSetExpander} = require("./expand");
const {SearchFilterText} = require("../library/designations");
const { statementForSystem } = require('../library/client-statements');

// The most codes a value set in a ConceptMap (target.valueSet, unmapped.valueSet, and in reverse,
// element.valueSet) is expanded to. A map that says "all the codes in this value set" for more
// than this is not a translation anyone can use
const MAP_VALUESET_LIMIT = 10000;

// ConceptMap.group.element.comment is R6; on an R5 ConceptMap it is carried by the
// cross-version extension. Read both, so a preadopted R5 resource and a native R6 one
// behave the same.
const EXT_ELEMENT_COMMENT = 'http://hl7.org/fhir/6.0/StructureDefinition/extension-ConceptMap.group.element.comment';

function elementComment(em) {
  return em.comment || Extensions.readString(em, EXT_ELEMENT_COMMENT);
}

/**
 * A target's product as a $translate match.product, in R5's form: attribute (a uri) and value[x]
 * (for R4, xv-parameters.js makes it element and concept). The stored map may have R5's form
 * (attribute - a code, defined in additionalAttribute - and value[x]) or R4's (property, system,
 * value, display): the internal form keeps R4's (tx/xversion). As the Java convertors do, an R4
 * value with a system is a Coding, and without one a string.
 * @param {Object} prod - ConceptMap.group.element.target.product
 * @param {Object} cm - the ConceptMap (its additionalAttribute say what the attribute codes are)
 * @returns {Object} the product parameter
 */
function productParameter(prod, cm) {
  const parts = [];
  let attribute = prod.property;
  if (prod.attribute !== undefined) {
    const def = (cm.jsonObj.additionalAttribute || []).find(a => a.code === prod.attribute);
    attribute = (def && def.uri) || prod.attribute;
  }
  if (attribute) {
    parts.push({ name: 'attribute', valueUri: attribute });
  }
  const valueName = Object.keys(prod).find(k => /^value[A-Z]/.test(k) && k !== 'valueSet');
  if (valueName) {
    parts.push({ name: 'value', [valueName]: prod[valueName] });
  } else if (prod.value !== undefined) {
    if (prod.system) {
      const coding = { system: prod.system, code: prod.value };
      if (prod.display) {
        coding.display = prod.display;
      }
      parts.push({ name: 'value', valueCoding: coding });
    } else {
      parts.push({ name: 'value', valueString: prod.value });
    }
  }
  return { name: 'product', part: parts };
}

// marks a match whose target came from the code system itself (translateUsingCodeSystem), so
// checkTargetConcepts leaves it alone. A symbol key, so it never reaches the JSON output
const TRUSTED_TARGET = Symbol('trustedTarget');

/** The source, for a message: quoted, unless it is already a description (see describeSourceSystem). */
function quoteFrom(from) {
  if (!from) {
    return "'(unspecified)'";
  }
  return from.startsWith("'") ? from : `'${from}'`;
}

class TranslateWorker extends TerminologyWorker {
  /**
   * @param {OperationContext} opContext - Operation context
   * @param {Logger} log - Logger instance
   * @param {Provider} provider - Provider for concept maps and resources
   * @param {LanguageDefinitions} languages - Language definitions
   * @param {I18nSupport} i18n - Internationalization support
   */
  constructor(opContext, log, provider, languages, i18n) {
    super(opContext, log, provider, languages, i18n);
  }

  /**
   * Get operation name
   * @returns {string}
   */
  opName() {
    return 'translate';
  }

  /**
   * Handle a type-level $translate request
   * GET/POST /ConceptMap/$translate
   * @param {express.Request} req - Express request
   * @param {express.Response} res - Express response
   */
  async handle(req, res) {
    try {
      await this.handleTypeLevelTranslate(req, res);
    } catch (error) {
      this.log.error(error);
      debugLog(error);
      if (error instanceof Issue) {
        const oo = new OperationOutcome();
        oo.addIssue(error);
        return res.status(error.statusCode || 500).json(oo.jsonObj);
      } else {
        return res.status(error.statusCode || 500).json(outcomeFromError(error));
      }
    }
  }

  /**
   * Handle an instance-level $translate request
   * GET/POST /ConceptMap/{id}/$translate
   * @param {express.Request} req - Express request
   * @param {express.Response} res - Express response
   */
  async handleInstance(req, res) {
    try {
      await this.handleInstanceLevelTranslate(req, res);
    } catch (error) {
      this.log.error(error);
      debugLog(error);
      if (error instanceof Issue) {
        const oo = new OperationOutcome();
        oo.addIssue(error);
        return res.status(error.statusCode || 500).json(oo.jsonObj);
      } else {
        return res.status(error.statusCode || 500).json(outcomeFromError(error));
      }
    }
  }

  /**
   * Handle type-level translate: /ConceptMap/$translate
   * ConceptMap identified by url+version params or from source/target
   */
  async handleTypeLevelTranslate(req, res) {
    this.deadCheck('translate-type-level');

    // Handle tx-resource and cache-id parameters from Parameters resource
    if (req.body && req.body.resourceType === 'Parameters') {
      await this.setupAdditionalResources(req.body);
    }

    // Parse parameters from request
    const params = new Parameters(this.buildParameters(req));
    const txp = new TxParameters(this.opContext.i18n.languageDefinitions, this.opContext.i18n);
    txp.readParams(params.jsonObj);

    // Extract required parameters per FHIR spec
    // url - canonical URL of the concept map (optional for type-level if source/target specified)
    // conceptMapVersion - version of the concept map
    // sourceCode / sourceCoding / sourceCodeableConcept - the code to translate
    // system - system of the code (if sourceCode used)
    // version - version of the code system
    // sourceScope - source value set scope
    // targetScope - target value set scope
    // targetSystem - target code system to translate to
    // dependency - additional dependencies for translation

    let coding = null;
    // a CodeableConcept: every coding is translated (the specification lets the server choose
    // which; the client gave them all), and the answers are combined - see combineAnswers
    let codings = null;
    let conceptMaps = [];
    let targetScope = null;
    let sourceScope = null;
    let targetSystem = null;
    let reverse = false;
    let reverseFromTargetConcept = false; // R5 style: the target concept was named directly

    // Get the source coding
    // Accept both R5 names (sourceCoding, sourceCodeableConcept, sourceCode/sourceSystem)
    // and R4 names (coding, codeableConcept, code/system) as aliases
    if (params.has('sourceCoding')) {
      coding = params.get('sourceCoding');
    } else if (params.has('coding')) {
      coding = params.get('coding');
    } else if (params.has('sourceCodeableConcept')) {
      codings = this.codingsOf(params.get('sourceCodeableConcept'), 'sourceCodeableConcept');
    } else if (params.has('codeableConcept')) {
      codings = this.codingsOf(params.get('codeableConcept'), 'codeableConcept');
    } else if (params.has('sourceCode') || params.has('code')) {
      const code = params.has('sourceCode') ? params.get('sourceCode') : params.get('code');
      const system = params.has('sourceSystem') ? params.get('sourceSystem') : params.get('system');
      if (!system) {
        throw new Issue('error', 'invalid', null, null,
          'system parameter is required when using code/sourceCode', null, 400);
      }
      const version = params.has('sourceVersion') ? params.get('sourceVersion') : params.get('version');
      coding = {system, version, code};
    } else if (params.has('targetCoding')) {
      reverse = true;
      reverseFromTargetConcept = true;
      coding = params.get('targetCoding');
    } else if (params.has('targetCodeableConcept')) {
      reverse = true;
      reverseFromTargetConcept = true;
      codings = this.codingsOf(params.get('targetCodeableConcept'), 'targetCodeableConcept');
    } else if (params.has('targetCode') || params.has('targetcode')) {
      // targetcode is accepted alongside targetCode, as targetsystem is alongside targetSystem
      reverse = true;
      reverseFromTargetConcept = true;
      const code = params.has('targetCode') ? params.get('targetCode') : params.get('targetcode');
      const system = params.has('targetSystem') ? params.get('targetSystem') : params.get('targetsystem');
      if (!system) {
        throw new Issue('error', 'invalid', null, null,
          'targetSystem parameter is required when using targetCode', null, 400);
      }
      const version = params.get('targetVersion');
      coding = { system, version, code };
    } else {
      throw new Issue('error', 'invalid', null, null,
        'Must provide sourceCode+(source)system, sourceCoding, or sourceCodeableConcept, or targetCode+targetSystem), targetCoding, or targetCodeableConcept', null, 400);
    }

    // Get the concept map
    if (params.has('url')) {
      const url = params.get('url');
      const cmVersion = params.get('conceptMapVersion');
      let conceptMap = await this.findConceptMapByUrl(url, cmVersion);
      if (!conceptMap) {
        // the map the client named isn't known: there is no translation, and the issue says
        // why, as it does for a named map that doesn't apply (tx-ecosystem translate-map-unknown)
        const name = cmVersion ? `${url}|${cmVersion}` : url;
        const issue = this.mapIssue('TRANSLATE_CONCEPTMAP_UNKNOWN', 'not-found', 'not-found', [name, (codings || [coding]).map(c => `${c.system}#${c.code}`).join(', ')]);
        return res.status(200).json(this.noMapsResponse(codings ? codings[0] : coding, null, null, null, reverse, issue.details.text, false, [issue]));
      } else {
        conceptMaps.push(conceptMap);
      }
    }

    // Get scope parameters. As with the source concept above, the R4 names are
    // accepted as aliases for the R5 ones: R4 calls the scopes 'source' and
    // 'target', and spells the target system 'targetsystem' (all lower case).
    if (params.has('sourceScope')) {
      sourceScope = params.get('sourceScope');
    } else if (params.has('source')) {
      sourceScope = params.get('source');
    }
    if (params.has('targetScope')) {
      targetScope = params.get('targetScope');
    } else if (params.has('target')) {
      targetScope = params.get('target');
    }
    if (params.has('targetSystem')) {
      targetSystem = params.get('targetSystem');
    } else if (params.has('targetsystem')) {
      targetSystem = params.get('targetsystem');
    }

    // R4's 'reverse' parameter: "this parameter reverses the meaning of the source and
    // target parameters". So do literally that - swap the two sides here, once the
    // parameters have all been read, and let the rest of the operation run as usual.
    // R5+ dropped it in favour of naming the target concept directly (targetCode,
    // targetCoding, targetCodeableConcept), so there it is an error rather than
    // something to interpret.
    if (params.has('reverse')) {
      const fhirVersion = this.provider.getFhirVersion();
      if (!VersionUtilities.isR4Ver(fhirVersion) && !VersionUtilities.isR3Ver(fhirVersion)) {
        throw new Issue('error', 'not-supported', null, null,
          `The 'reverse' parameter is not defined in ${fhirVersion}: name the target concept with targetCode, targetCoding or targetCodeableConcept instead`, null, 400);
      }
      const rev = params.get('reverse');
      if (rev === true || rev === 'true') {
        if (reverseFromTargetConcept) {
          throw new Issue('error', 'invalid', null, null,
            "The 'reverse' parameter cannot be combined with targetCode, targetCoding or targetCodeableConcept", null, 400);
        }
        reverse = true;
        // the concept named by system/code is now the target concept, the two value set
        // scopes swap roles, and targetsystem names the system the answers come from
        const scope = sourceScope;
        sourceScope = targetScope;
        targetScope = scope;
      }
    }

    // The R5-shaped reverse names the target concept directly; the source system then
    // says which system the answers should come from. R5 spells that 'system' (it is
    // the system of the source concept); 'sourceSystem' is accepted as an alias, as it
    // is for the forward direction.
    if (reverseFromTargetConcept) {
      if (params.has('sourceSystem')) {
        targetSystem = params.get('sourceSystem');
      } else if (params.has('system')) {
        targetSystem = params.get('system');
      }
    }
    const answers = [];
    for (const c of codings || [coding]) {
      answers.push(await this.translateOne(c, conceptMaps, sourceScope, targetScope, targetSystem, reverse, txp));
    }
    return res.status(200).json(this.combineAnswers(answers));
  }

  /**
   * Translate one coding (one of a CodeableConcept's, or the only one): the sourceScope
   * parameter, then the maps - the one named, or the candidates - and the translation.
   * @param {Object[]} namedMaps - the map the client named (by url, or by id), or none
   * @returns {Promise<Object>} a Parameters resource: the answer for this coding
   */
  async translateOne(coding, namedMaps, sourceScope, targetScope, targetSystem, reverse, txp) {
    // The sourceScope parameter is a precondition on the whole operation, not a way of picking
    // maps: the client is saying which codes it is asking about. So it is evaluated once, before
    // any map is considered, and if the code is not in it then no map applies under any
    // condition - including a map the client nominated by url. Once the code has been shown to
    // be in it, the parameter has done its work and plays no further part; each map is then
    // judged by its own scope. Under reverse the two scopes have already swapped above, so
    // sourceScope here is the scope of the concept that was named either way.
    if (sourceScope) {
      const inScope = await this.codeInScope(sourceScope, coding, txp,
        `${reverse ? 'targetScope' : 'sourceScope'} parameter`);
      if (!inScope) {
        return this.noMapsResponse(coding, sourceScope, targetScope, targetSystem, reverse,
          `'${coding.system}#${coding.code}' is not in the value set '${sourceScope}', so no ConceptMap can translate it`);
      }
    }

    // the no-maps message names the source's version - which, for SNOMED CT, is the edition
    this.sourceDescription = reverse ? null : await this.describeSourceSystem(coding, txp);

    // If no explicit concept map, we need to find one based on source/target
    let conceptMaps = [...namedMaps];
    if (conceptMaps.length == 0) {
      if (reverse) {
        await this.findConceptMapsInAdditionalResources(conceptMaps,targetSystem, targetScope, sourceScope, coding.system);
        await this.provider.findConceptMapForTranslation(this.opContext, conceptMaps, targetSystem, null, targetScope, sourceScope, coding.system, coding.code);
      } else {
        await this.findConceptMapsInAdditionalResources(conceptMaps, coding.system, sourceScope, targetScope, targetSystem);
        await this.provider.findConceptMapForTranslation(this.opContext, conceptMaps, coding.system, coding.version, sourceScope, targetScope, targetSystem, coding.code);
        // targetScope with no targetSystem: the code systems (and versions) the value set draws
        // on are the target systems - which is how implicit maps are found, since they belong
        // to code systems, not value sets (a national SNOMED CT edition to the International
        // Edition the value set is built on, say). What they produce is then held to the value
        // set (see doTranslate)
        if (targetScope && !targetSystem) {
          for (const system of await this.systemsOfScope(targetScope)) {
            // as the value set has it (system|version - what an implicit map into one SNOMED CT
            // edition needs), and as the bare system (what a map's group.target usually is)
            const targets = system.includes('|') ? [system, system.substring(0, system.indexOf('|'))] : [system];
            for (const target of targets) {
              await this.findConceptMapsInAdditionalResources(conceptMaps, coding.system, sourceScope, null, target);
              await this.provider.findConceptMapForTranslation(this.opContext, conceptMaps, coding.system, coding.version, sourceScope, null, target, coding.code);
            }
          }
        }
      }
      conceptMaps = this.uniqueConceptMaps(conceptMaps);
    }

    // Whether the map was nominated or found, it only applies if the code is within its own
    // declared scope, so the filter goes here rather than in the selection above - a nominated
    // map never passes through selection at all.
    const scoped = await this.filterMapsByScope(conceptMaps, coding, txp, reverse);
    conceptMaps = scoped.maps;
    // why each candidate map (or the named one) gave no translation, when none did
    const scopeIssues = reverse ? [] : scoped.dropped.map(d => this.mapIssue('TRANSLATE_CONCEPTMAP_SOURCE_SCOPE', 'business-rule', 'not-in-vs',
      [d.cm.vurl || d.cm.url || '(inline)', `${coding.system}#${coding.code}`, d.canonical]));

    if (conceptMaps.length == 0) {
      // No map covers this code. That is an answer - there is no translation - not an error
      return this.noMapsResponse(coding, sourceScope, targetScope, targetSystem, reverse, null, scoped.anyScoped, scopeIssues);
    }

    // Perform the translation
    return await this.doTranslate(conceptMaps, coding, targetScope, targetSystem, txp, reverse, scopeIssues);
  }

  /**
   * Handle instance-level translate: /ConceptMap/{id}/$translate
   * ConceptMap identified by resource ID
   */
  async handleInstanceLevelTranslate(req, res) {
    this.deadCheck('translate-instance-level');

    const { id } = req.params;

    // Find the ConceptMap by ID
    const conceptMap = await this.provider.getConceptMapById(this.opContext, id);

    if (!conceptMap) {
      throw new Issue('error', 'not-found', null, null,
        `ConceptMap/${id} not found`, null, 404);
    }

    // Handle tx-resource and cache-id parameters from Parameters resource
    if (req.body && req.body.resourceType === 'Parameters') {
      await this.setupAdditionalResources(req.body);
    }

    // Parse parameters from request
    const params = new Parameters(this.buildParameters(req));
    const txp = new TxParameters(this.opContext.i18n.languageDefinitions, this.opContext.i18n);
    txp.readParams(params.jsonObj);

    // Get the source coding
    // Accept both R5 names (sourceCoding, sourceCodeableConcept, sourceCode)
    // and R4 names (coding, codeableConcept, code) as aliases
    let coding = null;
    let codings = null;

    if (params.has('sourceCoding')) {
      coding = params.get('sourceCoding');
    } else if (params.has('coding')) {
      coding = params.get('coding');
    } else if (params.has('sourceCodeableConcept')) {
      codings = this.codingsOf(params.get('sourceCodeableConcept'), 'sourceCodeableConcept');
    } else if (params.has('codeableConcept')) {
      codings = this.codingsOf(params.get('codeableConcept'), 'codeableConcept');
    } else if (params.has('sourceCode') || params.has('code')) {
      const code = params.has('sourceCode') ? params.get('sourceCode') : params.get('code');
      const system = params.has('system') ? params.get('system') : null;
      if (!system) {
        throw new Issue('error', 'invalid', null, null,
          'system parameter is required when using code/sourceCode', null, 400);
      }
      coding = {
        system,
        version: params.get('version'),
        code
      };
    } else {
      throw new Issue('error', 'invalid', null, null,
        'Must provide sourceCode (with system), sourceCoding, or sourceCodeableConcept', null, 400);
    }

    // Get optional scope/target parameters
    const targetScope = params.has('targetScope') ? params.get('targetScope') : null;
    const targetSystem = params.has('targetSystem') ? params.get('targetSystem') : null;

    // Naming the map by id does not put an out-of-scope code into its scope, any more than
    // naming it by url does: the map either covers this code or it does not (translateOne)
    const answers = [];
    for (const c of codings || [coding]) {
      answers.push(await this.translateOne(c, [conceptMap], null, targetScope, targetSystem, false, txp));
    }
    return res.status(200).json(this.combineAnswers(answers));
  }

  /**
   * The codings of a CodeableConcept parameter - all of them are translated.
   * @throws an Issue (400) when it has none
   */
  codingsOf(cc, name) {
    const codings = (Array.isArray(cc?.coding) ? cc.coding : []).filter(c => c && typeof c === 'object');
    if (codings.length === 0) {
      throw new Issue('error', 'invalid', null, null, `${name} must contain at least one coding`, null, 400);
    }
    return codings;
  }

  /**
   * One answer from the answers for each coding of a CodeableConcept: the matches from all of
   * them (each says its sourceConcept), in the order of the codings; result true if any coding
   * was translated. With a translation, the messages are those of the codings that were
   * translated; without one, every coding's message, and every coding's issues (why each map
   * gave no translation). The other parameters (used-codesystem, used-conceptmap, error...) are
   * each kept once.
   * @param {Object[]} answers - Parameters resources, one per coding
   */
  combineAnswers(answers) {
    if (answers.length === 1) {
      return answers[0];
    }
    const resultOf = (a) => a.parameter.find(p => p.name === 'result')?.valueBoolean === true;
    const translated = answers.some(resultOf);
    const parameter = [];
    const seen = new Set();
    const messages = [];
    const issues = [];
    for (const a of answers) {
      const counts = !translated || resultOf(a);
      for (const p of a.parameter) {
        if (p.name === 'result') {
          continue;
        } else if (p.name === 'message') {
          if (counts && p.valueString && !messages.includes(p.valueString)) {
            messages.push(p.valueString);
          }
        } else if (p.name === 'issues') {
          for (const i of !translated && Array.isArray(p.resource?.issue) ? p.resource.issue : []) {
            if (!issues.some(x => x.details?.text === i.details?.text)) {
              issues.push(i);
            }
          }
        } else {
          const key = JSON.stringify(p);
          if (!seen.has(key)) {
            seen.add(key);
            parameter.push(p);
          }
        }
      }
    }
    if (messages.length > 0) {
      parameter.push({ name: 'message', valueString: messages.join('; ') });
    }
    this.addMapIssues(parameter, issues);
    parameter.push({ name: 'result', valueBoolean: translated });
    return { resourceType: 'Parameters', parameter };
  }


  checkCode(op, langList, path, code, system, version, display) {
    let result = false;
    const cp = this.findCodeSystem(system, version, null, ['complete', 'fragment'], true, true, false, null, this.requiredSupplements);
    if (cp != null) {
      const lct = cp.locate(this.opContext, code);
      if (op.error('InstanceValidator', 'invalid', path, lct != null, 'Unknown Code (' + system + '#' + code + ')')) {
        result = op.warning('InstanceValidator', 'invalid', path,
          (!display) || (display === cp.display(this.opContext, lct, null)),
          'Display for ' + system + ' code "' + code + '" should be "' + cp.display(this.opContext, lct, null) + '"');
      }
    }
    return result;
  }

  /**
   * Every target is R5 by now (R3/R4 maps are converted on the way in, which sets relationship
   * from equivalence), so a target without a relationship isn't valid: report it, whether or not
   * it carries an R4 equivalence, rather than mapping on the equivalence or skipping the target
   */
  checkTargetHasRelationship(cm, map, code) {
    if (!map.relationship) {
      throw new Issue('error', 'invalid', null, 'CONCEPTMAP_TARGET_NO_RELATIONSHIP',
        this.i18n.translate('CONCEPTMAP_TARGET_NO_RELATIONSHIP', this.opContext.langs, [cm.vurl || cm.url || '(inline)', code || '']),
        'invalid-data', 400);
    }
  }

  async translateUsingGroupsForwards(cm, coding, targetScope, targetSystem, params, output, origin, visited) {
    // everything in a map is about translating: one it doesn't understand can't be used (A5)
    Extensions.checkNoImplicitRules(cm, 'CONCEPTMAP_IMPLICIT_RULES_UNKNOWN', 'concept map', cm.vurl);
    Extensions.checkNoModifiersAnywhere(cm, 'CONCEPTMAP_MODIFIER_EXTENSION_UNKNOWN', 'concept map', cm.vurl, CONCEPTMAP_KNOWN_MODIFIERS);
    let result = false;
    // originMap names where the chain of maps started, not the map that happened to
    // supply the answer; any other map consulted along the way is a used-conceptmap.
    const originMap = origin || cm.vurl;
    // Work group by group. group.unmapped says what this group does with a concept it
    // has no element for, so it is decided per group: a mapping in one group does not
    // speak for another group, and does not suppress another group's fallback.
    for (const g of cm.listGroupsInScope(coding, targetScope, targetSystem)) {
      let groupResult = false;
      // the code as given, then its normal form (see sourceCodes): an element written in the
      // normal form matches a code given in another form, but not the other way round
      const codes = this.sourceCodes(coding);
      const elements = codes.flatMap(c => (g.element || []).filter(e => e.code === c));
      // ConceptMap.group.element.valueSet: the element is about every code in the value set.
      // Whether this code is one of them is a membership check for every such element in the
      // group, so it's only done when the server is configured to (conceptMapValueSetMatching)
      if (this.conceptMapValueSetMatching) {
        for (const e of g.element || []) {
          if (!e.code && e.valueSet && await this.codeInScope(e.valueSet, coding, params, `source value set of an element in ConceptMap ${cm.vurl}`)) {
            elements.push(e);
          }
        }
      }
      for (const em of elements) {
        // an element that names a value set rather than a code is about the code asked for
        const srcCode = em.code || coding.code;
        // ConceptMap.group.element.noMap says, positively, that this concept has no
        // mapping in this map - which is an answer, not the absence of one. Report it
        // as a match that states the source concept and the map it came from, with no
        // concept and no relationship, and nothing to say about a target.
        if (em.noMap === true) {
          groupResult = true;
          if (this.hasNoMap(output, g.source, srcCode)) {
            continue; // another map has already said this; saying it twice adds nothing
          }
          const noMapParts = [];
          noMapParts.push({
            name: 'noMap',
            valueBoolean: true
          });
          const noMapComment = elementComment(em);
          if (noMapComment) {
            noMapParts.push({
              name: 'sourceComment',
              valueString: noMapComment
            });
          }
          noMapParts.push({
            name: 'sourceConcept',
            valueCoding: {
              system: g.source,
              code: srcCode
            }
          });
          noMapParts.push({
            name: 'originMap',
            valueCanonical: originMap
          });
          output.push({
            name: 'match',
            part: noMapParts
          });
          continue;
        }
        for (const map of em.target || []) {
          this.checkTargetHasRelationship(cm, map, srcCode);
          let ok = false;
          const equivalence = equivalenceOf(map);
          if (equivalence) { // R4 mode
            ok = ['null', 'relatedto', 'equivalent', 'equal', 'wider', 'subsumes', 'narrower', 'specializes', 'inexact', 'unmatched', 'disjoint'].includes(equivalence);
          } else {
            ok = ['null', 'related-to', 'equivalent',  'source-is-narrower-than-target', 'source-is-broader-than-target', 'not-related-to'].includes(map.relationship);
          }
          if (ok) {
            groupResult = true;

            // a target that names a value set rather than a code: every code in it is a target
            for (const outcome of await this.targetOutcomes(cm, g, map, params)) {
              if (!this.hasMatch(output, outcome)) {
                const matchParts = [];
                matchParts.push({
                  name: 'concept',
                  valueCoding: outcome
                });
                matchParts.push({
                  name: 'sourceConcept',
                  valueCoding: {
                    system: g.source,
                    code: srcCode
                  }
                });
                matchParts.push({
                  name: 'relationship',
                  valueCode: map.relationship
                });
                // equivalence vs relationship will be sorted out in the version transform for parameters
                if (equivalence) {
                  matchParts.push({
                    name: 'equivalence',
                    valueCode: equivalence
                  });
                }
                // ConceptMap.group.element.comment is about the source concept,
                // ConceptMap.group.element.target.comment is about this particular map
                const srcComment = elementComment(em);
                if (srcComment) {
                  matchParts.push({
                    name: 'sourceComment',
                    valueString: srcComment
                  });
                }
                if (map.comment) {
                  matchParts.push({
                    name: 'targetComment',
                    valueString: map.comment
                  });
                }
                for (const prod of map.product || []) {
                  matchParts.push(productParameter(prod, cm));
                }
                matchParts.push({
                  name: 'originMap',
                  valueCanonical: originMap
                });
                output.push({
                  name: 'match',
                  part: matchParts
                });
              }
            }
          }
        }
      }
      if (!groupResult) {
        groupResult = await this.translateUsingUnmapped(cm, g, coding, targetScope, targetSystem, params, output,
          visited || new Set([cm.vurl]), originMap);
      }
      result = groupResult || result;
    }
    return result;
  }

  async translateUsingGroupsReverse(cm, coding, targetScope, targetSystem, params, output) {
    Extensions.checkNoImplicitRules(cm, 'CONCEPTMAP_IMPLICIT_RULES_UNKNOWN', 'concept map', cm.vurl);
    Extensions.checkNoModifiersAnywhere(cm, 'CONCEPTMAP_MODIFIER_EXTENSION_UNKNOWN', 'concept map', cm.vurl, CONCEPTMAP_KNOWN_MODIFIERS);
    let result = false;
    const matches = cm.listTranslationsReverse(coding, targetScope, targetSystem);
    // ConceptMap.group.element.target.valueSet: in reverse, the code is a target if it's in the
    // value set - a membership check for every such target, so it's only done when the server is
    // configured to (conceptMapValueSetMatching), as element.valueSet is going forwards
    if (this.conceptMapValueSetMatching) {
      for (const m of cm.listValueSetTargetsReverse(coding, targetScope, targetSystem)) {
        if (await this.codeInScope(m.target.valueSet, coding, params, `target value set of an element in ConceptMap ${cm.vurl}`)) {
          matches.push(m);
        }
      }
    }
    if (matches.length > 0) {
      for (let match of matches) {
        const g = match.group;
        const em = match.match;
        const map = match.target;
        this.checkTargetHasRelationship(cm, map, em.code);
        let ok = false;
        const equivalence = equivalenceOf(map);
        if (equivalence) { // R4 mode
          ok = ['null', 'relatedto', 'equivalent', 'equal', 'wider', 'subsumes', 'narrower', 'specializes', 'inexact', 'unmatched', 'disjoint'].includes(equivalence);
        } else {
          ok = ['null', 'related-to', 'equivalent',  'source-is-narrower-than-target', 'source-is-broader-than-target', 'not-related-to'].includes(map.relationship);
        }
        if (ok) {
          result = true;

          const t = {
            system: g.target,
            code: coding.code
          };

          // an element that names a value set rather than a code: in reverse, every code in it
          // is a source concept
          let sources;
          if (em.code || !em.valueSet) {
            sources = [{ system: g.source, code: em.code }];
          } else {
            sources = await this.valueSetOutcomes(em.valueSet, g.source, params, `source value set of an element in ConceptMap ${cm.vurl}`);
          }
          for (const outcome of sources) {
            if (!this.hasMatch(output, outcome)) {
              const matchParts = [];
              matchParts.push({
                name: 'sourceConcept',
                valueCoding: outcome
              });
              matchParts.push({
                name: 'concept',
                valueCoding: t
              });
              matchParts.push({
                name: 'relationship',
                valueCode: map.relationship
              });
              // equivalence vs relationship will be sorted out in the version transform for parameters
              if (equivalence) {
                matchParts.push({
                  name: 'equivalence',
                  valueCode: equivalence
                });
              }
              // as above: element.comment describes the source concept, and
              // element.target.comment describes this particular map
              const srcComment = elementComment(em);
              if (srcComment) {
                matchParts.push({
                  name: 'sourceComment',
                  valueString: srcComment
                });
              }
              if (map.comment) {
                matchParts.push({
                  name: 'targetComment',
                  valueString: map.comment
                });
              }
              for (const prod of map.product || []) {
                matchParts.push(productParameter(prod, cm));
              }
              matchParts.push({
                name: 'originMap',
                valueCanonical: cm.vurl
              });
              output.push({
                name: 'match',
                part: matchParts
              });
            }
          }
        }
      }
    }
    return result;
  }

  /**
   * The concepts a target of an element maps to: its code, or every code in its value set
   * (ConceptMap.group.element.target.valueSet)
   */
  async targetOutcomes(cm, g, map, params) {
    if (map.code || !map.valueSet) {
      return [{ system: g.target, code: map.code }];
    }
    return await this.valueSetOutcomes(map.valueSet, g.target, params, `target value set of an element in ConceptMap ${cm.vurl}`);
  }

  /**
   * The codes in a value set a ConceptMap names (target.valueSet, unmapped.valueSet, element.valueSet
   * in reverse), as outcomes in the given system - codes the expansion has from other systems are not
   * the map's to give. The expansions are kept for the rest of the operation.
   *
   * A value set that can't be found or expanded is an error, as a scope that can't be is: the map
   * says what it maps to, and that can't be determined
   */
  async valueSetOutcomes(canonical, system, params, why) {
    if (!this.mapVsExpansions) {
      this.mapVsExpansions = new Map();
    }
    let codes = this.mapVsExpansions.get(canonical);
    if (!codes) {
      const vs = await this.resolveScopeValueSet(canonical, why);
      const txpe = params.clone();
      txpe.limit = MAP_VALUESET_LIMIT;
      const exp = new ValueSetExpander(this, txpe);
      exp.noDetails = true;
      const vse = await exp.expand(vs, new SearchFilterText(''), true);
      codes = [];
      const walk = (list) => {
        for (const c of list || []) {
          if (c.code) {
            codes.push({ system: c.system, code: c.code });
          }
          walk(c.contains);
        }
      };
      walk(vse.expansion && vse.expansion.contains);
      this.mapVsExpansions.set(canonical, codes);
    }
    const base = system ? system.split('|')[0] : null;
    return codes.filter(c => !base || !c.system || c.system === base).map(c => ({ system: base || c.system, code: c.code }));
  }

  /**
   * Order the candidate maps for translation. url and version play no part:
   *
   *  - dependency first: a map that defers to another (group.unmapped.otherMap) is
   *    consulted before the map it defers to
   *  - then by date, most recent first, with dateless maps last
   *
   * A dependency edge only counts when the map it names is itself a candidate. Any map
   * caught in a dependency cycle keeps its place at the end, in date order - the cycle
   * itself is reported when the translation actually follows it.
   * @param {ConceptMap[]} conceptMaps
   * @returns {ConceptMap[]} a new, ordered array
   */
  sortConceptMaps(conceptMaps) {
    if (!conceptMaps || conceptMaps.length < 2) {
      return conceptMaps; // nothing to decide
    }

    const dateOf = (cm) => {
      const d = cm.jsonObj.date;
      if (!d) {
        return null;
      }
      const t = Date.parse(d);
      return isNaN(t) ? null : t; // an unusable date is treated as no date
    };
    const byDate = (a, b) => {
      const da = dateOf(a), db = dateOf(b);
      if (da === null && db === null) return 0; // stable: input order is kept
      if (da === null) return 1;
      if (db === null) return -1;
      return db - da;
    };

    // a dependency can name its target with or without a version
    const byRef = new Map();
    for (const cm of conceptMaps) {
      if (cm.url && !byRef.has(cm.url)) {
        byRef.set(cm.url, cm);
      }
      if (cm.vurl) {
        byRef.set(cm.vurl, cm);
      }
    }

    const dependsOn = new Map();
    const waitingOn = new Map();
    for (const cm of conceptMaps) {
      dependsOn.set(cm, new Set());
      waitingOn.set(cm, 0);
    }
    for (const cm of conceptMaps) {
      for (const ref of cm.listDependencies()) {
        const dep = byRef.get(ref) || byRef.get(ref.split('|')[0]);
        if (dep && dep !== cm && !dependsOn.get(cm).has(dep)) {
          dependsOn.get(cm).add(dep);
          waitingOn.set(dep, waitingOn.get(dep) + 1);
        }
      }
    }

    const ready = conceptMaps.filter(cm => waitingOn.get(cm) === 0).sort(byDate);
    const ordered = [];
    while (ready.length > 0) {
      const cm = ready.shift();
      ordered.push(cm);
      for (const dep of dependsOn.get(cm)) {
        waitingOn.set(dep, waitingOn.get(dep) - 1);
        if (waitingOn.get(dep) === 0) {
          ready.push(dep);
          ready.sort(byDate);
        }
      }
    }
    if (ordered.length < conceptMaps.length) {
      const seen = new Set(ordered);
      ordered.push(...conceptMaps.filter(cm => !seen.has(cm)).sort(byDate));
    }
    return ordered;
  }

  /**
   * ConceptMap.group.unmapped: what to do when the group is in scope but has no element
   * for this concept. Only consulted once the map itself has produced nothing.
   *
   *   use-source-code  the source code is also the target code
   *   fixed            a nominated code (and display) is the target
   *   other-map        defer to another ConceptMap entirely
   *
   * `visited` guards against a cycle in other-map chains.
   * @returns {Promise<boolean>} whether anything was added
   */
  async translateUsingUnmapped(cm, g, coding, targetScope, targetSystem, params, output, visited, origin) {
    let result = false;
    const originMap = origin || cm.vurl;
    {
      const u = g.unmapped;
      if (!u || !u.mode) {
        return false;
      }
      switch (u.mode) {
        case 'use-source-code' :
          result = this._addUnmappedMatch(output, originMap, coding, {system: g.target, code: coding.code}, u.relationship) || result;
          break;
        case 'fixed' :
          if (u.code) {
            const outcome = {system: g.target, code: u.code};
            if (u.display) {
              outcome.display = u.display;
            }
            result = this._addUnmappedMatch(output, originMap, coding, outcome, u.relationship) || result;
          } else if (u.valueSet) {
            // "all unmapped codes are mapped to each of the codes in the value set"
            for (const outcome of await this.valueSetOutcomes(u.valueSet, g.target, params, `unmapped value set of a group in ConceptMap ${cm.vurl}`)) {
              result = this._addUnmappedMatch(output, originMap, coding, outcome, u.relationship) || result;
            }
          }
          break;
        case 'other-map' :
          if (u.otherMap) {
            const other = await this.findConceptMapByUrl(u.otherMap);
            if (!other) {
              throw new Issue('error', 'not-found', null, null,
                `The ConceptMap ${u.otherMap} named in group.unmapped.otherMap was not found`, null, 422);
            }
            // Key the cycle check on the map that was actually resolved, not on the
            // reference as written: the same map can be named with or without a
            // version, or by a version that resolves to the same instance.
            const key = other.vurl;
            if (visited.has(key)) {
              throw new Issue('error', 'business-rule', null, null,
                `ConceptMap ${cm.vurl} has a circular group.unmapped.otherMap reference to ${other.vurl}`
                + (key === u.otherMap ? '' : ` (referenced as ${u.otherMap})`), null, 422);
            }
            // `visited` is the chain currently being followed, not every map seen: two
            // groups (or two maps) legitimately deferring to the same other map is a
            // diamond, not a cycle, so the entry is removed again on the way back out.
            visited.add(key);
            try {
              // we are about to look in this map, and it is not where the chain started
              this.recordUsedConceptMap(output, other.vurl);
              result = await this.translateUsingGroupsForwards(other, coding, targetScope, targetSystem, params, output, originMap, visited) || result;
            } finally {
              visited.delete(key);
            }
          }
          break;
        default :
          throw new Issue('error', 'not-supported', null, null,
            `ConceptMap ${cm.vurl} uses an unknown group.unmapped.mode '${u.mode}'`, null, 422);
      }
    }
    return result;
  }

  /**
   * Build the match for an unmapped fallback. The source concept is the one that was
   * asked for - it is, by definition, not an element of the map.
   */
  _addUnmappedMatch(output, originMap, coding, outcome, relationship) {
    if (this.hasMatch(output, outcome)) {
      return false;
    }
    const matchParts = [];
    matchParts.push({
      name: 'concept',
      valueCoding: outcome
    });
    matchParts.push({
      name: 'sourceConcept',
      valueCoding: {
        system: coding.system,
        code: coding.code
      }
    });
    if (relationship) {
      matchParts.push({
        name: 'relationship',
        valueCode: relationship
      });
    }
    matchParts.push({
      name: 'originMap',
      valueCanonical: originMap
    });
    output.push({
      name: 'match',
      part: matchParts
    });
    return true;
  }

  /**
   * Report a ConceptMap that was consulted but is not where the chain started. Reported
   * once per map, at the top level of the response rather than per match.
   */
  recordUsedConceptMap(output, vurl) {
    if (!vurl) {
      return;
    }
    for (const o of output) {
      if (o.name === 'used-conceptmap' && (o.valueCanonical === vurl || o.valueUri === vurl)) {
        return;
      }
    }
    output.push({
      name: 'used-conceptmap',
      valueUri: vurl
    });
  }

  async translateUsingCodeSystem(cm, coding, target, params, output, reverse) {
    let result = false;
    const factory = cm.jsonObj.internalSource;
    let prov = await factory.build(this.opContext, []);
    this.opContext.registerProvider(prov);

    // once, however many of its implicit maps are consulted (OMOP's maps-to and maps-to-value: #546)
    const usedSystem = prov.system() + '|' + prov.version();
    if (!output.some(o => o.name === 'used-system' && o.valueUri === usedSystem)) {
      output.push({
        name: 'used-system',
        valueUri: usedSystem
      });
    }

    let translations = await prov.getTranslations(cm, coding, target, reverse);

    // The code system can say why there is no translation (an extension concept whose only
    // International ancestor is a top-level hierarchy, say): that comes back as an entry
    // with no code, and goes out as the message in place of the generic one
    const explanations = translations.filter(t => !t.code && t.message);
    translations = translations.filter(t => t.code);

    if (translations.length > 0) {
      result = true;
      for (const t of translations) {
        // (once in the response, as for the maps of other calls)
        this.recordUsedConceptMap(output, t.map);

        const outcome = {
          system: t.system,
          code: t.code,
          version: t.version,
          display: t.display
        };

        const sourceConcept = {
          system: coding.system,
          code: coding.code
        };
        if (coding.version) {
          // as given: the version says which edition the code came from, which is
          // the point of an edition to edition translation
          sourceConcept.version = coding.version;
        }
        const matchParts = [];
        matchParts.push({
          name: 'concept',
          valueCoding: outcome
        });
        matchParts.push({
          name: 'sourceConcept',
          valueCoding: sourceConcept
        });
        matchParts.push({
          name: 'relationship',
          valueCode: t.relationship
        });
        const fhirVersion = this.provider.getFhirVersion();
        if (t.equivalence && (VersionUtilities.isR4Ver(fhirVersion) || VersionUtilities.isR3Ver(fhirVersion))) {
          matchParts.push({
            name: 'equivalence',
            valueCode: t.equivalence
          });
        }
        if (t.message) {
          matchParts.push({
            name: 'message',
            valueString: t.message
          });
        }
        if (cm.url) {
          matchParts.push({
            name: 'originMap',
            valueCanonical: cm.vurl
          });
        }
        // the code system produced this target itself, from its own content (and for an
        // edition to edition translation that content may be a version the server does not
        // hold separately), so there is nothing to check it against: see checkTargetConcepts
        output.push({
          name: 'match',
          part: matchParts,
          [TRUSTED_TARGET]: true
        });
      }
    } else {
      for (const e of explanations) {
        output.push({
          name: 'message',
          valueString: e.message
        });
      }
    }
    return result;
  }

  /**
   * ConceptMap.sourceScope "limits the scope of the map to source codes that are members of
   * this value set", so a code outside it means the map does not apply at all - not that the
   * map has no element for it. The difference matters because group.unmapped answers the
   * second question and must not answer the first: a map with unmapped mode=fixed would
   * otherwise translate every code in the code system its group names, whatever its author
   * declared, and sourceScope would have no effect on any map that has an unmapped.
   *
   * Resolving a scope costs a value set lookup and a $validate-code, and the same scope is
   * usually shared by several of the candidate maps, so both are memoised for the life of the
   * operation. They are deliberately not cached beyond it: tx-resource makes the resolution of
   * a canonical a property of the request, not of the server.
   */
  scopeVsCache = new Map();    // canonical -> ValueSet
  scopeCodeCache = new Map();  // canonical + coding -> boolean

  async resolveScopeValueSet(canonical, why) {
    if (this.scopeVsCache.has(canonical)) {
      return this.scopeVsCache.get(canonical);
    }
    const { url, version } = VersionUtilities.splitCanonical(canonical);
    let vs = null;
    try {
      vs = await this.findValueSet(url, version);
    } catch (e) {
      if (e instanceof Issue) {
        throw e;
      }
      vs = null;
    }
    if (!vs) {
      // Fatal to the operation, deliberately. A scope that cannot be resolved is a scope that
      // cannot be evaluated, and dropping the map silently would report "no translation" for
      // what is really "cannot tell" - the same trap as answering not-subsumed when the real
      // answer is unknown.
      throw new Issue('error', 'not-found', null, null,
        `The value set '${canonical}', which is the ${why}, could not be found, so the scope of the translation cannot be determined`, null, 404);
    }
    this.scopeVsCache.set(canonical, vs);
    return vs;
  }

  async codeInScope(canonical, coding, params, why) {
    const key = canonical + '\u0000' + coding.system + '|' + (coding.version || '') + '#' + coding.code;
    if (this.scopeCodeCache.has(key)) {
      return this.scopeCodeCache.get(key);
    }
    const vs = await this.resolveScopeValueSet(canonical, why);
    let inScope;
    try {
      const checker = new ValueSetChecker(this, vs, params);
      await checker.prepare();
      // The coding is wrapped in a CodeableConcept so that this goes through
      // checkCodeableConcept - the same path every $validate-code takes, and the only one the
      // test suite exercises.
      const outcome = await checker.checkCodeableConcept('Coding',
        { coding: [{ system: coding.system, version: coding.version, code: coding.code }] },
        ValidationCheckMode.Coding);
      inScope = outcome.has('result') && outcome.get('result') === true;
    } catch (e) {
      if (e instanceof Issue) {
        throw e;
      }
      // The value set resolved; checking the code against it is what failed. Say so - the
      // earlier wording claimed it could not be found, which sent the reader looking for a
      // missing resource that was in fact right there.
      throw new Issue('error', 'not-supported', null, null,
        `The value set '${canonical}' was found, but '${coding.system}#${coding.code}' could not be checked against it (${e.message}), so the ${why} cannot be evaluated`, null, 422);
    }
    this.scopeCodeCache.set(key, inScope);
    return inScope;
  }

  /**
   * The source's code system and version, for messages: system|version as given, or - when
   * no version was given - the system, and the version the server takes it to be (the default
   * edition, for SNOMED CT). Which version it is decides which maps apply.
   * @returns {Promise<string>} quoted (see quoteFrom)
   */
  async describeSourceSystem(coding, params) {
    if (!coding || !coding.system) {
      return null;
    }
    if (coding.version) {
      return `'${coding.system}|${coding.version}'`;
    }
    let version = null;
    try {
      const cs = await this.findCodeSystem(coding.system, '', params, ['complete', 'fragment'], null, true);
      version = cs ? cs.version() : null;
    } catch (e) {
      version = null;
    }
    return version
      ? `'${coding.system}' (no version given, so '${coding.system}|${version}')`
      : `'${coding.system}' (no version given)`;
  }

  /**
   * The code systems a value set draws on, as system|version when the include names a version:
   * the targets to look for maps to when targetScope is given without targetSystem. Value sets
   * it imports are looked into too (once each).
   * @returns {Promise<string[]>}
   */
  async systemsOfScope(canonical, seen = new Set()) {
    if (seen.has(canonical)) {
      return [];
    }
    seen.add(canonical);
    const vs = await this.resolveScopeValueSet(canonical, 'targetScope parameter');
    const systems = new Set();
    const compose = vs.jsonObj?.compose;
    for (const inc of Array.isArray(compose?.include) ? compose.include : []) {
      if (inc.system) {
        systems.add(inc.version ? `${inc.system}|${inc.version}` : inc.system);
      }
      for (const imported of Array.isArray(inc.valueSet) ? inc.valueSet : []) {
        try {
          for (const s of await this.systemsOfScope(imported, seen)) {
            systems.add(s);
          }
        } catch (e) {
          // an import that can't be found doesn't stop the others: the membership check
          // (doTranslate) will report it, if it matters
        }
      }
    }
    if (!compose) {
      for (const c of Array.isArray(vs.jsonObj?.expansion?.contains) ? vs.jsonObj.expansion.contains : []) {
        if (c.system) {
          systems.add(c.version ? `${c.system}|${c.version}` : c.system);
        }
      }
    }
    return [...systems];
  }

  /** The candidate maps, each once (the same map can be found for more than one target). */
  uniqueConceptMaps(conceptMaps) {
    const seen = new Set();
    const result = [];
    for (const cm of conceptMaps) {
      const key = cm.url ? `${cm.url}|${cm.version || ''}` : cm;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(cm);
      }
    }
    return result;
  }

  /**
   * targetScope "limits the scope of the $translate operation to target codes that are members
   * of this value set": a match whose target concept isn't in it is dropped, and a message says
   * so. A target that can't be checked against it is kept, with a note saying it wasn't checked.
   *
   * A target the code system produced itself can name a version the server doesn't hold: an
   * edition to edition translation names the release of the International Edition that the
   * national edition was built on, and the server may have another release, or none on its own.
   * Then it is checked as a code of the edition (the version without its date - whichever
   * release of it the server has, and what an include that names the edition means), with a
   * note saying so; and if the server doesn't have the edition either, it is kept, unchecked.
   */
  async holdToTargetScope(result, targetScope, params) {
    const dropped = [];
    // what was left out, with the map it came from: [{map, concept}]
    const left = [];
    for (let i = result.length - 1; i >= 0; i--) {
      const match = result[i];
      if (match.name !== 'match' || !Array.isArray(match.part)) {
        continue;
      }
      const concept = match.part.find(p => p.name === 'concept')?.valueCoding;
      if (!concept || !concept.system || !concept.code) {
        continue;
      }
      let coding = concept;
      if (concept.version && !(await this.resolveCode(concept.system, concept.version, concept.code, params)).known) {
        const edition = concept.version.includes('/version/') ? concept.version.substring(0, concept.version.indexOf('/version/')) : null;
        if (edition && (await this.resolveCode(concept.system, edition, concept.code, params)).known) {
          coding = { system: concept.system, version: edition, code: concept.code };
          match.part.push({ name: 'note', valueString: `Checked against the target scope '${targetScope}' as a code of '${edition}': '${concept.version}' is not available on this server` });
        } else {
          match.part.push({ name: 'note', valueString: `'${concept.system}#${concept.code}' could not be checked against the target scope '${targetScope}': '${concept.version}' is not available on this server` });
          continue;
        }
      }
      let inScope;
      try {
        inScope = await this.codeInScope(targetScope, coding, params, 'targetScope parameter');
      } catch (e) {
        match.part.push({ name: 'note', valueString: `'${concept.system}#${concept.code}' could not be checked against the target scope '${targetScope}' (${e.message})` });
        continue;
      }
      if (!inScope) {
        const key = `${concept.system}#${concept.code}`;
        if (!dropped.includes(key)) {
          dropped.unshift(key);
        }
        left.unshift({ map: match.part.find(p => p.name === 'originMap')?.valueCanonical, concept: key });
        result.splice(i, 1);
      }
    }
    if (dropped.length > 0) {
      result.push({ name: 'message', valueString: `${dropped.length === 1 ? 'A translation was' : `${dropped.length} translations were`} left out because ${dropped.length === 1 ? 'it is' : 'they are'} not in the target scope '${targetScope}': ${dropped.join(', ')}` });
    }
    return left;
  }

  /**
   * Why each map (the one the client named, or each candidate) gave no translation: it has no
   * group from the code's system to the target; what it translated the code to is outside the
   * targetScope; or its groups have no mapping for the code (no element and no unmapped, noMap,
   * or only not-related-to). The implicit maps code systems provide aren't ConceptMaps, and
   * aren't reported.
   * @param {Set} translatedBy - the maps (originMap) that gave a translation before the target scope was applied
   * @param {Array<{map: string, concept: string}>} droppedByScope - what the target scope left out
   */
  whyNoTranslation(maps, coding, targetScope, targetSystem, translatedBy, droppedByScope) {
    const issues = [];
    const code = `${coding.system}#${coding.code}`;
    for (const cm of maps) {
      if (cm.jsonObj.internalSource) {
        continue;
      }
      const name = cm.vurl || cm.url || '(inline)';
      if (cm.listGroupsInScope(coding, targetScope, targetSystem).length === 0) {
        issues.push(this.mapIssue('TRANSLATE_CONCEPTMAP_NO_GROUP', 'business-rule', 'code-rule', [name, coding.system, targetSystem || targetScope || '(any)']));
      } else if (translatedBy.has(name)) {
        const left = droppedByScope.filter(d => d.map === name).map(d => d.concept);
        issues.push(this.mapIssue('TRANSLATE_CONCEPTMAP_TARGET_SCOPE', 'business-rule', 'not-in-vs', [name, code, [...new Set(left)].join(', '), targetScope]));
      } else {
        issues.push(this.mapIssue('TRANSLATE_CONCEPTMAP_NO_MAPPING', 'business-rule', 'code-rule', [name, code]));
      }
    }
    return issues;
  }

  /**
   * The answer when nothing can translate this code: a successful operation with a negative
   * result, not an error. Where any candidate map declared a scope, the message names the code,
   * because the code is then the reason - saying only that no map goes from this system to that
   * one would be wrong, since such maps exist and simply do not cover this code.
   */
  noMapsResponse(coding, sourceScope, targetScope, targetSystem, reverse, message, anyScoped, issues = []) {
    let text = message;
    if (!text) {
      const from = reverse ? (targetSystem || sourceScope) : (this.sourceDescription || coding.system);
      const to = reverse ? coding.system : (targetSystem || targetScope);
      text = anyScoped
        ? `No ConceptMap that translates from ${quoteFrom(from)} to '${to || '(unspecified)'}' has '${coding.system}#${coding.code}' in scope`
        : `No ConceptMap is available to translate from ${quoteFrom(from)} to '${to || '(unspecified)'}'`;
    }
    const parameter = [{
      name: 'message',
      valueString: text
    },
    {
      name: 'result',
      valueBoolean: false
    }];
    this.addMapIssues(parameter, issues);
    return { resourceType: 'Parameters', parameter };
  }

  /**
   * An issue saying why a ConceptMap - the one the client named, or a candidate - gave no
   * translation. The message names the map by url|version.
   * @param {string} msgId - TRANSLATE_CONCEPTMAP_*
   * @param {string} code - the issue type
   * @param {string} txIssueType
   * @param {Array} args - the message's parameters; the map first
   */
  mapIssue(msgId, code, txIssueType, args) {
    return new Issue('error', code, null, msgId, this.i18n.translate(msgId, this.opContext.langs, args), txIssueType).asIssue();
  }

  /** The issues parameter, when there are any. */
  addMapIssues(parameter, issues) {
    if (issues.length > 0) {
      parameter.push({ name: 'issues', resource: { resourceType: 'OperationOutcome', issue: issues } });
    }
  }

  /**
   * Drop the candidate maps that do not apply to this code. A map that declares no scope on the
   * relevant side is not filtered - it applies on the strength of its group source/target
   * systems alone. Under reverse the concept named is the target concept, so it is
   * ConceptMap.targetScope that governs.
   * @returns {Promise<{maps: Object[], anyScoped: boolean, dropped: Array<{cm: Object, canonical: string}>}>}
   *   anyScoped says whether any candidate declared a scope, which decides whether the "no map"
   *   message names the code; dropped, the maps the code isn't in the scope of
   */
  async filterMapsByScope(conceptMaps, coding, params, reverse) {
    const maps = [];
    const dropped = [];
    let anyScoped = false;
    const side = reverse ? 'target' : 'source';
    for (const cm of conceptMaps) {
      const canonical = reverse ? cm.targetScope : cm.sourceScope;
      if (!canonical) {
        maps.push(cm);
        continue;
      }
      anyScoped = true;
      if (await this.codeInScope(canonical, coding, params, `${side} scope of the ConceptMap '${cm.url || '(inline)'}'`)) {
        maps.push(cm);
      } else {
        this.opContext.addNote(null, `ConceptMap '${cm.url}' does not apply: '${coding.code}' is not in its ${side} scope '${canonical}'`, 0);
        dropped.push({ cm, canonical });
      }
    }
    return { maps, anyScoped, dropped };
  }

  /**
   * Perform the actual translate operation
   * @param {Object} conceptMap - ConceptMap resource
   * @param {Object} coding - Source coding to translate
   * @param {string} targetScope - Target value set scope (optional)
   * @param {string} targetSystem - Target code system (optional)
   * @param {Parameters} params - Full parameters object
   * @param {boolean} reverse - Full parameters object*
   * @returns {Object} Parameters resource with translate result
   */
  async doTranslate(conceptMaps, coding, targetScope, targetSystem, params, reverse, scopeIssues = []) {
    this.deadCheck('doTranslate');

    const result = [];

    try {
      // The maps are consulted in order (see sortConceptMaps), and each group within
      // them decides for itself: a group with a mapping for this concept reports it, a
      // group without one falls back to its own group.unmapped. Nothing is remembered
      // across groups - one group having mapped the concept does not stop another group
      // from saying what it does with it.
      const maps = this.sortConceptMaps(conceptMaps);
      if (!reverse) {
        await this.noteSourceNormalForm(coding, params);
      }
      let added = false;
      for (const cm of maps) {
        if (cm.jsonObj.internalSource) {
          added = await this.translateUsingCodeSystem(cm, coding, targetSystem, params, result, reverse) || added;
        } else if (reverse) {
          added = await this.translateUsingGroupsReverse(cm, coding, targetScope, targetSystem, params, result) || added;
        } else {
          added = await this.translateUsingGroupsForwards(cm, coding, targetScope, targetSystem, params, result) || added;
        }
      }
      // A map can say, explicitly, that a concept is NOT related to a target (not-related-to,
      // or R4's unmatched/disjoint). That is still reported as a match - it is what the map
      // says - but it is not a translation: "The value can only be true if at least one
      // returned match has a relationship other than 'not-related-to'" (tx-ecosystem translate-2b)
      await this.checkTargetConcepts(result, params);
      // the maps that gave a translation, before the target scope is applied
      const translatedBy = new Set(result.filter(p => p.name === 'match' && this.isPositiveMatch(p)).map(p => p.part.find(x => x.name === 'originMap')?.valueCanonical));
      let droppedByScope = [];
      if (targetScope && !reverse) {
        droppedByScope = await this.holdToTargetScope(result, targetScope, params);
      }
      this.noteTargetStatements(result);
      const translated = added && result.some(p => p.name === 'match' && this.isPositiveMatch(p));
      if (!translated && !reverse) {
        this.addMapIssues(result, [...scopeIssues, ...this.whyNoTranslation(maps, coding, targetScope, targetSystem, translatedBy, droppedByScope)]);
      }
      result.push({
        name: 'result',
        valueBoolean: translated
      });
      if (!added && !result.some(p => p.name === 'message')) {
        result.push({
          name: 'message',
          valueString: 'No translations found'
        });
      }
    } catch (error) {
      if (error instanceof Issue) {
        // A coded problem with the request or with the maps themselves. That is not a
        // translation outcome, so it must not be flattened into result=false plus a
        // message - let it out, to be reported as an OperationOutcome with its status.
        throw error;
      }
      this.log.error(error);
      debugLog(error);
      result.push({
        name: 'result',
        valueBoolean: false
      });
      result.push({
        name: 'message',
        valueString: error.message
      });
    }

    return {
      resourceType: 'Parameters',
      parameter: result
    };
  }

  /**
   * What the server can say about a code: whether its code system is known, whether the code
   * is valid there (undefined when the code system's content cannot tell - a fragment), and -
   * when it is - its normal form, as the code system has it (the same
   * normal form $validate-code reports as normalized-code) and its display. A code system
   * (or version) the server cannot resolve is not known.
   *
   * @returns {Promise<{known: boolean, valid?: boolean, normal?: string, display?: string}>}
   */
  async resolveCode(system, version, code, params) {
    if (!system || !code) {
      return { known: false };
    }
    // called per element: a turn for the event loop now and then, so a client that has gone is seen
    await this.checkAndYield('translate-resolve');
    let cs;
    try {
      cs = await this.findCodeSystem(system, version || '', params, ['complete', 'fragment'], null, true);
    } catch (error) {
      if (error instanceof Issue) {
        return { known: false }; // an unknown version, say
      }
      throw error;
    }
    if (!cs) {
      return { known: false };
    }
    const loc = await cs.locate(code);
    if (!loc || !loc.context) {
      // a fragment, or a code system without its content, cannot say a code is not in it
      const mode = cs.contentMode ? String(cs.contentMode() || 'complete') : 'complete';
      return mode === 'complete' ? { known: true, valid: false } : { known: true };
    }
    const normal = await cs.code(loc.context);
    return { known: true, valid: true, normal: normal || code, display: await cs.display(loc.context) };
  }

  /** The normal form of a code, with its display; null when it is the code as given, or unknown. */
  async normalForm(system, version, code, params) {
    const r = await this.resolveCode(system, version, code, params);
    if (!r.valid || r.normal === code) {
      return null;
    }
    return { code: r.normal, display: r.display };
  }

  /**
   * The source code may not be in its code system's normal form (an ICD-11 expression written
   * with short codes, say). A map element written in the normal form still applies to it, so
   * translation looks for the code as given first, and then for its normal form. The map's own
   * codes are not normalised: an element written in some other form matches only that code.
   */
  async noteSourceNormalForm(coding, params) {
    const normal = await this.normalForm(coding.system, coding.version, coding.code, params);
    this.sourceNormal = normal ? { system: coding.system, code: coding.code, normal: normal.code } : null;
  }

  /** The codes a map element may have for this source: as given, then the normal form. */
  sourceCodes(coding) {
    const n = this.sourceNormal;
    if (n && n.system === coding.system && n.code === coding.code) {
      return [coding.code, n.normal];
    }
    return [coding.code];
  }

  /**
   * The target concepts the maps produced are checked against their code systems:
   *
   *  - a target in a code system the server does not know gets a `note` part in its match,
   *    saying that the code has not been validated
   *  - a target that is not valid in its code system is still reported as the map has it, and
   *    the response gets an `error` parameter for it (one per invalid target)
   *  - a valid target that is not in its code system's normal form - an ICD-11 map written with
   *    short codes, where the normal form is the entity id, say - also carries
   *    `normalized-concept`: the same concept, as the code system has it
   *
   * This applies to any code system. `concept` is always the target as the map states it.
   */
  async checkTargetConcepts(result, params) {
    const errors = [];
    for (const match of result) {
      if (match.name !== 'match' || !Array.isArray(match.part) || match[TRUSTED_TARGET]) {
        continue;
      }
      const concept = match.part.find(p => p.name === 'concept')?.valueCoding;
      if (!concept || !concept.system || !concept.code) {
        continue;
      }
      const r = await this.resolveCode(concept.system, concept.version, concept.code, params);
      const at = match.part.findIndex(p => p.name === 'concept');
      const csName = concept.version ? `${concept.system}|${concept.version}` : concept.system;
      if (!r.known) {
        match.part.splice(at + 1, 0, { name: 'note', valueString:
          this.i18n.translate('TRANSLATE_TARGET_CS_UNKNOWN', params.FHTTPLanguages, [csName, concept.code]) });
      } else if (r.valid === false) {
        errors.push({ name: 'error', valueString:
          this.i18n.translate('CONCEPTMAP_GROUP_TARGET_CODE_INVALID', params.FHTTPLanguages, [concept.code, csName]) });
      } else if (r.valid && r.normal !== concept.code) {
        const coding = { system: concept.system };
        if (concept.version) {
          coding.version = concept.version;
        }
        coding.code = r.normal;
        if (r.display) {
          coding.display = r.display;
        }
        match.part.splice(at + 1, 0, { name: 'normalized-concept', valueCoding: coding });
      }
    }
    result.push(...errors);
  }

  /**
   * The statements (licence notices: tx/library/client-statements.js) for the code systems of the
   * matches' targets. A target a map gives from elsewhere (an OMOP mapping to SNOMED CT or CPT) is
   * given without its code system's provider, which would otherwise ask for it (#546)
   */
  noteTargetStatements(result) {
    for (const match of result) {
      if (match.name !== 'match' || !Array.isArray(match.part)) {
        continue;
      }
      const concept = match.part.find(p => p.name === 'concept')?.valueCoding;
      if (concept && concept.system && concept.code) {
        this.opContext.addClientStatement(statementForSystem(concept.system));
      }
    }
  }

  /**
   * Whether a match counts towards result=true. A noMap match says there is no mapping, and
   * an explicit negative relationship says the target is not related, so neither is a
   * translation. A match with no relationship otherwise (an unmapped fallback without one,
   * a code system supplied translation) still counts.
   */
  isPositiveMatch(match) {
    const part = (name) => (match.part || []).find(p => p.name === name);
    if (part('noMap')?.valueBoolean === true) {
      return false;
    }
    const rel = part('relationship')?.valueCode;
    const eq = part('equivalence')?.valueCode;
    if (eq === 'unmatched' || eq === 'disjoint') {
      return false;
    }
    return rel !== 'not-related-to';
  }

  // eslint-disable-next-line no-unused-vars
  isOkTarget(cm, vs) {
    // if cm.target != null then
    //   result := cm.target.url = vs.url
    // else
    return false;
    // todo: or it might be ok to use this value set if it's a subset of the specified one?
  }

  // isOkSourceWithValueSet(cm, vs, coding) {
  //   let result = { found: false, group: null, match: null };
  //
  //   if (true /* (vs == null) || ((cm.source != null) && (cm.source.url === vs.url)) */) {
  //     for (const g of cm.groups || []) {
  //       for (const em of g.elements || []) {
  //         if ((g.source === coding.system) && (em.code === coding.code)) {
  //           result = {
  //             found: true,
  //             group: g,
  //             match: em
  //           };
  //         }
  //       }
  //     }
  //   }
  //   return result;
  // }


  findConceptMap(cm) {
    let msg = '';
    if (cm != null) {
      return { found: true, message: msg };
    } else {
      return { found: false, message: msg };
    }
  }
  /**
   * Build an OperationOutcome. Delegates to the shared builder so that every outcome this
   * server emits has details.text and a tx-issue-type coding: diagnostics is stripped by
   * the test harness, so nothing a caller needs may live there.
   * @param {string} severity - error, warning, information
   * @param {string} code - FHIR issue type
   * @param {string} message - the human readable account of the problem
   * @param {string} [txIssueType] - tx-issue-type; defaulted from code when not given
   * @returns {Object} OperationOutcome resource
   */
  operationOutcome(severity, code, message, txIssueType = null) {
    return buildOperationOutcome(severity, code, message, txIssueType);
  }

  /**
   * Resolve a ConceptMap by canonical reference. Resources supplied with the request
   * (tx-resource, or a front-loaded cache) come first: they are part of the caller's
   * context, and a map named by group.unmapped.otherMap or by the url parameter may
   * well be one of them rather than something the server already knows.
   * @param {string} ref - canonical reference, possibly url|version
   * @param {string} [version] - version, when supplied separately
   * @returns {Promise<ConceptMap|null>}
   */
  async findConceptMapByUrl(ref, version) {
    if (!ref) {
      return null;
    }
    let url = ref;
    let ver = version;
    const bar = ref.indexOf('|');
    if (!ver && bar !== -1) {
      url = ref.substring(0, bar);
      ver = ref.substring(bar + 1);
    }
    const supplied = this.findInAdditionalResources(ver ? url : ref, ver || '', 'ConceptMap', false);
    if (supplied) {
      return supplied;
    }
    return await this.provider.findConceptMap(this.opContext, url, ver);
  }

  async findConceptMapsInAdditionalResources(conceptMaps, system, sourceScope, targetScope, targetSystem) {
    for (let res of this.additionalResources || []) {
      if (res instanceof ConceptMap) {
        if (res.providesTranslation(system, sourceScope, targetScope, targetSystem)) {
          conceptMaps.push(res);
        }
      }
    }
  }

  /**
   * Has some map already stated that this source concept has no mapping? Two maps that
   * agree there is no map are making the same statement, so it is reported once - the
   * same way two maps that agree on a target concept report one match. (A noMap match
   * carries no concept, so hasMatch can never see it.)
   */
  hasNoMap(output, system, code) {
    for (let o of output) {
      if (o.name !== 'match' || !Array.isArray(o.part)) {
        continue;
      }
      const n = o.part.find(x => x.name === 'noMap');
      const sc = o.part.find(x => x.name === 'sourceConcept');
      if (n && n.valueBoolean === true && sc && sc.valueCoding
          && sc.valueCoding.system === system && sc.valueCoding.code === code) {
        return true;
      }
    }
    return false;
  }

  hasMatch(output, outcome) {
    for (let o of output) {
      // output is not all matches: translateUsingCodeSystem also pushes used-system and
      // used-conceptmap, which have no parts at all. And a noMap match has parts but no
      // concept - it is the statement that there is no coded outcome, so it can never
      // collide with one.
      if (o.name !== 'match' || !Array.isArray(o.part)) {
        continue;
      }
      let c = o.part.find(x => x.name === 'concept');
      if (c && c.valueCoding && c.valueCoding.code === outcome.code && c.valueCoding.system === outcome.system) {
        return true;
      }
    }
    return false;
  }
}

module.exports = TranslateWorker;