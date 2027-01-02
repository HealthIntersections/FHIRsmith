/* eslint-disable no-unused-vars */

const assert = require('assert');
const {CodeSystem, CodeSystemContentMode, SupplementDisplays} = require("../library/codesystem");
const {Languages, Language, LanguageDefinitions} = require("../../library/i18n/languages");
const { OperationContext } = require("../operation-context");
const {Extensions} = require("../library/extensions");
const {validateParameter, validateArrayParameter} = require("../../library/utils/utilities");
const {I18nSupport} = require("../../library/i18n/i18nsupport");
const {VersionUtilities} = require("../../library/fhir/version-utilities");
const { Issue } = require("../library/operation-outcome");
const regexUtilities = require("../../library/utils/regex-utilities");
const { SupplementTextIndex } = require("../library/supplement-text-index");
const { NameIndex } = require("../library/text-match");

// the text index of each in-memory concept list (_searchConceptList): built once, on the first
// text filter, and kept as long as the list is
const CONCEPT_LIST_INDEXES = new WeakMap();

// tx.fhir.org, 2026-12: _hasAnySupplementDisplays walked every concept of every supplement on each
// call, parsing the language of each display designation, and searchLanguage calls it once for
// each language a request names: an $expand of LOINC with a big supplement held the event loop
// for 1.2 s. What a supplement has is gathered as its maps are built (CodeSystem
// supplementDisplays); for one whose maps weren't, or that has changed size since, it's gathered
// here once and kept with it
const SUPPLEMENT_DISPLAYS = new WeakMap();

function supplementSize(supplement) {
  return supplement.codeMap instanceof Map ? supplement.codeMap.size : supplement.getAllConcepts().length;
}

/** What a supplement has in the way of displays, worked out once */
function supplementDisplays(supplement) {
  const size = supplementSize(supplement);
  const built = supplement.supplementDisplays;
  if (built && built.size === size) {
    return built;
  }
  let summary = SUPPLEMENT_DISPLAYS.get(supplement);
  if (!summary || summary.size !== size) {
    summary = SupplementDisplays.of(supplement, size);
    SUPPLEMENT_DISPLAYS.set(supplement, summary);
  }
  return summary;
}

/**
 * For documentation, see cs-api.md
 */
class FilterExecutionContext {
  filters = [];
  forIterate = false;

  constructor(forIterate) {
    this.forIterate = forIterate;
  }
}

// include filters that select by concept: one that names a code the code system doesn't have is
// reported by the workers (expand.js ValueSetExpander.#filterNamesUnknownCode, validate.js
// filterNamesUnknownCode)
const UNKNOWN_CONCEPT_FILTER_PROPS = new Set(['concept', 'code']);
const UNKNOWN_CONCEPT_FILTER_OPS = new Set(['=', 'is-a', 'is-not-a', 'descendent-of', 'child-of', 'descendent-leaf', 'generalizes', 'in']);

/**
 * The codes an include filter that selects by concept names: its value, or for `in`, each code
 * of its comma separated list. [] for any other filter. This is the default of
 * CodeSystemProvider.filterConceptCodes; a provider whose other filter properties take codes
 * as values (SNOMED CT: moduleId, attributes) says more
 * @param {Object} fc - the filter (property, op, value)
 * @returns {string[]}
 */
function filterConceptCodes(fc) {
  if (!fc || !fc.value || !UNKNOWN_CONCEPT_FILTER_PROPS.has(fc.property) || !UNKNOWN_CONCEPT_FILTER_OPS.has(fc.op)) {
    return [];
  }
  if (fc.op === 'in') {
    return String(fc.value).split(',').map(c => c.trim()).filter(c => c.length > 0);
  }
  return [fc.value];
}

class CodeSystemProvider {

  /**
   * {OperationContext} The context in which this is executing
   */
  opContext;

  /**
   * @type {CodeSystem[]}
   */
  supplements;

  /**
   * The languages displays are in (display(), the supplements' displays): those the request asked
   * for. Accept-Language unless the operation says otherwise - $lookup's displayLanguage (A14).
   * opContext.langs is still what messages are in
   * @type {Languages|null}
   */
  _displayLanguages = null;

  /** @returns {Languages} the languages displays are in (see _displayLanguages) */
  displayLanguages() {
    return this._displayLanguages || this.opContext.langs;
  }

  /**
   * The languages displays are to be in, for an operation that has its own (displayLanguage);
   * a wildcard is left out - display() takes the code system's display when nothing matches
   * @param {Languages|null} languages
   */
  useDisplayLanguages(languages) {
    if (!languages) {
      this._displayLanguages = null;
      return;
    }
    const langs = new Languages(languages.definitions || null);
    for (const l of languages.languages || languages) {
      if (l && l.code !== '*') {
        langs.add(l);
      }
    }
    this._displayLanguages = langs;
  }

  constructor(opContext, supplements = null) {
    this.opContext = opContext;
    this.supplements = supplements;
    this._ensureOpContext(opContext);
    this._validateSupplements();
  }

  _ensureOpContext(opContext) {
    assert(opContext && opContext instanceof OperationContext, "opContext is not an instance of OperationContext");
  }

  /**
   * Validates that supplements are CodeSystem instances
   * @private
   */
  _validateSupplements() {
    if (!this.supplements) return;

    if (!Array.isArray(this.supplements)) {
      throw new Error('Supplements must be an array');
    }

    this.supplements.forEach((supplement, index) => {
      if (!(supplement instanceof CodeSystem)) {
        throw new Error(`Supplement ${index} must be a CodeSystem instance, got ${typeof supplement}`);
      }
      // a supplement changes what the code system says, so one with implicit rules or a modifier
      // extension the server doesn't understand can't be used (whatever provider it supplements)
      Extensions.checkNoImplicitRules(supplement, 'CODESYSTEM_IMPLICIT_RULES_UNKNOWN', 'code system', supplement.vurl);
      Extensions.checkNoModifiersAnywhere(supplement, 'CODESYSTEM_MODIFIER_EXTENSION_UNKNOWN', 'code system', supplement.vurl);
    });
  }

  /**
   * Validates that no attached supplement explicitly declares a caseSensitive value
   * that contradicts this code system's case sensitivity. Called after provider
   * initialization (once isCaseSensitive() and vurl() are ready).
   * @protected
   */
  _validateSupplementCaseSensitivity() {
    if (!this.supplements || this.supplements.length === 0) {
      return;
    }
    const baseCS = this.isCaseSensitive();
    for (const supplement of this.supplements) {
      if (supplement.jsonObj.caseSensitive !== undefined && Boolean(supplement.jsonObj.caseSensitive) !== baseCS) {
        throw new Issue(
          'error',
          'invalid',
          'CodeSystem.caseSensitive',
          'CODESYSTEM_CS_SUPP_CASE_SENSITIVE',
          this.opContext.i18n.translate('CODESYSTEM_CS_SUPP_CASE_SENSITIVE', this.opContext.langs,
            [supplement.vurl, String(supplement.jsonObj.caseSensitive), this.vurl(), String(baseCS)]),
          'invalid-data',
          422
        ).handleAsOO(422);
      }
    }
  }

  /**
   * @section Metadata for the code system
   */

  /**
   * The name of the code system (CodeSystem.name, or the provider's equivalent). Every
   * provider should override this; the fallback is the versioned uri, which is not a name,
   * and a provider that forgets ends up reporting
   * "http://snomed.info/sct|http://snomed.info/sct/731000124108/version/20230301" where
   * the others report "LOINC".
   * @returns {string} name of the code system
   */
  name() { return this.system() + (this.version() ? "|"+this.version() : "") }

  /**
   * What $lookup reports as its `name` parameter - "a display name for the code system".
   * That is the title, translated into the request's language where the provider can,
   * falling back to name(). Only $lookup uses this; everything else keeps using name().
   * The default has no title to offer, so it is name().
   * @param {Languages} [languages] - the request's working languages (displayLanguage, else
   *   Accept-Language)
   * @returns {string} display name for the code system
   */
  // eslint-disable-next-line no-unused-vars
  lookupName(languages) { return this.name(); }

  /**
   * A second, shorter form of the code that some code systems also carry - ICD-11's short
   * classification code (1A00) beside its code, the entity uri. $validate-code reports it as
   * the classificationCode output parameter when the request used the code itself, and
   * $expand always reports it as a contains property. Null (the default) when there is none.
   * @param {CodeSystemProviderContext} context
   * @returns {Promise<string|null>}
   */
  // eslint-disable-next-line no-unused-vars
  async classificationCode(context) { return null; }

