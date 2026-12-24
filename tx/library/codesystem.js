const { Language } = require("../../library/i18n/languages");
const {CanonicalResource} = require("./canonical-resource");
const {InvalidError} = require("./errors");
const {codeSystemFromR5, codeSystemToR5} = require("../xversion/xv-codesystem");
const {getValuePrimitive} = require("../../library/utils/utilities");
const {VersionUtilities} = require("../../library/fhir/version-utilities");
const {countNested} = require("./nesting-limit");
const {runSteps, runStepsAsync} = require("./steps");
const regexUtilities = require("../../library/utils/regex-utilities");

const CodeSystemContentMode = Object.freeze({
  Complete: 'complete',
  NotPresent: 'not-present',
  Example: 'example',
  Fragment : 'fragment',
  Supplement : 'supplement'
});

const FROM_CACHED = Symbol('CodeSystem.fromCached');

/**
 * Represents a FHIR CodeSystem resource with version conversion support
 * @class
 */
/**
 * What a supplement has in the way of displays (CodeSystemProvider._hasAnySupplementDisplays):
 * whether any concept has a display, and the distinct languages of its display designations (a
 * designation without a language is in the supplement's). Gathered as the supplement's maps are
 * built, and kept with it; size is the concept count it was gathered for
 */
class SupplementDisplays {
  constructor(suppLang) {
    this.suppLang = suppLang || null;
    this.anyDisplay = false;
    this.codes = new Set();
    this.size = 0;
    this._languages = null;
  }

  /** Note what a concept has */
  add(concept) {
    if (concept.display) {
      this.anyDisplay = true;
    }
    if (concept.designation) {
      for (const designation of concept.designation) {
        if (CodeSystem.isUseADisplay(designation.use)) {
          const lang = designation.language || this.suppLang;
          if (lang) {
            this.codes.add(lang);
          }
        }
      }
    }
  }

  /** the languages of its display designations, parsed (once) */
  languages() {
    return this._languages ??= [...this.codes].map((code) => new Language(code));
  }

  /** What the concepts of a supplement have, gathered now (a supplement whose maps weren't built) */
  static of(supplement, size) {
    const summary = new SupplementDisplays(supplement.jsonObj && supplement.jsonObj.language);
    for (const concept of supplement.getAllConcepts()) {
      summary.add(concept);
    }
    summary.size = size;
    return summary;
  }
}

class CodeSystem extends CanonicalResource {

  /**
   * Creates a new CodeSystem instance
   * @param {Object} jsonObj - The JSON object containing CodeSystem data
   * @param {string} [version='R5'] - FHIR version ('R3', 'R4', or 'R5')
   * @param {string} jsonObj.resourceType - Must be "CodeSystem"
   * @param {string} jsonObj.url - Canonical URL for the code system
   * @param {string} [jsonObj.version] - Version of the code system
   * @param {string} jsonObj.name - Name for this code system
   * @param {string} jsonObj.status - Publication status (draft|active|retired|unknown)
   * @param {Object[]} [jsonObj.concept] - Array of concept definitions
   */
  constructor(jsonObj, fhirVersion = 'R5', noMaps = false, deferChecks = false, cachedSentinel = null) {
    if (cachedSentinel === FROM_CACHED) {
      super(jsonObj.jsonObj, fhirVersion);
      this._conceptCount = jsonObj._conceptCount;
      this.codeMap = jsonObj.codeMap;
      this.codeMapNC = jsonObj.codeMapNC;
      this.displayMap = jsonObj.displayMap;
      this.parentToChildrenMap = jsonObj.parentToChildrenMap;
      this.childToParentsMap = jsonObj.childToParentsMap;
      this.hasMultiHierarchy = jsonObj.hasMultiHierarchy;
      this.supplementDisplays = jsonObj.supplementDisplays;
      // On the FROM_CACHED path, `deferChecks` carries `asTemplate`: a cached template
      // must not retain the request-1 wrapper it was cloned from, while per-request shells
      // point back to the cached template so lazy codeMapNC builds once and is shared.
      this._cachedTemplate = deferChecks ? null : (jsonObj._cachedTemplate || jsonObj);
      return;
    }
    super(jsonObj, fhirVersion);
    this.codeMap = new Map();
    this.displayMap = new Map();
    this.parentToChildrenMap = new Map();
    this.childToParentsMap = new Map();
    this.hasMultiHierarchy = false;
    // Convert to R5 format internally (modifies input for performance)
    this.jsonObj = codeSystemToR5(this.jsonObj, fhirVersion);
    try {
      // Bound the nesting before anything walks the concept tree recursively - see
      // nesting-limit.js. It has to precede validate(), which recurses itself, and it
      // runs on the noMaps path too: validate() is skipped there, but the count below
      // and every later consumer still walk the tree. The count is a by-product, so
      // callers (e.g. the resource cache) get a cheap O(1) sense of the resource size
      // without a second traversal.
      // Optional chaining because this runs ahead of validate()'s "expected object"
      // guard, and a null body must still get that message rather than a TypeError.
      this._conceptCount = countNested(this.jsonObj?.concept, 'concept', 'Invalid CodeSystem: concept');
      if (!noMaps && !deferChecks) {
        this.validate();
      }
    } catch (e) {
      throw this._invalid(e);
    }
    if (deferChecks) {
      // createAsync does the rest
      return;
    }
    this.checkContained();
    if (!noMaps) {
      this.buildMaps();
    }
  }

