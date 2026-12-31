//
// Validate Worker - Handles $validate-code operations
//
// GET /CodeSystem/$validate-code?{params}
// POST /CodeSystem/$validate-code
// GET /CodeSystem/{id}/$validate-code?{params}
// POST /CodeSystem/{id}/$validate-code
// GET /ValueSet/$validate-code?{params}
// POST /ValueSet/$validate-code
// GET /ValueSet/{id}/$validate-code?{params}
// POST /ValueSet/{id}/$validate-code
//

const { VCL_URI } = require('../../vcl/vcl-parser');
const { TerminologyWorker, Unknown_Code_in_VersionSCT, SCTVersion } = require('./worker');
const { splitFilters, supplementFilter } = require('./supplement-filters');
const {Languages, Language} = require("../../library/i18n/languages");
const {Extensions} = require("../library/extensions");
const { storedExpansionIssue } = require("../library/stored-expansion");
const {validateParameter, isAbsoluteUrl, validateOptionalParameter, getValuePrimitive} = require("../../library/utils/utilities");
const {TxParameters} = require("../params");
const { OperationOutcome, Issue, buildOperationOutcome } = require('../library/operation-outcome');
const {Parameters} = require("../library/parameters");
const {Designations, DisplayCheckingStyle, DisplayDifference, SearchFilterText} = require("../library/designations");
const ValueSet = require("../library/valueset");
const {ValueSetExpander} = require("./expand");
const {CodeSystemProvider} = require("../cs/cs-api");
const {FhirCodeSystemProvider} = require("../cs/cs-cs");
const {CodeSystem} = require("../library/codesystem");
const {VersionUtilities} = require("../../library/fhir/version-utilities");
const {debugLog} = require("../operation-context");
const { storedList, hasConcepts, listedConcepts, listedConceptsAnyCase, listedIn, listedInAnyCase, knownNoModifierExtensions, noModifierExtensions } = require('../library/stored-concepts');
const { CodingsChecker } = require('./check-codings');
const { getCachedWrapper, setCachedWrapper } = require('../library/raw-upload-cache');

const DEV_IGNORE_VALUESET = false; // todo: what's going on with this (ported from pascal)

const DEFAULT_LANG_EN = new Language('en');
/**
 * Validation check mode - affects how errors are reported
 */
const ValidationCheckMode = {
  Code: 'code',           // Just code string, infer system
  Coding: 'coding',       // Single coding with system/code
  CodeableConcept: 'codeableConcept'  // Multiple codings, any match is success
};

/**
 * Value Set Checker - performs validation against a ValueSet
 * Port of TValueSetChecker from Pascal
 */
class ValueSetChecker {
  worker;
  valueSet;
  params;
  others = new Map();
  indentCount = 0;
  // the checker of the value set that imports this one (null for the value set asked about)
  parent = null;
  // the supplements this value set asks for itself (valueset-supplement, and useSupplement in a
  // valueset-expansion-parameter on its compose): it is an error if none of its code systems use
  // them. The value set asked about also has to use the request's (useSupplement), which the
  // handler put on the worker
  ownSupplements = new Set();
  // the supplements used, by this value set or one it imports. The value set asked about keeps
  // them on the worker (doValidationCS notes there the ones a code system has); an imported one
  // keeps its own, and passes them up to the value set that imports it when it has been prepared
  childUsedSupplements = null;

  constructor(worker, valueSet, params) {
    validateParameter(worker, "worker", TerminologyWorker);
    validateOptionalParameter(valueSet, "valueSet", ValueSet);
    validateParameter(params, "params", TxParameters);
    this.worker = worker;
    this.valueSet = valueSet;
    this.params = params;
  }

