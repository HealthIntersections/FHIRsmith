//
// What an operation looked for in the resources a request brought (tx-resource, or its client
// cache), and what it found: so that an expansion can be cached by what it used, rather than by
// everything the client has sent (ExpansionCache.getScoped / setScoped)
//

const crypto = require('crypto');
const { VersionUtilities } = require('../../library/fhir/version-utilities');
const { CanonicalResource } = require('./canonical-resource');
const { CodeSystem } = require('./codesystem');

// ---- lazy WeakMap index for additional-resource arrays ----
// Maps a resource array -> { source, length, first, last, index } so repeated
// findIn / supplementsIn / versionsIn / sameUrlSupplementsIn calls are O(1) Map
// lookups instead of scanning the entire session cache on every call.
// Only touches INDEX_PROPERTIES (url, vurl, resourceType, supplementsUrl) plus
// `instanceof CodeSystem`, so lazyResource proxies in SqliteResourceCache are
// never materialised during indexing.
const resourceIndexHolders = new WeakMap();

function pushMapList(map, key, value) {
  let list = map.get(key);
  if (!list) {
    list = [value];
    map.set(key, list);
  } else {
    list.push(value);
  }
}

function buildResourceIndex(resources) {
  const byUrl = new Map();
  const byUrlOrVurl = new Map();
  const supplementsByBaseUrl = new Map();
  const allSupplements = [];

  for (let i = 0; i < resources.length; i++) {
    const resource = resources[i];
    if (!resource) {
      continue;
    }
    const url = resource.url;
    const vurl = resource.vurl;
    if (url) {
      pushMapList(byUrl, url, resource);
      pushMapList(byUrlOrVurl, url, resource);
    }
    if (vurl && vurl !== url) {
      pushMapList(byUrlOrVurl, vurl, resource);
    }
    if (resource.resourceType === 'CodeSystem' && (resource instanceof CodeSystem)) {
      const supplementsUrl = resource.supplementsUrl;
      if (supplementsUrl) {
        allSupplements.push(resource);
        const pipe = supplementsUrl.indexOf('|');
        const base = pipe >= 0 ? supplementsUrl.substring(0, pipe) : supplementsUrl;
        pushMapList(supplementsByBaseUrl, base, resource);
      }
    }
  }

  return { byUrl, byUrlOrVurl, supplementsByBaseUrl, allSupplements };
}

function holderMatches(holder, resources) {
  const len = resources.length;
  return holder && holder.length === len &&
    holder.first === resources[0] &&
    holder.last === resources[len - 1];
}

function getResourceIndex(resources) {
  if (!Array.isArray(resources) || resources.length === 0) {
    return null;
  }
  const holder = resourceIndexHolders.get(resources);
  if (holderMatches(holder, resources)) {
    if (!holder.index) {
      holder.index = buildResourceIndex(holder.source);
    }
    return holder.index;
  }
  const index = buildResourceIndex(resources);
  resourceIndexHolders.set(resources, {
    source: resources,
    length: resources.length,
    first: resources[0],
    last: resources[resources.length - 1],
    index
  });
  return index;
}

/**
 * Share the lazy index holder of an immutable source array (e.g. ResourceCache
 * entry.resources) with a shallow copy returned by ResourceCache.get(), so each
 * request / batch entry avoids rebuilding the index while keeping mutation isolation.
 */
function shareResourceIndex(source, copy) {
  if (!Array.isArray(source) || !Array.isArray(copy) || source.length === 0 || source.length !== copy.length) {
    return;
  }
  let holder = resourceIndexHolders.get(source);
  if (!holderMatches(holder, source)) {
    holder = {
      source,
      length: source.length,
      first: source[0],
      last: source[source.length - 1],
      index: null
    };
    resourceIndexHolders.set(source, holder);
  }
  resourceIndexHolders.set(copy, holder);
}

/**
 * Stable identity token for an unmodified resource array (its shared index holder
 * when backed by ResourceCache, otherwise the array itself).
 */
function resourceIndexIdentity(resources) {
  if (!Array.isArray(resources) || resources.length === 0) {
    return null;
  }
  const holder = resourceIndexHolders.get(resources);
  return holderMatches(holder, resources) ? holder : resources;
}

// ---- the queries: what a worker asks of the additional resources (TerminologyWorker), as pure
// functions of them, so that what was found can be looked for again in another request's