  /**
   * Create a fresh CodeSystem wrapper shell sharing this instance's immutable prebuilt
   * JSON and lookup/hierarchy maps in O(1), with no per-request flags (e.g. `isCached`) copied.
   * @param {string} [fhirVersion]
   * @param {boolean} [asTemplate=false] - true when creating the detached cached template itself
   * @returns {CodeSystem}
   */
  cloneFromCached(fhirVersion = this.fhirVersion, asTemplate = false) {
    return new CodeSystem(this, fhirVersion, false, asTemplate, FROM_CACHED);
  }

  /**
   * A CodeSystem, checked and indexed without holding the event loop: what the constructor does,
   * letting other work run as it goes (pause), and with its expansion-key hash worked out too.
   * For a large code system a client sends (tx-resource): the full ICD-10-CM sent that way held
   * tx.fhir.org's event loop for 2 seconds (2026-11-20). The same checks, the same errors, and the
   * same result as the constructor.
   *
   * @param {Object} jsonObj
   * @param {string} [fhirVersion='R5']
   * @param {Function} [pause] - async: lets other work run (OperationContext checkAndYield)
   * @returns {Promise<CodeSystem>}
   */
  static async createAsync(jsonObj, fhirVersion = 'R5', pause = null) {
    const cs = new CodeSystem(jsonObj, fhirVersion, false, true);
    const invalid = (e) => cs._invalid(e);
    try {
      cs._validateHeader();
    } catch (e) {
      throw invalid(e);
    }
    await runStepsAsync(cs._validateConceptSteps(), pause, invalid);
    cs.checkContained();
    await runStepsAsync(cs._buildMapsSteps(), pause);
    await cs.prepareExpansionKeyHash(pause);
    return cs;
  }

  /**
   * An error found checking the resource, naming it
   * @private
   */
  _invalid(e) {
    const id = this.jsonObj?.url ? `${this.jsonObj.url}|${this.jsonObj.version || ''}` : this.jsonObj?.name || 'unknown';
    const wrapped = new Error(`${e.message} (in ${id})`);
    // Don't let the rewrap swallow the HTTP shape the thrower asked for.
    if (e.statusCode) { wrapped.statusCode = e.statusCode; }
    if (e.issueCode) { wrapped.issueCode = e.issueCode; }
    return wrapped;
  }

  /**
   * Number of concepts defined in this CodeSystem, counted recursively (nested
   * concepts included). Precalculated at construction time.
   * @returns {number}
   */
  conceptCount() {
    return this._conceptCount;
  }

  /**
   * Map of code to concept object for fast lookup
   * @type {Map<string, Object>}
   */
  codeMap;

  /**
   * Map of code to concept object for fast lookup - not case sensitive, only for non-case sensitive code systems
   * @type {Map<string, Object>}
   */
  codeMapNC;

  /**
   * Map of display text to concept object for fast lookup
   * @type {Map<string, Object>}
   */
  displayMap;