  checkCanonicalStatus(path, op, resource, source) {
    if (resource.jsonObj) {
      resource = resource.jsonObj;
    }
    this.checkCanonicalStatusFull(path, op, resource.resourceType, this.worker.makeVurl(resource), resource.SourcePackage, resource.status, Extensions.readString(resource, 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status'), resource.experimental, source);
  }

  async checkCanonicalStatusCS(path, op, cs, source) {
    let status = await cs.status();
    if (cs.version()) {
      this.checkCanonicalStatusFull(path, op, 'CodeSystem', cs.system() + '|' + cs.version(), cs.sourcePackage(), status.status, status.standardsStatus, status.experimental, source);
    } else {
      this.checkCanonicalStatusFull(path, op, 'CodeSystem', cs.system(), cs.sourcePackage(), status.status, status.standardsStatus, status.experimental, source);
    }
  }

  checkCanonicalStatusFull(path, op, rtype, vurl, pid, status, standardsStatus, experimental, source) {
    if (op !== null) {
      const src = source && source.jsonObj ? source.jsonObj : source;
      if (standardsStatus === 'deprecated') {
        op.addIssueIfNew(new Issue('information', 'business-rule', '', 'MSG_DEPRECATED', this.worker.i18n.translate('MSG_DEPRECATED', this.params.HTTPLanguages, [vurl, '', rtype]), 'status-check'), false);
      } else if (standardsStatus === 'withdrawn') {
        op.addIssueIfNew(new Issue('information', 'business-rule', '', 'MSG_WITHDRAWN', this.worker.i18n.translate('MSG_WITHDRAWN', this.params.HTTPLanguages, [vurl, '', rtype]), 'status-check'), false);
      } else if (status === 'retired') {
        op.addIssueIfNew(new Issue('information', 'business-rule', '', 'MSG_RETIRED', this.worker.i18n.translate('MSG_RETIRED', this.params.HTTPLanguages, [vurl, '', rtype]), 'status-check'), false);
      } else if (src !== null && src !== undefined) {
        if (experimental && !src.experimental) {
          op.addIssueIfNew(new Issue('information', 'business-rule', '', 'MSG_EXPERIMENTAL', this.worker.i18n.translate('MSG_EXPERIMENTAL', this.params.HTTPLanguages, [vurl, '', rtype]), 'status-check'), false);
        } else if ((status === 'draft' || standardsStatus === 'draft') &&
          !((src.status === 'draft') || (Extensions.readString(src, 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status') === 'draft'))) {
          // MSG_DRAFT_SRC_STATUS names the referring resource's status and type as well as its
          // url, so the reader can see why the reference is reported at all: a resource that is
          // not draft pointing at one that is. Matches ValueSetProcessBase.checkCanonical in the
          // java implementation, so both terminology services report this the same way
          op.addIssueIfNew(new Issue('information', 'business-rule', '', 'MSG_DRAFT_SRC_STATUS',
            this.worker.i18n.translate('MSG_DRAFT_SRC_STATUS', this.params.HTTPLanguages,
              [vurl, this.worker.makeVurl(src), rtype, src.status, src.resourceType]), 'status-check'), false);
        }
      }
    }
  }

  dispWarning() {
    if (this.params.displayWarning) {
      return 'warning';
    } else {
      return 'error';
    }
  }

  /**
   * The severity of an issue about a display that isn't right: only a hint (information) when the
   * code system's displays are only advisory (UCUM)
   * @param {CodeSystemProvider} cs - the code system the display is checked against
   * @param {string} severity - the severity it would otherwise have
   */
  displaySeverity(cs, severity) {
    if (cs && cs.displaysAreOnlyAdvisory() && (severity === 'warning' || severity === 'error')) {
      return 'information';
    }
    return severity;
  }

  async determineSystemFromExpansion(code, systems) {
    let result;
    try {
      let txpe = this.params.clone();
      txpe.limit = 10000;
      let exp = new ValueSetExpander(this.worker, txpe);
      let vse = await exp.expand(this.valueSet, new SearchFilterText(''), true);
      result = '';
      for (let c of vse.expansion.contains || []) {
        this.worker.deadCheck('determineSystemFromExpansion');
        if (c.code === code) {
          systems.add(c.system);
          if (!result) {
            result = c.system;
          } else {
            return '';
          }
        }
      }
    } catch (error) {
      // rethrown: the handler logs it, if it isn't the answer to the request
      debugLog(error);
      if (error instanceof Issue && error.statusCode >= 400 && error.statusCode < 500) {
        // the value set can't be expanded (a code system it imports is unknown, it's too big...):
        // that's the answer, not a server failure
        throw error.handleAsOO(error.statusCode);
      }
      throw new Error('Exception expanding value set in order to infer system: ' + error.message);
    }
    return result;
  }

  fixedSystemFromValueSet() {
    if (this.valueSet === null) {
      return '';
    }

    let result = '';
    for (let c of this.valueSet.jsonObj.include) {
      this.worker.deadCheck('fixedSystemFromValueSet');
      if (c.hasValueSets || !c.system) {
        return '';
      }
      if (!result) {
        result = c.system;
      } else if (result !== c.system) {
        return '';
      }
    }
    return result;
  }

  async determineSystem(opContext, code, systems, op) {
    if (!this.valueSet.jsonObj.compose) {
      return await this.determineSystemFromExpansion(code, systems);
    }
    // Check the code against each include, and each value set they import, rather than expanding
    // the value set: that costs as much as the value set is big (all of UCUM, say), and an
    // expansion can be too big to produce at all
    const scratch = new OperationOutcome(); // the reasons the code isn't in an include don't matter
    for (const s of await this.systemsForCode(code, op, scratch)) {
      systems.add(s);
    }
    return systems.size === 1 ? [...systems][0] : '';
  }

  /**
   * The systems of the includes that have the code (in this value set, and the ones it imports), less
   * those of this value set's excludes that leave it out
   * @returns {Promise<Set<string>>}
   */
  async systemsForCode(code, op, scratch) {
    const systems = new Set();
    const check = async (vsi, role) => {
      this.worker.deadCheck('determineSystem');
      const v = this.worker.determineVersionBase(vsi.system, vsi.version, this.params);
      const cs = await this.worker.findCodeSystem(vsi.system, v, this.params, ['complete', 'fragment'], op, true, false, false, this.supplements());
      if (cs === null) {
        // The system can only be inferred from all of the value set: if an include names a code
        // system that isn't known, the code might be in it, so the request can't be answered (422)
        const url = vsi.version ? vsi.system + '|' + vsi.version : vsi.system;
        throw new Issue('error', 'not-found', null, 'UNABLE_TO_INFER_CODESYSTEM_UNKNOWN_SYSTEM',
          this.worker.i18n.translate('UNABLE_TO_INFER_CODESYSTEM_UNKNOWN_SYSTEM', this.params.HTTPLanguages, [code, this.valueSet.vurl, url]), 'not-found')
          .handleAsOO(422);
      }
      return await this.checkConceptSet('', role, cs, vsi, code, new Designations(this.worker.i18n.languageDefinitions), this.valueSet, '',
        {value: false}, {value: ''}, {value: ''}, scratch, null, []);
    };
    for (const vsi of this.valueSet.jsonObj.compose.include || []) {
      if (vsi.system) {
        // (an include that also imports value sets narrows this one: the validation that follows checks that)
        if (await check(vsi, 'in')) {
          systems.add(vsi.system);
        }
      } else {
        for (const u of vsi.valueSet || []) {
          const other = this.others.get(this.worker.pinValueSet(u));
          if (other) {
            for (const s of await other.systemsForCode(code, op, scratch)) {
              systems.add(s);
            }
          }
        }
      }
    }
    for (const vsi of this.valueSet.jsonObj.compose.exclude || []) {
      if (vsi.system && !(vsi.valueSet && vsi.valueSet.length) && await check(vsi, 'not in')) {
        systems.delete(vsi.system);
      }
    }
    return systems;
  }

  async determineVersion(path, system, versionVS, versionCoding, op, unknownSystems, messages) {
    validateParameter(path, "path", String);
    validateParameter(system, "system", String);
    validateOptionalParameter(versionVS, "versionVS", String);
    validateOptionalParameter(versionCoding, "versionCoding", String);
    validateParameter(op, "op", OperationOutcome);
    validateParameter(unknownSystems, "unknownSystems", Set);
    validateParameter(messages, "messages", Array);


    let result = this.worker.determineVersionBase(system, versionVS, this.params);

    if (versionCoding) {
      let csa = null;
      if (!result || versionCoding != result) {
        csa = await this.worker.findCodeSystem(system, '', this.params, "*", op, true, false, true, this.supplements());
      }
      if (result) {
        if (csa !== null) {
          if (versionCoding != result && csa.versionIsMoreDetailed(result, versionCoding)) {
            result = versionCoding;
          }
        }
      }
      if (!result) {
        let vl = await this.worker.listVersions(system);
        if (vl.find(v => v == versionCoding || (csa && csa.versionIsMoreDetailed(versionCoding, v)))) {
          result = versionCoding;
        }
      }

      let cs = await this.worker.findCodeSystem(system, result, this.params, ['complete', 'fragment'], op,true, false, false, this.supplements());
      if (cs !== null && cs.version() !== versionCoding && !cs.versionIsMoreDetailed(versionCoding, cs.version())) {
        let errLvl = 'error';
        let msg, mid;
        if (!result) {
          if (!cs.versionNeeded()) {
            errLvl = 'warning';
          }
          msg = this.worker.i18n.translate('VALUESET_VALUE_MISMATCH_DEFAULT', this.params.HTTPLanguages, [system, cs.version(), versionVS, versionCoding]);
          mid = 'VALUESET_VALUE_MISMATCH_DEFAULT';
        } else if (result !== versionVS) {
          msg = this.worker.i18n.translate('VALUESET_VALUE_MISMATCH_CHANGED', this.params.HTTPLanguages, [system, result, versionVS ? versionVS : "", versionCoding]);
          mid = 'VALUESET_VALUE_MISMATCH_CHANGED';
        } else {
          msg = this.worker.i18n.translate('VALUESET_VALUE_MISMATCH', this.params.HTTPLanguages, [system, versionVS, versionCoding]);
          mid = 'VALUESET_VALUE_MISMATCH';
        }
        if (op.addIssueIfNew(new Issue(errLvl, 'invalid', addToPath(path, 'version'), mid, msg, 'vs-invalid')) && errLvl === 'error' && !messages.includes(msg)) {
          messages.push(msg);
        }
        let cs2 = await this.worker.findCodeSystem(system, versionCoding, this.params, ['complete', 'fragment'], op, true, false, true, this.supplements());
        if (cs2 !== null) {
          cs2 = null;
        } else {
          let vl = await this.worker.listVersions(system);
          const vn = system + '|' + versionCoding;
          if (!unknownSystems.has(vn)) {
            unknownSystems.add(vn);
            msg = this.worker.i18n.translate('UNKNOWN_CODESYSTEM_VERSION', this.params.HTTPLanguages, [system, versionCoding, this.worker.presentVersionList(vl)]);
            op.addIssue(new Issue('error', 'not-found', addToPath(path, 'system'), 'UNKNOWN_CODESYSTEM_VERSION', msg, 'not-found'));
            if (!messages.includes(msg)) {
              messages.push(msg);
            }
          }
        }
      } else if (cs === null && result && result !== versionCoding) {
        // (no version from the include or the parameters: nothing to compare the coding's version with)
        let msg = this.worker.i18n.translate('VALUESET_VALUE_MISMATCH', this.params.HTTPLanguages, [system, result, versionCoding]);
        if (op.addIssueIfNew(new Issue('error', 'invalid', addToPath(path, 'version'), 'VALUESET_VALUE_MISMATCH', msg, 'vs-invalid')) && !messages.includes(msg)) {
          messages.push(msg);
        }
      }
    }
    return result;
  }

  /**
   * The supplements that apply to the code systems of this value set: its own, and those of the
   * value sets that import it, down to the request's. A value set's supplements go down to the
   * value sets it imports, never up or across: a supplement an imported value set asks for doesn't
   * apply to the includes of the value set that imports it, or of the other value sets that one
   * imports (as for $expand)
   * @returns {Set<string>}
   */
  supplements() {
    const inherited = this.parent ? this.parent.supplements() : this.worker.requiredSupplements;
    if (this.ownSupplements.size === 0) {
      return inherited;
    }
    return new Set([...inherited, ...this.ownSupplements]);
  }

  /**
   * The supplements this value set has to use: its own, and for the value set asked about, the
   * request's too
   * @returns {Set<string>}
   */
  requiredSupplements() {
    return this.parent ? this.ownSupplements : new Set([...this.worker.requiredSupplements, ...this.ownSupplements]);
  }

  get usedSupplements() {
    if (this.parent) {
      if (!this.childUsedSupplements) {
        this.childUsedSupplements = new Set();
      }
      return this.childUsedSupplements;
    }
    return this.worker.usedSupplements;
  }

  unusedSupplementsIssue() {
    const used = this.usedSupplements;
    const unused = new Set([...this.requiredSupplements()].filter(s => !used.has(s)));
    if (unused.size > 0) {
      return new Issue('error', 'not-found', null, 'VALUESET_SUPPLEMENT_MISSING', this.worker.i18n.translatePlural(unused.size, 'VALUESET_SUPPLEMENT_MISSING', this.params.HTTPLanguages, [[...unused].join(',')]), 'not-found').handleAsOO(422);
    }
    return null;
  }

  seeValueSet() {
    const key = this.valueSet.contextKey !== undefined ? this.valueSet.contextKey : this.valueSet.vurl;
    if (key) {
      this.worker.opContext.seeContext(key);
    }
    if (this.valueSet.jsonObj.compose && this.valueSet.jsonObj.compose.extension) {
      for (let ext of this.valueSet.jsonObj.compose.extension) {
        if (ext.url === 'http://hl7.org/fhir/StructureDefinition/valueset-expansion-parameter' || ext.url === 'http://hl7.org/fhir/tools/StructureDefinition/valueset-expansion-parameter') {
          let n = Extensions.readString(ext, 'name');
          let v = Extensions.readValue(ext, 'value');
          if (n === 'useSupplement') {
            // this value set's, not the request's: the parameters are shared with the value sets
            // this one imports, and the value set that imports it
            const sv = getValuePrimitive(v);
            if (sv) {
              this.ownSupplements.add(sv);
            }
          } else {
            this.params.seeParameter(n, v, false);
          }
        }
      }
    }
    for (const ext of Extensions.list(this.valueSet.jsonObj, 'http://hl7.org/fhir/StructureDefinition/valueset-supplement')) {
      this.ownSupplements.add(getValuePrimitive(ext));
    }
    // R6's ValueSet.compose.property
    this.params.seeCompose(this.valueSet.jsonObj.compose);
    if (!this.params.HTTPLanguages && this.valueSet.jsonObj.language) {
      this.params.HTTPLanguages = Languages.fromAcceptLanguage(this.valueSet.jsonObj.language, this.worker.languages, false);
    }
  }

  /**
   * Whether the value set has a stored expansion and a compose that imports a value set that
   * can't be found
   * @returns {Promise<boolean>}
   */
  async importUnavailable() {
    const json = this.valueSet && this.valueSet.jsonObj;
    if (!json || !json.compose || !json.expansion) {
      return false;
    }
    try {
      for (const inc of [...(json.compose.include || []), ...(json.compose.exclude || [])]) {
        for (const u of inc.valueSet || []) {
          if (!(await this.worker.findValueSet(this.worker.pinValueSet(u), '', this.valueSet))) {
            return true;
          }
        }
      }
    } catch (error) {
      return false; // checking the compose will report the problem properly
    }
    return false;
  }

  async prepare() {
    if (this.valueSet === null) {
      throw new Issue('error', 'not-found', null, null, 'Error Error: vs = nil', null, 422);
    }
    // a compose that imports a value set this server doesn't have can't be used: the stored
    // expansion, if there is one, says what's in the value set, as when there's no compose (and
    // as $expand has it: expand.js useStoredExpansion)
    if (await this.importUnavailable()) {
      const vs = Object.create(this.valueSet);
      const json = { ...this.valueSet.jsonObj };
      delete json.compose;
      vs.jsonObj = json;
      this.valueSet = vs;
    }
    // circular reference detection: this value set is in the chain being processed until
    // it's prepared (which prepares everything it imports)
    this.seeValueSet();
    try {
      await this.prepareSeen();
    } finally {
      const key = this.valueSet.contextKey !== undefined ? this.valueSet.contextKey : this.valueSet.vurl;
      if (key) {
        this.worker.opContext.unseeContext(key);
      }
    }
  }

  async prepareSeen() {
    {
      this.worker.opContext.addNote(this.valueSet, () => 'Analysing ' + this.valueSet.vurl + ' for validation purposes', this.indentCount);
      if (this.indentCount === 0) {
        this.worker.opContext.addNote(this.valueSet, () => 'Parameters: ' + this.params.summary(), this.indentCount);
        if (this.params.versionRules.length > 0) {
          this.worker.opContext.addNote(this.valueSet, () => 'Version Rules: ' + this.params.verSummary(), this.indentCount);
        }
      }
      if (this.supplements().size > 0) {
        await this.checkSupplementsExist(this.valueSet);
      }

      Extensions.checkNoImplicitRules(this.valueSet, 'VALUESET_IMPLICIT_RULES_UNKNOWN', 'value set', this.valueSet.vurl);
      // the whole value set: there's nowhere in it a modifier extension doesn't matter
      Extensions.checkNoModifiersAnywhere(this.valueSet, 'VALUESET_MODIFIER_EXTENSION_UNKNOWN', 'value set', this.valueSet.vurl);
      // with no compose, membership is the stored expansion's: only if it was made the way this
      // request needs (stored-expansion.js). If it wasn't, there's no answer: the request is refused
      if (!this.valueSet.jsonObj.compose && this.valueSet.jsonObj.expansion) {
        const issue = storedExpansionIssue(this.valueSet.jsonObj, this.valueSet.vurl || this.valueSet.jsonObj.id || 'in the request',
          this.params, 'validate', this.worker.i18n);
        if (issue) {
          throw issue;
        }
      }

      this.allValueSet = this.valueSet.url === 'http://hl7.org/fhir/ValueSet/@all';

      if (this.valueSet.jsonObj.compose) {
        Extensions.checkNoModifiers(this.valueSet.jsonObj.compose, 'ValueSetChecker.prepare', 'ValueSet.compose', this.valueSet.vurl);
        this.worker.checkNoLockedDate(this.valueSet.vurl, this.valueSet.jsonObj.compose)
        let i = 0;
        for (let cc of this.valueSet.jsonObj.compose.include || []) {
          await this.prepareConceptSet('include['+i+']', cc, this.valueSet);
          i++;
        }
        i = 0;
        for (let cc of this.valueSet.jsonObj.compose.exclude || []) {
          await this.prepareConceptSet('exclude['+i+']', cc, this.valueSet);
          i++;
        }
      }
    }

    const unused = this.unusedSupplementsIssue();
    if (unused) {
      throw unused;
    }
  }

  /**
   * Whether a code is in the code system (a provider that can't say - it fails - is taken as no).
   * `prefetched`: the handle of a prefetchCodes for a list the code is in
   */
  async codeKnown(cs, code, prefetched = null) {
    try {
      const loc = await cs.locate(code, prefetched);
      return !!(loc && loc.context);
    } catch (e) {
      return false;
    }
  }

  /**
   * Whether an include filter selects by concept on a code the code system doesn't have: it
   * matches nothing (the value set is invalid - see invalidContentMessages)
   */
  async filterNamesUnknownCode(cs, fc) {
    // the value, or for `in`, any code of its list (and whatever else the provider says the
    // filter names: cs.filterConceptCodes)
    for (const code of (fc && fc.value ? cs.filterConceptCodes(fc.property, fc.op, fc.value) : [])) {
      if (!(await this.codeKnown(cs, code))) {
        return true;
      }
    }
    return false;
  }

  /**
   * What makes the value set invalid, where that may be why these codings failed to validate: a
   * code an include lists, or an include filter selects by (is-a etc.), that isn't in its code
   * system - the same things $expand reports (see ValueSetExpander.#unknownCode), in the same
   * words. Only asked for when a code has failed to validate, so a value set that is used
   * successfully costs nothing. A code system that isn't complete (a fragment) can't say a code
   * isn't in it, so it isn't checked.
   *
   * This is not a check of the whole value set: it looks at what could have made one of the
   * codings fail, so what it costs doesn't depend on how many codes the value set lists (a
   * value set listing 137,159 SNOMED CT codes was read from the code system, every code, each
   * time a code wasn't in it). So:
   * - only the includes for a coding's system (a coding with no system: any include). An include
   *   for another code system couldn't have matched, whatever is wrong with it
   * - of the codes an include lists, only the coding's own code: another listed code that isn't
   *   in the code system is not why this one failed
   * - every filter of those includes: a filter on a code that isn't in the code system matches
   *   nothing, which may be why
   * @param {Object[]} codings - the codings that failed to validate
   * @returns {Promise<string[]>} the messages, in the order the includes give them
   */
  async invalidContentMessages(codings) {
    const res = [];
    const compose = this.valueSet.jsonObj.compose;
    for (const cc of (compose && compose.include) || []) {
      this.worker.deadCheck('invalidContentMessages');
      if (!cc.system) {
        continue;
      }
      const relevant = (codings || []).filter(c => c && c.code && (!c.system || c.system === cc.system));
      if (relevant.length === 0) {
        continue;
      }
      let cs = null;
      try {
        const v = this.worker.determineVersionBase(cc.system, cc.version, this.params);
        cs = await this.worker.findCodeSystem(cc.system, v, this.params, ['complete', 'fragment'], null, true, false, false, this.supplements());
      } catch (e) {
        cs = null;
      }
      if (!cs || cs.contentMode() !== 'complete') {
        continue;
      }
      const system = cs.version() ? cs.system() + '|' + cs.version() : cs.system();
      // the codings' own codes, as the include lists them (a stored list - see stored-concepts.js -
      // isn't read here, as in prepareConceptSet)
      // (looked up, not searched for: see listedIn)
      const list = storedList(cc) ? [] : (cc.concept || []);
      const seen = new Set();
      const found = [];
      for (const coding of relevant) {
        for (const c of cs.isCaseSensitive() ? listedIn(list, String(coding.code)) : listedInAnyCase(list, String(coding.code))) {
          if (!seen.has(c.code)) {
            seen.add(c.code);
            found.push(c);
          }
        }
      }
      if (found.length > 1) {
        // in the order the include lists them
        found.sort((a, b) => list.indexOf(a) - list.indexOf(b));
      }
      for (const c of found) {
        if (!(await this.codeKnown(cs, c.code))) {
          res.push(this.worker.i18n.translate('VALUESET_INVALID_INCLUDE_UNKNOWN_CODE', this.params.HTTPLanguages, [c.code, system]));
        }
      }
      for (const f of cc.filter || []) {
        if (await this.filterNamesUnknownCode(cs, f)) {
          res.push(this.worker.i18n.translate('VALUESET_INVALID_FILTER_UNKNOWN_CODE', this.params.HTTPLanguages, [f.property, f.op, f.value, system]));
        }
      }
    }
    return res;
  }

  async prepareConceptSet(desc, cc, vs) {
    this.worker.deadCheck('prepareConceptSet');
    Extensions.checkNoModifiers(cc, 'ValueSetChecker.prepare', 'ValueSet.compose.' + desc, vs.vurl);
    // (a stored list - see stored-concepts.js - isn't read here: its entries are the provider's to check)
    // (nor a list already checked, with nothing found: the check reads every entry, and a value
    // set that is kept is prepared for every request)
    // Nor when the whole value set has been checked (prepareSeen: checkNoModifiersAnywhere),
    // which it has been for any value set that gets here: every concept was looked at there
    const listed = storedList(cc) ? [] : (cc.concept || []);
    if (!Extensions.knownNoModifiersAnywhere(vs) && !knownNoModifierExtensions(listed)) {
      const vurl = vs.vurl;
      for (const [ci, c] of listed.entries()) {
        if (c && c.modifierExtension) {
          Extensions.checkNoModifiers(c, 'ValueSetChecker.prepare', 'ValueSet.compose.' + desc + '.concept[' + ci + ']', vurl);
        }
      }
      noModifierExtensions(listed);
    }
    this.worker.opContext.addNote(this.valueSet, () => 'Prepare ' + desc + ': "' + this.worker.renderer.displayValueSetInclude(cc) + '"', this.indentCount);
    if (cc.valueSet) {
      for (let u of cc.valueSet) {
        let s = this.worker.pinValueSet(u);
        this.worker.deadCheck('prepareConceptSet');
        if (!this.others.has(s)) {
          let other = await this.worker.findValueSet(s, '', vs);
          if (other === null) {
            throw new Issue('error', 'not-found', null, 'Unable_to_resolve_value_Set_', this.worker.i18n.translate('Unable_to_resolve_value_Set_', this.params.HTTPLanguages, [s]), 'not-found', 422);
          }
          let checker = new ValueSetChecker(this.worker, other, this.params);
          checker.indentCount = this.indentCount + 1;
          checker.parent = this;
          await checker.prepare(other, this.params, null);
          // what the imported value set used counts as used here too (a supplement this value
          // set, or the request, asks for may only be used by a value set it imports)
          for (const su of checker.usedSupplements) {
            this.usedSupplements.add(su);
          }
          this.others.set(s, checker);
        }
      }
    }
    let v = this.worker.determineVersionBase(cc.system, cc.version, this.params);
    let cs = await this.worker.findCodeSystem(cc.system, v, this.params, ['complete', 'fragment'], null, true, false, false, this.supplements());
    if (cs !== null) {
      this.worker.opContext.addNote(this.valueSet, () => 'CodeSystem found: "' + this.worker.renderer.displayCoded(cs) + '"', this.indentCount);
      for (const s of this.supplements()) {
        if (cs.hasSupplement(s)) {
          this.usedSupplements.add(s);
        }
      }
      let i = 0;
      for (let ccf of cc.filter || []) {
        this.worker.deadCheck('prepareConceptSet#2');
        Extensions.checkNoModifiers(ccf, 'ValueSetChecker.prepare', 'ValueSet.compose.' + desc + '.filter[' + i + ']', this.valueSet.vurl);
        if (!ccf.value) {
          throw new Issue('error', 'invalid', "ValueSet.compose."+desc+".filter["+i+"]", 'UNABLE_TO_HANDLE_SYSTEM_FILTER_WITH_NO_VALUE',
            this.worker.i18n.translate('UNABLE_TO_HANDLE_SYSTEM_FILTER_WITH_NO_VALUE', this.params.HTTPLanguages, [cs.system(), ccf.property, ccf.op]), "vs-invalid").handleAsOO(400);
        }
        // (a filter on a concept the code system doesn't have is supported - it matches nothing)
        if (!(ccf.property === 'concept' && ['is-a', 'descendent-of'].includes(ccf.op)) && !(await supplementFilter(cs, ccf))
            && !(await this.filterNamesUnknownCode(cs, ccf))) {
          if (!(await cs.doesFilter(ccf.property, ccf.op, ccf.value))) {
            throw new Issue('error', 'not-supported', "ValueSet.compose."+desc+".filter["+i+"]", 'FILTER_NOT_UNDERSTOOD', this.worker.i18n.translate('FILTER_NOT_UNDERSTOOD', 
              this.params.HTTPLanguages, [ccf.property, ccf.op, ccf.value, this.valueSet.url, cs.system()]), "vs-invalid").handleAsOO(422);
          }
        }
        i++;
      }
    } else if (cc.system) {
      this.worker.opContext.addNote(this.valueSet, () => 'CodeSystem version ' + v + ' not found: "' + this.worker.renderer.displayCoded(cc.system, cc.version) + '"', this.indentCount);
    }
  }

  async findCode(cs, code, list, displays, isabstract) {
    let result = false;
    for (let i = 0; i < list.length; i++) {
      this.worker.deadCheck('findCode');
      if (code === list[i].code) {
        result = true;
        if (cs === null) {
          isabstract.value = false;
        } else {
          isabstract.value = await cs.isAbstract(list[i]);
        }
        displays.baseLang = this.FLanguages.parse(cs.language);
        !displays.addDesignation(true, "active", '', '', list[i].displayElement);
        throw new Error("Check this");
        // return result;
      }
      let ccl = list[i].conceptList;
      if (await this.findCode(cs, code, ccl, displays, isabstract)) {
        result = true;
        return result;
      }
    }
    return result;
  }

  getName() {
    if (this.valueSet !== null) {
      return this.valueSet.name;
    } else {
      return '??';
    }
  }

  async checkSimple(issuePath, system, version, code, op) {
    this.worker.opContext.clearContexts();
    if (this.params.inferSystem) {
      this.worker.opContext.addNote(this.valueSet, () => 'Validate "' + code + '" and infer system', this.indentCount);
    } else {
      this.worker.opContext.addNote(this.valueSet, () => 'Validate "' + this.worker.renderer.displayCoded(system, version, code) + '"', this.indentCount);
    }
    let unknownSystems = new Set();
    let ts = [];
    let msgs = [];
    let ver = {value: ''};
    let inactive = {value: false};
    let normalForm = {value: ''};
    let vstatus = {value: ''};
    let it = {value: null};
    let contentMode = {value: null};
    let impliedSystem = {value: ''};
    let defLang = {value: null};
    return await this.check(issuePath, system, version, code, null, unknownSystems, ver, inactive, normalForm, vstatus, it, op, null, null, contentMode, impliedSystem, ts, msgs, defLang);
  }

  async check(path, system, version, code, displays, unknownSystems, ver, inactive, normalForm, vstatus, cause, op, vcc, params, contentMode, impliedSystem, unkCodes, messages, defLang, display) {
    defLang.value = DEFAULT_LANG_EN;
    const initialSystem = system;
    this.worker.opContext.addNote(this.valueSet, () => 'Check "' + this.worker.renderer.displayCoded(initialSystem, version, code) + '"', this.indentCount);

    if (!system && !this.params.inferSystem) {
      let msg = this.worker.i18n.translate('Coding_has_no_system__cannot_validate', this.params.HTTPLanguages, []);
      messages.push(msg);
      op.addIssue(new Issue('warning', 'invalid', path, 'Coding_has_no_system__cannot_validate', msg, 'invalid-data'));
      return false;
    }

    let result;
    let s = this.valueSet.url;
    if (s === 'http://hl7.org/fhir/ValueSet/@all') {
      if (system) {
        let msg = this.worker.i18n.translate('Coding_has_no_system__cannot_validate_NO_INFER', this.params.HTTPLanguages, []);
        messages.push(msg);
        op.addIssue(new Issue('warning', 'invalid', path, 'Coding_has_no_system__cannot_validate_NO_INFER', msg, 'invalid-data'));
        return false;
      }
      let cs = await this.worker.findCodeSystem(system, version, this.params, ['complete', 'fragment'], op,true, false, false, this.supplements());
      this.worker.seeSourceProvider(cs, system);
      if (cs === null) {
        this.worker.opContext.addNote(this.valueSet, 'Didn\'t find CodeSystem "' + this.worker.renderer.displayCoded(system, version) + '"', this.indentCount);
        result = null;
        cause.value = 'not-found';
        let vss = await this.worker.findValueSet(system, '', null);
        if (vss !== null) {
          vss = null;
          let msg = this.worker.i18n.translate('Terminology_TX_System_ValueSet2', this.params.HTTPLanguages, [system]);
          messages.push(msg);
          op.addIssue(new Issue('error', 'invalid', addToPath(path, 'system'), 'Terminology_TX_System_ValueSet2', msg, 'invalid-data'));
          unknownSystems.add(system);
        } else {
          let css = await this.worker.findCodeSystem(system, version, this.params, ['supplement'], op,true, false, false, this.supplements());
          if (css !== null) {
            vss = null;
            let msg = this.worker.i18n.translate('CODESYSTEM_CS_NO_SUPPLEMENT', this.params.HTTPLanguages, [this.canonical(css.system(), css.version())]);
            messages.push(msg);
            op.addIssue(new Issue('error', 'invalid', addToPath(path, 'system'), 'CODESYSTEM_CS_NO_SUPPLEMENT', msg, 'invalid-data'));
            unknownSystems.add(system);
          } else if (version) {
            let vl = await this.worker.listVersions(system);
            let mid, vn;
            if (vl.length == 0) {
              mid = 'UNKNOWN_CODESYSTEM_VERSION_NONE';
              vn = system;
            } else {
              mid = 'UNKNOWN_CODESYSTEM_VERSION';
              vn = system + '|' + version;
            }
            let msg = this.worker.i18n.translate(mid, this.params.HTTPLanguages, [system, version,  this.worker.presentVersionList(vl)]);
            messages.push(msg);
            if (!unknownSystems.has(vn)) {
              op.addIssue(new Issue('error', 'not-found', addToPath(path, 'system'), mid, msg, 'not-found'));
              unknownSystems.add(vn);
            }
          } else {
            let msg = this.worker.i18n.translate('UNKNOWN_CODESYSTEM', this.params.HTTPLanguages, [system]);
            messages.push(msg);
            op.addIssue(new Issue('error', 'not-found', addToPath(path, 'system'), 'UNKNOWN_CODESYSTEM', msg, 'not-found'));
            unknownSystems.add(system);
          }
        }
      } else {
        defLang.value = cs.defLang();
        this.worker.opContext.addNote(this.valueSet, 'Using CodeSystem "' + this.worker.renderer.displayCoded(cs) + '" (content = ' + cs.contentMode() + ')', this.indentCount);
        await this.checkCanonicalStatusCS(path, op, cs, this.valueSet);
        ver.value = cs.version();
        contentMode.value = cs.contentMode();
        let ctxt = await cs.locate(code, await this.batchPrefetched(cs));
        if (ctxt.context === null) {
          unkCodes.push(cs.system() + '|' + cs.version + '#' + code);
          if (cs.contentMode() !== 'complete') {
            result = true;
            cause.value = 'code-invalid';
            this.worker.opContext.addNote(this.valueSet, 'Not found in Incomplete Code System', this.indentCount);
            const [fid, msg] = this.unknownInFragment(code, cs.system(), cs.version());
            // messages.push(msg); disabled 15-1-2026 GG - it's not considered invalid if it's just a warning
            op.addIssue(new Issue('warning', 'code-invalid', addToPath(path, 'code'), fid, msg, 'invalid-code'));
          } else {
            result = false;
            cause.value = 'code-invalid';
            this.worker.opContext.addNote(this.valueSet, 'Unknown code', this.indentCount);
            let msg = this.worker.i18n.translate(Unknown_Code_in_VersionSCT(cs.system, cs.version()), this.params.HTTPLanguages, [code, cs.system(), cs.version(), SCTVersion(cs.system(), cs.version())]);
            messages.push(msg);
            op.addIssue(new Issue('error', 'code-invalid', addToPath(path, 'code'), 'Unknown_Code_in_Version', msg, 'invalid-code'));
          }
        } else {
          if (vcc !== null) {
            vcc.addCoding(cs.system(), cs.version(), await cs.code(ctxt), cs.display(ctxt, this.params.workingLanguages()));
          }
          cause.value = 'null';
          if (!(this.params.abstractOk || !(await cs.isAbstract(ctxt)))) {
            result = false;
            this.worker.opContext.addNote(this.valueSet, 'Abstract code when not allowed', this.indentCount);
            cause.value = 'business-rule';
            let msg = this.worker.i18n.translate('ABSTRACT_CODE_NOT_ALLOWED', this.params.HTTPLanguages, [system, code]);
            messages.push(msg);
            op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'ABSTRACT_CODE_NOT_ALLOWED', msg, 'code-rule'));
          } else if (this.params !== null && this.params.activeOnly && await cs.isInactive(ctxt)) {
            result = false;
            this.worker.opContext.addNote(this.valueSet, 'Inactive code when not allowed', this.indentCount);
            cause.value = 'business-rule';
            let msg = this.worker.i18n.translate('STATUS_CODE_WARNING_CODE', this.params.HTTPLanguages, ['not active', code]);
            messages.push(msg);
            op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'STATUS_CODE_WARNING_CODE', msg, 'code-rule'));
          } else {
            this.worker.opContext.addNote(this.valueSet, 'found OK', this.indentCount);
            result = true;
            const normalised = await cs.code(ctxt.context);
            if (normalised && normalised !== code) {
              messages.push(this.addNormalisationIssue(op, path, code, normalised, cs));
              normalForm.value = normalised;
            }
            await this.noteClassificationCode(cs, ctxt.context, code, normalForm);
            let msg = await cs.incompleteValidationMessage(ctxt.context, this.params.HTTPLanguages);
            if (msg) {
              op.addIssue(new Issue('information', 'informational', addToPath(path, 'code'), null, msg, 'process-note'));
            }
            // in a CodeableConcept a later coding must not clear the inactive status an earlier
            // coding found, or the warning silently disappears when the inactive coding comes first
            if (!inactive.value) {
              inactive.value = await cs.isInactive(ctxt.context);
              inactive.path = path;
              inactive.code = code;
              vstatus.value = await cs.getStatus(ctxt.context);
            }
          }
          if (displays !== null) {
            await this.worker.listDisplaysFromCodeSystem(displays, cs, ctxt.context);
          }
        }
      }
    } else if (DEV_IGNORE_VALUESET) {
      // anyhow, we ignore the value set (at least for now)
      let cs = await this.worker.findCodeSystem(system, version, this.params, ['complete', 'fragment'], op, true, true, false, this.supplements());
      if (cs === null) {
        result = null;
        cause.value = 'not-found';
        this.worker.opContext.addNote(this.valueSet, 'Unknown code system', this.indentCount);
        let vl, mid, vn;
        if (version) {
          vl = this.listVersions(system);
          if (vl.length == 0) {
            mid = 'UNKNOWN_CODESYSTEM_VERSION_NONE';
            vn = system + '|' + version;
          } else {
            mid = 'UNKNOWN_CODESYSTEM_VERSION';
            vn = system + '|' + version;
          }
          let msg = this.worker.i18n.translate(mid, this.params.HTTPLanguages, [system, version,  this.worker.presentVersionList(vl)]);
          messages.push(msg);
          if (!unknownSystems.has(vn)) {
            op.addIssue(new Issue('error', 'not-found', addToPath(path, 'system'), mid, msg, 'not-found'));
            unknownSystems.add(vn);
          }
        } else {
          let msg = this.worker.i18n.translate('UNKNOWN_CODESYSTEM', this.params.HTTPLanguages, [system]);
          messages.push(msg);
          op.addIssue(new Issue('error', 'not-found', addToPath(path, 'system'), 'UNKNOWN_CODESYSTEM', msg, 'not-found'));
          unknownSystems.add(system);
        }
      } else {
        defLang.value = cs.defLang();
        await this.checkCanonicalStatusCS(path, op, cs, this.valueSet);
        ver.value = cs.version();
        contentMode.value = cs.contentMode();
        let ctxt = cs.locate(code);
        if (ctxt.context === null) {
          unkCodes.push(system + '|' + version + '#' + code);
          if (cs.contentMode() !== 'complete') {
            result = true;
            cause.value = 'code-invalid';
            this.worker.opContext.addNote(this.valueSet, 'Not found in Incomplete Code System', this.indentCount);
            const [fid, msg] = this.unknownInFragment(code, system, version);
            // messages.push(msg); it's just a warning
            op.addIssue(new Issue('warning', 'code-invalid', addToPath(path, 'code'), fid, msg, 'invalid-code'));
          } else {
            result = false;
            cause.value = 'code-invalid';
            this.worker.opContext.addNote(this.valueSet, 'Unknown code', this.indentCount);
            let msg = this.worker.i18n.translate(Unknown_Code_in_VersionSCT(system, version), this.params.HTTPLanguages, [code, system, version, SCTVersion(system, version)]);
            messages.push(msg);
            op.addIssue(new Issue('warning', 'code-invalid', addToPath(path, 'code'), 'Unknown_Code_in_Version', msg, 'invalid-code'));
          }
        } else {
          ctxt = ctxt.context;
          cause.value = 'null';
          if (!(this.params.abstractOk || !(await cs.isAbstract(ctxt)))) {
            result = false;
            this.worker.opContext.addNote(this.valueSet, 'Abstract code when not allowed', this.indentCount);
            cause.value = 'business-rule';
            let msg = this.worker.i18n.translate('STATUS_CODE_WARNING_CODE', this.params.HTTPLanguages, ['not active', code]);
            messages.push(msg);
            op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'STATUS_CODE_WARNING_CODE', msg, 'code-rule'));
          } else if (this.params !== null && this.params.activeOnly && await cs.isInactive(ctxt)) {
            result = false;
            this.worker.opContext.addNote(this.valueSet, 'Inactive code when not allowed', this.indentCount);
            cause.value = 'business-rule';
            let msg = this.worker.i18n.translate('STATUS_CODE_WARNING_CODE', this.params.HTTPLanguages, ['not active', code]);
            messages.push(msg);
            op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'STATUS_CODE_WARNING_CODE', msg, 'code-rule'));
          } else {
            this.worker.opContext.addNote(this.valueSet, 'found', this.indentCount);
            result = true;
          }
          await this.worker.listDisplaysFromCodeSystem(displays, cs, ctxt);
        }
      }
    } else {
      if (!system && this.params.inferSystem) {
        let systems = new Set();
        system = await this.determineSystem(this.worker.opContext, code, systems, op);
        if (!system) {
          let msg;
          if (systems.size > 1) {
            msg = this.worker.i18n.translate('Unable_to_resolve_system__value_set_has_multiple_matches', this.params.HTTPLanguages, [code, this.valueSet.vurl, Array.from(systems).join(',')]);
            messages.push(msg);
            op.addIssue(new Issue('error', 'not-found', 'code', 'Unable_to_resolve_system__value_set_has_multiple_matches', msg, 'cannot-infer'));
          } else {
            msg = this.worker.i18n.translate('UNABLE_TO_INFER_CODESYSTEM', this.params.HTTPLanguages, [code, this.valueSet.vurl]);
            messages.push(msg);
            op.addIssue(new Issue('error', 'not-found', 'code', 'UNABLE_TO_INFER_CODESYSTEM', msg, 'cannot-infer'));
          }
          return false;
        } else {
          impliedSystem.value = system;
          this.worker.opContext.addNote(this.valueSet, 'Inferred CodeSystem = "' + system + '"', this.indentCount);
        }
      }

      const unused = this.unusedSupplementsIssue();
      if (unused) {
        throw unused;
      }

      if (Extensions.checkNoModifiers(this.valueSet.jsonObj.compose, 'ValueSetChecker.prepare', 'ValueSet.compose', this.valueSet.vurl)) {
        result = false;
        const rawIncludes = this.valueSet.jsonObj.compose.include || [];
        let determinedVersion = undefined;
        if (!version && rawIncludes.length > 1) {
          // if we don't have a fixed version, and we have more than one possible version, we have to pick the version
          // now, by looking to see which version we can find the value in, starting from the most revent.
          let includes = rawIncludes.filter(inc => inc.system == system);
          let vset = new Set(includes.map(inc => inc.version).filter(Boolean));
          if (vset.size > 1) {
            determinedVersion = await this.pickApplicableVersion(vset, system, code, display);
          }
        }
        // why the code wasn't in each include (a message from the code system - an error from
        // another server, say). Only worth reporting if the code turns out not to be in the value
        // set at all: if another include has it, they're beside the point
        const reasons = [];
        // the versions (or none) of the code system asked about, named by includes, that this server doesn't have
        const unknownIncludes = [];
        // the same, for includes that list codes, none of them the code asked about: the code isn't in them
        const notListedIncludes = [];
        const includes = rawIncludes.length > 1
          ? [...rawIncludes].sort((a, b) => {
            if (a.system === b.system && a.version && b.version) {
              return -VersionUtilities.compareVersionsGeneral(a.version, b.version);
            }
            return 0;
          })
          : rawIncludes;
        const singleDirectInclude = includes.length === 1 && !(includes[0].valueSet && includes[0].valueSet.length);
        const reuseDisplays = !!(displays && singleDirectInclude
          && displays.designations.length === 0
          && !displays.source && !displays.baseLang
          && !displays.userDefined && !displays.extensionCodeDisplay);
        for (let cc of includes) {
          this.worker.deadCheck('check#2');
          let incResult = false;
          const includeDisplays = displays
            ? (reuseDisplays ? displays : new Designations(this.worker.i18n.languageDefinitions))
            : null;
          if (!cc.system) {
            incResult = true;
          } else if ((cc.system === system || system === '%%null%%') && (!determinedVersion || cc.version == determinedVersion) && this.useThisVersion(cc, version)) {
            let v = await this.determineVersion(path, cc.system, cc.version, version, op, unknownSystems, messages);
            let cs = await this.worker.findCodeSystem(system, v, this.params, ["complete", "fragment"], op,true, true, false, this.supplements());
            if (cs === null) {
              this.worker.opContext.addNote(this.valueSet, () => 'CodeSystem not found: ' + this.worker.renderer.displayCoded(cc.system, v), this.indentCount);
              // whether the code is in this include can't be said, but another include may have it:
              // the includes are a union, so go on to the rest (as core's inComponent does), and
              // only say the code system is unknown if none of them has the code (below), so the
              // answer doesn't depend on the order of the includes
              // ...unless the include only lists codes, and the code isn't one of them: then it isn't
              // in this include, whatever the code system would say. The code system is still
              // reported as unknown, but it's not why the code isn't in the value set. A code that
              // differs from a listed one only by case might be that code: only the code system
              // says whether its codes are case sensitive
              const listed = this.listedWithoutCodeSystem(cc, code);
              if (listed === false) {
                notListedIncludes.push(v);
              } else if (!this.params.membershipOnly) {
                unknownIncludes.push(typeof listed === 'string' ? { version: v, listedAs: listed } : { version: v });
                result = null;
              }
              continue;
            }
            defLang.value = new Language(cs.defLang());
            this.worker.opContext.addNote(this.valueSet, () => 'CodeSystem found: ' + this.worker.renderer.displayCoded(cs) + ' for ' + this.worker.renderer.displayCoded(cc.system, v), this.indentCount);
            await this.checkCanonicalStatusCS(path, op, cs, this.valueSet);
            this.worker.checkSupplements(cs, cc, this.supplements(), this.usedSupplements);
            contentMode.value = cs.contentMode();

            let msg = '';
            if ((system === '%%null%%' || cs.system() === system) && await this.checkConceptSet(path, 'in', cs, cc, code, includeDisplays, this.valueSet, msg, inactive, normalForm, vstatus, op, vcc, reasons)) {
              ver.value = cs.version();
              incResult = true;
            } else {
              incResult = false;
            }
            if (msg) {
              messages.push(msg);
            }
          } else {
            this.worker.opContext.addNote(this.valueSet, () => 'Include for ' + this.worker.renderer.displayCoded(cc.system, cc.version) + ' not considered for "' + this.worker.renderer.displayCoded(system, version) + '"', this.indentCount);
            incResult = false;
          }
          for (let u of cc.valueSet || []) {
            this.worker.deadCheck('check#3');
            let s = this.worker.pinValueSet(u);
            this.worker.opContext.addNote(this.valueSet, () => 'Check included value set ' + s, this.indentCount);
            let checker = this.others.get(s);
            if (checker === null || checker === undefined) {
              throw new Issue('error', 'unknown', null, null, 'No Match for ' + s + ' in ' + Array.from(this.others.keys()).join(','));
            }
            this.checkCanonicalStatus(path, op, checker.valueSet, this.valueSet);
            if (incResult === true) {
              const vsDisplays = displays ? new Designations(this.worker.i18n.languageDefinitions) : null;
              incResult = await checker.check(path, system, version, code, vsDisplays, unknownSystems, ver, inactive, normalForm, vstatus, cause, op, null, params, contentMode, impliedSystem, unkCodes, messages, defLang);
              if (incResult === true && includeDisplays && vsDisplays) {
                includeDisplays.merge(vsDisplays);
              }
            }
          }
          if (incResult === true) {
            result = true;
            if (displays && includeDisplays && includeDisplays !== displays) {
              displays.merge(includeDisplays);
            }
            break;
          } else {
            // If we collected directly into the caller's empty Designations and the include
            // did not match (e.g. code found in CS but rejected as abstract/inactive), clear
            // it so nothing leaks to callers that wasn't there before.
            if (reuseDisplays) {
              displays.clear();
            }
            if (incResult === null) {
              result = null;
            }
          }
        }
        if (result === true) {
          for (let cc of this.valueSet.jsonObj.compose.exclude || []) {
            this.worker.deadCheck('check#4');
            const excludeDisplays = new Designations(this.worker.i18n.languageDefinitions);
            let excluded;
            if (!cc.system) {
              excluded = true;
            } else {
              let cs = await this.worker.findCodeSystem(cc.system, cc.version, this.params, ['complete', 'fragment'], op,true, true, false, this.supplements());
              if (cs === null) {
                // the exclude can't be checked, so whether the code is in the value set can't be
                // said: a problem with the request (the value set names a code system or version
                // this server doesn't have), not with the server
                throw await this.unknownExcludeSystem(cc);
              }
              await this.checkCanonicalStatusCS(path, op, cs, this.valueSet);
              this.worker.checkSupplements(cs, cc, this.supplements(), this.usedSupplements);
              contentMode.value = cs.contentMode();
              let msg = '';
              excluded = (system === '%%null%%' || cs.system() === system) && this.excludeAppliesToVersion(cc, cs, ver.value)
                && await this.checkConceptSet(path, 'not in', cs, cc, code, excludeDisplays, this.valueSet, msg, inactive, normalForm, vstatus, op, vcc);
              if (msg) {
                messages.push(msg);
              }
            }
            for (let u of cc.valueSet || []) {
              this.worker.deadCheck('check#5');
              let s = this.worker.pinValueSet(u);
              let checker = this.others.get(s);
              if (checker === null) {
                throw new Issue('error', 'unknown', null, null, 'No Match for ' + cc.system + '|' + cc.version + ' in ' + Array.from(this.others.keys()).join(','));
              }
              this.checkCanonicalStatus(path, op, checker.valueSet, this.valueSet);
              excluded = excluded && (await checker.check(path, system, version, code, excludeDisplays, unknownSystems, ver, inactive, normalForm, vstatus, cause, op, null, params, contentMode, impliedSystem, unkCodes, messages, defLang) === true);
            }
            if (excluded) {
              return false;
            }
          }
        }
        if (result !== true) {
          for (const u of unknownIncludes) {
            await this.reportUnknownIncludeSystem(path, system, u.version, op, unknownSystems, messages, code, u.listedAs);
          }
          for (const v of notListedIncludes) {
            await this.reportUnknownIncludeSystem(path, system, v, op, unknownSystems, messages);
          }
          for (const r of reasons) {
            if (!messages.includes(r)) {
              messages.push(r);
            }
          }
        }
      } else if (Extensions.checkNoModifiers(this.valueSet.jsonObj.expansion, 'ValueSetChecker.prepare', 'ValueSet.expansion', this.valueSet.vurl)) {
        let ccc = this.valueSet.findContains(system, version, code);
        if (ccc === null) {
          result = false;
        } else {
          let v;
          if (!ccc.version && !version) {
            v = '';
          } else if (!ccc.version) {
            v = version;
          } else if (!version || version === ccc.version) {
            v = ccc.version;
          } else if (cs !== null && cs.versionIsMoreDetailed(ccc.version, version)) {
            v = version;
          } else {
            let msg = 'The code system "' + ccc.system + '" version "' + ccc.version + '" in the ValueSet expansion is different to the one in the value ("' + version + '")';
            messages.push(msg);
            op.addIssue(new Issue('error', 'not-found', addToPath(path, 'version'), null, msg, 'vs-invalid'));
            return false;
          }
          let cs = await this.worker.findCodeSystem(system, v, this.params, ['complete', 'fragment'], op, true, true, false, this.supplements());
          if (cs === null) {
            if (!this.params.membershipOnly) {
              let bAdd = true;
              let msg, mid, vn;
              if (!v) {
                mid = 'UNKNOWN_CODESYSTEM';
                msg = this.worker.i18n.translate('UNKNOWN_CODESYSTEM', this.params.HTTPLanguages, [system]);
                unknownSystems.add(system);
              } else {
                bAdd = !unknownSystems.has(system + '|' + version);
                if (bAdd) {
                  let vl = await this.worker.listVersions(system);
                  if (vl.length == 0) {
                    mid = 'UNKNOWN_CODESYSTEM_VERSION_NONE';
                    vn = system;
                  } else {
                    mid = 'UNKNOWN_CODESYSTEM_VERSION';
                    vn = system + '|' + v;
                  }
                  msg = this.worker.i18n.translate(mid, this.params.HTTPLanguages, [system, v,  this.worker.presentVersionList(vl)]);
                  unknownSystems.add(vn);
                }
              }
              messages.push(msg);
              if (bAdd) {
                op.addIssue(new Issue('error', 'not-found', addToPath(path, 'system'), mid, msg, 'not-found'));
              }
              return null;
            } else {
              return false;
            }
          }
          defLang.value = cs.defLang();
          await this.checkCanonicalStatusCS(path, op, cs, this.valueSet);
          ver.value = cs.version();
          contentMode.value = cs.contentMode();
          let msg = '';
          if ((system === '%%null%%' || cs.system() === system) && await this.checkExpansion(path, cs, ccc, code, displays, this.valueSet, msg, inactive, vstatus, op)) {
            result = true;
            // activeOnly: an inactive code isn't in the value set as expanded with activeOnly
            if (this.params.activeOnly && (ccc.inactive || inactive.value)) {
              result = false;
              const loc = await cs.locate(code);
              await this.#excludedByActiveOnly(cs, loc ? loc.context : null, code, path, 'in', op, messages, inactive, vstatus);
            }
          } else {
            result = false;
          }
          if (msg) {
            messages.push(msg);
          }
        }
      } else {
        this.worker.opContext.addNote(this.valueSet, 'ValueSet has neither compose nor expansion - cannot determine membership', this.indentCount);
        result = false;
      }
    }

    return result;
  }

  valueSetDependsOnCodeSystem(url, version) {
    for (let inc of this.valueSet.include) {
      this.worker.deadCheck('valueSetDependsOnCodeSystem');
      if (inc.system === url && (!version || version === inc.version || !inc.version)) {
        return true;
      }
    }
    return false;
  }

  async checkSupplementsExist(vs) {
    for (let inc of (vs.jsonObj.compose && vs.jsonObj.compose.include) || []) {
      if (inc.system) {
        let cs = await this.worker.findCodeSystem(inc.system, inc.version, this.params, ['complete', 'fragment'], null,true, false, false, this.supplements());
        if (cs !== null) {
          await this.worker.checkSupplements(cs, null, this.supplements(), this.usedSupplements);
        }
      }
    }
  }

  async checkCodeableConcept(issuePath, code, mode) {
    this.worker.opContext.clearContexts();
    // the codings as they were given: validating them fills in versions (for the codeableConcept
    // that is returned), and what the ConceptMaps (and lazy diagnostic notes) say is about the
    // codings as given
    const codingsAsGiven = (code.coding || []).map(c => Object.assign({}, c));
    const displayInput = () => this.worker.renderer.displayCoded(code && code.coding ? { ...code, coding: codingsAsGiven } : code);
    if (this.params.inferSystem) {
      this.worker.opContext.addNote(this.valueSet, () => 'Validate "' + displayInput() + '" and infer system', this.indentCount);
    } else {
      this.worker.opContext.addNote(this.valueSet, () => 'Validate "' + displayInput() + '"', this.indentCount);
    }

    let inactive = { value: false };
    let cause = { value: "null" };
    if (this.valueSet === null) {
      throw new Issue('error', 'invalid', null, null, 'Error: cannot validate a CodeableConcept without a nominated valueset');
    }
    let pdisp;
    let psys;
    let pcode;
    let ppath; // the path of the coding that is returned
    let pver;

    let vstatus = {value: ''};
    let normalForm = {value: ''};
    let mt = [];
    let ts = [];
    let tsys = '';
    let tcode = '';
    let tver = '';
    let vcc = {}; // todo: VCC is an appendage, and useless. remove it
    if (code.text) {
      vcc.text = code.text;
    }
    let unknownSystems = new Set();
    let result = new Parameters();

    const msg = (s, clear = false) => {
      if (!s) {
        return;
      }
      if (clear) {
        mt = [];
      }
      if (!mt.includes(s)) {
        mt.push(s);
      }
    };

    let op = new OperationOutcome();
    this.checkCanonicalStatus(issuePath, op, this.valueSet.jsonObj, this.valueSet.jsonObj);
    let list = new Designations(this.worker.languages);
    let ok = false;
    let noCode = false;
    let matchedCodings = new Set();
    let codelist = '';
    mt = [];
    let i = 0;
    let impliedSystem = { value: '' };
    for (let c of code.coding || []) {
      let vsImpliedVersion = this.findVSVersionForSystem(c.system);
      const csd = await this.worker.findCodeSystem(c.system, vsImpliedVersion, this.params, ['complete', 'fragment'], false, true, false, false, this.supplements());
      this.worker.seeSourceProvider(csd, c.system);
      // a turn for the event loop now and then, so a client that has gone is seen
      const _y = this.worker.maybeYield('check-b#1');
      if (_y) await _y;
      let path;
      if (issuePath === 'CodeableConcept') {
        path = addToPath(issuePath, 'coding[' + i + ']');
      } else {
        path = issuePath;
      }
      if (!c.code) {
        // No code at all, so there is nothing to look up and the value set check below has
        // nothing to report either (see noCode). A coding with neither a system nor a code gets
        // ONE message about the pair of them rather than one about each: there is nothing there
        // to validate, and saying so twice does not make it clearer
        if (!c.system && !this.params.inferSystem) {
          let m = this.worker.i18n.translate('Coding_has_no_system_or_code__cannot_validate', this.params.HTTPLanguages, []);
          msg(m);
          op.addIssue(new Issue('warning', 'invalid', path, 'Coding_has_no_system_or_code__cannot_validate', m, 'invalid-data'));
        } else if (c.system) {
          // as core's ValueSetValidator.noCodeProvided: the code system as it was found (or as
          // the coding names it, when it wasn't), with its version if there is one
          const ncSystem = csd ? csd.system() : c.system;
          const ncVersion = csd ? csd.version() : c.version;
          const mid = ncVersion ? 'NO_CODE_PROVIDED_VERSION' : 'NO_CODE_PROVIDED';
          let m = this.worker.i18n.translate(mid, this.params.HTTPLanguages, [ncSystem, ncVersion]);
          msg(m);
          op.addIssue(new Issue('warning', 'invalid', path, mid, m, 'invalid-data'));
        } else {
          let m = this.worker.i18n.translate('Coding_has_no_code__cannot_validate', this.params.HTTPLanguages, []);
          msg(m);
          op.addIssue(new Issue('warning', 'invalid', path, 'Coding_has_no_code__cannot_validate', m, 'invalid-data'));
        }
        noCode = true;
        break;
      }
      // versionNeeded = true means a version must be specified whenever the code system is
      // referenced. That's a check on the coding itself: a version pinned by the value set or by
      // the parameters is specific to that context, and doesn't travel with the coding, so it
      // makes no difference here
      if (csd && !c.version && csd.versionNeeded()) {
        let m = this.worker.i18n.translate('CODESYSTEM_VERSION_NEEDED', this.params.HTTPLanguages, [csd.system()]);
        msg(m);
        op.addIssue(new Issue('warning', 'business-rule', addToPath(path, 'version'), 'CODESYSTEM_VERSION_NEEDED', m, 'invalid-data'));
      }
      list.clear();
      let ver = { value: '' };
      let contentMode = { value: null };
      let defLang = { value: null };
      let v = await this.check(path, c.system, c.version, c.code, list, unknownSystems, ver, inactive, normalForm, vstatus, cause, op, vcc, result, contentMode, impliedSystem, ts, mt, defLang, c.display);
      if (v === false) {
        cause.value = 'code-invalid';
      }
      if (v === true) {
        matchedCodings.add(i);
        // only codes that are valid: anything else is never in an expansion to count
        if (this.worker.opContext.usageTracker) {
          this.worker.opContext.usageTracker.seeConcept(c.system, c.code);
        }
      }
      let ws;
      if (impliedSystem.value) {
        ws = impliedSystem.value;
      } else {
        ws = c.system;
      }
      if (!tcode || v == true) {
        tsys = c.system;
        tcode = c.code;
        tver = c.version;
      }
      if (!tver && ver.value) {
        tver = ver.value;
      }
      let cc;
      if (!ws) {
        ws = "";
      }
      if (!c.version) {
        cc = ws + '#' + c.code;
      } else {
        cc = ws + '|' + c.version + '#' + c.code;
      }
      if (c.display) {
        cc = cc + ' (\'' + c.display + '\')';
      }
      codelist = !codelist ? '\'' + cc + '\'' : codelist + ', \'' + cc + '\'';

      if (v === false && !this.valueSet.jsonObj.internallyDefined && mode === 'codeableConcept') {
        let m = this.worker.i18n.translate('None_of_the_provided_codes_are_in_the_value_set_one', this.params.HTTPLanguages, ['', this.valueSet.vurlOrMsg, '\'' + cc + '\'']);
        let p = issuePath + '.coding[' + i + '].code';
        op.addIssue(new Issue('information', 'code-invalid', p, 'None_of_the_provided_codes_are_in_the_value_set_one', m, 'this-code-not-in-vs'));
        if (cause.value === 'null') {
          cause.value = 'unknown';
        }
      }

      if (ok !== true && v !== false) {
        ok = v;
      }
      if (v === true) {
        if ((cause.value === 'not-found' && contentMode.value !== 'complete') || contentMode.value === 'example') {
          let m = 'The system ' + c.system + ' was found but did not contain enough information to properly validate the code "' + c.code + '" ("' + c.display + '") (mode = ' + contentMode.value + ')';
          msg(m);
          op.addIssue(new Issue('warning', 'not-found', path, null, m, 'vs-invalid'));
        } else if (c.display && list.designations.length > 0) {
          await this.checkDisplays(list, defLang, c, msg, op, path);
        } else if (c.display && contentMode.value === 'complete') {
          // a code with no display or designation at all: the display given is none of its
          // displays, so it is as wrong as any other wrong display
          const m = this.worker.i18n.translate('NO_KNOWN_DISPLAY_NONE', this.params.HTTPLanguages, [c.display, c.system, c.code]);
          msg(m);
          op.addIssue(new Issue(this.displaySeverity(list.source, this.dispWarning()), 'invalid', addToPath(path, 'display'), 'NO_KNOWN_DISPLAY_NONE', m, 'invalid-display'));
        }
        await this.checkCodingExtensions(csd, c, path, op, msg);
        await this.checkCodeIssues(csd, c, path, op, msg);
        // Report the FIRST matching coding, not the last: when a CodeableConcept
        // has several valid codings, the code/system/version/display echoed back
        // are those of the earliest coding that validated. Only capture once
        // (pcode is undefined until the first match).
        if (pcode === undefined) {
          psys = c.system;
          pcode = c.code;
          ppath = path;
          if (ver.value) {
            pver = ver.value;
          }
          // this coding's display, and no other: one from a coding before it that isn't in the
          // value set doesn't go with this code
          pdisp = list.preferredDisplay(this.params.workingLanguages()) || list.preferredDisplay(null);
        }
      } else if (!this.params.membershipOnly && ws) {
        if (!isAbsoluteUrl(ws)) {
          let m = this.worker.i18n.translate('Terminology_TX_System_Relative', this.params.HTTPLanguages, []);
          let p;
          if (mode === 'coding') {
            p = issuePath + '.system';
          } else if (mode === 'codeableConcept') {
            p = issuePath + '.coding[' + i + '].system';
          } else {
            p = issuePath;
          }
          mt.push(m);
          op.addIssue(new Issue('error', 'invalid', p, 'Terminology_TX_System_Relative', m, 'invalid-data'));
        }
        // the code isn't in the value set, but it's still looked up in the code system to report on
        // it - and that has to be the version the value set selects when the coding doesn't say,
        // not the server default (tx-ecosystem sct validate-code-pc-none)
        let lookupVersion = c.version || vsImpliedVersion;
        let prov = await this.worker.findCodeSystem(ws, lookupVersion, this.params, ['complete', 'fragment'],  op,true, true, false, this.supplements());
        if (prov === null) {
          let vss = await this.worker.findValueSet(ws, '', null);
          if (vss !== null) {
            vss = null;
            let m = this.worker.i18n.translate('Terminology_TX_System_ValueSet2', this.params.HTTPLanguages, [ws]);
            msg(m);
            op.addIssue(new Issue('error', 'invalid', addToPath(path, 'system'), 'Terminology_TX_System_ValueSet2', m, 'invalid-data'));
            cause.value = 'invalid';
          } else {
            let provS = await this.worker.findCodeSystem(ws, lookupVersion, this.params, ['supplement'], op,true, true, false, this.supplements());
            if (provS !== null) {
              vss = null;
              let m = this.worker.i18n.translate('CODESYSTEM_CS_NO_SUPPLEMENT', this.params.HTTPLanguages, [provS.vurl()]);
              msg(m);
              op.addIssue(new Issue('error', 'invalid', addToPath(path, 'system'), 'CODESYSTEM_CS_NO_SUPPLEMENT', m, 'invalid-data'));
              cause.value = 'invalid';
            } else {
              // only whether the system is known at all: no version was chosen here, so there's
              // nothing for check-system-version to check
              let prov2 = await this.worker.findCodeSystem(ws, '', this.params, ['complete', 'fragment'], op,true, false, false, this.supplements());
              let bAdd = true;
              let m, mid, vn;
              if (prov2 === null && !lookupVersion) {
                mid = 'UNKNOWN_CODESYSTEM';
                m = this.worker.i18n.translate('UNKNOWN_CODESYSTEM', this.params.HTTPLanguages, [ws]);
                bAdd = !unknownSystems.has(ws);
                if (bAdd) {
                  unknownSystems.add(ws);
                }
              } else {
                let vl = await this.worker.listVersions(c.system);
                if (vl.length == 0) {
                  mid = 'UNKNOWN_CODESYSTEM_VERSION_NONE';
                  vn = ws;
                } else {
                  mid = 'UNKNOWN_CODESYSTEM_VERSION';
                  vn = ws + '|' + lookupVersion;
                }
                m = this.worker.i18n.translate(mid, this.params.HTTPLanguages, [ws, lookupVersion,  this.worker.presentVersionList(vl)]);
                bAdd = !unknownSystems.has(vn);
                if (bAdd) {
                  unknownSystems.add(vn);
                }
              }
              if (bAdd) {
                op.addIssue(new Issue('error', 'not-found', addToPath(path, 'system'), mid, m, 'not-found'));
              }
              // (not when check has already said more about it: that the value set lists the code
              // in another case - see reportUnknownIncludeSystem)
              if (bAdd || !this.saidUnknownCase(op, addToPath(path, 'system'))) {
                msg(m);
              }
              cause.value = 'not-found';
            }
          }
        } else {
          const statusSource = this.valueSet.jsonObj.internallyDefined
            ? this.worker.makeVsForCS(prov)
            : this.valueSet;
          await this.checkCanonicalStatusCS(path, op, prov, statusSource);
          let ctxt = await prov.locate(c.code, await this.batchPrefetched(prov));
          if (!ctxt.context) {
            // message can never be populated in pascal?
            // if (ctxt.message) {
            //   let p;
            //   if (mode !== 'code') {
            //     p = path + '.code';
            //   }
            //   op.addIssue(new Issue('information', cause.value, p, null, ctxt.message, 'invalid-code'));
            //   message = '';
            // }
            if (vcc.coding) {
              vcc.coding = vcc.coding.filter(ccc => ccc.system === prov.system() && (!prov.version() || ccc.version == prov.version()) && ccc.code === c.code);
            }
            let vs = ws + '|' + prov.version() + '#' + c.code;
            if (!ts.includes(vs)) {
              ts.push(vs);
              let m;
              if (prov.contentMode() === 'complete') {
                m = this.worker.i18n.translate(Unknown_Code_in_VersionSCT(ws, prov.version()), this.params.HTTPLanguages, [c.code, ws, prov.version(), SCTVersion(ws, prov.version())]);
                cause.value = 'code-invalid';
                msg(m);
                op.addIssue(new Issue('error', 'code-invalid', addToPath(path, 'code'), 'Unknown_Code_in_Version', m, 'invalid-code'), true);
              } else {
                let fid;
                [fid, m] = this.unknownInFragment(c.code, ws, prov.version());
                cause.value = 'code-invalid';
                // msg(m); - it's just a warning
                op.addIssue(new Issue('warning', 'code-invalid', addToPath(path, 'code'), fid, m, 'invalid-code'), true);
              }
            }
          } else {
            if (!c.version && mode == 'codeableConcept' && prov.version()) {
              c.version = prov.version();
            }
            list.clear();
            await this.worker.listDisplaysFromCodeSystem(list, prov, ctxt.context);
            // the code resolved in the code system, so its status is known whether or not it
            // turns out to be in the value set. check() only picks the status up on the paths
            // where the code was found in the value set, so pick it up here for the rest
            if (!this.params.membershipOnly && !inactive.value && await prov.isInactive(ctxt.context)) {
              inactive.value = true;
              inactive.path = path;
              inactive.code = c.code;
              const st = await prov.getStatus(ctxt.context);
              if (st) {
                vstatus.value = st;
              }
            } else if (!this.params.membershipOnly && !inactive.value && !vstatus.value) {
              // a deprecated code is reported as deprecated whether or not it is in the value set,
              // as an inactive one is
              const st = await prov.getStatus(ctxt.context);
              if (st && st.toLowerCase() === 'deprecated') {
                vstatus.value = st;
              }
            }
            // this coding isn't in the value set: its display is only reported if no coding is
            // (the display goes with the code that's reported - the first coding that's in the
            // value set - and a coding after that one mustn't replace it)
            if (pcode === undefined) {
              let pd = list.preferredDisplay(this.params.workingLanguages());
              if (pd) {
                pdisp = pd;
              }
              if (!pdisp) {
                pdisp = list.preferredDisplay(null);
              }
            }
            let severity = list.extensionCodeDisplay === 'referenced' ? 'warning' : this.dispWarning();
            if (c.display && list.designations.length > 0 && !list.hasDisplay(this.params.workingLanguages(), defLang.value, c.display, false, DisplayCheckingStyle.CASE_INSENSITIVE).found) {
              let baseMsg;
              if (list.hasDisplay(this.params.workingLanguages(), defLang.value, c.display, false, DisplayCheckingStyle.CASE_INSENSITIVE).difference === DisplayDifference.Normalized) {
                baseMsg = 'Display_Name_WS_for__should_be_one_of__instead_of';
              } else {
                baseMsg = 'Display_Name_for__should_be_one_of__instead_of';
              }

              let dc = list.displayCount(this.params.workingLanguages(), null, true);
              let m;
              if (dc === 0 && list.displayCount(this.params.workingLanguages(), null, false) > 0) {
                // no display, but other designations (a synonym, say): a display that is none of
                // them is as wrong as any other wrong display
                baseMsg = 'NO_KNOWN_DISPLAY';
                m = this.noKnownDisplayMessage(list, defLang, prov.system(), c);
              } else if (dc === 0) {
                severity = 'warning';
                baseMsg = 'NO_VALID_DISPLAY_AT_ALL';
                m = this.worker.i18n.translate('NO_VALID_DISPLAY_AT_ALL', this.params.HTTPLanguages,
                  [c.display, prov.system(), c.code, this.params.langSummary()]);
              } else {
                // the count in the message is the number of choices the message lists
                const shown = list.presentCount(this.params.workingLanguages(), defLang.value, true);
                m = this.worker.i18n.translate(baseMsg + (shown === 1 ? '_one' : '_other'), this.params.HTTPLanguages,
                  [shown === 1 ? '' : shown.toString(), prov.system(), c.code, list.present(this.params.workingLanguages(), defLang.value, true), c.display, this.params.langSummary()]);
              }
              msg(m);
              op.addIssue(new Issue(this.displaySeverity(prov, severity), 'invalid', addToPath(path, 'display'), baseMsg, m, 'invalid-display'));
            }
            if (prov.version() && mode != 'codeableConcept') {
              result.addParamStr('version', prov.version());
            }
          }
        }
      }
      i++;
    }

    // A required binding on a CodeableConcept is satisfied when ANY coding is in the value set, so
    // a coding whose code system could not be resolved must not veto a membership that another
    // coding has confirmed. It is still reported, but as a warning, and with a message that does
    // not read as though nothing could be validated (hapifhir/org.hl7.fhir.core#2272).
    if (issuePath === 'CodeableConcept' && matchedCodings.size > 0) {
      const notChecked = ['UNKNOWN_CODESYSTEM', 'UNKNOWN_CODESYSTEM_VERSION', 'UNKNOWN_CODESYSTEM_VERSION_NONE'];
      let j = 0;
      for (let c of code.coding || []) {
        if (!matchedCodings.has(j)) {
          let sysPath = issuePath + '.coding[' + j + '].system';
          for (let iss of op.jsonObj.issue || []) {
            let mid = (iss.extension || []).find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id');
            if (iss.severity === 'error' && mid && notChecked.includes(mid.valueString) && (iss.expression || []).includes(sysPath)) {
              iss.severity = 'warning';
              // CodeSystem $validate-code (the internal value set): the message stays "could not be
              // found" - the other one says another coding is in the value set, and there isn't one
              if (!this.valueSet.jsonObj.internallyDefined) {
                let was = iss.details.text;
                let now = this.worker.i18n.translate('UNKNOWN_CODESYSTEM_CODING_NOT_CHECKED', this.params.HTTPLanguages,
                  [c.version ? c.system + '|' + c.version : c.system]);
                iss.details.text = now;
                mid.valueString = 'UNKNOWN_CODESYSTEM_CODING_NOT_CHECKED';
                // the summary message is built from mt, so it has to say the same thing
                mt = mt.filter(t => t !== was);
                msg(now);
              }
            }
          }
        }
        j++;
      }
    }

    // for an internally defined value set (CodeSystem validation), the code-system-level
    // message is preferred - but if nothing produced an error, this is the only
    // explanation there will be, so it can't be suppressed
    // "none of the provided codes are in the value set" is only meaningful if a code was provided:
    // for a Coding with no code, the issue above has already said the only thing there is to say.
    // A CodeableConcept still gets its own summary error, since the concept as a whole did not
    // validate - but not when the value set is the internal one built for a CodeSystem
    // $validate-code, where it would name a value set the caller never mentioned
    let noCodeSummary = noCode && (mode !== 'codeableConcept' || this.valueSet.jsonObj.internallyDefined);
    if (ok === false && !noCodeSummary && (!this.valueSet.jsonObj.internallyDefined || !op.hasErrors())) {
      let mid, m, p;
      if (mode === 'codeableConcept') {
        mid = 'TX_GENERAL_CC_ERROR_MESSAGE';
        m = this.worker.i18n.translate('TX_GENERAL_CC_ERROR_MESSAGE', this.params.HTTPLanguages, [this.valueSet.vurlOrMsg]);
      } else {
        mid = 'None_of_the_provided_codes_are_in_the_value_set_one';
        m = this.worker.i18n.translate('None_of_the_provided_codes_are_in_the_value_set_one', this.params.HTTPLanguages, ['', this.valueSet.vurlOrMsg, codelist]);
      }

      if (mode === 'codeableConcept') {
        p = '';
      } else if (!issuePath) {
        p = 'code';
      } else if (issuePath !== 'CodeableConcept') {
        p = issuePath + '.code';
      } else if (code.codingCount === 1) {
        p = issuePath + '.coding[0].code';
      } else {
        p = issuePath;
      }

      if (op.addIssue(new Issue('error', 'code-invalid', p, mid, m, 'not-in-vs'))) {
        msg(m);
      }
      if (cause.value === 'null') {
        cause.value = 'unknown';
      }
    }

    // the code failed: if the value set is invalid in a way that bears on this code (it lists the
    // code, or filters on a code, that its code system doesn't have), say so too - that may be
    // why. (The reasons are worded for validation, not expansion: nothing is being expanded)
    if (ok === false && !this.valueSet.jsonObj.internallyDefined) {
      for (const reason of await this.invalidContentMessages(code.coding)) {
        const m = this.worker.i18n.translate('VALUESET_INVALID_FOR_VALIDATION', this.params.HTTPLanguages, [this.valueSet.vurlOrMsg, reason]);
        if (op.addIssue(new Issue('error', 'invalid', null, 'VALUESET_INVALID_FOR_VALIDATION', m, 'vs-invalid'))) {
          msg(m);
        }
      }
    }

    // the answer, which is not the same as ok: a coding can be in the value set and still carry an
    // error of its own (an unknown version, say), and then the CodeableConcept is not valid
    let valid = ok === true && !op.hasErrors();
    // a code system that wasn't found because the server in the ecosystem that has it couldn't be
    // asked: the response says so, next to the issue saying it wasn't found. An error when the
    // validation failed (it's part of why), a warning when it didn't
    for (const iss of this.worker.ecosystemIssues([...unknownSystems], valid ? 'warning' : 'error')) {
      op.addIssue(iss);
      if (!valid) {
        msg(iss.message);
      }
    }
    result.addParamBool('result', valid);
    if (psys) {
      result.addParamUri('system', psys);
    } else if (ok === true && impliedSystem.value) {
      result.addParamUri('system', impliedSystem.value);
    } else if (tsys && mode !== 'codeableConcept') {
      result.addParamUri('system', tsys);
    }

    for (let us of unknownSystems) {
      if (ok === false) {
        result.addParamCanonical('x-unknown-system', us);
      } else if (!valid) {
        result.addParamCanonical('x-caused-by-unknown-system', us);
      }
      // if the CodeableConcept is valid, the unknown system caused nothing: neither parameter applies
    }
    if (normalForm.value) {
      result.addParamCode('normalized-code', normalForm.value);
    }

    let outCode = null;
    if (pcode) {
      outCode = pcode;
    } else if (tcode && mode !== 'codeableConcept') {
      outCode = tcode;
    }
    if (outCode) {
      result.addParamCode('code', outCode);
      const cc = normalForm.classificationCodes?.get(outCode);
      if (cc) {
        result.addParamCode('classificationCode', cc);
      }
    }
    if (pver) {
      result.addParamStr('version', pver);
    } else if (tver && mode !== 'codeableConcept') {
      result.addParamStr('version', tver);
    }

    if (pdisp && (pcode || (tcode && mode !== 'codeableConcept'))) {
      result.addParamStr('display', pdisp);
    }

    if (inactive.value) {
      // the inactive and status parameters describe the code being returned. In a CodeableConcept
      // the inactive coding may be a different one (or none was returned at all): it still gets
      // its warning below, but the parameters are not claimed for the returned code
      if (mode !== 'codeableConcept' || (pcode && inactive.path === ppath)) {
        result.addParamBool('inactive', inactive.value);
        if (vstatus.value && vstatus.value !== 'inactive') {
          result.addParamCode('status', vstatus.value);
        }
      }
      let mpath = inactive.path;
      if (!mpath) {
        mpath = 'code';
      }
      let mid1 = "INACTIVE_CONCEPT_FOUND";
      let mm1 = "";
      if (!['inactive', 'DISCOURAGED'].includes(vstatus.value)) {
        mid1 = 'INACTIVE_CONCEPT_FOUND_ADD';
        mm1 = 'inactive';
      }
      // report the code that is actually inactive - in a CodeableConcept that isn't necessarily
      // the first coding (tcode), which is what this message used to name
      let m = this.worker.i18n.translate(mid1, this.params.HTTPLanguages, [vstatus.value, inactive.code || tcode, mm1]);
      msg(m);
      op.addIssue(new Issue('warning', 'business-rule', mpath, 'INACTIVE_CONCEPT_FOUND', m, 'code-comment'));
    } else if (vstatus.value && vstatus.value.toLowerCase() === 'deprecated') {
      result.addParamCode('status', 'deprecated');
      let m = this.worker.i18n.translate('DEPRECATED_CONCEPT_FOUND', this.params.HTTPLanguages, [vstatus.value, tcode]);
      msg(m);
      op.addIssue(new Issue('warning', 'business-rule', issuePath, 'DEPRECATED_CONCEPT_FOUND', m, 'code-comment'));
    }
    for (let iss of op.issue || []) {
      if (iss.severity === 'error') {
        if (!mt.includes(iss.display)) {
          mt.push(iss.display);
        }
      }
    }
    op.listMissedErrors(mt);
    if (mt.length > 0) {
      mt.sort();
      result.addParamStr('message', toText(mt, '; '));
    }
    if (mode === 'codeableConcept') {
      // what the ConceptMaps say about the codings together - hints and warnings only, so they
      // don't affect the result or the message
      await new CodingsChecker(this.worker, this.params).check(issuePath, { coding: codingsAsGiven }, op);
      result.addParam('codeableConcept', 'valueCodeableConcept', code);
    }
    if (op.hasIssues()) {
      result.addParamResource('issues', op.jsonObj);
    }
    return result;
  }

  /**
   * In a $batch-validate-code entry, the handle of the batch's prefetchCodes for this provider's
   * system and version (BatchPrefetch, batch-validate.js): the `prefetched` to pass to cs.locate.
   * Null otherwise.
   *
   * @param {CodeSystemProvider} cs
   * @returns {Promise<*>}
   */
  async batchPrefetched(cs) {
    const prefetched = this.worker.opContext?.batch?.batchPrefetch;
    return prefetched && cs
      ? ((await prefetched.handleFor(cs, this.params ? this.params.workingLanguages() : null)) ?? null)
      : null;
  }

  /**
   * Extensions on the coding that its code system defines and so can check (ICD-11's
   * classificationCode). Anything wrong is an error: the extension is there to be relied on.
   */
  async checkCodingExtensions(cs, c, path, op, msg) {
    if (!cs || typeof cs.checkCodingExtensions !== 'function' || !c.extension || c.extension.length === 0) {
      return;
    }
    const loc = await cs.locate(c.code, await this.batchPrefetched(cs));
    if (!loc.context) {
      return;
    }
    for (const p of await cs.checkCodingExtensions(c, loc.context)) {
      const m = this.worker.i18n.translate(p.msgId, this.params.HTTPLanguages, p.params);
      msg(m);
      op.addIssue(new Issue('error', 'invalid', addToPath(path, 'extension[' + p.index + ']'), p.msgId, m, 'invalid-data'));
    }
  }

  /**
   * What the code system has to say about a code that is valid (an ICD-11 expression with two
   * values on an axis that takes one, say).
   */
  async checkCodeIssues(cs, c, path, op, msg) {
    if (!cs || typeof cs.codeIssues !== 'function' || cs.codeIssues === CodeSystemProvider.prototype.codeIssues || !c.code) {
      return;
    }
    const loc = await cs.locate(c.code, await this.batchPrefetched(cs));
    if (!loc.context) {
      return;
    }
    for (const p of await cs.codeIssues(loc.context, c.code)) {
      const m = this.worker.i18n.translate(p.msgId, this.params.HTTPLanguages, p.params);
      if (p.severity === 'error') {
        msg(m);
      }
      op.addIssue(new Issue(p.severity, 'business-rule', addToPath(path, 'code'), p.msgId, m, 'code-rule'));
    }
  }

  /**
   * The message (and its id) for a code that isn't in a code system that is a fragment
   * @param {string} code
   * @param {string} system
   * @param {string|null} version
   * @returns {string[]} [message id, message]
   */
  unknownInFragment(code, system, version) {
    // a code system with no version: no version '' (or 'null') in the message (triage B13)
    const id = version ? 'UNKNOWN_CODE_IN_FRAGMENT' : 'UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION';
    return [id, this.worker.i18n.translate(id, this.params.HTTPLanguages, version ? [code, system, version] : [code, system])];
  }

  /**
   * The message for a display that isn't right for a code that has no display (for the languages),
   * only other designations (a synonym, say): that there's no known display, and what it does have
   * @param {Designations} list
   * @param {Object} defLang
   * @param {string} system
   * @param {Object} c - the coding (code, display)
   * @returns {string}
   */
  noKnownDisplayMessage(list, defLang, system, c) {
    const shown = list.presentCount(this.params.workingLanguages(), defLang.value, false);
    return this.worker.i18n.translate('NO_KNOWN_DISPLAY' + (shown === 1 ? '_one' : '_other'), this.params.HTTPLanguages,
      [shown === 1 ? '' : shown.toString(), system, c.code, list.present(this.params.workingLanguages(), defLang.value, false), c.display, this.params.langSummary()]);
  }

  async checkDisplays(list, defLang, c, msg, op, path) {
    let hd = list.hasDisplay(this.params.workingLanguages(), null, c.display, false, DisplayCheckingStyle.CASE_INSENSITIVE)
    if (!hd.found) {
      let baseMsg;
      // a display an extension-codes supplement that is not global gives a user-defined code is not
      // the only correct one, so another display is a warning. One from a global supplement is as if
      // the code system defined it
      let severity = list.extensionCodeDisplay === 'referenced' ? 'warning' : this.dispWarning();
      if (list.userDefined && !list.extensionCodeDisplay) {
        baseMsg = 'Display_Name_Not_Fixed_use_Supplement';
        severity = 'information';
      } else if (hd.difference === DisplayDifference.Normalized) {
        baseMsg = 'Display_Name_WS_for__should_be_one_of__instead_of';
      } else {
        baseMsg = 'Display_Name_for__should_be_one_of__instead_of';
      }
      let dc = list.displayCount(this.params.workingLanguages(), null, true);
      let mid = baseMsg;
      // no display, but other designations (a synonym, say): they are what the message lists
      let noDisplay = false;
      if (severity !== 'information') {
        if (dc === 0) {
          const s0 = severity;
          severity = 'warning';
          dc = list.displayCount(this.params.workingLanguages(), null, false);
          noDisplay = dc > 0;
          if (noDisplay) {
            // the designations it has are what a display can be, so a display that is none of them
            // is as wrong as any other wrong display
            severity = s0;
          }
        }
      }

      let m, ds;
      if (dc === 0) {
        ds = await list.preferredDisplay(null);
        if (!ds) {
          m = this.worker.i18n.translate('NO_VALID_DISPLAY_AT_ALL', this.params.HTTPLanguages, [c.display, c.system, c.code, this.params.langSummary()]);
          mid = 'NO_VALID_DISPLAY_AT_ALL';
        } else {
          // no displays in the requested language(s): fall back to checking against the
          // displays + designations in the code system's default language, not just the
          // single preferred display (see tests validation-simple-*-good-language-none)
          let hdDef = list.hasDisplay(this.params.workingLanguages(), defLang.value, c.display, false, DisplayCheckingStyle.CASE_INSENSITIVE);
          if (hdDef.found) {
            m = this.worker.i18n.translate('NO_VALID_DISPLAY_FOUND_NONE_FOR_LANG_OK', this.params.HTTPLanguages, [c.display, c.system, c.code, this.params.langSummary(), ds]);
            mid = 'NO_VALID_DISPLAY_FOUND_NONE_FOR_LANG_OK';
            severity = 'information';
          } else {
            m = this.worker.i18n.translate('NO_VALID_DISPLAY_FOUND_NONE_FOR_LANG_ERR', this.params.HTTPLanguages, [c.display, c.system, c.code, this.params.langSummary(), ds]);
            mid = 'NO_VALID_DISPLAY_FOUND_NONE_FOR_LANG_ERR';
            if (this.params.displayWarning) {
              severity = 'warning';
            } else {
              severity = 'error';
            }
          }
        }
      } else if (noDisplay) {
        m = this.noKnownDisplayMessage(list, defLang, c.system, c);
        mid = 'NO_KNOWN_DISPLAY';
      } else {
        // the count in the message is the number of choices the message lists
        const shown = list.presentCount(this.params.workingLanguages(), defLang.value, true);
        m = this.worker.i18n.translate(baseMsg + (shown === 1 ? '_one' : '_other'), this.params.HTTPLanguages,
          [shown === 1 ? '' : shown.toString(), c.system, c.code, list.present(this.params.workingLanguages(), defLang.value, true), c.display, this.params.langSummary()]);
      }
      msg(m);
      op.addIssue(new Issue(this.displaySeverity(list.source, severity), 'invalid', addToPath(path, 'display'), mid, m, 'invalid-display'));
    } else {
      let hd = list.hasDisplay(this.params.workingLanguages(), null, c.display, false, DisplayCheckingStyle.CASE_INSENSITIVE);
      if (!hd.found) {
        let m, mid;
        if (list.source !== null && list.source.hasAnyDisplays(this.params.workingLanguages())) {
          mid = 'NO_VALID_DISPLAY_FOUND_LANG_SOME';
          m = this.worker.i18n.translatePlural(this.params.workingLanguages().length, 'NO_VALID_DISPLAY_FOUND_LANG_SOME', this.params.HTTPLanguages,
            [c.system, c.code, c.display, this.params.workingLanguages().toString(), c.display]);
        } else {
          mid = 'NO_VALID_DISPLAY_FOUND_LANG_NONE';
          m = this.worker.i18n.translatePlural(this.params.workingLanguages().length, 'NO_VALID_DISPLAY_FOUND_LANG_NONE', this.params.HTTPLanguages,
            [c.system, c.code, c.display, this.params.workingLanguages().toString(), c.display]);
        }
        op.addIssue(new Issue('information', 'invalid', addToPath(path, 'display'), mid, m, 'display-comment'));
      } else {
        let hd = list.hasDisplay(this.params.workingLanguages(), null, c.display, true, DisplayCheckingStyle.CASE_INSENSITIVE);
        if (!hd.found) {
          let ts2 = [];
          list.allowedDisplays(ts2, null, defLang.value);
          let mid = 'INACTIVE_DISPLAY_FOUND';
          let m = this.worker.i18n.translatePlural(ts2.length, mid, this.params.HTTPLanguages, [c.display, c.code, ts2.join(','), list.status(c.display)]);
          // The display IS a designation of this concept, just not a current one,
          // so lenient-display-validation decides whether that fails the code:
          // a warning (and result true) when lenient, an error when not - the
          // same rule the other display checks use.
          op.addIssue(new Issue(this.displaySeverity(list.source, this.dispWarning()), 'invalid', addToPath(path, 'display'), mid, m, 'display-comment'));
        }
      }
    }
  }

  /**
   * The code as submitted differs from the code as the code system renders it. Report why.
   *
   * Every such difference used to be reported as CODE_CASE_DIFFERENCE, which is where that
   * assumption came from - cs-lang, where the canonical form really does differ only in case.
   * It is not true in general. cs-snomed re-renders any postcoordinated expression through
   * renderExpression(Minimal), so every legal alternative serialisation (the optional comma
   * before an attribute group, whitespace, |terms|, attribute order) came back to the caller
   * as a complaint about their casing; ICD-11 normalises a URI to the code it denotes and did
   * the same. Neither has anything to do with case, and unlike case there is nothing the
   * caller did wrong - the submitted form is valid, it simply is not the normal form.
   *
   * So: case-only differences stay CODE_CASE_DIFFERENCE, everything else is
   * CODE_NOT_IN_NORMAL_FORM. Both are information severity (they were warning in one of the
   * two call sites and information in the other; every tx-ecosystem fixture expects
   * information).
   *
   * @returns {string} the message, for callers that also collect it into `messages`
   */
  /**
   * The code came in its normal form; if the code system also has a classification code for
   * it (ICD-11's short code), remember it against that code, so the output can report the
   * one that belongs to whatever ends up in the `code` parameter.
   */
  /**
   * For value set membership found through an enumerated concept or a filter: the same
   * normal-form reporting the whole-code-system path does, for a code written in another case
   * than the code system has it (#434), and for any other form of the code in code systems that
   * have a classification code (ICD-11). Other normal-form differences (a media type's spacing,
   * say) are not reported here, so those value set results are unchanged.
   */
  async noteValueSetNormalForm(op, path, cs, context, code, normalForm) {
    const classified = !!(await cs.classificationCode(context));
    const normalised = await cs.code(context);
    if (normalised && normalised !== code && (classified || normalised.toLowerCase() === code.toLowerCase())) {
      this.addNormalisationIssue(op, path, code, normalised, cs);
      normalForm.value = normalised;
    }
    if (classified) {
      await this.noteClassificationCode(cs, context, code, normalForm);
    }
  }

  /**
   * The listed concept that is the code written in another form, or null: a listed concept that
   * is the same concept, though spelled differently. The code is located once, then
   * - the code system's own form of it is looked for in the list: a code in another case, in a
   *   code system that isn't case-sensitive (alpha for Alpha), and BCP 47 tags and media types,
   *   which have one form for codes written in several (en-us for en-US) (#434);
   * - in a code system that isn't case-sensitive, the code in any case (the list may have it in
   *   another case than the code system does);
   * - in a code system with a classification code (ICD-11's short code and entity id), the
   *   listed codes are located and compared, in list order (a code system may read them
   *   together: prefetchCodes).
   * Takes the include, so that an empty stored list (see stored-concepts.js) isn't read.
   */
  async otherFormMatch(cs, code, cset) {
    const stored = storedList(cset);
    if (stored ? stored.count === 0 : (!cset.concept || cset.concept.length === 0 || listedIn(cset.concept, code).length > 0)) {
      return null;
    }
    const a = await cs.locate(code, await this.batchPrefetched(cs));
    if (!a.context) {
      return null;
    }
    const normal = await cs.code(a.context);
    if (normal && normal !== code) {
      const listed = await listedConcepts(cset, normal);
      if (listed.length > 0) {
        return listed[0];
      }
    }
    if (!cs.isCaseSensitive()) {
      const listed = await listedConceptsAnyCase(cset, code);
      if (listed.length > 0) {
        return listed[0];
      }
    }
    if (!(await cs.classificationCode(a.context))) {
      return null;
    }
    const concepts = cset.concept || [];
    // each listed code is located next: a provider may read them together, and hand back what it read
    const prefetched = await cs.prefetchCodes(concepts.map(cc => cc.code), false);
    for (const cc of concepts) {
      this.worker.deadCheck('checkConceptSet#3');
      if (cc.code !== code) {
        const b = await cs.locate(cc.code, prefetched);
        if (b.context && (await cs.code(b.context)) === normal) {
          return cc;
        }
      }
    }
    return null;
  }

  async noteClassificationCode(cs, context, code, normalForm) {
    // the code system decides whether this spelling of the code earns a classificationCode
    // (ICD-11: when it was written with entity ids, in any order - not when it was written
    // with the classification codes themselves)
    const cc = await cs.reportedClassificationCode(context, code);
    if (cc && cc !== code) {
      if (!normalForm.classificationCodes) {
        normalForm.classificationCodes = new Map();
      }
      normalForm.classificationCodes.set(code, cc);
    }
  }

  addNormalisationIssue(op, path, code, normalised, cs) {
    const caseOnly = normalised.toLowerCase() === code.toLowerCase();
    const id = caseOnly ? 'CODE_CASE_DIFFERENCE' : 'CODE_NOT_IN_NORMAL_FORM';
    const csDesc = cs.version() ? cs.system() + '|' + cs.version() : cs.system();
    const msg = this.worker.i18n.translate(id, this.params.HTTPLanguages, [code, normalised, csDesc]);
    op.addIssue(new Issue('information', 'business-rule', addToPath(path, 'code'), id, msg, 'code-rule'));
    return msg;
  }

  async checkConceptSet(path, role, cs, cset, code, displays, vs, message, inactive, normalForm, vstatus, op, vcc, messages) {
    this.worker.opContext.addNote(vs, () => 'check code ' + role + ' ' + this.worker.renderer.displayValueSetInclude(cset) + ' at ' + path, this.indentCount);
    let result = false;
    if (!hasConcepts(cset) && !cset.filter) {
      let loc = await cs.locate(code, await this.batchPrefetched(cs));
      result = false;
      if (loc.context == null) {
        let unknownMsg = null;
        this.worker.opContext.addNote(this.valueSet, () => 'Code "' + code + '" not found in ' + this.worker.renderer.displayCoded(cs)+": "+loc.message, this.indentCount);
        if (cs.contentMode() !== 'complete') {
          if (!this.params.membershipOnly && role !== 'not in') {
            const [fid, fmsg] = this.unknownInFragment(code, cs.system(), cs.version());
            op.addIssue(new Issue('warning', 'code-invalid', addToPath(path, 'code'), fid, fmsg, 'invalid-code'));
          }
          result = true;
        } else if (!this.params.membershipOnly && role !== 'not in') {
          unknownMsg = this.worker.i18n.translate(Unknown_Code_in_VersionSCT(cs.system(), cs.version()), this.params.HTTPLanguages, [code, cs.system(), cs.version(), SCTVersion(cs.system(), cs.version())]);
          op.addIssue(new Issue('error', 'code-invalid', addToPath(path, 'code'), cs.version() ? 'Unknown_Code_in_Version' : 'Unknown_Code_in', unknownMsg, 'invalid-code'));
        }
        // the reason it wasn't found, if it says more than the error does (a code system on
        // another server gives that server's message, which is often the same)
        if (loc.message && op && loc.message !== unknownMsg) {
          op.addIssue(new Issue('information', 'code-invalid', addToPath(path, 'code'), null, loc.message, 'invalid-code'));
        }
      } else {
        this.worker.opContext.addNote(this.valueSet, () => 'Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs), this.indentCount);
        const normalised = await cs.code(loc.context);
        if (normalised && normalised != code) {
          this.addNormalisationIssue(op, path, code, normalised, cs);
          normalForm.value = normalised;
        }
        await this.noteClassificationCode(cs, loc.context, code, normalForm);
        let msg = await cs.incompleteValidationMessage(loc.context, this.params.HTTPLanguages);
        if (msg) {
          op.addIssue(new Issue('information', 'informational', addToPath(path, 'code'), null, msg, 'process-note'));
        }
        await this.worker.listDisplaysFromCodeSystem(displays, cs, loc.context);

        if (!(this.params.abstractOk || !(await cs.isAbstract(loc.context)))) {
          this.worker.opContext.addNote(this.valueSet, () => 'Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs) + ' but is abstract', this.indentCount);
          if (!this.params.membershipOnly && role !== 'not in') {
            op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'ABSTRACT_CODE_NOT_ALLOWED', this.worker.i18n.translate('ABSTRACT_CODE_NOT_ALLOWED', this.params.HTTPLanguages, [cs.system(), code]), 'code-rule'));
          }
        } else if (this.excludeInactives() && await cs.isInactive(loc.context)) {
          this.worker.opContext.addNote(this.valueSet, () => 'Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs) + ' but is inactive', this.indentCount);
          if (role !== 'not in') {
            let msg = this.worker.i18n.translate('STATUS_CODE_WARNING_CODE', this.params.HTTPLanguages, ['not active', code]);
            op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'STATUS_CODE_WARNING_CODE', msg, 'code-rule'));
            messages.push(msg);
          }
          result = false;
          if (!this.params.membershipOnly && role !== 'not in') {
            inactive.value = true;
            inactive.path = path;
            inactive.code = code;
            if (inactive.value) {
              vstatus.value = await cs.getStatus(loc.context);
            }
          }
        } else if (this.params.activeOnly && await cs.isInactive(loc.context)) {
          this.worker.opContext.addNote(this.valueSet, () => 'Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs) + ' but is inactive', this.indentCount);
          result = false;
          await this.#excludedByActiveOnly(cs, loc.context, code, path, role, op, messages, inactive, vstatus);
        } else {
          result = true;
          if (role !== 'not in') {
            if (!inactive.value) {
              inactive.value = await cs.isInactive(loc.context);
              inactive.path = path;
              inactive.code = code;
              vstatus.value = await cs.getStatus(loc.context);
            }
            if (vcc !== null) {
              if (!vcc.coding) {
                vcc.coding = [];
              }
              vcc.coding.push({
                system: cs.system(),
                version: cs.version(),
                code: await cs.code(loc.context),
                display: displays.preferredDisplay(this.params.workingLanguages())
              });
            }
          }
          return result;
        }
      }
    }

    // the listed concepts with this code (a stored list - see stored-concepts.js - is asked, not
    // read); failing that, the concept listed in the code's other form (another case, BCP 47's
    // case conventions, ICD-11 short code vs id: see otherFormMatch)
    let listed = hasConcepts(cset) ? await listedConcepts(cset, code) : [];
    let altMatch = null;
    if (listed.length === 0 && hasConcepts(cset)) {
      altMatch = await this.otherFormMatch(cs, code, cset);
      if (altMatch) {
        listed = [altMatch];
      }
    }
    for (let cc of listed) {
      this.worker.deadCheck('checkConceptSet#1');
      let c = cc.code;
      if (code === c || cc === altMatch) {
        let loc = await cs.locate(code, await this.batchPrefetched(cs));
        if (loc.context !== null) {
          loc = loc.context;
          this.worker.opContext.addNote(this.valueSet, () => 'Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs), this.indentCount);
          await this.worker.listDisplaysFromCodeSystem(displays, cs, loc);
          this.worker.listDisplaysFromIncludeConcept(displays, cc, vs);
          if (!(this.params.abstractOk || !(await cs.isAbstract(loc)))) {
            if (!this.params.membershipOnly) {
              op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'ABSTRACT_CODE_NOT_ALLOWED', this.worker.i18n.translate('ABSTRACT_CODE_NOT_ALLOWED', this.params.HTTPLanguages, [cs.system(), code]), 'code-rule'));
            }
          } else if (this.excludeInactives() && await cs.isInactive(loc)) {
            result = false;
            if (!this.params.membershipOnly) {
              inactive.value = true;
              inactive.path = path;
              inactive.code = code;
              vstatus.value = await cs.getStatus(loc);
            }
          } else if (this.params.activeOnly && await cs.isInactive(loc)) {
            this.worker.opContext.addNote(this.valueSet, () => 'Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs) + ' but is inactive', this.indentCount);
            result = false;
            await this.#excludedByActiveOnly(cs, loc, code, path, role, op, messages, inactive, vstatus);
          } else {
            if (vcc !== null) {
              if (!vcc.coding)  {vcc.coding = [];}
              vcc.coding.push({system: cs.system(), version: cs.version(), code: await cs.code(loc), display: displays.preferredDisplay(this.params.workingLanguages())});
            }
            let sstatus = Extensions.readString(cc, 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status');
            if (['withdrawn', 'deprecated'].includes(sstatus)) {
              op.addIssue(new Issue('warning', 'business-rule', addToPath(path, 'code'), 'CONCEPT_DEPRECATED_IN_VALUESET', this.worker.i18n.translate('CONCEPT_DEPRECATED_IN_VALUESET', this.params.HTTPLanguages, [cs.system(), code, sstatus, vs.vurl]), 'code-comment'));
            } else if (Extensions.has(cc,'http://hl7.org/fhir/StructureDefinition/valueset-deprecated')) {
              op.addIssue(new Issue('warning', 'business-rule', addToPath(path, 'code'), 'CONCEPT_DEPRECATED_IN_VALUESET', this.worker.i18n.translate('CONCEPT_DEPRECATED_IN_VALUESET', this.params.HTTPLanguages, [cs.system(), code, 'deprecated', vs.vurl]), 'code-comment'));
            }
            if (!inactive.value) {
              inactive.value = await cs.isInactive(loc);
              inactive.path = path;
              inactive.code = code;
              vstatus.value = await cs.getStatus(loc);
            }
            if (role !== 'not in') {
              await this.noteValueSetNormalForm(op, path, cs, loc, code, normalForm);
            }
            result = true;
            return result;
          }
        } else {
          this.worker.opContext.addNote(this.valueSet, () => 'Code "' + code + '" in concept list, but not found in ' + this.worker.renderer.displayCoded(cs)+": "+loc.message, this.indentCount);
          if (cs.contentMode() !== 'complete') {
            if (!this.params.membershipOnly && role !== 'not in') {
              const [fid, fmsg] = this.unknownInFragment(code, cs.system(), cs.version());
              op.addIssue(new Issue('warning', 'code-invalid', addToPath(path, 'code'), fid, fmsg, 'invalid-code'));
            }
            result = true;
            return result;
          }
        }
      }
    }

    if (cset.filter) {
      let cfl = cset.filter;
      for (let fc of cfl) {
        if (!fc.value) {
          throw new Issue('error', 'invalid', null, 'UNABLE_TO_HANDLE_SYSTEM_FILTER_WITH_NO_VALUE', this.worker.i18n.translate('UNABLE_TO_HANDLE_SYSTEM_FILTER_WITH_NO_VALUE', this.params.HTTPLanguages, [cs.system(), fc.property, fc.op]));
        }
      }
      // a filter that selects by concept on a code the code system doesn't have matches nothing,
      // whatever the code system would make of it (some fail)
      for (const fc of cfl) {
        if (await this.filterNamesUnknownCode(cs, fc)) {
          return false;
        }
      }
      // filters on properties that supplements in use define are evaluated from the supplements;
      // the code system does the rest
      const { base: baseFilters, supplement: suppFilters } = await splitFilters(cs, cfl);
      let loc;
      if (baseFilters.length > 0) {
        let prep = await cs.getPrepContext(false, this.params.requestedLanguages());
        for (let fc of baseFilters) {
          this.worker.deadCheck('checkConceptSet#2');
          await cs.filter(prep, false, fc.property, fc.op, fc.value, (vs && vs.isCached) ? fc : null);
        }
        let filters = await cs.executeFilters(prep);
        if (!filters || filters.length == 0) {
          throw new Error("executing filters failed for " + cs.name());
        }
        loc = await cs.filterLocate(prep, filters[0], code);
        if (loc != null && !(typeof loc === 'string') && filters.length > 1) {
          for (let i = 1; i < filters.length; i++) {
            if ((await cs.filterCheck(prep, filters[i], loc)) != true) { // a failing check may return a message, which is truthy
              loc = null;
              break;
            }
          }
        }
      } else {
        const located = await cs.locate(code, await this.batchPrefetched(cs));
        loc = located ? located.context : null;
      }
      if (loc != null && !(typeof loc === 'string') && suppFilters.length > 0) {
        const lcode = await cs.code(loc);
        if (!suppFilters.every(sf => sf.matches(lcode))) {
          loc = null;
        }
      }
      if (loc != null && !(typeof loc === 'string')) {
        await this.worker.listDisplaysFromCodeSystem(displays, cs, loc);
        if (!(this.params.abstractOk || !(await cs.isAbstract(loc)))) {
          this.worker.opContext.addNote(this.valueSet, () => 'Filter ' + this.filterSummary(cset) + ': Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs) + ' but is abstract', this.indentCount);
          if (!this.params.membershipOnly) {
            op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'ABSTRACT_CODE_NOT_ALLOWED', this.worker.i18n.translate('ABSTRACT_CODE_NOT_ALLOWED', this.params.HTTPLanguages, [cs.system(), code]), 'code-rule'));
          }
        } else if (this.excludeInactives() && await cs.isInactive(loc)) {
          result = false;
          this.worker.opContext.addNote(this.valueSet, () => 'Filter ' + this.filterSummary(cset) + ': Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs) + ' but is inactive', this.indentCount);
          if (!this.params.membershipOnly) {
            inactive.value = true;
            inactive.path = path;
            inactive.code = code;
            vstatus.value = await cs.getStatus(loc);
          }
        } else if (this.params.activeOnly && await cs.isInactive(loc)) {
          result = false;
          this.worker.opContext.addNote(this.valueSet, () => 'Filter ' + this.filterSummary(cset) + ': Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs) + ' but is inactive', this.indentCount);
          await this.#excludedByActiveOnly(cs, loc, code, path, role, op, messages, inactive, vstatus);
        } else {
          this.worker.opContext.addNote(this.valueSet, () => 'Filter ' + this.filterSummary(cset) + ': Code "' + code + '" found in ' + this.worker.renderer.displayCoded(cs), this.indentCount);
          if (vcc !== null) {
            if (!vcc.coding) { vcc.coding = []}
            vcc.coding.push( { system : cs.system(), version: cs.version(), code: await cs.code(loc), display: displays.preferredDisplay(this.params.workingLanguages())});
          }
          if (role !== 'not in' && !inactive.value) {
            if (await cs.isInactive(loc)) {
              inactive.value = true;
              inactive.path = path;
              inactive.code = code;
              // only replace a status we already have with a real one - a filter context
              // doesn't always carry the status (SNOMED, LOINC), and the assembly reads
              // vstatus for the message wording as well as for the status parameter
              const st = await cs.getStatus(loc);
              if (st) {
                vstatus.value = st;
              }
            } else if (!vstatus.value) {
              // an active code can still have a status worth reporting (deprecated), as it is
              // when the value set lists the code
              const st = await cs.getStatus(loc);
              if (st) {
                vstatus.value = st;
              }
            }
          }
          if (role !== 'not in') {
            await this.noteValueSetNormalForm(op, path, cs, loc, code, normalForm);
          }
          result = true;
          return result;
        }
      } else if (loc != null) {
        this.worker.opContext.addNote(this.valueSet, () => 'Filter ' + this.filterSummary(cset) + ': Code "' + code + '" not found in ' + this.worker.renderer.displayCoded(cs)+ ": "+loc, this.indentCount);
        // why it's not in an include (see check()); an exclude that doesn't have the code is no news
        if (messages && role !== 'not in') {
          messages.push(loc);
        }
      } else {
        this.worker.opContext.addNote(this.valueSet, () => 'Filter ' + this.filterSummary(cset) + ': Code "' + code + '" not found in ' + this.worker.renderer.displayCoded(cs), this.indentCount);
      }
      // what a filter selects depends on all of the code system. A fragment can show that the
      // filter selects a code, but not that it doesn't: the rest of the code system might put the
      // code there. So it isn't reported as outside the value set (a list of codes is different:
      // a code that isn't listed isn't in it, whatever the code system has)
      if (role === 'in' && cs.contentMode() !== 'complete' && !hasConcepts(cset)) {
        if (!this.params.membershipOnly) {
          const m = this.worker.i18n.translate('VALUESET_FILTER_FRAGMENT', this.params.HTTPLanguages, [code, this.filterSummary(cset), cs.system()]);
          op.addIssue(new Issue('warning', 'informational', addToPath(path, 'code'), 'VALUESET_FILTER_FRAGMENT', m, 'code-comment'));
        }
        return true;
      }
    }
    return result;
  }

  async checkExpansion(path, cs, cset, code, displays, vs, message, inactive, vstatus, op) {
    let result = false;
    let loc = await cs.locate(code, await this.batchPrefetched(cs), message);
    result = false;
    if (loc === null || loc.context == null) {
      if (!this.params.membershipOnly) {
        op.addIssue(new Issue('error', 'code-invalid', addToPath(path, 'code'), 'Unknown_Code_in_Version',
          this.worker.i18n.translate(Unknown_Code_in_VersionSCT(cs.system(), cs.version()), this.params.HTTPLanguages, [code, cs.system(), cs.version(), SCTVersion(cs.system(), cs.version())]), 'invalid-code'));
      }
    } else if (!(this.params.abstractOk || !(await cs.isAbstract(loc.context)))) {
      if (!this.params.membershipOnly) {
        op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'ABSTRACT_CODE_NOT_ALLOWED', this.worker.i18n.translate('ABSTRACT_CODE_NOT_ALLOWED', this.params.HTTPLanguages, [cs.system(), code]), 'code-rule'));
      }
    } else {
      result = true;
      if (!inactive.value) {
        inactive.value = await cs.isInactive(loc.context);
        inactive.path = path;
        inactive.code = code;
        vstatus.value = await cs.getStatus(loc.context);
      }
      await this.worker.listDisplaysFromCodeSystem(displays, cs, loc.context);
      return result;
    }
    return result;
  }


  /**
   * activeOnly: the code is checked against the value set as expanded with activeOnly, which has no
   * inactive codes - whether the value set includes all of the code system, lists the code or
   * selects it with a filter - so an inactive code is not in it
   */
  async #excludedByActiveOnly(cs, loc, code, path, role, op, messages, inactive, vstatus) {
    if (role === 'not in') {
      return;
    }
    inactive.value = true;
    inactive.path = path;
    inactive.code = code;
    const st = await cs.getStatus(loc);
    if (st) {
      vstatus.value = st;
    }
    const msg = this.worker.i18n.translate('STATUS_CODE_WARNING_CODE', this.params.HTTPLanguages, ['not active', code]);
    messages.push(msg);
    op.addIssue(new Issue('error', 'business-rule', addToPath(path, 'code'), 'STATUS_CODE_WARNING_CODE', msg, 'code-rule'));
  }

  excludeInactives() {
    return this.valueSet.jsonObj.compose && this.valueSet.jsonObj.compose.inactive != undefined && !this.valueSet.jsonObj.compose.inactive;
  }

  filterSummary(cset) {
    let list = [];
    for (let filter of cset.filter) {
      let s = cset.filter.length > 1 ? "(" : "";
      s = filter.property+" "+filter.op+" "+filter.value;
      s = s + (cset.filter.length > 1 ? ")" : "");
      list.push(s)
    }
    return list.join(",");
  }

  findVSVersionForSystem(system) {
    if (!system) {
      return null;
    }
    let set = new Set();
    const anyVersion = { value: false };
    this.#collectVSVersionsForSystem(system, set, new Set(), anyVersion);
    if (anyVersion.value) {
      // an include of the code system with no version is any version of it, so a version named by
      // another include (here or in an imported value set) doesn't imply the version
      return null;
    }
    let v = null;
    for (let t of set) {
      if (!v || VersionUtilities.compareVersionsGeneral(t, v) > 0) {
        v = t;
      }
    }
    return v;
  }

  #collectVSVersionsForSystem(system, set, visited, anyVersion) {
    if (visited.has(this)) {
      return;
    }
    visited.add(this);
    for (let inc of this.valueSet.jsonObj.compose?.include || []) {
      if (inc.system == system && inc.version) {
        set.add(inc.version);
      } else if (inc.system == system) {
        anyVersion.value = true;
      }
      for (let u of inc.valueSet || []) {
        let other = this.others.get(this.worker.pinValueSet(u));
        if (other) {
          other.#collectVSVersionsForSystem(system, set, visited, anyVersion);
        }
      }
    }
  }

  async pickApplicableVersion(vset, system, code, display) {
    let found = [];
    for (let v of vset) {
      let cs = await this.worker.findCodeSystem(system, v, this.params, ["complete", "fragment"], null, true, true, false, this.supplements());
      if (cs != null) {
        let loc = await cs.locate(code, await this.batchPrefetched(cs));
        if (loc.context) {
          if (!display || await this.displayIsOk(cs, loc.context, display)) {
            found.push(v);
          }
        }
      }
    }
    // if it was found in none or all of them, we don't do anything
    if (found.length == vset.size) {
      return undefined;
    }
    if (found.length > 0) {
      let sorted = found.sort((a, b) => -VersionUtilities.compareVersionsGeneral(a, b));
      return sorted[0];
    } else { // well, none of them, we'll go with the latest
      let sorted = [...vset].sort((a, b) => -VersionUtilities.compareVersionsGeneral(a, b));
      return sorted[0];
    }
  }

  async displayIsOk(cs, context, display) {
    if (display == await cs.display(context)) {
      return true;
    }
    const cds = new Designations(this.worker.i18n.languageDefinitions);
    await cs.designations(context, cds);
    return cds.designations.find(cd => cd.value == display);
  }

  hasMatchForVersion(includes, version) {
    for (let inc of includes) {
      if (inc.version == version) {
        return true;
      }
    }
    return false;
  }

  /**
   * Whether a code is one of those an include lists, for an include whose code system this server
   * doesn't have. Only for an include that lists its codes and has no filters: for any other, the
   * code system decides what is in it.
   * @returns {boolean|string|null} true: it is listed. false: it isn't. A string: the code the
   *   include lists that differs from it only by case - whether they are the same code depends on
   *   whether the code system is case sensitive, which isn't known. null: can't be said
   */
  listedWithoutCodeSystem(cc, code) {
    if (!cc || !code || storedList(cc) || !cc.concept || cc.concept.length === 0 || (cc.filter && cc.filter.length > 0)) {
      return null;
    }
    const s = String(code);
    for (const c of listedIn(cc.concept, s)) {
      if (c) {
        return true;
      }
    }
    for (const c of listedInAnyCase(cc.concept, s)) {
      if (c && c.code) {
        return c.code;
      }
    }
    return false;
  }

  /** Whether the outcome already says, at this path, that the value set lists the code in another case */
  saidUnknownCase(op, path) {
    for (const iss of op.jsonObj.issue || []) {
      const mid = (iss.extension || []).find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id');
      if (mid && mid.valueString === 'UNKNOWN_CODESYSTEM_CASE' && (iss.expression || []).includes(path)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Say that an include names a code system (version v, or none) that this server doesn't have, so
   * whether the code is in the value set can't be said (unless it is in another include: see check)
   */
  async reportUnknownIncludeSystem(path, system, v, op, unknownSystems, messages, code = null, listedAs = null) {
    let bAdd = true;
    let msg, mid, vn;
    if (listedAs) {
      // the include lists the code in another case (see listedWithoutCodeSystem)
      vn = v ? system + '|' + v : system;
      mid = 'UNKNOWN_CODESYSTEM_CASE';
      msg = this.worker.i18n.translate(mid, this.params.HTTPLanguages, [vn, code, listedAs, this.valueSet.vurlOrMsg]);
      bAdd = !unknownSystems.has(vn);
      if (bAdd) {
        unknownSystems.add(vn);
      }
    } else if (!v) {
      msg = this.worker.i18n.translate('UNKNOWN_CODESYSTEM', this.params.HTTPLanguages, [system]);
      unknownSystems.add(system);
      mid = 'UNKNOWN_CODESYSTEM';
    } else {
      let vl = await this.worker.listVersions(system);
      if (vl.length == 0) {
        mid = 'UNKNOWN_CODESYSTEM_VERSION_NONE';
        vn = system;
      } else {
        mid = 'UNKNOWN_CODESYSTEM_VERSION';
        vn = system + '|' + v;
      }
      msg = this.worker.i18n.translate(mid, this.params.HTTPLanguages, [system, v, this.worker.presentVersionList(vl)]);
      bAdd = !unknownSystems.has(vn);
      if (bAdd) {
        unknownSystems.add(vn);
      }
    }
    // said once, however many includes name it (as the issue is)
    if (!messages.includes(msg)) {
      messages.push(msg);
    }
    if (bAdd) {
      op.addIssue(new Issue('error', 'not-found', addToPath(path, 'system'), mid, msg, 'not-found'));
    }
  }

  /**
   * The error when an exclude names a code system, or a version of one, that this server
   * doesn't have (422, as for an expansion: see Worker.findCodeSystem)
   */
  async unknownExcludeSystem(cc) {
    if (!cc.version) {
      return new Issue('error', 'not-found', null, 'UNKNOWN_CODESYSTEM',
        this.worker.i18n.translate('UNKNOWN_CODESYSTEM', this.params.HTTPLanguages, [cc.system]), 'not-found', 422);
    }
    const versions = await this.worker.listVersions(cc.system);
    const mid = versions.length === 0 ? 'UNKNOWN_CODESYSTEM_VERSION_NONE' : 'UNKNOWN_CODESYSTEM_VERSION';
    return new Issue('error', 'not-found', null, mid,
      this.worker.i18n.translate(mid, this.params.HTTPLanguages, [cc.system, cc.version, this.worker.presentVersionList(versions)]), 'not-found', 422);
  }

  /**
   * Whether an exclude that names a version of a code system applies to a code found in
   * another version of it - as the expansion has it (expand.js doingVersion, isExcluded,
   * checkForExclusionVersionSpecialCase), so that a code the expansion lists is in the value set:
   * - an exclude with no version applies to every version
   * - when the compose names one version of each code system, versions aren't told apart
   * - when it names more than one of a code system, an exclude applies to its own version only,
   *   unless versionsMatch says otherwise, or (when the request doesn't say) the includes and
   *   excludes are all of one code system, all with versions, and no exclude's version is
   *   included: such an exclude would do nothing, so it applies to every version
   * @param {Object} cc - the exclude
   * @param {CodeSystemProvider} cs - the code system the exclude names
   * @param {string} foundVersion - the version the code was found in (by an include)
   */
  excludeAppliesToVersion(cc, cs, foundVersion) {
    if (!cc.version || !foundVersion || !cs.version() || cs.version() === foundVersion) {
      return true;
    }
    return !this.excludesAreVersionSpecific();
  }

  excludesAreVersionSpecific() {
    if (this._excludesAreVersionSpecific === undefined) {
      const compose = this.valueSet.jsonObj.compose || {};
      const includes = compose.include || [];
      const excludes = compose.exclude || [];
      let multiple = false;
      const seen = new Map();
      for (const c of [...includes, ...excludes]) {
        if (seen.has(c.system)) {
          multiple = multiple || seen.get(c.system) !== c.version;
        } else {
          seen.set(c.system, c.version);
        }
      }
      let versionsMatch = this.params.versionsMatch;
      if (!this.params.hasVersionsMatch && includes.length > 0 && excludes.length > 0) {
        const system = includes[0].system;
        versionsMatch = includes.every(i => i.system === system && i.version)
          && excludes.every(e => e.system === system && e.version)
          && !includes.some(i => excludes.some(e => e.version === i.version));
      }
      this._excludesAreVersionSpecific = multiple && !versionsMatch;
    }
    return this._excludesAreVersionSpecific;
  }

  useThisVersion(cc, version) {
    if (!version || cc.version == version) {
      return true;
    }
    return !this.hasMatchForVersion(this.valueSet.jsonObj.compose.include || [], version);
  }
}

function addToPath(path, name) {
  if (!path) {
    return name;
  } else {
    return path + '.' + name;
  }
}




function toText(st, sep) {
  if (st === null || st.length === 0) {
    return '';
  } else {
    let result = st[0];
    for (let i = 1; i < st.length; i++) {
      result = result + sep + st[i];
    }
    return result;
  }
}

class ValidateWorker extends TerminologyWorker {

  requiredSupplements = new Set();
  usedSupplements = new Set();
  // validating keeps nothing in the expansion cache, and takes nothing from it
  hashesSuppliedResources = false;
  /**
   * @param {OperationContext} opContext - Operation context
   * @param {Logger} log - Logger instance
   * @param {Provider} provider - Provider for code systems and resources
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
    return 'validate-code';
  }

  // ========== Entry Points ==========

  /**
   * Handle a type-level CodeSystem $validate-code request
   * GET/POST /CodeSystem/$validate-code
   */
  async handleCodeSystem(req, res) {
    try {
      const params = this.buildParameters(req);
      this.log.debug('CodeSystem $validate-code with params:', params);

      let result = await this.handleCodeSystemInner(params);

      return res.status(200).json(result);

    } catch (error) {
      this.log.error(error);
      debugLog(error);
      // Issues raised inside the validation are turned into a result by the inner method;
      // one that reaches here (e.g. cache-id-unknown from setupAdditionalResources, before
      // the inner try) must still be answered, or the request never completes.
      return res.status(error.statusCode || 500).json(this.errorOutcome(error));

    }
  }

  async handleCodeSystemInner(params, req) {
    let coded;
    let mode;

    // Handle tx-resource and cache-id parameters
    await this.setupAdditionalResources(params);

    let txp = new TxParameters(this.languages, this.i18n, true);
    txp.readParams(params);
    for (const item of txp.supplements) this.requiredSupplements.add(item);

    try {

      // Extract coded value
      mode = {mode: null};
      coded = this.extractCodedValue(params, true, mode, txp);
      if (!coded) {
        throw new Issue('error', 'invalid', null, null, this.opContext.i18n.translate('VALIDATE_NO_CODE_CS', this.opContext.HTTPLanguages, []), null, 400).handleAsOO(400);
      }

      // Get the CodeSystem - from parameter or by url, else from the codings
      const codeSystem = await this.resolveCodeSystemForCoded(params, txp, coded, mode);
      if (!codeSystem) {
        if (!coded?.coding?.[0].system) {
          let msg = this.i18n.translate('Coding_has_no_system__cannot_validate', txp.HTTPLanguages, []);
          throw new Issue('warning', 'invalid', this.codingPath(mode), 'Coding_has_no_system__cannot_validate', msg, 'invalid-data');
        } else {
          throw new Issue('error', 'invalid', null, null, 'No CodeSystem specified - provide url parameter or codeSystem resource', null, 400);
        }
      }
      if (codeSystem.contentMode() == 'supplement') {
        throw new Issue('error', 'invalid', this.systemPath(mode), 'CODESYSTEM_CS_NO_SUPPLEMENT', this.opContext.i18n.translate('CODESYSTEM_CS_NO_SUPPLEMENT', txp.HTTPLanguages, [codeSystem.vurl()]), "invalid-data", 400);
      }

      // Perform validation
      const result = await this.doValidationCS(coded, codeSystem, txp, mode);
      if (req) {
        req.logInfo = this.usedSources.join("|") + txp.logInfo();
      }
      return result;
    } catch (error) {
      // An Issue becomes the validation's result (a code with no system, say): that is the
      // answer, not a server failure, so it isn't logged. Anything else is rethrown, and the
      // handler logs it
      debugLog(error);
      if (error instanceof Issue && !error.isHandleAsOO()) {
        return await this.handlePrepareError(error, coded, mode.mode, txp);
      } else {
        throw error;
      }

    }


  }
  systemPath(mode) {
    switch (mode.mode) {
      case 'code': return 'system';
      case 'coding': return 'Coding.system';
      default: return `CodeableConcept.coding[${mode.codingIndex || 0}].system`;
    }
  }

  /**
   * The code system for CodeSystem/$validate-code. With a codeSystem or url parameter, that's it.
   * Otherwise it comes from the code being validated - and for a CodeableConcept, that's the
   * first coding whose system is known: the order of the codings doesn't matter, and the other
   * codings are checked against it as for any value set (one in a system that isn't known is
   * reported, and doesn't stop the CodeableConcept being valid). If none of the codings' systems
   * is known, every one of them is reported, not just the first (each issue at its own coding,
   * each system as x-caused-by-unknown-system: see handlePrepareError).
   *
   * mode.codingIndex is set to the coding the code system came from, for the paths of issues
   * about it (systemPath)
   */
  async resolveCodeSystemForCoded(params, txp, coded, mode) {
    const codings = coded?.coding ?? [];
    if (mode.mode !== 'codeableConcept' || codings.length < 2 ||
      this.getResourceParam(params, 'codeSystem') || this.getStringParam(params, 'url')) {
      return this.resolveCodeSystem(params, txp, codings[0] ?? null, mode);
    }
    let failure = null;
    for (let i = 0; i < codings.length; i++) {
      if (!codings[i].system) {
        continue;
      }
      mode.codingIndex = i;
      try {
        const cs = await this.resolveCodeSystem(params, txp, codings[i], mode);
        if (cs) {
          return cs;
        }
      } catch (error) {
        if (!(error instanceof Issue) || error.isHandleAsOO()) {
          throw error;
        }
        failure = failure ? failure.addIssue(error) : error;
      }
    }
    mode.codingIndex = 0;
    if (failure) {
      throw failure;
    }
    return null;
  }

  /**
   * The path to the coding itself, for an issue about the coding rather than one of its properties.
   * A CodeableConcept is validated one coding at a time, so an issue raised before that loop starts
   * still belongs to the first coding, not to the CodeableConcept - which is what the value set path
   * reports (see ValueSetChecker.checkCodeableConcept).
   */
  codingPath(mode) {
    switch (mode.mode) {
      case 'code': return '';
      case 'coding': return 'Coding';
      default: return 'CodeableConcept.coding[0]';
    }
  }

  /**
   * Handle an instance-level CodeSystem $validate-code request
   * GET/POST /CodeSystem/{id}/$validate-code
   */
  async handleCodeSystemInstance(req, res) {
    try {
      const {id} = req.params;
      const params = this.buildParameters(req);
      this.log.debug(`CodeSystem/${id}/$validate-code with params:`, params);

      // Handle tx-resource and cache-id parameters
      await this.setupAdditionalResources(params);

      let txp = new TxParameters(this.languages, this.i18n, true);
      txp.readParams(params);
      for (const item of txp.supplements) this.requiredSupplements.add(item);

      // Get the CodeSystem by id
      const codeSystem = await this.provider.getCodeSystemById(this.opContext, id);
      if (!codeSystem) {
        return res.status(422).json(this.operationOutcome('error', 'not-found',
          `CodeSystem/${id} not found`));
      }
      const csp = FhirCodeSystemProvider.create(this.opContext, new CodeSystem(codeSystem), []);

      // Extract coded value
      let mode = { mode : null }
      const coded = this.extractCodedValue(params, true, mode, txp);
      if (!coded) {
        return res.status(400).json(this.operationOutcome('error', 'invalid',
          this.opContext.i18n.translate('VALIDATE_NO_CODE_CS', this.opContext.HTTPLanguages, [])));
      }

      // Perform validation
      const result = await this.doValidationCS(coded, csp, txp, mode);
      req.logInfo = this.usedSources.join("|") + txp.logInfo();
      return res.json(result);

    } catch (error) {
      this.log.error(error);
      debugLog(error);
      return res.status(error.statusCode || 500).json(this.errorOutcome(error));
    }
  }

  /**
   * Handle a type-level ValueSet $validate-code request
   * GET/POST /ValueSet/$validate-code
   */
  async handleValueSet(req, res) {
    try {
      const params = this.buildParameters(req);
      this.log.debug('ValueSet $validate-code with params:', params);

      const result = await this.handleValueSetInner(params, req);
      return res.json(result);

    } catch (error) {
      this.log.error(error);
      debugLog(error);
      return res.status(error.statusCode || 500).json(this.errorOutcome(error));
    }
  }

  async handleValueSetInner(params, req) {
    // Handle tx-resource and cache-id parameters
    await this.setupAdditionalResources(params);

    let txp = new TxParameters(this.languages, this.i18n, true);
    txp.readParams(params);
    for (const item of txp.supplements) this.requiredSupplements.add(item);

    // Get the ValueSet - from parameter or by url
    const valueSet = await this.resolveValueSet(params, txp);
    if (!valueSet) {
      throw new Issue("error", "invalid", null, null, 'No ValueSet specified - provide url parameter or valueSet resource', null, 400);
    }
    // Extract coded value

    let mode = { mode : null };
    const coded = this.extractCodedValue(params, false, mode, txp);
    if (!coded) {
      throw new Issue("error", "invalid", null, null, this.opContext.i18n.translate('VALIDATE_NO_CODE_VS', this.opContext.HTTPLanguages, []), null, 422);
    }

    // Perform validation
    let res = await this.doValidationVS(coded, valueSet, txp, mode.mode, mode.issuePath);
    if (req) {
      req.logInfo = this.usedSources.join("|") + txp.logInfo();
    }
    return res;
  }
  /**
   * Handle an instance-level ValueSet $validate-code request
   * GET/POST /ValueSet/{id}/$validate-code
   */
  async handleValueSetInstance(req, res) {
    try {
      const {id} = req.params;
      const params = this.buildParameters(req);
      this.log.debug(`ValueSet/${id}/$validate-code with params:`, params);

      // Handle tx-resource and cache-id parameters
      await this.setupAdditionalResources(params);

      let txp = new TxParameters(this.languages, this.i18n, true);
      txp.readParams(params);
      for (const item of txp.supplements) this.requiredSupplements.add(item);

      // Get the ValueSet by id
      const valueSet = await this.provider.getValueSetById(this.opContext, id);
      this.seeSourceVS(valueSet, id);
      if (!valueSet) {
        return res.status(422).json(this.operationOutcome('error', 'not-found',
          `ValueSet/${id} not found`));
      }

      // Extract coded value
      let mode = { mode : null };
      const coded = this.extractCodedValue(params, false, mode, txp);
      if (!coded) {
        return res.status(400).json(this.operationOutcome('error', 'invalid',
          this.opContext.i18n.translate('VALIDATE_NO_CODE_VS', this.opContext.HTTPLanguages, [])));
      }

      // Perform validation
      const result = await this.doValidationVS(coded, valueSet, txp, mode.mode, mode.issuePath);
      req.logInfo = this.usedSources.join("|")+txp.logInfo();
      return res.json(result);

    } catch (error) {
      this.log.error(error);
      debugLog(error);
      return res.status(error.statusCode || 500).json(this.errorOutcome(error));
    }
  }

  // ========== Resource Resolution ==========

  /**
   * Resolve the CodeSystem to validate against
   * @param {Object} params - Parameters resource
   * @param {string|null} id - Instance id (if instance-level request)
   * @returns {CodeSystemProvider|null} CodeSystem resource (wrapper or JSON)
   */
  async resolveCodeSystem(params, txParams, coded, mode) {
    // Check for codeSystem resource parameter
    const csResource = this.getResourceParam(params, 'codeSystem');
    if (csResource) {
      let cs = getCachedWrapper(csResource, 'R5', 'CodeSystem');
      if (!cs) {
        cs = new CodeSystem(csResource);
        setCachedWrapper(csResource, cs);
      }
      return FhirCodeSystemProvider.create(this.opContext, cs, []); // todo: supplements
    }
    let path = coded == null ? null : this.systemPath(mode);
    let fromCoded = false;
    // Check for url parameter
    let url = this.getStringParam(params, 'url');
    if (!url && coded.system) {
      fromCoded = true;
      url = coded.system;
    }
    if (!url) {
      return null;
    }

    let issue = null;
    if (!isAbsoluteUrl(url)) {
      let m = this.i18n.translate('Terminology_TX_System_Relative', txParams.HTTPLanguages, [url]);
      issue = new Issue('error', 'invalid', path, 'Terminology_TX_System_Relative', m, 'invalid-data');
    }

    let version = this.getStringParam(params, 'version');
    if (!version && fromCoded) {
      version = coded.version;
    }
    this.checkNoSupplementWithCodeSystemUrl(url);
    version = this.determineVersionBase(url, version, txParams);

    // First check additional resources. Either way, the supplements are the ones that fit the
    // version the code system turns out to be, not just the version asked for (#387)
    const fromAdditional = this.findInAdditionalResources(url, version, 'CodeSystem', false);
    if (fromAdditional) {
      return this.buildWithSupplements(url, version, this.requiredSupplements,
        (supplements) => this.provider.createCodeSystemProvider(this.opContext, fromAdditional, supplements));
    } else {

      let csp = await this.buildWithSupplements(url, version, this.requiredSupplements, async (supplements) => {
        const p = await this.provider.getCodeSystemProvider(this.opContext, url, version, supplements);
        // released at the end of the operation, like the providers findCodeSystem() returns
        this.opContext.registerProvider(p);
        return p;
      });
      if (csp) {
        return csp;
      } else {
        let vs = await this.findValueSet(url, version, null);
        if (vs) {
          let msg = this.i18n.translate('Terminology_TX_System_ValueSet2', txParams.HTTPLanguages, [url]);
          throw new Issue('error', 'invalid', path, 'Terminology_TX_System_ValueSet2', msg, 'invalid-data');
        } else if (version) {
          let vl = await this.listVersions(url);
          if (vl.length == 0) {
            throw new Issue("error", "not-found", this.systemPath(mode), 'UNKNOWN_CODESYSTEM_VERSION_NONE', this.opContext.i18n.translate('UNKNOWN_CODESYSTEM_VERSION_NONE', this.opContext.HTTPLanguages, [url, version]), 'not-found', 422).setUnknownSystem(url).addIssue(issue);
          } else {
            throw new Issue("error", "not-found", this.systemPath(mode), 'UNKNOWN_CODESYSTEM_VERSION', this.opContext.i18n.translate('UNKNOWN_CODESYSTEM_VERSION', this.opContext.HTTPLanguages, [url, version, this.presentVersionList(vl)]), 'not-found', 422).setUnknownSystem(url + "|" + version).addIssue(issue);
          }
        } else {
          throw new Issue("error", "not-found", this.systemPath(mode), 'UNKNOWN_CODESYSTEM', this.opContext.i18n.translate('UNKNOWN_CODESYSTEM', this.opContext.HTTPLanguages, [url]), 'not-found', 422).setUnknownSystem(url).addIssue(issue);
        }
      }
    }
  }

  /**
   * Resolve the ValueSet to validate against
   * @param {Object} params - Parameters resource
   * @param {string|null} id - Instance id (if instance-level request)
   * @returns {Object|null} ValueSet resource (wrapper or JSON)
   */
  async resolveValueSet(params, txParams) {
    // Check for valueSet resource parameter
    const vsResource = this.getResourceParam(params, 'valueSet');
    if (vsResource) {
      this.seeSourceVS(vsResource);
      let vs = getCachedWrapper(vsResource, 'R5', 'ValueSet');
      if (!vs) {
        vs = new ValueSet(vsResource);
        setCachedWrapper(vsResource, vs);
      }
      return vs;
    }

    // Check for url parameter
    const url = this.getStringParam(params, 'url');
    if (url) {
      const version = this.determineVersionBase(url, this.getStringParam(params, 'valueSetVersion'), txParams);

      // First check additional resources
      const fromAdditional = this.findInAdditionalResources(url, version, 'ValueSet', false);
      if (fromAdditional) {
        return fromAdditional;
      }
      // an implicit VCL value set (worker.findValueSet)
      if (url.startsWith(VCL_URI)) {
        const vs = this.implicitVclValueSet(url);
        this.seeSourceVS(vs, url);
        return vs;
      }

      // an implicit value set in the generic form is drawn from the code system version the
      // request asks for (system-version and the like)
      const systemVersionFor = txParams && txParams.requestedSystemVersion
        ? (system) => txParams.requestedSystemVersion(system)
        : null;
      let vs = await this.provider.findValueSet(this.opContext, url, version, systemVersionFor);
      this.seeSourceVS(vs, url);
      if (vs == null) {
        throw new Issue('error', 'not-found', null, 'Unable_to_resolve_value_Set_', this.i18n.translate('Unable_to_resolve_value_Set_', params.HTTPLanguages, [url+(version ? "|"+version : "")]), 'not-found', 422);
      } else {
        return vs;
      }
    }

    return null;
  }

  // ========== Coded Value Extraction ==========

  /**
   * Extract the coded value to validate as a CodeableConcept
   * @param {Object} params - Parameters resource
   * @param {string} mode - 'cs' for CodeSystem, 'vs' for ValueSet
   * @param {Object} txp - the operation parameters. inferSystem is cleared on these unless the
   *   code parameter is the one being validated - see below
   * @returns {Object|null} CodeableConcept or null
   */
  extractCodedValue(params, isCs, mode, txp) {
    // inferSystem is defined for the code parameter only: it does not apply to a Coding, nor to
    // the codings of a CodeableConcept. Those carry their own system (or fail to), and a server
    // that inferred one here would be answering about a code the caller never named
    const noInfer = () => { if (txp) { txp.inferSystem = false; } };

    // Priority 1: codeableConcept parameter
    const cc = this.getCodeableConceptParam(params, 'codeableConcept');
    if (cc) {
      mode.mode = 'codeableConcept';
      mode.issuePath = "CodeableConcept";
      noInfer();
      return cc;
    }

    // Priority 2: coding parameter
    const coding = this.getCodingParam(params, 'coding');
    if (coding) {
      mode.mode = 'coding';
      mode.issuePath = "Coding";
      noInfer();
      return {coding: [coding]};
    }

    // Priority 3: individual parameters (code required)
    const code = this.getStringParam(params, 'code');
    if (code) {
      mode.mode = 'code';
      mode.issuePath = "";
      // For CodeSystem mode: url/version
      // For ValueSet mode: system/systemVersion
      let system, version;
      if (isCs) {
        system = this.getStringParam(params, 'url');
        if (!system) {
          system = this.getStringParam(params, 'system');

        }
        version = this.getStringParam(params, 'version');
      } else {
        system = this.getStringParam(params, 'system');
        version = this.getStringParam(params, 'systemVersion');
      }
      const display = this.getStringParam(params, 'display');

      if (!system && !this.getStringParam(params, 'inferSystem')) {
        return null;
      }
      const codingObj = {code};
      if (system) codingObj.system = system;
      if (version) codingObj.version = version;
      if (display) codingObj.display = display;

      return {coding: [codingObj]};
    }

    return null;
  }

  // ========== Validation Logic ==========

  /**
   * Perform CodeSystem validation
   * @param {Object} coded - CodeableConcept to validate
   * @param {Object} codeSystem - CodeSystem to validate against
   * @param {Object} params - Full parameters
   * @returns {Object} Parameters resource with result
   */
  async doValidationCS(coded, codeSystem, params, mode) {
    this.deadCheck('doValidationCS');
    this.params = params;

    let vs = this.makeVsForCS(codeSystem);

    // The checker isn't prepared (there is no real value set to analyse), and preparing is
    // where the supplements asked for with useSupplement are found. So note the ones the code
    // system has here, or every useSupplement on CodeSystem/$validate-code is reported as
    // missing, even when the supplement was passed in tx-resource
    for (const s of this.requiredSupplements) {
      if (codeSystem.hasSupplement(s)) {
        this.usedSupplements.add(s);
      }
    }

    // Seed the already-resolved CodeSystemProvider so ValueSetChecker.checkCodeableConcept
    // and checkConceptSet reuse it in O(1) without repeating supplement resolution & lookup.
    // Skip seeding if required supplements were requested but not attached (e.g. inline codeSystem).
    if (this.requiredSupplements.size === 0 || (codeSystem.supplements && codeSystem.supplements.length > 0)) {
      this.seedResolvedCodeSystem(codeSystem, this.requiredSupplements);
    }

    // Create and prepare checker
    const checker = new ValueSetChecker(this, vs, params);

    // Perform validation
    const result = await checker.checkCodeableConcept(mode.issuePath, coded, mode.mode);

    // Add diagnostics if requested
    if (params.diagnostics) {
      result.jsonObj.parameter.push({name: 'diagnostics', valueString: this.opContext.diagnostics()});
    }

    return result.jsonObj;
  }

  makeVsForCS(codeSystem) {
    let vs = {
      resourceType: "ValueSet",
      internallyDefined : true,
      status: 'active',
      url : codeSystem.valueSet() ? codeSystem.valueSet() : codeSystem.system()+"/vs",
      compose : {
        "include" : [{
          system: codeSystem.system()
        }]
      }
    };
    if (codeSystem.version()) {
      vs.version = codeSystem.version();
      vs.compose.include[0].version = codeSystem.version();
    }
    return new ValueSet(vs);
  }

  /**
   * Perform ValueSet validation
   * @param {Object} coded - CodeableConcept to validate
   * @param {Object} valueSet - ValueSet to validate against
   * @param {Object} params - Full parameters
   * @returns {Object} Parameters resource with result
   */
  async doValidationVS(coded, valueSet, params, mode, issuePath) {
    this.deadCheck('doValidationVS');
    this.params = params;

    // Create and prepare checker (it reads the value set's own supplements)
    const checker = new ValueSetChecker(this, valueSet, params);
    try {
      await checker.prepare();
    } catch (error) {
      // as in handleCodeSystemInner: an Issue is the result, anything else the handler logs
      debugLog(error);
      if (!(error instanceof Issue) || error.isHandleAsOO()) {
        throw error;
      } else {
        return await this.handlePrepareError(error, coded, mode, params);
      }
    }

    // Perform validation
    const result = await checker.checkCodeableConcept(issuePath, coded, mode);

    // Add diagnostics if requested
    if (params.diagnostics) {
      result.jsonObj.parameter.push({name: 'diagnostics', valueString: this.opContext.diagnostics()});
    }

    return result.jsonObj;
  }

  /**
   * Get a boolean parameter value
   * @private
   */
  _getBoolParam(params, name, defaultValue) {
    if (!params?.parameter) return defaultValue;
    const p = params.parameter.find(param => param.name === name);
    if (!p) return defaultValue;
    if (p.valueBoolean !== undefined) return p.valueBoolean;
    if (p.valueString !== undefined) return p.valueString === 'true';
    return defaultValue;
  }

  // /**
  //  * Find a ValueSet by URL
  //  * @param {string} url - ValueSet URL
  //  * @param {string} [version] - ValueSet version
  //  * @returns {Object|null} ValueSet resource or null
  //  */
  // async findValueSet(url, version = null) {
  //   // First check additional resources
  //   const found = this.findInAdditionalResources(url, version || '', 'ValueSet', false);
  //   if (found) {
  //     return found;
  //   }
  //
  //   // Then check provider
  //   return await this.provider.findValueSet(this.opContext, url, version);
  // }

  /**
   * Get display text for a code (stub implementation for doValidationCS)
   * @private
   */
  getDisplayForCode(code) {
    const displays = {
      'male': 'Male',
      'female': 'Female',
      'unknown': 'Unknown',
      'other': 'Other'
    };
    return displays[code] || code;
  }

  /**
   * Build the validation result Parameters resource
   */
  buildValidationResult(result, message, display, coded) {
    const parameters = {
      resourceType: 'Parameters',
      parameter: [
        {name: 'result', valueBoolean: result}
      ]
    };

    if (message) {
      parameters.parameter.push({name: 'message', valueString: message});
    }

    if (display && result) {
      parameters.parameter.push({name: 'display', valueString: display});
    }

    // Include the code that was validated
    if (coded.coding && coded.coding.length > 0) {
      const coding = coded.coding[0];
      if (coding.code) {
        parameters.parameter.push({name: 'code', valueCode: coding.code});
      }
      if (coding.system) {
        parameters.parameter.push({name: 'system', valueUri: coding.system});
      }
      if (coding.version) {
        parameters.parameter.push({name: 'version', valueString: coding.version});
      }
    }

    return parameters;
  }

  /**
   * Build an OperationOutcome
   */
  operationOutcome(severity, code, message, txIssueType = null) {
    // the shared builder, so that every outcome has details.text and a tx-issue-type coding
    return buildOperationOutcome(severity, code, message, txIssueType);
  }


  async handlePrepareError(error, coded, mode, txp) {
    let op = new OperationOutcome();
    op.addIssue(error);
    // a CodeableConcept none of whose codings' systems is known: one issue for each, chained to
    // the first (see resolveCodeSystemForCoded)
    const unknown = [error, ...error.issues].filter(i => i.unknownSystem);
    const unknownSystems = [...new Set(unknown.map(i => i.unknownSystem))];
    const extra = this.ecosystemIssues(unknownSystems, error.level === 'error' ? 'error' : 'warning');
    for (const iss of extra) {
      op.addIssue(iss);
    }
    let p = new Parameters();
    p.addParamResource('issues', op.jsonObj);
    p.addParamBool('result', false);
    p.addParamStr('message', [...new Set([error.message, ...unknown.map(i => i.message),
      ...extra.filter(i => i.level === 'error').map(i => i.message)])].join('; '));
    if (!mode || !coded) {
      // nothing to add
    } else if (mode == 'codeableConcept') {
      p.addParam('codeableConcept', 'valueCodeableConcept', coded);
    } else if (coded.coding) {
      if (coded.coding[0].system) {
        p.addParamUri('system', coded.coding[0].system)
      }
      if (coded.coding[0].version) {
        p.addParamStr('version', coded.coding[0].version)
      } else if (coded.coding[0].system) {
        try {
          let cs = await this.findCodeSystem(coded.coding[0].system, null, txp);
          if (cs && cs.version()) {
            p.addParamStr('version', cs.version());
          }
        } catch (e) {
          // nothing. not interested.
        }
      }
      if (coded.coding[0].code) {
        p.addParamCode('code', coded.coding[0].code)
      }
    }
    for (const us of unknownSystems) {
      p.addParamCanonical("x-caused-by-unknown-system", us);
    }
    return p.jsonObj;
  }

  isValidating() {
    return true;
  }

}

module.exports = {
  ValidateWorker,
  ValueSetChecker,
  ValidationCheckMode,
};