const crypto = require("crypto");
const {VersionUtilities, VersionPrecision} = require("../../library/fhir/version-utilities");
const {Issue} = require("./operation-outcome");
const { runStepsAsync, jsonPieces } = require("./steps");

const VURL_URL = Symbol('vurlUrl');
const VURL_VER = Symbol('vurlVer');
const VURL_VAL = Symbol('vurlVal');

// Shared weak memo of expansion-key hashes keyed by immutable R5 jsonObj identity, so
// multiple wrappers constructed around the same cached jsonObj reuse the hash in O(1).
const EXPANSION_KEY_HASH_BY_JSON = new WeakMap();

/**
 * Contained resources. The terminology server supports exactly one use of them: a ValueSet
 * that contains ValueSets, which its compose refers to as #id. Any other contained resource
 * - a contained CodeSystem or ConceptMap, anything contained in a CodeSystem or ConceptMap,
 * or a contained ValueSet that itself contains something - is rejected, whatever path the
 * resource arrives by (request, tx-resource, cache, package). Supporting them would mean
 * resolving references to them everywhere, and the terminology ecosystem only requires
 * servers to support contained value sets in value sets.
 *
 * @param {Object} jsonObj - the resource (R5 form)
 * @throws {Issue} if the resource contains anything not supported
 */
function checkContained(jsonObj) {
  const contained = jsonObj ? jsonObj.contained : undefined;
  if (contained === undefined || contained === null) {
    return;
  }
  const type = jsonObj.resourceType;
  const which = `${type}${jsonObj.id ? '/' + jsonObj.id : ''}${jsonObj.url ? ' (' + jsonObj.url + ')' : ''}`;
  if (!Array.isArray(contained)) {
    throw new Issue('error', 'structure', `${type}.contained`, 'CONTAINED_RESOURCE_NOT_SUPPORTED',
      `${which}: contained must be an array`, 'invalid-data', 400);
  }
  contained.forEach((c, i) => {
    const ct = c && typeof c === 'object' ? c.resourceType : undefined;
    let problem = null;
    if (type !== 'ValueSet') {
      problem = `${which} contains a ${ct || 'resource'}: this server only supports ValueSets contained in a ValueSet`;
    } else if (ct !== 'ValueSet') {
      problem = `${which} contains a ${ct || 'resource with no resourceType'}: this server only supports ValueSets contained in a ValueSet`;
    } else if (Array.isArray(c.contained) && c.contained.length > 0) {
      problem = `${which}: the contained ValueSet${c.id ? ' #' + c.id : ''} itself contains resources, which is not allowed`;
    }
    if (problem) {
      throw new Issue('error', 'not-supported', `${type}.contained[${i}]`, 'CONTAINED_RESOURCE_NOT_SUPPORTED',
        problem, 'not-supported', 400);
    }
  });
}

/**
 * Base class for metadata resources to provide common interface
 */
class CanonicalResource {
  /**
   * The original JSON object (always stored in R5 format internally)
   * @type {Object}
   */
  jsonObj = null;

  /**
   * FHIR source version of the loaded Resource
   *
   * Note that the constructors of the sub-classes conver the actual format to R5
   * this is the source version, not the actual version
   *
   * @type {string}
   */
  fhirVersion = 'R5';

  /**
   * The source package the CodeSystem was loaded from
   * @type {String}
   */
  sourcePackage = null;

  constructor(jsonObj, fhirVersion = 'R5') {
    this.jsonObj = jsonObj;
    this.fhirVersion = fhirVersion;
  }

  /**
   * Rejects contained resources this server doesn't support - see checkContained.
   * Subclasses call this once the resource is in R5 form.
   */
  checkContained() {
    checkContained(this.jsonObj);
  }

  /**
   * The hash ExpansionCache.computeKey puts in an expansion's cache key for this
   * resource: the first 16 hex characters of the sha256 of JSON.stringify(json). Computing
   * it means serialising the whole resource, and a $cache-control cache hands every
   * resource it holds to every $expand that carries its cache-id, so it is worked out
   * once and remembered.
   *
   * @param {Object} json - the resource (R5 form)
   * @returns {string}
   */
  static computeExpansionKeyHash(json) {
    return crypto.createHash('sha256')
      .update(JSON.stringify(json))
      .digest('hex')
      .substring(0, 16);
  }

  /**
   * computeExpansionKeyHash, without holding the event loop: the same hash, of the same text,
   * serialised and hashed a piece at a time (see steps.js jsonPieces), calling pause between.
   * @param {Object} json - the resource (R5 form)
   * @param {Function} [pause] - async: lets other work run (OperationContext checkAndYield)
   * @returns {Promise<string>}
   */
  static async computeExpansionKeyHashAsync(json, pause = null) {
    const hash = crypto.createHash('sha256');
    await runStepsAsync((function* () {
      for (const piece of jsonPieces(json)) {
        hash.update(piece);
        yield;
      }
    })(), pause);
    return hash.digest('hex').substring(0, 16);
  }

  /**
   * Work out and remember this resource's expansion-key hash now, letting other work run (a
   * large resource a client sends: see TerminologyWorker wrapRawResourceAsync), so that
   * expansionKeyHash() needn't, later, in one go
   * @param {Function} [pause]
   * @returns {Promise<string>}
   */
  async prepareExpansionKeyHash(pause = null) {
    const memo = this._expansionKeyHashMemo;
    if (memo && memo.json === this.jsonObj) {
      return memo.hash;
    }
    const json = this.jsonObj;
    const shared = json && typeof json === 'object' ? EXPANSION_KEY_HASH_BY_JSON.get(json) : undefined;
    if (shared !== undefined) {
      return this.setExpansionKeyHash(shared);
    }
    const hash = await CanonicalResource.computeExpansionKeyHashAsync(json, pause);
    if (this.jsonObj !== json) {
      return this.expansionKeyHash();
    }
    return this.setExpansionKeyHash(hash);
  }