  /**
   * The classificationCode $validate-code reports for a code as it was given: by default the
   * concept's classificationCode, whatever spelling was used.
   * @param {CodeSystemProviderContext} context the concept the code located
   * @param {string} code the code as given
   * @returns {Promise<string|null>}
   */
  // eslint-disable-next-line no-unused-vars
  async reportedClassificationCode(context, code) { return this.classificationCode(context); }

  /**
   * The code to put in an expansion for a concept the value set enumerated as `requested`.
   * The default keeps the value set's own spelling; a code system whose normal form differs
   * from what a value set may write (ICD-11: short code vs entity uri) returns code().
   * @param {CodeSystemProviderContext} context
   * @param {string} requested - the code as the value set wrote it
   * @returns {Promise<string>}
   */
  // eslint-disable-next-line no-unused-vars
  async expansionCode(context, requested) { return requested; }

  /**
   * Properties an expansion carries on every contains entry whatever the request asked
   * for (each must also come back from properties()). None by default.
   * @returns {string[]}
   */
  mandatoryExpansionProperties() { return []; }

  /**
   * Check the extensions on a Coding that this code system defines - ICD-11's
   * classificationCode, say. Called by $validate-code once the coding's code has validated.
   * Extensions the code system does not define are not its business, and are ignored.
   *
   * @param {Object} coding the Coding as given
   * @param {CodeSystemProviderContext} context the concept the code located
   * @returns {Promise<{index: number, msgId: string, params: string[]}[]>} one entry per problem,
   *   naming the extension (its index in coding.extension) and the message; none by default
   */
  // eslint-disable-next-line no-unused-vars
  async checkCodingExtensions(coding, context) { return []; }

  /**
   * Things $validate-code should say about a code that is valid - for a postcoordinated
   * expression, say, a qualifier the grammar allows but a rule of the code system does not
   * (ICD-11: two values on an axis that takes one).
   *
   * @param {CodeSystemProviderContext} context the concept the code located
   * @param {string} code the code as the client wrote it
   * @returns {Promise<{severity: string, msgId: string, params: string[]}[]>} none by default
   */
  // eslint-disable-next-line no-unused-vars
  async codeIssues(context, code) { return []; }

  /**
   * @returns {string} uri for the code system
   */
  system() { throw new Error("Must override"); }

  /**
   * @returns {string} version for the code system
   */
  version() { throw new Error("Must override"); }

  vurl() {
    if (this.version()) {
      return this.system()+ "|"+ this.version();
    } else {
      return this.system();
    }
  }
  /**
   * @returns {string} default language for the code system
   */
  defLang() { return 'en' }

  /**
   * @returns {CodeSystemContentMode} content mode for the CodeSystem
   */
  contentMode() { return CodeSystemContentMode.Complete; }

  /**
   * @returns {integer} agreed limitation of expansions (see CPT). 0 means no limitation
   */
  expandLimitation() { return 0; }

  /**
   * @returns {string} description for the code system
   */
  description() { throw new Error("Must override"); }

  /**
   * @returns {string} source package for the code system, if known
   */
  sourcePackage() { return null; }

  /**
   * A statement to be made to the client whenever an operation's output has content from this code
   * system (a licence or copyright notice), in plain text: the server sends it in an
   * X-Copyright-Statement header, and at the foot of the page when the response is a page
   * (tx/library/client-statements.js). Null (the default): none. A provider that has one calls
   * _noteContent() each time it hands out a concept: a provider that was only consulted (a code
   * that isn't there, a value set include for another code system) makes no statement
   * @returns {string|null}
   */
  clientStatement() { return null; }

  /**
   * This provider is handing out a concept (located, iterated, in a filter): its clientStatement,
   * if any, is to be made to the client. Every time, not once: the operation may be recording the
   * statements of part of its work (OperationContext.recordClientStatements, the expansion cache)
   */
  _noteContent() {
    if (this._clientStatement === undefined) {
      this._clientStatement = this.clientStatement();
    }
    if (this._clientStatement) {
      this.opContext.addClientStatement(this._clientStatement);
    }
  }

  /**
   * @returns {integer} total number of concepts in the code system
   */
  totalCount() { throw new Error("Must override"); }

  /**
   * The number of codes an "all codes" expansion of this code system would
   * contain, computed WITHOUT materialising them - used by the count=0 (count
   * only) expansion fast path. `excludeInactive` mirrors the expansion's
   * active-only handling. Defaults to totalCount(); providers that distinguish
   * active from inactive override this to honour excludeInactive. Returns null
   * when excludeInactive is asked for and the provider can't count that way
   * (the caller then walks the codes)
   * @param {boolean} excludeInactive
   * @returns {integer|null}
   */
  async countAllCodes(excludeInactive) {
    return excludeInactive ? null : await this.totalCount();
  }

  /**
   * @returns {CodeSystem.property[]} defined properties for the code system
   */
  propertyDefinitions() { return null; }

  /**
   * returns true if the code system cannot be completely enumerated - e.g. it has a grammar
   * @returns {boolean}
   */
  isNotClosed() {
    return false;
  }

  /**
   * Why an expansion of all of the code system is not closed even though every code it defines
   * is in it - e.g. it reserves code spaces for users to define their own codes
   * (codesystem-reservedCodeSpace), and those codes can't be listed - or null when it is closed
   * (as far as this is concerned: see isNotClosed() for grammars)
   * @returns {string|null}
   */
  openCodeSpaceReason() {
    return null;
  }

  /**
   * returns false if the code system cannot be iterated / enumerated in any
   * meaningful sense - as distinct from isNotClosed(), which marks a code system
   * that has a grammar whose base set may still be partially expanded. An
   * expansion that would need to iterate a system for which this is false
   * returns an OperationOutcome rather than attempting the iteration.
   * @returns {boolean}
   */
  canBeExpanded() {
    return true;
  }

  /**
   * returns true if the code system is case sensitive when comparing codes.
   * this is true by default
   *
   * @returns {boolean}
   */
  isCaseSensitive() {
    return true;
  }

  /**
   * @param {Languages} languages language specification
   * @returns {boolean} defined properties for the code system
   */
  hasAnyDisplays(languages) {
    const langs = this._ensureLanguages(languages);
    return langs.isEnglishOrNothing();
  }

  resourceLanguageMatches(resource, languages, ifNoLang = false) {
    if (resource.language) {
      const resourceLang = new Language(resource.language);
      for (const requestedLang of languages) {
        if (resourceLang.matchesForDisplay(requestedLang)) {
          return true;
        }
      }
    } else {
      return ifNoLang;
    }
  }

  /**
   * The language a text filter ($expand filter) searches. A text filter matches a code's
   * displays and designations in one language only (the same rule as for the SNOMED CT display
   * filter): the first language the request names (displayLanguage, else Accept-Language) that
   * the code system - or a supplement in use - has displays in, else the code system's default
   * language. Matching is at the language subtag level: de-DE searches all German.
   *
   * @param {Languages|null} languages - what the request asked for
   * @returns {Language}
   */
  searchLanguage(languages) {
    for (const lang of (languages && languages.languages) || []) {
      if (!lang || !lang.language || lang.code === '*') {
        continue;
      }
      const one = new Languages();
      one.add(lang);
      if (this.hasAnyDisplays(one) || this._hasSupplementText(lang)) {
        return lang;
      }
    }
    return new Language(this.defLang());
  }

  /**
   * Whether a supplement in use has any display or designation (of any use) in the language
   *
   * @param {Language} lang
   * @returns {boolean}
   */
  _hasSupplementText(lang) {
    // the languages a supplement has text in are worked out once (SupplementTextIndex)
    return (this.supplements || []).some(s => SupplementTextIndex.of(s, this.defLang()).hasText(lang));
  }

  /**
   * Whether text in language `code` (a tag; empty means `fallback`) is in the search language
   *
   * @param {string|Language|null} code
   * @param {Language} searchLang - from searchLanguage()
   * @param {string} [fallback] - the language of text that doesn't say
   * @returns {boolean}
   */
  static inSearchLanguage(code, searchLang, fallback = 'en') {
    // only the primary subtag counts, so the tag isn't parsed (this is asked of every display
    // and designation a text search looks at); compared without regard to case, as BCP 47 says
    return SupplementTextIndex.languageOf(code, fallback) === SupplementTextIndex.languageOf(searchLang, 'en');
  }