  /**
   * Map of parent code to array of child codes
   * @type {Map<string, string[]>}
   */
  parentToChildrenMap;

  /**
   * Map of child code to array of parent codes
   * @type {Map<string, string[]>}
   */
  childToParentsMap;

  hasMultiHierarchy;

  /**
   * Static factory method for convenience
   * @param {string} jsonString - JSON string representation of CodeSystem
   * @param {string} [version='R5'] - FHIR version ('R3', 'R4', or 'R5')
   * @returns {CodeSystem} New CodeSystem instance
   */
  static fromJSON(jsonString, version = 'R5') {
    return new CodeSystem(JSON.parse(jsonString), version);
  }

  /**
   * Returns JSON string representation
   * @param {string} [version='R5'] - Target FHIR version ('R3', 'R4', or 'R5')
   * @returns {string} JSON string
   */
  toJSONString(version = 'R5') {
    const outputObj = codeSystemFromR5(this.jsonObj, version);
    return JSON.stringify(outputObj);
  }

  /**
   * Validates that this is a proper CodeSystem resource
   * @throws {Error} If validation fails
   */
  /**
   * Enhanced validate method for CodeSystem class
   * Add this to replace the existing validate() method
   */
  validate() {
    this._validateHeader();
    runSteps(this._validateConceptSteps());
  }

  /**
   * validate(), all but the concepts
   * @private
   */
  _validateHeader() {
    if (!this.jsonObj || typeof this.jsonObj !== 'object') {
      throw new InvalidError('Invalid CodeSystem: expected object');
    }

    if (this.jsonObj.resourceType !== 'CodeSystem') {
      throw new InvalidError(`Invalid CodeSystem: resourceType must be "CodeSystem", got "${this.jsonObj.resourceType}"`);
    }

    if (!this.jsonObj.url || typeof this.jsonObj.url !== 'string') {
      throw new InvalidError('Invalid CodeSystem: url is required and must be a string');
    }

    if (this.jsonObj.status && typeof this.jsonObj.status !== 'string') {
      throw new InvalidError('Invalid CodeSystem: status must be a string');
    }
    if (this.jsonObj.status && typeof this.jsonObj.status == 'string') {
      const validStatuses = ['draft', 'active', 'retired', 'unknown'];
      if (!validStatuses.includes(this.jsonObj.status)) {
        throw new InvalidError(`Invalid CodeSystem: status must be one of ${validStatuses.join(', ')}, got "${this.jsonObj.status}"`);
      }
    }

    // Validate identifier array
    if (this.jsonObj.identifier) {
      // Convert single identifier object to array if needed (for R3)
      if (!Array.isArray(this.jsonObj.identifier)) {
        this.jsonObj.identifier = [this.jsonObj.identifier];
      }

      this._validateArray(this.jsonObj.identifier, 'identifier', (identifier, index) => {
        if (!identifier || typeof identifier !== 'object') {
          throw new InvalidError(`Invalid CodeSystem: identifier[${index}] must be an object`);
        }
      });
    }

    // Validate jurisdiction array
    if (this.jsonObj.jurisdiction) {
      if (!Array.isArray(this.jsonObj.jurisdiction)) {
        throw new InvalidError('Invalid CodeSystem: jurisdiction must be an array if present');
      }
      this._validateArray(this.jsonObj.jurisdiction, 'jurisdiction', (jurisdiction, index) => {
        if (!jurisdiction || typeof jurisdiction !== 'object') {
          throw new InvalidError(`Invalid CodeSystem: jurisdiction[${index}] must be an object`);
        }
      });
    }

    // Validate useContext array
    if (this.jsonObj.useContext) {
      if (!Array.isArray(this.jsonObj.useContext)) {
        throw new InvalidError('Invalid CodeSystem: useContext must be an array if present');
      }
      this._validateArray(this.jsonObj.useContext, 'useContext', (useContext, index) => {
        if (!useContext || typeof useContext !== 'object') {
          throw new InvalidError(`Invalid CodeSystem: useContext[${index}] must be an object`);
        }
      });
    }

    // Validate filter array
    if (this.jsonObj.filter) {
      if (!Array.isArray(this.jsonObj.filter)) {
        throw new InvalidError('Invalid CodeSystem: filter must be an array if present');
      }
      this._validateArray(this.jsonObj.filter, 'filter', (filter, index) => {
        if (!filter || typeof filter !== 'object') {
          throw new InvalidError(`Invalid CodeSystem: filter[${index}] must be an object`);
        }
        if (filter.operator && !Array.isArray(filter.operator)) {
          throw new InvalidError(`Invalid CodeSystem: filter[${index}].operator must be an array if present`);
        }
        if (filter.operator) {
          this._validateArray(filter.operator, `filter[${index}].operator`, (operator, opIndex) => {
            if (typeof operator !== 'string') {
              throw new InvalidError(`Invalid CodeSystem: filter[${index}].operator[${opIndex}] must be a string`);
            }
          });
        }
      });
    }

    // Validate property array
    if (this.jsonObj.property) {
      if (!Array.isArray(this.jsonObj.property)) {
        throw new InvalidError('Invalid CodeSystem: property must be an array if present');
      }
      this._validateArray(this.jsonObj.property, 'property', (property, index) => {
        if (!property || typeof property !== 'object') {
          throw new InvalidError(`Invalid CodeSystem: property[${index}] must be an object`);
        }
        if (!property.code || typeof property.code !== 'string') {
          throw new InvalidError(`Invalid CodeSystem: property[${index}].code is required and must be a string`);
        }
      });
    }

  }