/**
 * A resource by url (or url|version) and version: the latest of those that match (findInAdditionalResources)
 * @param {Object[]} resources
 * @param {string} url
 * @param {string} version
 * @param {string} resourceType
 * @param {boolean} error - throw if what matches is another type (else null)
 * @param {function} [check] - called for each resource looked at (deadCheck)
 * @returns {Object|null}
 */
function findIn(resources, url, version, resourceType, error, check = null) {
  if (!resources || resources.length === 0) {
    return null;
  }
  if (check) {
    check();
  }
  if (!url) {
    return null;
  }
  const index = getResourceIndex(resources);
  const candidates = index ? index.byUrlOrVurl.get(url) : resources;
  if (!candidates || candidates.length === 0) {
    return null;
  }
  const matches = [];
  for (const resource of candidates) {
    if (check) {
      check();
    }
    if (((resource.url === url) || (resource.vurl === url)) &&
      (!version || VersionUtilities.versionMatchesByAlgorithm(version, resource.version, resource.versionAlgorithm()))) {
      if (resource.resourceType !== resourceType) {
        if (error) {
          throw new Error(`Attempt to reference ${url} as a ${resourceType} when it's a ${resource.resourceType}`);
        }
        return null;
      }
      matches.push(resource);
    }
  }
  if (matches.length === 0) {
    return null;
  }
  // the latest version
  let latest = 0;
  for (let i = 1; i < matches.length; i++) {
    if (VersionUtilities.isSemVer(matches[latest].version) && VersionUtilities.isSemVer(matches[i].version) && VersionUtilities.isThisOrLater(matches[latest].version, matches[i].version)) {
      latest = i;
    }
  }
  return matches[latest];
}

/**
 * The supplements for a code system (url, version): the global ones, and those the request names
 * (statedSupplements), in order (#findSupplements; it then leaves out any it already has)
 * @returns {Object[]}
 */
function supplementsIn(resources, url, version, statedSupplements, check = null) {
  if (!resources || resources.length === 0) {
    return [];
  }
  if (check) {
    check();
  }
  const index = getResourceIndex(resources);
  let candidates;
  if (index) {
    if (!url) {
      return [];
    }
    candidates = url.includes('|') ? index.allSupplements : index.supplementsByBaseUrl.get(url);
  } else {
    candidates = resources;
  }
  if (!candidates || candidates.length === 0) {
    return [];
  }
  const result = [];
  for (const cs of candidates) {
    if (check) {
      check();
    }
    if (cs.resourceType !== 'CodeSystem' || !(cs instanceof CodeSystem)) {
      continue;
    }
    // (supplementsUrl rather than jsonObj.supplements: a resource from the shared resource cache
    // answers it without being loaded - see resource-cache-sqlite.js)
    const supplementsUrl = cs.supplementsUrl;
    if (!supplementsUrl) {
      continue;
    }
    // global supplements, or the ones named
    if (!(cs.isGlobalSupplement() || (statedSupplements && (statedSupplements.has(cs.url) || statedSupplements.has(cs.vurl))))) {
      continue;
    }
    if (supplementsUrl === url) {
      result.push(cs);
    } else if (supplementsUrl.startsWith(`${url}|`)) {
      if (!version) {
        result.push(cs);
      } else {
        const supplementsVersion = supplementsUrl.substring(`${url}|`.length);
        // not every code system's versions are semver (SNOMED CT's are URIs, ICF's are dates):
        // match by the version's own algorithm, as CodeSystem.isSupplementFor does
        if (supplementsVersion === version || VersionUtilities.versionMatchesByAlgorithm(supplementsVersion, version,
            VersionUtilities.guessVersionAlgorithmFromVersion(version))) {
          result.push(cs);
        }
      }
    }
  }
  return result;
}

/**
 * The versions of a code system (not supplements) the resources have, and their content (listVersions)
 * @returns {{version: string, content: string}[]}
 */
function versionsIn(resources, url, check = null) {
  if (!resources || resources.length === 0 || !url) {
    return [];
  }
  if (check) {
    check();
  }
  const index = getResourceIndex(resources);
  const candidates = index ? index.byUrl.get(url) : resources;
  if (!candidates || candidates.length === 0) {
    return [];
  }
  const result = [];
  for (const resource of candidates) {
    if (check) {
      check();
    }
    if (resource.resourceType === 'CodeSystem' && resource.content !== 'supplement' && resource.url === url && resource.version) {
      result.push({ version: resource.version, content: resource.content });
    }
  }
  return result;
}

/**
 * Supplements with the url of the code system they supplement (checkNoSupplementWithCodeSystemUrl)
 * @returns {string[]} their url|version (or url)
 */