  /**
   * The codes whose displays or designations in a supplement in use, in the search language,
   * pass a text filter - a supplement's designations are searched like the code system's own,
   * so every word of the filter must match (as LOINC's and SNOMED CT's own text search need)
   *
   * Answered from each supplement's text index (SupplementTextIndex), built once per
   * supplement: stemming every display of a large supplement (a global language pack has one
   * for every code) for each search held the event loop for about a second.
   *
   * @param {SearchFilterText} filter
   * @param {Language} searchLang - from searchLanguage()
   * @param {Map<string, string>} [sources] - filled in: code -> the supplement (vurl) that matched it
   *   first, so that the caller can report a supplement whose matches it uses (used-supplement)
   * @returns {Promise<Set<string>>}
   */
  async _supplementSearchCodes(filter, searchLang, sources = null) {
    const codes = new Set();
    for (const supplement of this.supplements || []) {
      const matches = await SupplementTextIndex.of(supplement, this.defLang()).searchTexts(filter, searchLang);
      for (const [code, texts] of matches) {
        if (codes.has(code)) {
          continue;
        }
        // a text that only repeats the code system's own display (a language pack that copies
        // the English names alongside its own, to make it easier to maintain) says nothing the
        // code system's own search doesn't: it is left out, so the two can't disagree over it
        const root = await this._rootDisplay(code);
        if (root && texts.every(t => CodeSystemProvider.sameText(t, root))) {
          continue;
        }
        codes.add(code);
        if (sources) {
          sources.set(code, supplement.vurl);
        }
      }
    }
    return codes;
  }

  /**
   * The code's own display in the code system, without what supplements give it, for leaving
   * out of a text search a supplement's text that only repeats it; null if the provider doesn't
   * say (then nothing is left out)
   * @param {string} code
   * @returns {Promise<string|null>}
   */
  // eslint-disable-next-line no-unused-vars
  async _rootDisplay(code) {
    return null;
  }

  /** Whether two texts are the same, but for case and white space */
  static sameText(a, b) {
    const norm = (s) => String(s).trim().replace(/\s+/g, ' ').toLowerCase();
    return norm(a) === norm(b);
  }

  /**
   * Note on a filter context that a supplement in use gave a text filter some of its codes: the
   * expansion reports it as used (used-supplement), whatever it shows of the codes' displays
   */
  static noteSupplementUsed(filterContext, vurl) {
    if (filterContext && vurl) {
      (filterContext.usedSupplements ??= new Set()).add(vurl);
    }
  }

  _hasAnySupplementDisplays(languages) {
    // Check if any supplements have displays in the requested languages
    if (this.supplements) {
      const summaries = this.supplements.map((s) => supplementDisplays(s));
      // displays have preference: a supplement in the language with any display
      for (let i = 0; i < this.supplements.length; i++) {
        if (summaries[i].anyDisplay && this.resourceLanguageMatches(this.supplements[i].jsonObj, languages, false)) {
          return true;
        }
      }
      // then the languages of designations with a display use
      for (const summary of summaries) {
        for (const designationLang of summary.languages()) {
          for (const requestedLang of languages) {
            if (designationLang.matchesForDisplay(requestedLang)) {
              return true;
            }
          }
        }
      }
    }
    return false; // nothing in the supplements
  }

  /**
   * @returns {boolean} true if there's a heirarchy
   */
  hasParents() { return false; }

  /**
   * @returns {string|null} what the code system's hierarchy means (CodeSystem.hierarchyMeaning: is-a,
   *   part-of, grouped-by, classified-with), if it says; null means is-a
   */
  hierarchyMeaning() { return null; }

  /**
   * @returns {string} true if the code system nominates an enumeration to use in place of iterating (UCUM)
   */
  specialEnumeration() { return null; }

  /**
   * Whether the code system's displays are only advisory (UCUM): they don't have the standing of
   * other code systems' displays. A display that doesn't match one is only a hint (information),
   * not a warning or error, and when a value set gives its own display for a code, the code
   * system's display isn't returned alongside it in an expansion as the correct one
   * @returns {boolean}
   */
  displaysAreOnlyAdvisory() { return false; }

  /**
   * @param {string} url the supplement of interest
   * @returns {boolean} true if the nominated supplement is in scope
   */
  hasSupplement(url) {
    if (!this.supplements) return false;
    return this.supplements.some(supp => supp.url === url || supp.vurl === url);
  }

  /**
   * @param {boolean} globals - whether to include global supplements (which $expand only reports
   *   when they contribute something)
   * @returns {string[]} all supplements in scope
   */
  listSupplements(globals) {
    return this.supplements ? this.supplements.filter(s => globals || !s.isGlobalSupplement()).map(s => s.vurl) : [];
  }

  /**
   * @returns {Feature[]} applicable Features
   */
  listFeatures() { return null; }

  /**
   * @param {string} checkVersion - first version
   * @param {string} actualVersion - second version
   * @returns {boolean} True if actualVersion is more detailed than checkVersion (for SCT)
   */
  versionIsMoreDetailed(checkVersion, actualVersion) {
     return false;
  }

  /**
   * @returns { {status, standardsStatus : String, experimental : boolean} } applicable Features
   */
  status() { return {}; }

  /**
   * @section Getting Information about the concepts in the CodeSystem
   */

  /**
   * @param {String | CodeSystemProviderContext} code
   * @returns {string} the correct code for the concept specified
   */
  async code(code) {throw new Error("Must override"); }

  /**
   * @param {String | CodeSystemProviderContext} code
   * @returns {string} the best display given the languages in the operation context
   */
  async display(code) {
    throw new Error("Must override");
  }

  /**
   * Synchronous check for whether a concept context already carries a non-empty base display
   * (without triggering a database or designations lookup). Used by ValueSetExpander to know
   * when a base display will beat a global supplement on wildcard/fallback language matching
   * without forcing eager detail loading. Providers that do not override return false.
   * @param {CodeSystemProviderContext} _context
   * @returns {boolean}
   */
  hasBaseDisplay(_context) {
    return false;
  }

  /**
   * Protected!
   *
   
   * @param {String} code
   * @returns {string} the best display given the languages in the operation context
   */
  /**
   * @param {string} code - a code users define (one in the code system's reserved code space)
   * @returns {string|null} the display an extension-codes supplement gives it, if one does
   */
  _extensionCodeDisplay(code) {
    const caseSensitive = this.isCaseSensitive();
    for (const supplement of this.supplements || []) {
      if (supplement.isExtensionCodes()) {
        const concept = supplement.getConceptByCode(code, caseSensitive);
        if (concept && concept.display) {
          return concept.display;
        }
      }
    }
    return null;
  }

  _displayFromSupplements(code) {
    assert(typeof code === 'string', 'code must be string');
    if (!this.supplements) {
      return null;
    }
    const caseSensitive = this.isCaseSensitive();
    const langs = this.displayLanguages();
    // displays have preference: one in a supplement whose language the request asked for
    for (const supplement of this.supplements) {
      if (this.resourceLanguageMatches(supplement.jsonObj, langs, false)) {
        const concept = supplement.getConceptByCode(code, caseSensitive);
        if (concept && concept.display) {
          return concept.display;
        }
      }
    }
    // then a designation for display in a language the request asked for, in any supplement - a
    // supplement's language says nothing about its designations' (a language pack may be declared
    // en, with de designations); one without a language is in its supplement's (A13)
    for (const supplement of this.supplements) {
      const concept = supplement.getConceptByCode(code, caseSensitive);
      for (const designation of (concept && concept.designation) || []) {
        const lang = designation.language || supplement.jsonObj.language;
        if (lang && CodeSystem.isUseADisplay(designation.use) && this.resourceLanguageMatches({ language: lang }, langs, false)) {
          return designation.value;
        }
      }
    }
    // still here? try again, for any non-language display
    for (const supplement of this.supplements) {
      if (!supplement.jsonObj.language) {
        const concept = supplement.getConceptByCode(code, caseSensitive);
        if (concept && concept.display) {
          return concept.display;
        }
      }
    }
    return null; // nothing in the supplements
  }

  /**
   
   * @param {string | CodeSystemProviderContext} code
   * @returns {string} the definition for the concept (if available)
   */
  async definition(code) {throw new Error("Must override"); }