  /**
   * validate(), the concepts (see steps.js)
   * @private
   */
  * _validateConceptSteps() {
    if (this.jsonObj.concept) {
      if (!Array.isArray(this.jsonObj.concept)) {
        throw new InvalidError('Invalid CodeSystem: concept must be an array if present');
      }
      yield* this._validateConceptArraySteps(this.jsonObj.concept, 'concept');
    }
  }

  /**
   * Helper method to validate arrays for null/undefined elements
   * @param {Array} array - The array to validate
   * @param {string} path - Path description for error messages
   * @param {Function} [itemValidator] - Optional function to validate each item
   * @private
   */
  _validateArray(array, path, itemValidator) {
    if (!Array.isArray(array)) {
      throw new InvalidError(`Invalid CodeSystem: ${path} must be an array`);
    }

    array.forEach((item, index) => {
      if (item === null || item === undefined) {
        throw new InvalidError(`Invalid CodeSystem: ${path}[${index}] is null or undefined`);
      }
      if (itemValidator) {
        itemValidator(item, index);
      }
    });
  }

  /**
   * Recursively validates concept arrays and their nested structure, a concept a step
   * @param {Array} concepts - Array of concepts to validate
   * @param {string} path - Path description for error messages
   * @private
   */
  * _validateConceptArraySteps(concepts, path) {
    if (!Array.isArray(concepts)) {
      throw new InvalidError(`Invalid CodeSystem: ${path} must be an array`);
    }
    for (let index = 0; index < concepts.length; index++) {
      const concept = concepts[index];
      if (concept === null || concept === undefined) {
        throw new InvalidError(`Invalid CodeSystem: ${path}[${index}] is null or undefined`);
      }
      const conceptPath = `${path}[${index}]`;

      if (!concept || typeof concept !== 'object') {
        throw new InvalidError(`Invalid CodeSystem: ${conceptPath} must be an object`);
      }

      if (!concept.code || typeof concept.code !== 'string') {
        throw new InvalidError(`Invalid CodeSystem: ${conceptPath}.code is required and must be a string`);
      }

      // Validate designation array
      if (concept.designation) {
        if (!Array.isArray(concept.designation)) {
          throw new InvalidError(`Invalid CodeSystem: ${conceptPath}.designation must be an array if present`);
        }
        this._validateArray(concept.designation, `${conceptPath}.designation`, (designation, desigIndex) => {
          if (!designation || typeof designation !== 'object') {
            throw new InvalidError(`Invalid CodeSystem: ${conceptPath}.designation[${desigIndex}] must be an object`);
          }
          // We could add more specific designation validation here if needed
        });
      }

      // Validate property array
      if (concept.property) {
        if (!Array.isArray(concept.property)) {
          throw new InvalidError(`Invalid CodeSystem: ${conceptPath}.property must be an array if present`);
        }
        this._validateArray(concept.property, `${conceptPath}.property`, (property, propIndex) => {
          if (!property || typeof property !== 'object') {
            throw new InvalidError(`Invalid CodeSystem: ${conceptPath}.property[${propIndex}] must be an object`);
          }
          if (!property.code || typeof property.code !== 'string') {
            throw new InvalidError(`Invalid CodeSystem: ${conceptPath}.property[${propIndex}].code is required and must be a string`);
          }
        });
      }
      yield;

      // Recursively validate nested concepts
      if (concept.concept) {
        if (!Array.isArray(concept.concept)) {
          throw new InvalidError(`Invalid CodeSystem: ${conceptPath}.concept must be an array if present`);
        }
        yield* this._validateConceptArraySteps(concept.concept, `${conceptPath}.concept`);
      }
    }
  }