function sameUrlSupplementsIn(resources, url) {
  if (!resources || resources.length === 0 || !url) {
    return [];
  }
  const index = getResourceIndex(resources);
  const candidates = index ? index.byUrl.get(url) : resources;
  if (!candidates || candidates.length === 0) {
    return [];
  }
  const result = [];
  for (const resource of candidates) {
    // supplementsUrl first: it's read from a cached resource's index, without loading it
    const supplements = resource.supplementsUrl;
    if (supplements && resource.resourceType === 'CodeSystem' && resource.url === url && supplements.split('|')[0] === url) {
      result.push(resource.vurl || url);
    }
  }
  return result;
}

// ---- what was found, as something to compare

function resourceHash(r) {
  return typeof r.expansionKeyHash === 'function' ? r.expansionKeyHash() : CanonicalResource.computeExpansionKeyHash(r.jsonObj || r);
}

/** The answer to a query, as a string: what was found, by its content */
function answerFor(kind, args, resources) {
  switch (kind) {
    case 'find': {
      const [url, version, resourceType, error] = args;
      const found = findIn(resources, url, version, resourceType, error);
      return found ? resourceHash(found) : '';
    }
    case 'supplements': {
      const [url, version, stated] = args;
      return supplementsIn(resources, url, version, stated ? new Set(stated) : null).map(resourceHash).join(',');
    }
    case 'versions':
      return versionsIn(resources, args[0]).map(v => `${v.version}|${v.content}`).join(',');
    case 'same-url-supplements':
      return sameUrlSupplementsIn(resources, args[0]).join(',');
    case 'all':
      return crypto.createHash('sha256').update((resources || []).map(resourceHash).sort().join(',')).digest('hex');
    default:
      throw new Error(`Unknown query '${kind}'`);
  }
}

// the log of a view (ScopeLog.view), for the workers that are handed it
const logs = new WeakMap();

/**
 * What an operation looked for in the additional resources, and found. The operation is given
 * a view of them (ScopeLog.view) in place of the list: the worker's queries read the list
 * through ScopeLog.of(view), and log what they found. Anything else that reads the view (a loop
 * written later, say) makes the log depend on all of them, as the expansion cache did before
 */
class ScopeLog {
  constructor(resources) {
    this.raw = resources || [];
    this.queries = new Map();
    this.everything = false;
    const log = this;
    this.view = new Proxy(this.raw, {
      get(target, prop) {
        log.everything = true;
        return Reflect.get(target, prop, target);
      }
    });
    logs.set(this.view, this);
  }

  /**
   * The log of a list of resources, if it is a view; else null
   * @param {Object[]} resources
   * @returns {ScopeLog|null}
   */
  static of(resources) {
    return resources && typeof resources === 'object' ? logs.get(resources) || null : null;
  }

  /**
   * Note a query and what it found (its answer, computed here from what it returned)
   * @param {string} kind - find, supplements, versions, same-url-supplements
   * @param {Array} args - JSON-able
   * @param {string} answer - answerFor's form of what was found
   */
  record(kind, args, answer) {
    const key = kind + JSON.stringify(args);
    const known = this.queries.get(key);
    if (known && known.answer !== answer) {
      // the same question, another answer: the resources changed under it
      this.everything = true;
    }
    if (!known) {
      this.queries.set(key, { kind, args, answer });
    }
  }

  /**
   * What the operation depended on: the queries and their answers (or, if it read the resources
   * some other way, all of them)
   * @returns {{kind: string, args: Array, answer: string}[]}
   */
  dependencies() {
    if (this.everything) {
      return [{ kind: 'all', args: [], answer: answerFor('all', [], this.raw) }];
    }
    return [...this.queries.values()].sort((a, b) => (a.kind + JSON.stringify(a.args)).localeCompare(b.kind + JSON.stringify(b.args)));
  }
}

/**
 * Whether each query, asked of these resources, finds the same
 * @param {{kind: string, args: Array, answer: string}[]} dependencies
 * @param {Object[]} resources
 * @returns {boolean}
 */
function sameAnswers(dependencies, resources) {
  for (const d of dependencies) {
    try {
      if (answerFor(d.kind, d.args, resources) !== d.answer) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

module.exports = {
  ScopeLog, sameAnswers, answerFor, resourceHash, findIn, supplementsIn, versionsIn, sameUrlSupplementsIn,
  shareResourceIndex, resourceIndexIdentity
};