  /**
   
   * @param {string | CodeSystemProviderContext} code
   * @returns {boolean} if the concept is abstract
   */
  async isAbstract(code) { return false; }

  /**
   
   * @param {string | CodeSystemProviderContext} code
   * @returns {boolean} if the concept is inactive
   */
  async isInactive(code) { return false; }

  /**
   
   * @param {string | CodeSystemProviderContext} code
   * @returns {boolean} if the concept is inactive
   */
  async isDeprecated(code) { return false; }

  /**
   
   * @param {string | CodeSystemProviderContext} code
   * @returns {string} status
   */
  async getStatus(code) { return null; }

  /**
   
   * @param {string | CodeSystemProviderContext} code
   * @returns {string} assigned itemWeight - if there is one
   */
  async itemWeight(code) { return null; }

  /**
   
   * @param {string | CodeSystemProviderContext} code
   * @returns {string} parent, if there is one
   */
  async parent(code) { return null; }

  /**
   * This is calleed if the designation is not marked with a usual use code indicating that it is considered as a display
   * @param designation
   * @returns {boolean}
   */
  isDisplay(designation) {
    return false;
  }

  /**
   * List the designations for a concept, adding them to `displays`.
   *
   * @param {string | CodeSystemProviderContext} code
   * @param {ConceptDesignations} displays - designation list to add to
   * @param {boolean} [significantOnly=false] - when true, emit only the
   *   designations that are significant for a value set expansion (the display,
   *   and - for code systems that distinguish them - the fully specified name
   *   and the preferred term), rather than every designation. This narrows which
   *   designations are emitted, NOT which languages: the display for a request is
   *   chosen downstream by preferredDesignation(displayLanguage), so a provider
   *   that emits significant designations for one language only makes localized
   *   expansions fall back to that language. Emit the significant designations
   *   for every language the concept has.
   *   The $expand worker passes true when the client did not ask for
   *   designations; $lookup and includeDesignations=true use the default (false)
   *   to return the complete set. Providers that do not distinguish significant
   *   designations may ignore this parameter and return all designations either
   *   way.
   * @returns {Designation[]} whatever designations exist (in all languages)
   */
  async designations(code, displays, significantOnly = false) { return null; }

  /**
   * @param {string} code - the code
   * @param {ConceptDesignations} displays - the designations being built for the code
   * @param {boolean} extensionCode - true if the code is one users define (it is in the code system's
   *   reserved code space), so that an extension-codes supplement's display is the code's display. The
   *   designations record where it came from (displays.extensionCodeDisplay): 'global' if a global
   *   supplement gave it - as if the code system defined it - otherwise 'referenced'
   */
  _listSupplementDesignations(code, displays, extensionCode = false) {
    assert(typeof code === 'string', 'code must be string');

    if (this.supplements) {
      const caseSensitive = this.isCaseSensitive();
      for (const supplement of this.supplements) {
        const concept = supplement.getConceptByCode(code, caseSensitive);
        if (concept) {
          if (extensionCode && concept.display && supplement.isExtensionCodes()) {
            displays.extensionCodeDisplay = supplement.isGlobalSupplement() || displays.extensionCodeDisplay === 'global' ? 'global' : 'referenced';
          }
          if (concept.display) {
            // sometimes the display is just repeated from the base code system
            if (!displays.hasAnyDisplay(concept.display)) {
              displays.addDesignation(true, 'active', supplement.jsonObj.language, CodeSystem.makeUseForDisplay(), concept.display).supplement = supplement;
            }
          }
          if (concept.designation) {
            for (const d of concept.designation) {
              let status = Extensions.readString(d, "http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status");
              // a designation with no language is in the supplement's language (not the base code system's)
              displays.addDesignation(false, status || 'active', d.language || supplement.jsonObj.language, d.use, d.value, d.extension?.length > 0 ? d.extension : []).supplement = supplement;
            }
          }
        }
      }
    }
  }

  /**
   
   * @param {string | CodeSystemProviderContext} code
   * @returns {Extension[]} extensions, if any
   */
  async extensions(code) { return null; }

  /**
   * The properties of a concept, in CodeSystem.concept.property form ({code, value[x]}).
   * $expand reports them on expansion.contains, so a provider that has properties must
   * override this, not just extendLookup - otherwise $lookup returns them and $expand never does
   *
   * @param {string | CodeSystemProviderContext} code
   * @param {string[]} [names] the properties the caller wants ('*' for all of them). A provider
   *   that has to compute its properties should compute only these (none when the list is
   *   empty: an expansion that asks for no properties must not pay for them); one that holds
   *   them in memory may return the lot, and the caller picks what it asked for
   * @returns {CodeSystem.concept.property[]} list of properties (may be empty)
   */
  // eslint-disable-next-line no-unused-vars
  async properties(code, names) { return []; }

  /**
   * properties() for a provider whose properties are only built by extendLookup: run it for
   * just the named properties, and turn the $lookup property parameters it adds into
   * CodeSystem.concept.property form. Lookup-only parts (subproperty, description, language,
   * code-display...) are dropped; designations are not properties
   *
   * @param {string | CodeSystemProviderContext} context
   * @param {string[]} names - the properties wanted ('*' for all); none means none
   * @returns {Promise<Object[]>}
   */
  async _propertiesFromLookup(context, names) {
    if (!names || names.length === 0) {
      return [];
    }
    const params = [];
    await this.extendLookup(context, names, params);
    const result = [];
    for (const p of params) {
      if (p.name !== 'property' || !Array.isArray(p.part)) {
        continue;
      }
      const code = p.part.find(x => x.name === 'code')?.valueCode;
      const value = p.part.find(x => x.name === 'value');
      const vn = value ? Object.keys(value).find(k => k.startsWith('value')) : null;
      if (code && vn && value[vn] !== undefined && value[vn] !== null) {
        result.push({ code, [vn]: value[vn] });
      }
    }
    return result;
  }

  /**
   
   * @param {string | CodeSystemProviderContext} code
   * @returns {string} information about incomplete validation on the concept, if there is any information (SCT)
   */
  async incompleteValidationMessage(code) { return null; }

  /**
   
   * @param {string | CodeSystemProviderContext} a
   * @param {string | CodeSystemProviderContext} b
   * @returns {boolean} true if they're the same
   */
  async sameConcept(a, b) { return false; }

  /**
   * @section Finding concepts in the CodeSystem
   */

  /**
   
   * @param {string } code
   * @param {*} [prefetched] - a handle that prefetchCodes() returned for a list holding this code, or
   *   null. A provider uses it only if it is one of its own; otherwise it looks the code up as usual
   * @returns {{context : CodeSystemProviderContext, message : String} the result of looking for the code
   */
  // eslint-disable-next-line no-unused-vars
  async locate(code, prefetched = null) { throw new Error("Must override"); }

  /**
   
   * @param {string} code
   * @param {string} parent
   * @param {boolean} disallowParent
   * @returns {{context : CodeSystemProviderContext, message : String} the result of looking for the code in the context of the parent
   */
  async locateIsA(code) {
    if (this.hasParents()) throw new Error("Must override"); else return { context : null, message: "The CodeSystem "+this.name()+" does not have parents"}
  }

  /**
   iterate all the root concepts
   * @param {string | CodeSystemProviderContext} code
   * @returns {CodeSystemIterator} a handle that can be passed to nextConcept (or null, if it can't be iterated)
   */
  async iterator(code) { return null }

  /**
   iterate all the concepts
   * @param {string | CodeSystemProviderContext} code
   * @returns {CodeSystemIterator} a handle that can be passed to nextConcept (or null, if it can't be iterated)
   */
  async iteratorAll() {
    if (this.hasParents()) throw new Error("Must override"); else return await this.iterator(null);
  }

  /**
   * Iterate the concepts for an index of the content (the view of the server's content that the
   * mappings module builds: tx/view/view.js), which is read through nextContext like any other
   * iterator. Not for expansions: where iteratorAll() must give every code or none, this gives
   * whatever the provider can list, its best shot. The default is iteratorAll(), or null for a
   * hierarchy without one (the caller walks it down from iterator(null)). A provider whose codes
   * can't be enumerated overrides this to give the ones it knows: HGVS, the codes it has been
   * asked about and found valid.
   *
   * @returns {CodeSystemIterator} a handle that can be passed to nextContext (or null, if it can't be iterated)
   */
  async indexIterator() {
    if (this.hasParents() && this.iteratorAll === CodeSystemProvider.prototype.iteratorAll) {
      return null;
    }
    return await this.iteratorAll();
  }