  /**
   * Builds internal maps for fast concept lookup and hierarchy navigation
   * @private
   */
  buildMaps() {
    runSteps(this._buildMapsSteps());
  }

  /**
   * buildMaps(), a concept a step (see steps.js)
   * @private
   */
  * _buildMapsSteps() {
    this.codeMap.clear();
    // A supplement that omits caseSensitive inherits its base CodeSystem's case sensitivity;
    // defer building codeMapNC until lazily requested by a case-insensitive lookup.
    const buildNC = this.caseInsensitive() && !(this.jsonObj.content === 'supplement' && this.jsonObj.caseSensitive === undefined);
    this.codeMapNC = buildNC ? new Map() : undefined;
    this.displayMap.clear();
    this.parentToChildrenMap.clear();
    this.childToParentsMap.clear();
    // a supplement: what it has in the way of displays, gathered in the same pass (cs-api.js)
    const displays = this.jsonObj.content === 'supplement' ? new SupplementDisplays(this.jsonObj.language) : null;
    this.supplementDisplays = displays;

    if (!this.jsonObj.concept) {
      return;
    }

    // First pass: build basic maps and collect all concepts (including nested)
    const allConcepts = [];
    yield* this._collectAllConceptSteps(this.jsonObj.concept, allConcepts);

    for (const concept of allConcepts) {
      // Build code and display maps
      this.codeMap.set(concept.code, concept);
      if (buildNC) {
        this.codeMapNC.set(concept.code.toLowerCase(), concept);
      }
      if (concept.display) {
        this.displayMap.set(concept.display, concept);
      }
      if (displays) {
        displays.add(concept);
      }
      yield;
    }
    if (displays) {
      displays.size = this.codeMap.size;
    }

    // Second pass: build hierarchy maps
    for (const concept of allConcepts) {
      this._buildHierarchyMaps(concept);
      yield;
    }

    // Third pass: handle nested concept structures
    yield* this._buildNestedHierarchySteps(this.jsonObj.concept);

    this.hasMultiHierarchy = Array.from(this.childToParentsMap.values()).some(parents => parents.length > 1);
  }

  /**
   * Recursively collects all concepts including nested ones
   * @param {Object[]} concepts - Array of concepts
   * @param {Object[]} allConcepts - Accumulator for all concepts
   * @private
   */
  * _collectAllConceptSteps(concepts, allConcepts) {
    for (const concept of concepts) {
      allConcepts.push(concept);
      yield;
      if (concept.concept && Array.isArray(concept.concept)) {
        yield* this._collectAllConceptSteps(concept.concept, allConcepts);
      }
    }
  }

  /**
   * Builds hierarchy maps from concept properties
   * @param {Object} concept - The concept to process
   * @private
   */
  _buildHierarchyMaps(concept) {
    if (!concept.property || !Array.isArray(concept.property)) {
      return;
    }

    concept.property.forEach(property => {
      if ((property.code === 'parent' || this.isPropUri(property.code, 'http://hl7.org/fhir/concept-properties#parent')) && property.valueCode) {
        // This concept has a parent
        this._addToChildToParentsMap(concept.code, property.valueCode);
        this._addToParentToChildrenMap(property.valueCode, concept.code);
      } else if ((property.code === 'child' || this.isPropUri(property.code, 'http://hl7.org/fhir/concept-properties#child')) && property.valueCode) {
        // This concept has a child
        this._addToParentToChildrenMap(concept.code, property.valueCode);
        this._addToChildToParentsMap(property.valueCode, concept.code);
      }
    });
  }