  /**
   * This resource's expansion-key hash (see computeExpansionKeyHash), computed on first
   * use and then remembered. Nothing writes to jsonObj once a resource is in use (the r4/r5 conversion
   * happens in the constructor, before anything can ask), and the memo is tied to the
   * jsonObj it was computed from, so replacing jsonObj gets a new hash.
   * @returns {string}
   */
  expansionKeyHash() {
    const memo = this._expansionKeyHashMemo;
    if (memo && memo.json === this.jsonObj) {
      return memo.hash;
    }
    const shared = this.jsonObj && typeof this.jsonObj === 'object' ? EXPANSION_KEY_HASH_BY_JSON.get(this.jsonObj) : undefined;
    if (shared !== undefined) {
      return this.setExpansionKeyHash(shared);
    }
    return this.setExpansionKeyHash(CanonicalResource.computeExpansionKeyHash(this.jsonObj));
  }

  /**
   * Record the expansion-key hash for a store that already knows it, so it is never
   * recomputed. It must be computeExpansionKeyHash(this.jsonObj). Non-enumerable, so it never serialises
   * into a response or log, and structuredClone/spread don't copy it onto a different
   * resource.
   * @param {string} hash
   * @returns {string} the hash
   */
  setExpansionKeyHash(hash) {
    Object.defineProperty(this, '_expansionKeyHashMemo', {
      value: { json: this.jsonObj, hash },
      enumerable: false, configurable: true, writable: true
    });
    if (this.jsonObj && typeof this.jsonObj === 'object') {
      EXPANSION_KEY_HASH_BY_JSON.set(this.jsonObj, hash);
    }
    return hash;
  }

  get resourceType() {
    return this.jsonObj.resourceType;
  }

  get url() {
    return this.jsonObj.url;
  }

  get version() {
    return this.jsonObj.version;
  }

  get date() {
    return this.jsonObj.date;
  }

  get name() {
    return this.jsonObj.name;
  }

  get title() {
    return this.jsonObj.title;
  }

  get status() {
    return this.jsonObj.status;
  }


  get versionedUrl() {
    return this.vurl;
  }

  get vurl() {
    const j = this.jsonObj;
    const u = j.url;
    const v = j.version;
    if (this[VURL_URL] === u && this[VURL_VER] === v) {
      return this[VURL_VAL];
    }
    const val = v ? u + '|' + v : u;
    this[VURL_URL] = u;
    this[VURL_VER] = v;
    this[VURL_VAL] = val;
    return val;
  }

  get vurlOrMsg() {
    if (this.url) {
      return this.vurl;
    } else {
      return '(unidentified)';
    }
  }

  get fhirType() {
    return this.jsonObj.resourceType;
  }


  /**
   * Gets the FHIR version this CodeSystem was loaded from
   * @returns {string} FHIR version ('R3', 'R4', or 'R5')
   */
  getFHIRVersion() {
    return this.fhirVersion;
  }

  versionAlgorithm() {
    let c = this.jsonObj.versionAlgorithmCoding;
    if (c) {
      return c.code;
    }
    return this.jsonObj.versionAlgorithmString;
  }

  guessVersionAlgorithmFromVersion(version) {
    if (VersionUtilities.isSemVerWithWildcards(version)) {
      return 'semver';
    }
    if (this.appearsToBeDate(version)) {
      return 'date';
    }
    if (this.isAnInteger(version)) {
      return 'integer';
    }
    return 'alpha';
  }

  /**
   * returns true if this is more recent than other.
   *
   * Uses version if possible, otherwise uses date. When the two versions can't be compared
   * by the algorithm (e.g. a core package's DICOM DCM '01' against the DICOM package's
   * '2025.3.20250714'), the dates decide
   *
   * @param other
   * @returns {boolean}
   */
  isMoreRecent(other) {
    if (this.version && other.version && this.version != other.version) {
      const fmt = this.versionAlgorithm() || other.versionAlgorithm() || this.guessVersionAlgorithmFromVersion(this.version);
      switch (fmt) {
        case 'semver':
          try {
            return VersionUtilities.isThisOrLater(other.version, this.version, VersionPrecision.PATCH);
          } catch (error) {
            // one of them is not semver: use the dates
          }
          break;
        case 'date':
          if (this.appearsToBeDate(this.version) && this.appearsToBeDate(other.version)) {
            return this.dateIsMoreRecent(this.version, other.version);
          }
          break;
        case 'integer':
          if (this.isAnInteger(this.version) && this.isAnInteger(other.version)) {
            return parseInt(this.version, 10) > parseInt(other.version, 10);
          }
          break;
        case 'alpha':
        default:
          // Return a boolean: true only when this.version sorts after other.version.
          return this.version.localeCompare(other.version) > 0;
      }
    }
    if (this.date && other.date && this.date != other.date) {
      return this.dateIsMoreRecent(this.date, other.date);
    }
    return false;
  }

  appearsToBeDate(version) {
    if (!version || typeof version !== 'string') return false;
    // Strip optional time portion (T...) before checking
    const datePart = version.split('T')[0];
    return /^\d{4}-?\d{2}(-?\d{2})?$/.test(datePart);

  }

  dateIsMoreRecent(date, date2) {
    return this.normaliseDateString(date) > this.normaliseDateString(date2);
  }

  normaliseDateString(date) {
    // Strip time portion, then remove dashes so all formats compare uniformly as YYYYMMDD or YYYYMM
    return date.split('T')[0].replace(/-/g, '');
  }

  isAnInteger(version) {
    return /^\d+$/.test(version);
  }
}

module.exports = { CanonicalResource, checkContained };