  /**
   * A concept's properties, for an index of the content (with indexIterator()): by default, all
   * that properties() gives. A provider whose properties cost a query a concept, and that lists
   * a great many concepts (NDC), gives none, or only the cheap ones.
   * @param {CodeSystemProviderContext} context
   * @returns {Promise<CodeSystem.concept.property[]>}
   */
  async indexProperties(context) {
    return await this.properties(context, ['*']);
  }

  /**
   * Other text a concept should be found by in an index of the content, besides its code, its
   * display and its designations: another form of its code (ICD-11: the short code, where the
   * code is the entity id).
   * @param {CodeSystemProviderContext} context
   * @returns {Promise<string[]>} none, by default
   */
  // eslint-disable-next-line no-unused-vars
  async indexTerms(context) { return []; }

  /**
   * A concept's designations, for an index of the content (with indexIterator()): in every
   * language the provider has, as CodeSystem.concept.designation (language, use, value). The
   * display needn't be left out: whoever indexes drops it. None by default, since listing them
   * costs a provider a query a concept; a provider that can afford it gives them (ICD-11).
   * @param {CodeSystemProviderContext} context
   * @returns {Promise<{language: string, use: {system: string, code: string, display: string}, value: string}[]>}
   */
  // eslint-disable-next-line no-unused-vars
  async indexDesignations(context) { return []; }

  /**
   * The concept maps the provider can give for an index of its content, with indexIterator():
   * what it knows that relates its own codes (NDC: each package's 10-digit code to its 11-digit
   * form). They are for browsing (tx/view/view.js), not for $translate, which doesn't know of
   * them. Each is the rows of a map, as tx/view/cm-content.js extractMap gives them:
   *
   *   { header: { url, version, name, title, status, publisher, description, sourceScope, targetScope, resource },
   *     attributes: [], counts: null,
   *     groups: [{ seq, source: { uri, version }, target: { uri, version }, unmapped: null,
   *       elements: an async iterable of batches of
   *         { code, display, valueSet: null, noMap: false, comment: null,
   *           targets: [{ code, display, valueSet: null, relationship, comment: null, attrs: [] }] } }] }
   *
   * A source code appears once in a group.
   * @returns {Promise<Object[]>} none, by default
   */
  async indexMaps() { return []; }

  /**
   * What says that the content indexIterator() gives has changed, when the version doesn't: an
   * index (tx/view/view.js) goes through the content again only when the version or this does.
   * Nothing, by default: a code system's content can't change without its version changing. A
   * provider that lists what it has come to know (HGVS: the codes it has found valid) says how
   * much that is.
   * @returns {Promise<string|null>}
   */
  async indexKey() { return null; }

  /**
   
   * @param {CodeSystemIterator} context
   * @returns {CodeSystemProviderContext} the next concept, or null
   */
  async nextContext(context) { return null; }

  /**
   
   * @param {string | CodeSystemProviderContext} codeA
   * @param {string | CodeSystemProviderContext} codeB
   * @returns {string} one of: equivalent, subsumes, subsumed-by, and not-subsumed
   */
  async subsumesTest(codeA, codeB) { return 'not-subsumed'; }

  /**
   * The codes a code sits under: every ancestor in the hierarchy subsumesTest() answers from,
   * not just the parents, and not the code itself. Optional: $closure uses it, when it is given,
   * to relate many concepts to one another from one call per concept instead of one
   * subsumesTest() per pair. The default returns null (not supported), and $closure then calls
   * subsumesTest() for each pair, as it always has.
   *
   * A provider that implements it must agree with its own subsumesTest(): for two different
   * codes a and b that this method answers for, subsumesTest(a, b) is 'subsumes' exactly when a
   * is in ancestorsOf(b), 'subsumed-by' exactly when b is in ancestorsOf(a) (and a is not in
   * ancestorsOf(b)), and never 'equivalent'. The codes are given in the form code() returns them.
   * For any code where that can't be promised - an unknown code, a code not in the form code()
   * gives (so another code may be the same concept), a postcoordinated expression - return null,
   * and the pairs that involve it are tested with subsumesTest().
   *
   * @param {string | CodeSystemProviderContext} code
   * @returns {Promise<Set<string>|null>} the ancestors' codes, or null when not supported for this code
   */
  // eslint-disable-next-line no-unused-vars
  async ancestorsOf(code) { return null; }

  /**
   
   * @param {CodeSystemProviderContext} ctxt the context to add properties for
   * @param {string[]} props the properties requested
   * @param {Parameters} params the parameters response to add to
   * @param {TxParameters} [txParams] the parsed request parameters, for providers whose output
   *   depends on more than the property list (ICD-11's post-coordination-metadata)
   */
  // eslint-disable-next-line no-unused-vars
  async extendLookup(ctxt, props, params, txParams) { }

  // procedure getCDSInfo(card : TCDSHookCard; langList : THTTPLanguageList; baseURL, code, display : String); virtual;

  /**
   * There are two models for handling concepts and filters. The first is where the logic is entirely
   * handled by worker classes; this is needed for value sets that select codes across systems, and
   * with references to other value sets. This workflow consists of calling GetPrepContext, followed
   * by some combination of filter+searchFilter, and then executeFilters
   *
   * followed by filterMore/filterConcept. All code system providers have to support this workflow
   *
   * But an important subset of value sets simply select codes from one codeSystem, from large
   * code systems. Such processing can be done much more efficiently by the code system provider.
   * providers that do this should return handlesSelecting() = true, and then for suitable valuesets,
   * the method processSelection() will be called
   */
  handlesSelecting() {
    return false;
  }

  /**
   * Select the codes of a whole compose in one call (only called when handlesSelecting() is true).
   *
   * expand.js hands over a compose that selects from this code system alone (one system|version),
   * imports no value sets and has no text filter. Its includes and excludes may list codes
   * (concept), with or without filters: the provider selects them like any others, an include's
   * listed codes first, in the order it lists them, then its filters' - and declines (null) when
   * an include lists a code it doesn't have, which the usual path reports. What the value set
   * says about a listed code (display, designations, extensions, item weight) is the worker's to
   * add: the provider returns codes, with its own details. (Not handed over: more codes listed
   * than the response limit, unpaged - the usual path refuses that before reading any.)
   * Anything else this provider doesn't support - an
   * unknown filter, say - it declines by returning null, and the compose goes through the
   * usual include/exclude path (getPrepContext/filter/executeFilters, locate) instead. A compose
   * with a filter on a property that a supplement in use defines is never handed over: the usual
   * path evaluates that filter from the supplement (tx/workers/supplement-filters.js).
   *
   * The provider applies offset and count: the sets it returns hold just the requested page of
   * the selection, in expansion order. The worker adds every code in them to the expansion
   * (with displays, properties etc. from this provider, as for a filter set), and takes the
   * total from the result.
   *
   * @param {TxParameters} params: information from the request that the user made, to help optimise loading (activeOnly, properties, designations...)
   * @param {Object[]} includes - the compose's includes. Each names this system (and version), with or without filters and listed codes (concept)
   * @param {Object[]} excludes - the compose's excludes, in the same form
   * @param {boolean} excludeInactive: whether the value set leaves out inactive codes (compose.inactive = false)
   * @param {int} offset the index of the first code to return, -1 when the request gave no offset (start at 0)
   * @param {int} count the most codes to return, -1 when the request gave no count (all of them); 0 asks for the total only
   * @param {Object} [context] what the selection is for. `context.valueSet` is `{ url, version }` of the
   *   value set whose compose this is (either may be undefined for a value set given inline without
   *   them). A provider may ignore it.
   *
   * A provider that won't produce a selection because it would cost too much may throw the standard
   * too-costly Issue, in the form expand.js uses when it refuses a value set (Issue from
   * tx/library/operation-outcome.js; vurl is url|version, or url when there is no version):
   *
   *     throw new Issue('error', 'too-costly', null, 'VALUESET_TOO_COSTLY',
   *       this.opContext.i18n.translate('VALUESET_TOO_COSTLY', params.httpLanguages, [vurl, '>' + limit]),
   *       null, 422).withDiagnostics(this.opContext.diagnostics());
   *
   * @returns {Promise<{sets: FilterConceptSet[], total: number, notClosed?: boolean}|null>} null to decline.
   *   Otherwise `sets` (in general one; iterated with filterMore/filterConcept) hold the page,
   *   `total` is the number of codes in the whole selection before paging, or -1 when the
   *   provider hasn't counted it (the expansion then has no total), and `notClosed` is true
   *   when the selection is open-ended (a grammar-based code system), so the expansion is
   *   marked unclosed
   */
  processSelection(params, includes, excludes, excludeInactive, offset, count, context = {}) {
    // well, you only need to override if handlesSelecting=true, but that's the only time this will be called
    throw new Error("Must override");
  }