  /**
   * Builds hierarchy from nested concept structures
   * @param {Object[]} concepts - Array of concepts
   * @param {string} [parentCode] - Code of parent concept
   * @private
   */
  * _buildNestedHierarchySteps(concepts, parentCode = null) {
    for (const concept of concepts) {
      if (parentCode) {
        this._addToChildToParentsMap(concept.code, parentCode);
        this._addToParentToChildrenMap(parentCode, concept.code);
      }
      yield;

      if (concept.concept && Array.isArray(concept.concept)) {
        yield* this._buildNestedHierarchySteps(concept.concept, concept.code);
      }
    }
  }

  /**
   * Adds a parent-child relationship to the child-to-parents map
   * @param {string} childCode - The child concept code
   * @param {string} parentCode - The parent concept code
   * @private
   */
  _addToChildToParentsMap(childCode, parentCode) {
    if (!this.childToParentsMap.has(childCode)) {
      this.childToParentsMap.set(childCode, []);
    }
    const parents = this.childToParentsMap.get(childCode);
    if (!parents.includes(parentCode)) {
      parents.push(parentCode);
    }
  }

  /**
   * Adds a parent-child relationship to the parent-to-children map
   * @param {string} parentCode - The parent concept code
   * @param {string} childCode - The child concept code
   * @private
   */
  _addToParentToChildrenMap(parentCode, childCode) {
    if (!this.parentToChildrenMap.has(parentCode)) {
      this.parentToChildrenMap.set(parentCode, []);
    }
    const children = this.parentToChildrenMap.get(parentCode);
    if (!children.includes(childCode)) {
      children.push(childCode);
    }
  }

  /**
   * Returns the case-insensitive code map, building it lazily when needed (e.g. for a
   * supplement that omits caseSensitive and is attached to a case-insensitive base CodeSystem).
   * @returns {Map<string, Object>}
   * @private
   */
  _getCodeMapNC() {
    if (!this.codeMapNC) {
      if (this._cachedTemplate) {
        this.codeMapNC = this._cachedTemplate._getCodeMapNC();
      } else {
        this.codeMapNC = new Map();
        for (const [k, v] of this.codeMap) {
          this.codeMapNC.set(k.toLowerCase(), v);
        }
      }
    }
    return this.codeMapNC;
  }

  /**
   * Gets a concept by its code
   * @param {string} code - The concept code to look up
   * @param {boolean} [caseSensitive] - Override case sensitivity (e.g. a supplement honoring its base CodeSystem)
   * @returns {Object|undefined} The concept object or undefined if not found
   */
  getConceptByCode(code, caseSensitive) {
    const cs = caseSensitive !== undefined ? caseSensitive : !this.caseInsensitive();
    return cs ? this.codeMap.get(code) : this._getCodeMapNC().get(code.toLowerCase());
  }

  /**
   * Gets a concept by its display text
   * @param {string} display - The display text to look up
   * @returns {Object|undefined} The concept object or undefined if not found
   */
  getConceptByDisplay(display) {
    return this.displayMap.get(display);
  }

  /**
   * Gets all child codes for a given parent code
   * @param {string} parentCode - The parent concept code
   * @returns {string[]} Array of child codes (empty array if no children)
   */
  getChildren(parentCode) {
    return this.parentToChildrenMap.get(parentCode) || [];
  }

  /**
   * Gets all parent codes for a given child code
   * @param {string} childCode - The child concept code
   * @returns {string[]} Array of parent codes (empty array if no parents)
   */
  getParents(childCode) {
    return this.childToParentsMap.get(childCode) || [];
  }

  /**
   * Gets all descendant codes (children, grandchildren, etc.) for a given code
   * @param {string} code - The ancestor concept code
   * @returns {string[]} Array of all descendant codes
   */
  getDescendants(code) {
    const descendants = [];
    const descSet = new Set();
    this.addDescendents(descendants, descSet, code, false);
    return descendants;
  }

  addDescendents(descendants, descSet, current, add) {
    if (!descSet.has(current)) {
      descSet.add(current);
      if (add) {
        descendants.push(current);
      }
      const children = this.getChildren(current);
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        this.addDescendents(descendants, descSet, child, true);
      }
    }
  }
  /**
   * Gets all ancestor codes (parents, grandparents, etc.) for a given code
   * @param {string} code - The descendant concept code
   * @returns {string[]} Array of all ancestor codes
   */
  getAncestors(code) {
    const ancestors = new Set();
    const visited = new Set([code]); // Track visited codes to handle circular references
    const toProcess = [code];

    while (toProcess.length > 0) {
      const current = toProcess.pop();
      const parents = this.getParents(current);

      parents.forEach(parent => {
        if (!visited.has(parent)) {
          visited.add(parent);
          ancestors.add(parent);
          toProcess.push(parent);
        }
      });
    }

    return Array.from(ancestors);
  }

  /**
   * Checks if a code is a descendant of another code
   * @param {string} descendantCode - The potential descendant code
   * @param {string} ancestorCode - The potential ancestor code
   * @returns {boolean} True if descendantCode is a descendant of ancestorCode
   */
  isDescendantOf(descendantCode, ancestorCode) {
    return this.getAncestors(descendantCode).includes(ancestorCode);
  }

  /**
   * Gets root concepts (concepts with no parents)
   * @returns {string[]} Array of root concept codes
   */
  getRootConcepts() {
    return Array.from(this.codeMap.keys()).filter(code =>
      this.getParents(code).length === 0
    );
  }

  /**
   * Gets leaf concepts (concepts with no children)
   * @returns {string[]} Array of leaf concept codes
   */
  getLeafConcepts() {
    return Array.from(this.codeMap.keys()).filter(code =>
      this.getChildren(code).length === 0
    );
  }

  /**
   * Checks if a code exists in this code system
   * @param {string} code - The code to check
   * @param {boolean} [caseSensitive] - Override case sensitivity (e.g. a supplement honoring its base CodeSystem)
   * @returns {boolean} True if the code exists
   */
  hasCode(code, caseSensitive) {
    const cs = caseSensitive !== undefined ? caseSensitive : !this.caseInsensitive();
    return cs ? this.codeMap.has(code) : this._getCodeMapNC().has(code.toLowerCase());
  }

  /**
   * Gets all codes in this code system
   * @returns {string[]} Array of all codes
   */
  getAllCodes() {
    return Array.from(this.codeMap.keys());
  }

  /**
   * Gets all concepts in this code system
   * @returns {Object[]} Array of all concept objects
   */
  getAllConcepts() {
    return Array.from(this.codeMap.values());
  }

  /**
   * Gets basic info about this code system
   * @returns {Object} Basic information object
   */
  getInfo() {
    return {
      resourceType: this.jsonObj.resourceType,
      url: this.jsonObj.url,
      version: this.jsonObj.version,
      name: this.jsonObj.name,
      title: this.jsonObj.title,
      status: this.jsonObj.status,
      fhirVersion: this.fhirVersion,
      conceptCount: this.codeMap.size,
      rootConceptCount: this.getRootConcepts().length,
      leafConceptCount: this.getLeafConcepts().length
    };
  }

  static isUseADisplay(use) {
    return (use != null) || true; // for now
  }

  static makeUseForDisplay() {
    return null;
  }

  /**
   * Gets the language for this CodeSystem as a Language object
   * @returns {Language|null} Parsed language or null if not specified
   */
  langCode() {
    return this.jsonObj.language ? new Language(this.jsonObj.language) : null;
  }

  get content() {
    return this.jsonObj.content;
  }

  hasHierarchy() {
    return this.parentToChildrenMap.size > 0 || this.childToParentsMap.size > 0;
  }

  caseInsensitive() {
    return this.jsonObj.caseSensitive == undefined || this.jsonObj.caseSensitive == false;
  }

  get id() {
    return this.jsonObj.id;
  }

  set id(value) {
    this.jsonObj.id = value;
  }

  /**
   * @returns {string|null} the supplement's type, from the codesystem-supplement-type extension
   *   (lang-pack, properties, extension-codes...), or null if it doesn't say
   */
  supplementType() {
    const ext = (this.jsonObj.extension || []).find(x => x.url == 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type');
    return ext ? getValuePrimitive(ext) : null;
  }

  /**
   * @returns {boolean} true if this is a language pack (codesystem-supplement-type = lang-pack). A
   *   language pack is only used when it is referenced, unless it is also global (isGlobalSupplement)
   */
  isLangPack() {
    return this.supplementType() === 'lang-pack';
  }

  /**
   * A global supplement is used for the code system it supplements whether or not it is
   * referenced: a lang-pack or extension-codes supplement marked with codesystem-supplement-global
   * = true. Any other supplement is only used when it is referenced.
   *
   * @returns {boolean} true if this is a global supplement
   */
  isGlobalSupplement() {
    // todo: a work around until fhir.tx.support.r4 is re-released with this language pack marked global
    if (this.jsonObj.url === 'https://terminology.dhp.uz/fhir/CodeSystem/loinc-supplement-uz') {
      return true;
    }
    if (!['lang-pack', 'extension-codes'].includes(this.supplementType())) {
      return false;
    }
    const ext = (this.jsonObj.extension || []).find(x => x.url == 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global');
    return !!ext && getValuePrimitive(ext) === true;
  }

  /**
   * @returns {boolean} true if this is an extension-codes supplement (codesystem-supplement-type) - one
   *   that defines codes in the reserved code space of the code system it supplements
   */
  isExtensionCodes() {
    return this.supplementType() === 'extension-codes';
  }

  /**
   * The code spaces the code system's steward has reserved for users to define their own codes in (the
   * codesystem-reservedCodeSpace extension: reservedCodeSpace is a regular expression that a code must
   * match in full, and default-display is the display of a code in the space that nothing defines -
   * 'User-assigned' if it doesn't say). Compiled with re2, since the expressions can come from a request
   *
   * @returns {{regex: Object, defaultDisplay: string}[]} the code spaces (empty if there are none)
   */
  reservedCodeSpaces() {
    if (this._reservedCodeSpaces === undefined) {
      this._reservedCodeSpaces = [];
      for (const ext of (this.jsonObj.extension || []).filter(x => x.url == 'http://hl7.org/fhir/StructureDefinition/codesystem-reservedCodeSpace')) {
        const rcs = (ext.extension || []).find(x => x.url == 'reservedCodeSpace');
        const pattern = rcs ? getValuePrimitive(rcs) : null;
        if (pattern) {
          const dd = (ext.extension || []).find(x => x.url == 'default-display');
          try {
            this._reservedCodeSpaces.push({
              regex: regexUtilities.compile('^(?:' + pattern + ')$', this.caseInsensitive() ? 'i' : ''),
              defaultDisplay: (dd && getValuePrimitive(dd)) || 'User-assigned'
            });
          } catch (e) {
            // an expression that doesn't compile reserves nothing
          }
        }
      }
    }
    return this._reservedCodeSpaces;
  }

  /**
   * @param {string} code - the code
   * @returns {{regex: Object, defaultDisplay: string}|null} the reserved code space the code is in, if it is in one
   */
  reservedCodeSpaceFor(code) {
    return code ? (this.reservedCodeSpaces().find(rcs => rcs.regex.test(code)) || null) : null;
  }

  /**
   * @param {string} code - the code
   * @returns {boolean} true if the code is in a code space reserved for users to define their own codes
   */
  isInReservedCodeSpace(code) {
    return this.reservedCodeSpaceFor(code) != null;
  }

  isPropUri(code, uri) {
    return (this.jsonObj.property || []).find(x => x.code == code && x.uri == uri);
  }

  /**
   * The canonical of the code system this one supplements (CodeSystem.supplements),
   * or undefined if it isn't a supplement.
   * @returns {string|undefined}
   */
  get supplementsUrl() {
    return this.jsonObj.supplements;
  }

  isSupplementFor(url, version) {
    if (this.jsonObj.content !== 'supplement') {
      return false;
    }
    let suppU = this.jsonObj.supplements;
    if (suppU == url) {
      return true;
    }
    if (suppU.startsWith(url + '|')) {
      let suppV = suppU.substring(suppU.indexOf('|') + 1);
      return VersionUtilities.versionMatchesByAlgorithm(suppV, version, VersionUtilities.guessVersionAlgorithmFromVersion(version));
    }
    return false;
  }
}

module.exports = { CodeSystem, CodeSystemContentMode, SupplementDisplays };