  /**
   * Before the worker locates each code of a list one at a time: the concepts a value set include
   * or exclude lists ($expand), or that validate-code compares a code with. A provider that
   * answers locate() from a database may read the codes together here and return a handle to
   * what it read: an object of its own, opaque to the worker. The worker passes the handle back
   * as locate(code, prefetched) for each code of that list, and drops it when the loop ends. The
   * provider keeps no state of its own for this: two lists in progress have two handles.
   * $batch-validate-code calls it once per code system for all its entries' codes, and each entry
   * passes the handle to a provider of its own, from the same factory (cs-api.md, Batches): so a
   * handle holds only row data, read with no supplements under the batch's context, and is
   * recognised by what it was read from, not by provider.
   *
   * @param {String[]} codes - the codes, in the order the worker will locate them (it may stop early)
   * @param {boolean} withDesignations - whether the worker will also list each code's displays and designations
   * @param {Object} [hints] - what the worker knows about the response; a provider may ignore it.
   *   `displayOnly: true` - the response shows each code's display and none of its other
   *   designations (TxParameters.showsDisplayOnly, and there is no text filter). A provider
   *   whose display doesn't depend on its other designations may then have designations() report
   *   the display alone for these codes, and leave the rest unread. Absent or false: no such promise.
   *   `idsOnly: true` - the worker only needs to know whether each code exists (for counting codes
   *   outside a requested page when no inactive/status or filter checks apply) and will not read
   *   concept details from this handle. A provider may resolve the codes with a lighter lookup
   *   when that is enough for its code system, or ignore the hint and read full rows (for example,
   *   when code identifiers or aliases require full resolution). Absent or false: full rows may be needed.
   * @returns {Promise<*>} the handle, or null: this provider does no prefetching (the default)
   */
  // eslint-disable-next-line no-unused-vars
  async prefetchCodes(codes, withDesignations, hints = {}) { return null; }

  /**
   * Whether the concept's stored base display alone is sufficient to answer display
   * selection for `languages`, allowing `prefetchCodes(..., { displayOnly: true })` to
   * skip loading other designations (e.g. in `$batch-validate-code` when no entry
   * validates a supplied display). Default: `false`.
   *
   * @param {Languages|null} languages - the request's parsed display languages, or null
   * @returns {boolean}
   */
  // eslint-disable-next-line no-unused-vars
  canUseDisplayOnly(languages) { return false; }
  
  /**
   * Synchronous lookup of a listed code against a handle that prefetchCodes() returned, used when
   * counting codes outside a requested page without awaiting locate() per code.
   *
   * @param {string} code
   * @param {*} prefetched - a handle returned by prefetchCodes(), or null
   * @returns {{context: CodeSystemProviderContext|null, inactive: boolean|undefined}|null|undefined}
   *   `undefined` (the default) when not supported, when `prefetched` is not one of this provider's
   *   handles or does not cover `code`, or when the code needs full async `locate()` (for example,
   *   expressions or aliases whose `expansionCode` may differ from `code`);
   *   `null` when the handle proves `code` does not exist;
   *   `{ context, inactive }` when `code` exists, where `context` is the CodeSystemProviderContext
   *   (or `null` for an ids-only handle) and `inactive` is `true`/`false` (or `undefined` when an
   *   ids-only handle did not read concept status).
   */
  // eslint-disable-next-line no-unused-vars
  locatePrefetchedSync(code, prefetched) { return undefined; }

  /**
   * returns true if a filter is supported
   *
   * @param {String} prop
   * @param {ValueSetFilterOperator} op
   * @param {String} prop
   * @returns {boolean} true if suppoted
   * */
  async doesFilter(prop, op, value) { return false; }

  /**
   * The value of a regex filter, compiled to match the whole of a value: 'a|b' is ^(?:a|b)$,
   * not ^a|b$. A value that isn't a valid regex is refused (422 INVALID_REGEX), whatever the
   * filter is on - code, a property of the code system's own, a built-in property, or a
   * property a supplement defines - rather than the filter matching nothing
   *
   * @param {String} value - the filter's value
   * @returns {Object} the compiled regex (test(s) is true when s matches)
   */
  compileFilterRegex(value) {
    try {
      return regexUtilities.compile('^(?:' + value + ')$');
    } catch (error) {
      throw this.invalidRegexIssue(value, error.message);
    }
  }

  /**
   * The refusal of a regex filter whose value isn't a valid regex: 422 INVALID_REGEX. For a
   * provider that compiles the regex itself (sqlite-v2); others use compileFilterRegex
   *
   * @param {String} value - the filter's value
   * @param {String} reason - why it isn't valid (the regex engine's message)
   * @returns {Issue}
   */
  invalidRegexIssue(value, reason) {
    return new Issue('error', 'invalid', null, 'INVALID_REGEX',
      this.opContext.i18n.translate('INVALID_REGEX', this.opContext.langs, [value, reason]), 'vs-invalid', 422);
  }

  /**
   * The codes of this code system that an include filter names: the workers check each is there
   * before the filter is used (expand.js #filterNamesUnknownCode, validate.js
   * filterNamesUnknownCode), and an unknown one is reported as errorsForInvalidCodes says.
   *
   * The default is a filter that selects by concept (`concept` or `code`, with `=`, `is-a`,
   * `is-not-a`, `descendent-of`, `child-of`, `descendent-leaf`, `generalizes`, `in`): its value,
   * or for `in`, each code of its list. A provider with other filter properties whose values are
   * codes adds them (SNOMED CT: moduleId and attributes)
   *
   * @param {String} prop
   * @param {ValueSetFilterOperator} op
   * @param {String} value
   * @returns {String[]} the codes ([] for a filter that names none)
   */
  filterConceptCodes(prop, op, value) {
    return filterConceptCodes({ property: prop, op, value });
  }

  /**
   * gets a single context in which filters will be evaluated. The server doesn't doesn't make use of this context;
   * it's only use is to be passed back to the CodeSystem provider so it can make use of it to organise the filter process
   *
   * @param {boolean} iterate true if the conceptSets that result from this will be iterated, and false if they'll be used to locate a single code
   * @param {Languages|null} languages the languages the request named (TxParameters.requestedLanguages()), or null if it named none;
   *   for filters whose meaning depends on language, such as a regex on the display
   * @returns {FilterExecutionContext} filter
   *
   **/
  // eslint-disable-next-line no-unused-vars
  async getPrepContext(iterate, languages = null) {
    const result = new FilterExecutionContext(iterate);
    result.languages = languages; // what the request asked for (a text filter searches one language)
    return result;
  }


  /**
   * executes a text search filter (whatever that means) and returns a FilterConceptSet
   *
   * throws an exception if the search filter can't be handled
   *
   * @param {FilterExecutionContext} filterContext filtering context
   * @param {String} filter user entered text search
   * @param {boolean} sort ?
   **/
  async searchFilter(filterContext, filter, sort) {
    // a provider that has no text search needn't override this: the request asked for a text
    // filter this code system doesn't have, which is the client's problem, not a server error
    throw new Issue('error', 'not-supported', null, 'TEXT_SEARCH_NOT_SUPPORTED',
      this.opContext.i18n.translate('TEXT_SEARCH_NOT_SUPPORTED', this.opContext.langs, [this.system()]), 'not-supported', 422);
  }

  /**
   * A text filter ($expand filter) over a code system whose concepts are a list held in memory
   * (currencies, countries, ...): matched and ranked as any other code system's (NameIndex, as
   * cs-cs.js uses: the words of the display and other names in the search language, by stem,
   * and the code by a straight left match), then the codes that a supplement in use matches
   * (reported as used). The list's index is built on the first text filter, and kept.
   *
   * @param {FilterExecutionContext} filterContext - filtering context (its languages)
   * @param {SearchFilterText} filter - the text filter
   * @param {boolean} sort - best match first; otherwise in the list's order
   * @param {Object[]} concepts - the code system's concepts, each with a code and a display
   * @param {function} [namesOf] - concept -> the names it is searched by, as [{lang, text}] (a
   *   lang of null is the code system's language); by default, its display
   * @returns {Promise<Object[]>} the concepts that pass the filter
   */
  async _searchConceptList(filterContext, filter, sort, concepts, namesOf = null) {
    const lang = this.searchLanguage(filterContext.languages);
    let built = CONCEPT_LIST_INDEXES.get(concepts);
    if (!built) {
      const index = new NameIndex();
      const csLang = this.defLang();
      concepts.forEach((concept, ordinal) => {
        index.addCode(ordinal, concept.code);
        for (const name of (namesOf ? namesOf(concept) : [{ lang: null, text: concept.display }])) {
          if (name.text) {
            index.add(ordinal, name.lang || csLang, name.text);
          }
        }
      });
      built = index.build();
      built.catch(() => CONCEPT_LIST_INDEXES.delete(concepts));
      CONCEPT_LIST_INDEXES.set(concepts, built);
    }
    const index = await built;
    this.opContext.deadCheck('cs:searchFilter');

    const query = filter.query;
    const ratings = new Map(); // ordinal -> rating
    for (const [ordinal, texts] of index.searchNames(query, lang)) {
      let rating = 0;
      for (const text of texts) {
        // the display is the better match; another name, a little less
        rating = Math.max(rating, query.nameRank(text, lang) - (text === concepts[ordinal].display ? 0 : 10));
      }
      ratings.set(ordinal, Math.max(1, rating));
    }
    for (const ordinal of index.searchCodes(query)) {
      ratings.set(ordinal, Math.max(ratings.get(ordinal) || 0, query.codeRank(concepts[ordinal].code)));
    }
    if (this.supplements && this.supplements.length > 0) {
      const sources = new Map();
      const supplementCodes = await this._supplementSearchCodes(filter, lang, sources);
      if (supplementCodes.size > 0) {
        concepts.forEach((concept, ordinal) => {
          if (supplementCodes.has(concept.code) && !ratings.has(ordinal)) {
            ratings.set(ordinal, 10);
            CodeSystemProvider.noteSupplementUsed(filterContext, sources.get(concept.code));
          }
        });
      }
    }

    // in the list's order, unless sorted (best first; Array.sort is stable, so ties keep it)
    const ordinals = [...ratings.keys()].sort((a, b) => a - b);
    if (sort) {
      ordinals.sort((a, b) => ratings.get(b) - ratings.get(a));
    }
    return ordinals.map(ordinal => concepts[ordinal]);
  }

  /**
   * Used for searching ucum (see specialEnumeration)
   *
   * throws an exception if the search filter can't be handled
   * @param {FilterExecutionContext} filterContext filtering context
   * @param {boolean} sort ?
   **/
  async specialFilter(filterContext, sort) {
    if (this.specialEnumeration()) {
      throw new Error("Must override");
    }
  } // ? must override?

  /**
   * inform the CS provider about a filter
   *
   * throws an exception if the search filter can't be handled
   *
   * @param {FilterExecutionContext} filterContext filtering context
   * @param {boolean} forIteration - whether this filter is going to be iterated
   * @param {String} prop
   * @param {ValueSetFilterOperator} op
   * @param {String} value
   * @param {Object} [fc] the ValueSet compose filter element
   *   (ValueSet.compose.include.filter) this filter was derived from. It is a stable
   *   sub-object of the (cached) ValueSet resource, so a provider MAY use it as a place
   *   to memoise the resolved analysis of this filter (e.g. the enumerated concept set),
   *   which is then reused on subsequent expand/validate calls for as long as the
   *   ValueSet stays cached - trading memory for the cost of re-preparing the filter.
   *
   *   Two rules govern any such cache:
   *   - It MUST be pinned to the resolved code system VERSION. The same ValueSet can be
   *     resolved against different versions/editions, and a resolved filter (a set of
   *     version-specific concept references) is only valid for the version it was
   *     computed against.
   *   - It must NOT be pinned to forIteration. The same ValueSet is used both ways
   *     (iterated for $expand, non-iterated for validate), so if the iterated and
   *     non-iterated resolved forms differ, store BOTH rather than assuming one.
   *
   *   Providers that gain nothing from this (the SQL-backed providers, and the trivial
   *   in-memory enumerations) simply ignore fc.
   **/
  async filter(filterContext, forIteration, prop, op, value, fc) {
    // a provider that supports no filters needn't override this: the request asked for a filter
    // this code system doesn't have, which is the client's problem, not a server error
    throw new Issue('error', 'not-supported', null, 'FILTER_NOT_UNDERSTOOD',
      this.opContext.i18n.translate('FILTER_NOT_UNDERSTOOD', this.opContext.langs, [prop, op, value]), 'vs-invalid', 422);
  }

  /**
   * called once all the filters have been handled, and iteration is about to happen.
   * this function returns one more filters. If there were multiple filters, but only
   * one FilterConceptSet, then the code system provider has done the join across the
   * filters, otherwise the engine will do so as required
   *
   * The first in the set of returned FilterConceptSet is used for iterating; other
   * FilterConceptSets are used for filterCheck();
   *
   * @param {FilterExecutionContext} filterContext filtering context
   * @returns {FilterConceptSet[]} filter sets
   **/
  async executeFilters(filterContext) { throw new Error("Must override"); } // well, only if any filters are actually supported

  /**
   * return how many concepts are in the filter set
   @param {FilterExecutionContext} filterContext filtering context
   @param {FilterConceptSet} set of interest
   @returns {int} number of concepts in the set
   */
  async filterSize(filterContext, set) {throw new Error("Must override"); }

  /**
   * return true if there's an infinite number of members (or at least, beyond knowing)
   *
   * This is true if the code system defines a grammar
   *
   @param {FilterExecutionContext} filterContext filtering context
   @returns {boolean} true if not closed
   */
  async filtersNotClosed(filterContext) { return false; }

  /**
   * iterate the filter set. Iteration is forwards only, using the style
   * while (filterMore()) { something(filterConcept()};
   *
   @param {FilterExecutionContext} filterContext filtering context
   @param {FilterConceptSet} set of interest
   @returns {boolean} if there is a concept
   */
  async filterMore(filterContext, set) {throw new Error("Must override"); }

  /**
   * get the current concept
   *
   @param {FilterExecutionContext} filterContext filtering context
   @param {FilterConceptSet} set of interest
   @returns {CodeSystemProviderContext} if there is a concept
   */
  async filterConcept(filterContext, set) {throw new Error("Must override"); }

  /**
   * filterLocate - instead of iterating, find a code in the FilterConceptSet
   *
   @param {FilterExecutionContext} filterContext filtering context
   @param {FilterConceptSet} set of interest
   @param {string} code the code to find
   @returns {string | CodeSystemProviderContext} an error explaining why it isn't in the set, or a handle to the concept
   */
   async filterLocate(filterContext, set, code) {throw new Error("Must override"); }

   /**
   * filterLocate - instead of iterating, find a code in the FilterConceptSet
   *
   @param {FilterExecutionContext} filterContext filtering context
   @param {FilterConceptSet} set of interest
   @param {CodeSystemProviderContext} concept the code to find
   @returns {string | boolean } an error explaining why it isn't in the set, or true if it is
   */
   async filterCheck(filterContext, set, concept) {throw new Error("Must override"); }

  /**
   * filterFinish - opportunity for the provider to close up and recover resources etc
   *
   @param {FilterExecutionContext} filterContext filtering context
   */
  async filterFinish(filterContext) {

  }

  /**
   * register the concept maps that are implicitly defined as part of the code system
   *
   * @param {ConceptMap[]} conceptMaps
   * @returns {Promise<void>}
   */
  async registerConceptMaps(list) {}


  /**
   * register the concept maps that are implicitly defined as part of the code system
   *
   * @param {ConceptMap} map the map (this will have been returned from findImplicitConceptMap)
   * @param {Coding} coding the coding to translate
   * @param {String} target the target code system
   * @param {boolean} reverse - if the translation is being run backwards
   * @returns {CodeTranslation[]} the list of translations, each CodeTranslation has map, code, system, version, display, and relationship
   */
  async getTranslations(map, coding, target, reverse) { return null;}

  // ==== Parameter checking methods =========
  _ensureLanguages(param) {
    assert(
      typeof param === 'string' ||
      param instanceof Languages ||
      (Array.isArray(param) && param.every(item => typeof item === 'string')),
      'Parameter must be string, Languages object, or array of strings'
    );

    if (typeof param === 'string') {
      return Languages.fromAcceptLanguage(param, this.languageDefinitions, false);
    } else if (Array.isArray(param)) {
      const languages = new Languages();
      for (const str of param) {
        const lang = new Language(str);
        languages.add(lang);
      }
      return languages;
    } else {
      return param; // Already a Languages object
    }
  }

  /**
   * @returns {String} the version algorithm for this version of the code system
   */
  versionAlgorithm() {
    return null;
  }

  versionNeeded() {
    return false;
  }

  hasMultiHierarchy() {
    return false;
  }
  /**
   *
   * @returns {string} valueset for the code system
   */
  valueSet() {
    return null;
  }

  /**
   * For a provider with a sqlite connection in this.db: close it, once. The handle is kept:
   * sqlite still runs the queries already queued (and any their callbacks issue), and fails
   * later ones with an error. Setting it to null made such a callback throw, outside any promise.
   */
  closeDb() {
    if (this.db && !this.dbClosed) {
      this.dbClosed = true;
      this.db.close();
    }
  }

  /**
   * a record of observed usages of codes from this code system
   * - a map of code and object which has count, an integer count
   * of frequency of use (this server iteration, for now)
   *
   * Only populated when expanding, and read-only to the CS Provider
   *
   * @type {Map<String, Object>}
   */
  usages() {
    if (this.usagesObj == undefined) {
      this.usagesObj = this.opContext.usageTracker ? this.opContext.usageTracker.usages(this.system()) : null;
    }
    return this.usagesObj;
  }
  usagesObj = undefined;
}

class CodeSystemFactoryProvider {
  uses = 0;

  /**
   * {I18nSupport}
   */
  i18n;

  constructor(i18n) {
    validateParameter(i18n, "i18n", I18nSupport);

    this.i18n = i18n;
  }


  /**
   * @returns {String} the latest version, if known
   */
  defaultVersion() { throw new Error("Must override"); }

  async load() {
    // nothing here
  }

  /**
   * The statement the providers this factory builds make to the client (CodeSystemProvider.clientStatement),
   * for whoever shows the code system's content without building a provider: the terminology
   * browser (tx/view), which has its own copy of the concepts. Null (the default): none
   * @returns {string|null}
   */
  clientStatement() { return null; }

  /**
   
   * @param {CodeSystem[]} supplements any supplements that are in scope
   * @returns {CodeSystemProvider} a built provider - or an exception
   */
  build(opContext, supplements) { throw new Error("Must override Factory"); }

  /**
   * @returns {string} uri for the code system
   */
  system() {
    throw new Error("Must override");
  }

  /**
   * @returns {string} name for the code system
   */
  name() {
    throw new Error("Must override");
  }

  /**
   * @returns {string} name for the code system, without version information
   */
  nameBase() {
    return this.name();
  }

  /**
   * @returns {string} version for the code system
   */
  version() { throw new Error("Must override"); }

  content() {
    return "complete";
  }

  getPartialVersion() {
    let ver = this.version();
    if (ver && VersionUtilities.isSemVer(ver)) {
      return VersionUtilities.getMajMin(ver);
    }
    return ver;
  }

  /**
   * the version parameter might not be the same as version() once
   * all matching rules are done
   * @param version
   */
  describeVersion(version) {
    return "v"+version;
  }

/**
   * @returns {number} how many times the factory has been asked to construct a provider
   */
  useCount() {return this.uses}

  recordUse() {
    this.uses++;
  }

  /**
   * build and return a known value set from the URL, if there is one.
   *
   * @param url
   * @param version
   * @returns {ValueSet}
   */
  async buildKnownValueSet(url, version) {
    return null;
  }

  /**
   * If the data available to the provider includes the definition of some supplements,
   * then the provider has to declare them to the server by overriding this method. The
   * method returns a list of CodeSystem resources, with jsonObj provided. The jsonObj
   * in this case must include the correct metadata, with content = supplement, but need
   * not include any actual content (which might be anticipated to be large). If the
   * server sees a CodeSystem supplement with no content that comes from a provider
   * then the server will use fillOutSupplement to ask for the details to be populated
   * if a client has done something that means the server needs it (mostly, it doesn't)
   *
   * @returns {CodeSystem[]}
   */
  async registerSupplements() {
    return [];
  }

  /**
   *
   * @param supplements - the list of supplements to populate - fill with any supplements matching url(+version)
   * @param url - url of code system
   * @param version - version of codesystem
   * @param {Map} statedSupplements - return language packs and supplements that are listed in stated supplements, by versioned URL
   * @returns {Promise<void>}
   */
  async listSupplements(supplements, url, version, statedSupplements) {
    // do nothing
  }
  /**
   * see comments for registerSupplements()
   *
   * @param {CodeSystem} supplement - the supplement to flesh out
   * @returns void
   */
  async fillOutSupplement(supplement) {
    // nothing
  }

  /**
   * Add any concept maps this code system implies for translating from source
   * (a system URI, with the version of the source coding, which may be empty)
   * to dest (a system URI, possibly with |version).
   *
   * The conceptmap is never visible to a user; if it has an internalSource, then
   * provider.getTranslations will be called when it's actually used
   * @param conceptMaps - the list to add to
   * @param source - the source system URI
   * @param sourceVersion - the version of the source coding (may be null)
   * @param dest - the target system URI, possibly with |version
   * @param code - the code being translated, if known (under reverse, the target concept's
   *   code), so a provider can leave out a map that has nothing to say about it
   */
  // eslint-disable-next-line no-unused-vars
  async findImplicitConceptMaps(conceptMaps, source, sourceVersion, dest, code = null) {
    return null;
  }

  /**
   * build and return a known concept map from the URL, if there is one.
   *
   * @param url
   * @param version
   * @returns {ConceptMap}
   */
  async findImplicitConceptMap(url, version) {
    return null;
  }

  id() {
    throw new Error("Must override");
  }

  /**
   * A link for a code, usually to the code system's own web site, for pages that list codes
   * (a ValueSet's includes). Override it to give codes from this code system a link; the
   * default gives none, and then resolveCode() doesn't look the code up at all.
   *
   * @param {*} context - what locate() found for the code (the provider's own context)
   * @returns {string|undefined} the URL, or undefined for no link
   */
  codeLink(context) {
    return undefined;
  }

  /**
   * Whether locate() goes to another server (a web service, a remote terminology) for a
   * code it doesn't already hold. Pages don't check codes from such a code system: a page
   * can show hundreds of codes, and rendering one must not make a request per code to
   * someone else's server.
   *
   * @returns {boolean}
   */
  locateCallsOut() {
    return false;
  }

  iteratable() {
    return false;
  }

  // nothing here - might be overriden
  async close() {

  }

  /**
   * if known, the right place to point to on the web for the code system
   * @returns {String}
   */
  webSource() {
    return undefined;
  }
}

/**
 * The error a code system provider raises when it cannot work out the subsumption
 * relationship between two codes.
 *
 * $subsumes has four outcome codes - equivalent, subsumes, subsumed-by, not-subsumed -
 * and none of them means "unknown", so a server that cannot decide has no honest answer
 * to give and must report an error instead. Answering `not-subsumed` would assert
 * something the server has not established, in the direction that wrongly drops a code
 * out of a cohort. See FHIR-58748.
 *
 * This is a real condition in more than one code system: SNOMED CT expressions that no
 * classifier has seen, and media types whose difference lies in a parameter the server
 * does not understand.
 *
 * 422 rather than 400 because the request is well formed and both codes are valid - the
 * server simply cannot answer it.
 *
 * @param {string} message - what could not be determined, and why
 * @returns {Error} tagged with statusCode, issueCode and txIssueType
 */
function cannotDetermineSubsumption(message) {
  const error = new Error(message);
  error.statusCode = 422;
  error.issueCode = 'not-supported';
  error.txIssueType = 'cannot-determine';
  return error;
}

module.exports = {
  FilterExecutionContext,
  CodeSystemProvider,
  CodeSystemContentMode,
  CodeSystemFactoryProvider,
  cannotDetermineSubsumption,
  filterConceptCodes,
  UNKNOWN_CONCEPT_FILTER_PROPS,
  UNKNOWN_CONCEPT_FILTER_OPS,
  supplementDisplays
};
