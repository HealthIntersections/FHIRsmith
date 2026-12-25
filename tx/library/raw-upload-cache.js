//
// Content-hashed LRU cache for repeated inline FHIR resources (tx-resource, valueSet,
// codeSystem, conceptMap) inside large JSON Parameters request bodies.
//
// Clients that do not use cache-id frequently send the exact same multi-MB CodeSystem or
// ValueSet JSON byte-for-byte in hundreds of consecutive $validate-code / $expand calls,
// varying only the query code. Hashing each large "resource" JSON slice in the raw UTF-8
// Buffer with OpenSSL SHA-256 lets repeat requests skip UTF-8 decoding, JSON.parse,
// duplicate-key scanning, and R4/R3-to-R5 conversion for those slices while keeping the
// outer Parameters shell fully parsed and duplicate-checked.
//

const crypto = require('crypto');
const fhirJson = require('../../library/fhir/fhir-json');
const { parseJsonAsync, decodeUtf8Async } = require('../../library/fhir/json-async-parse');
const { convertResourceToR5Async } = require('../xversion/xv-resource');

const DEFAULT_BUDGET_BYTES = 64 * 1024 * 1024; // 64 MB of raw JSON bytes (~135 MB on heap at ~2.1x)
const DEFAULT_MAX_ENTRIES = 16384; // matches budgetBytes / minSliceBytes at 64 MB / 4 KB
const DEFAULT_MIN_BODY_BYTES = 32 * 1024; // 32 KB: small bodies go straight to JSON.parse
const DEFAULT_MIN_SLICE_BYTES = 4 * 1024; // 4 KB: small inline resources aren't worth hashing
// the resources of a body are worked through with a pause once this long has gone since the last
// (ms): those under asyncParseBytes are parsed in one go, and an await on one under 1 MB settles
// without letting other work run, so a body of hundreds of resources ran as one piece -
// tx.fhir.org, 2026-12: 1.3 s, for a $validate-code with WHO ICHI resources
const SLICE_PAUSE_MS = 10;
// a resource of this many bytes or more is parsed a piece at a time (when the body is parsed so at
// all: asyncParseMB isn't 0): JSON.parse of one of nearly 10 MB, under asyncParseMB, held
// tx.fhir.org's event loop for 1.3 s (a $validate-code with tx-resources, 2026-12)
const ASYNC_SLICE_BYTES = 1024 * 1024;
const DEFAULT_MAX_PREFIX_CANDIDATES = 8; // cap SHA-256 probes per slice to prevent prefix-collision DoS
const PREFIX_BYTES = 64;

const CACHEABLE_PARAM_NAMES = new Set(['tx-resource', 'valueSet', 'codeSystem', 'conceptMap']);
const CACHEABLE_RESOURCE_TYPES = new Set(['CodeSystem', 'ValueSet', 'ConceptMap']);

const BUF_PARAMETERS = Buffer.from('"Parameters"', 'ascii');
const BUF_RESOURCE = Buffer.from('"resource"', 'ascii');
const BUF_NULL = Buffer.from('null', 'ascii');

// Maps cached immutable R5 plain JSON objects (stored in RawUploadCache) to their cache
// entry so wrapRawResource / wrapRawResourceAsync can reuse pre-validated, pre-indexed
// CodeSystem / ValueSet / ConceptMap wrapper templates in O(1) without rebuilding maps.
const ENTRY_BY_R5_OBJECT = new WeakMap();

/**
 * When debug immutability verification is enabled on the owning cache, verify that
 * `entry.r5Object` has not been mutated since insertion.
 * @param {Object|null} entry
 */
function verifyEntryImmutability(entry) {
  if (!entry || entry.snapshot === null) {
    return;
  }
  const current = JSON.stringify(entry.r5Object);
  if (current !== entry.snapshot) {
    const rt = (entry.r5Object && entry.r5Object.resourceType) || 'Resource';
    const url = (entry.r5Object && entry.r5Object.url) || '';
    throw new Error(`RawUploadCache immutability violation: cached ${rt}${url ? ` (${url})` : ''} was mutated after insertion`);
  }
}

/**
 * Retrieve a fresh wrapper shell backed by the cached immutable template for a raw-upload
 * R5 JSON object, or null if `r5Object` is not cached or has no template yet.
 * @param {Object} r5Object
 * @param {string} [fhirVersion]
 * @param {string} [expectedType] - optional resourceType guard ('CodeSystem'|'ValueSet'|'ConceptMap')
 * @returns {Object|null}
 */
function getCachedWrapper(r5Object, fhirVersion, expectedType = null) {
  if (!r5Object || typeof r5Object !== 'object') {
    return null;
  }
  const entry = ENTRY_BY_R5_OBJECT.get(r5Object);
  if (!entry || !entry.wrapper || typeof entry.wrapper.cloneFromCached !== 'function') {
    return null;
  }
  verifyEntryImmutability(entry);
  if (expectedType && entry.wrapper.resourceType !== expectedType) {
    return null;
  }
  return entry.wrapper.cloneFromCached(fhirVersion);
}

/**
 * Attach an isolated clean template shell of a validated, indexed wrapper onto the
 * RawUploadCache entry owning `r5Object` (no-op if `r5Object` is not in RawUploadCache).
 * @param {Object} r5Object
 * @param {Object} wrapper
 * @returns {boolean}
 */
function setCachedWrapper(r5Object, wrapper) {
  if (!r5Object || typeof r5Object !== 'object' || !wrapper || typeof wrapper.cloneFromCached !== 'function') {
    return false;
  }
  const entry = ENTRY_BY_R5_OBJECT.get(r5Object);
  if (!entry || entry.wrapper) {
    return false;
  }
  const template = wrapper.cloneFromCached(wrapper.fhirVersion, true);
  entry.wrapper = template;
  // Point the initial request's wrapper at the cached template so any lazy map built
  // during request 1 (e.g. CodeSystem.codeMapNC) populates the template for later shells.
  if ('_cachedTemplate' in template && !wrapper._cachedTemplate) {
    wrapper._cachedTemplate = template;
  }
  return true;
}

/**
 * Strictly byte- and entry-bounded LRU cache keyed by (fhirVersion, sha256) of raw
 * duplicate-free JSON resource byte slices, storing their R5-converted plain JS object.
 *
 * Also maintains a secondary index by the first PREFIX_BYTES of raw JSON so repeat hits
 * can cryptographically verify a slice with a single OpenSSL SHA-256 pass without even
 * scanning for the matching closing brace.
 */
class RawUploadCache {
  /**
   * @param {Object} [opts]
   * @param {number} [opts.budgetBytes] - max raw JSON bytes held (default 64 MB; ~2.1x on heap)
   * @param {number} [opts.maxEntries] - max cached entries (default derived from budgetBytes / minSliceBytes, at least 16384)
   * @param {number} [opts.minBodyBytes] - smallest request body eligible (default 32 KB)
   * @param {number} [opts.minSliceBytes] - smallest resource slice cached (default 4 KB)
   * @param {number} [opts.maxPrefixCandidates] - max distinct candidate lengths hashed per prefix lookup (default 8)
   * @param {boolean} [opts.verifyImmutability] - debug check: snapshot each cached resource JSON on insert and verify unchanged on every reuse (default false)
   */
  constructor({
    budgetBytes = DEFAULT_BUDGET_BYTES,
    maxEntries = undefined,
    minBodyBytes = DEFAULT_MIN_BODY_BYTES,
    minSliceBytes = DEFAULT_MIN_SLICE_BYTES,
    maxPrefixCandidates = DEFAULT_MAX_PREFIX_CANDIDATES,
    verifyImmutability = false
  } = {}) {
    this.budgetBytes = budgetBytes;
    this.minBodyBytes = minBodyBytes;
    this.minSliceBytes = minSliceBytes;
    this.maxEntries = maxEntries !== undefined
      ? maxEntries
      : Math.max(DEFAULT_MAX_ENTRIES, minSliceBytes > 0 ? Math.ceil(budgetBytes / minSliceBytes) : DEFAULT_MAX_ENTRIES);
    this.maxPrefixCandidates = maxPrefixCandidates;
    this.verifyImmutability = Boolean(verifyImmutability);
    this._entries = new Map(); // cacheKey -> entry (LRU order: oldest first)
    this._byPrefix = new Map(); // prefixKey -> Set<entry>
    this.bytes = 0;
    this.hits = 0;
    this.misses = 0;
    this.stored = 0;
  }

  get size() {
    return this._entries.size;
  }

  /**
   * Look up a cached R5 resource by (fhirVersion, sha256) and mark it most recently used.
   * @param {string} fhirVersion
   * @param {string} sha256
   * @returns {Object|null}
   */
  get(fhirVersion, sha256) {
    const key = `${fhirVersion}|${sha256}`;
    const entry = this._entries.get(key);
    if (!entry) {
      return null;
    }
    verifyEntryImmutability(entry);
    this._entries.delete(key);
    this._entries.set(key, entry);
    this.hits++;
    return entry;
  }

  /**
   * Return candidate cached entries sharing the same 64-byte raw prefix for this FHIR version.
   * @param {string} fhirVersion
   * @param {Buffer} buf
   * @param {number} start
   * @returns {Set<Object>|null}
   */
  candidatesForPrefix(fhirVersion, buf, start) {
    if (this._byPrefix.size === 0 || start + PREFIX_BYTES > buf.length) {
      return null;
    }
    const prefixKey = `${fhirVersion}|${buf.toString('latin1', start, start + PREFIX_BYTES)}`;
    return this._byPrefix.get(prefixKey) || null;
  }

  /**
   * Store a verified duplicate-free, R5-converted resource object.
   * @param {string} fhirVersion
   * @param {string} sha256
   * @param {number} rawLength
   * @param {string} prefix - first PREFIX_BYTES as latin1
   * @param {Object} r5Object
   * @returns {boolean}
   */
  put(fhirVersion, sha256, rawLength, prefix, r5Object) {
    if (this.budgetBytes <= 0 || this.maxEntries <= 0 || rawLength > this.budgetBytes) {
      return false;
    }
    const key = `${fhirVersion}|${sha256}`;
    const existing = this._entries.get(key);
    if (existing) {
      this._remove(key, existing);
    }
    const prefixKey = prefix.length === PREFIX_BYTES ? `${fhirVersion}|${prefix}` : null;
    const snapshot = this.verifyImmutability ? JSON.stringify(r5Object) : null;
    const entry = { key, fhirVersion, sha256, rawLength, prefixKey, r5Object, wrapper: null, snapshot };
    this._entries.set(key, entry);
    if (r5Object && typeof r5Object === 'object') {
      ENTRY_BY_R5_OBJECT.set(r5Object, entry);
    }
    if (prefixKey !== null) {
      let bucket = this._byPrefix.get(prefixKey);
      if (!bucket) {
        bucket = new Set();
        this._byPrefix.set(prefixKey, bucket);
      }
      bucket.add(entry);
    }
    this.bytes += rawLength;
    this.stored++;
    for (const [oldKey, oldEntry] of this._entries) {
      if (this.bytes <= this.budgetBytes && this._entries.size <= this.maxEntries) {
        break;
      }
      this._remove(oldKey, oldEntry);
    }
    return true;
  }

  /**
   * Empty the cache (e.g. under memory guard pressure or shutdown).
   * @returns {number} raw JSON bytes released
   */
  clear() {
    const freed = this.bytes;
    for (const entry of this._entries.values()) {
      entry.wrapper = null;
      if (entry.r5Object && typeof entry.r5Object === 'object') {
        ENTRY_BY_R5_OBJECT.delete(entry.r5Object);
      }
    }
    this._entries.clear();
    this._byPrefix.clear();
    this.bytes = 0;
    return freed;
  }

  _remove(key, entry) {
    if (!this._entries.delete(key)) {
      return;
    }
    entry.wrapper = null;
    if (entry.r5Object && typeof entry.r5Object === 'object') {
      ENTRY_BY_R5_OBJECT.delete(entry.r5Object);
    }
    this.bytes -= entry.rawLength;
    if (entry.prefixKey !== null) {
      const bucket = this._byPrefix.get(entry.prefixKey);
      if (bucket) {
        bucket.delete(entry);
        if (bucket.size === 0) {
          this._byPrefix.delete(entry.prefixKey);
        }
      }
    }
  }
}

// ---- Byte-level JSON structural helpers for raw UTF-8 Buffers ----
// In UTF-8, multi-byte continuation/lead bytes are always >= 0x80, so ASCII structural
// bytes (0x22 '"', 0x5C '\\', 0x7B '{', 0x7D '}', 0x5B '[', 0x5D ']', 0x3A ':', 0x2C ',')
// can never occur inside a multi-byte character.

function skipWs(buf, pos, len) {
  while (pos < len) {
    const b = buf[pos];
    if (b === 0x20 || b === 0x09 || b === 0x0A || b === 0x0D) {
      pos++;
    } else {
      break;
    }
  }
  return pos;
}

/**
 * Skip a JSON string starting at `pos` (where buf[pos] === 0x22).
 * Returns { end, escaped } where `end` is the index immediately after the closing '"',
 * or null if unclosed.
 */
function readJsonString(buf, pos, len) {
  if (pos >= len || buf[pos] !== 0x22) {
    return null;
  }
  let p = pos + 1;
  let escaped = false;
  while (p < len) {
    const b = buf[p++];
    if (b === 0x5C) {
      escaped = true;
      p++;
    } else if (b === 0x22) {
      return { end: p, escaped };
    }
  }
  return null;
}

/**
 * Skip a balanced JSON object starting at `pos` (where buf[pos] === 0x7B).
 * Returns the byte index immediately after the matching '}', or -1 if malformed.
 */
function skipJsonObject(buf, pos, len) {
  let depth = 1;
  pos++;
  while (pos < len) {
    const c = buf[pos++];
    if (c === 0x22) {
      while (pos < len) {
        const d = buf[pos++];
        if (d === 0x5C) {
          pos++;
        } else if (d === 0x22) {
          break;
        }
      }
    } else if (c === 0x7B) {
      depth++;
    } else if (c === 0x7D) {
      if (--depth === 0) {
        return pos;
      }
    }
  }
  return -1;
}

/**
 * Skip a balanced JSON array starting at `pos` (where buf[pos] === 0x5B).
 * Returns the byte index immediately after the matching ']', or -1 if malformed.
 */
function skipJsonArray(buf, pos, len) {
  let depth = 1;
  pos++;
  while (pos < len) {
    const c = buf[pos++];
    if (c === 0x22) {
      while (pos < len) {
        const d = buf[pos++];
        if (d === 0x5C) {
          pos++;
        } else if (d === 0x22) {
          break;
        }
      }
    } else if (c === 0x5B) {
      depth++;
    } else if (c === 0x5D) {
      if (--depth === 0) {
        return pos;
      }
    }
  }
  return -1;
}

/**
 * Skip any JSON value starting at `pos`. Returns index after value, or -1 if malformed.
 */
function skipJsonValue(buf, pos, len) {
  if (pos >= len) {
    return -1;
  }
  const b = buf[pos];
  if (b === 0x7B) {
    return skipJsonObject(buf, pos, len);
  }
  if (b === 0x5B) {
    return skipJsonArray(buf, pos, len);
  }
  if (b === 0x22) {
    const s = readJsonString(buf, pos, len);
    return s ? s.end : -1;
  }
  // Primitive (number, true, false, null): scan until structural delimiter or whitespace.
  // Any malformed token is caught when JSON.parse parses the outer shell.
  const start = pos;
  while (pos < len) {
    const c = buf[pos];
    if (c === 0x20 || c === 0x09 || c === 0x0A || c === 0x0D || c === 0x2C || c === 0x7D || c === 0x5D) {
      break;
    }
    pos++;
  }
  return pos > start ? pos : -1;
}

function bufEqualsAscii(buf, start, end, str) {
  if (end - start !== str.length) {
    return false;
  }
  for (let i = 0; i < str.length; i++) {
    if (buf[start + i] !== str.charCodeAt(i)) {
      return false;
    }
  }
  return true;
}

/**
 * Try prefix-guided OpenSSL SHA-256 matching for a `"resource": {` value at `valStart`.
 * If a cached entry with the exact same 64-byte prefix and raw byte length matches by
 * full SHA-256 digest, returns { end, sha256, cachedEntry } without scanning braces.
 * Caps the number of distinct candidate lengths hashed (cache.maxPrefixCandidates) so a
 * hostile client with many colliding-prefix entries cannot force O(N) SHA-256 work on the
 * event loop; exceeding the cap falls through cleanly to the ordinary brace scan.
 */
function matchCachedResourceAt(buf, len, valStart, cache, fhirVersion) {
  const candidates = cache ? cache.candidatesForPrefix(fhirVersion, buf, valStart) : null;
  if (!candidates) {
    return null;
  }
  const maxHashes = cache.maxPrefixCandidates ?? DEFAULT_MAX_PREFIX_CANDIDATES;
  let hashesByLen = null;
  let distinctHashes = 0;
  for (const cand of candidates) {
    const end = valStart + cand.rawLength;
    if (end > len || buf[end - 1] !== 0x7D) {
      continue;
    }
    const nextPos = skipWs(buf, end, len);
    if (nextPos >= len || (buf[nextPos] !== 0x2C && buf[nextPos] !== 0x7D)) {
      continue;
    }
    let digest;
    if (hashesByLen && hashesByLen.has(cand.rawLength)) {
      digest = hashesByLen.get(cand.rawLength);
    } else {
      if (distinctHashes >= maxHashes) {
        return null;
      }
      distinctHashes++;
      digest = crypto.createHash('sha256').update(buf.subarray(valStart, end)).digest('hex');
      if (candidates.size > 1) {
        if (!hashesByLen) {
          hashesByLen = new Map();
        }
        hashesByLen.set(cand.rawLength, digest);
      }
    }
    if (digest === cand.sha256) {
      return { end, sha256: digest, cachedEntry: cand };
    }
  }
  return null;
}

/**
 * Locate byte spans of large cacheable `parameter[i].resource` JSON objects inside a raw
 * UTF-8 JSON `Parameters` Buffer.
 *
 * Returns `{ spans }` (in ascending byte order) when the buffer is a structurally valid
 * top-level `Parameters` JSON object containing at least one eligible resource slice, or
 * `null` to signal the caller should fall back to standard full parsing.
 *
 * @param {Buffer} buf
 * @param {Object} [opts]
 * @param {number} [opts.minSliceBytes=4096]
 * @param {RawUploadCache|null} [opts.cache=null]
 * @param {string} [opts.fhirVersion='5.0']
 * @returns {{ spans: Array<{ entryIndex: number, start: number, end: number, sha256: string|null, cachedEntry: Object|null }> }|null}
 */
function locateParameterResourceSpans(buf, { minSliceBytes = DEFAULT_MIN_SLICE_BYTES, cache = null, fhirVersion = '5.0' } = {}) {
  const len = buf.length;
  let pos = skipWs(buf, 0, len);
  if (pos >= len || buf[pos] !== 0x7B) {
    return null;
  }
  pos++;

  let sawParameters = false;
  let sawParameterArray = false;
  const spans = [];

  pos = skipWs(buf, pos, len);
  if (pos < len && buf[pos] === 0x7D) {
    return null;
  }

  while (pos < len) {
    const keyInfo = readJsonString(buf, pos, len);
    if (!keyInfo) {
      return null;
    }
    const keyStart = pos + 1;
    const keyEnd = keyInfo.end - 1;
    const keyEscaped = keyInfo.escaped;
    pos = skipWs(buf, keyInfo.end, len);
    if (pos >= len || buf[pos] !== 0x3A) {
      return null;
    }
    pos = skipWs(buf, pos + 1, len);

    if (!keyEscaped && bufEqualsAscii(buf, keyStart, keyEnd, 'resourceType')) {
      const valInfo = readJsonString(buf, pos, len);
      if (!valInfo || valInfo.escaped || !bufEqualsAscii(buf, pos + 1, valInfo.end - 1, 'Parameters')) {
        return null;
      }
      sawParameters = true;
      pos = valInfo.end;
    } else if (!keyEscaped && bufEqualsAscii(buf, keyStart, keyEnd, 'parameter')) {
      if (sawParameterArray || pos >= len || buf[pos] !== 0x5B) {
        return null;
      }
      sawParameterArray = true;
      pos++; // skip '['
      pos = skipWs(buf, pos, len);
      let entryIndex = 0;
      if (pos < len && buf[pos] !== 0x5D) {
        while (pos < len) {
          if (buf[pos] === 0x7B) {
            pos++; // skip '{' of parameter[entryIndex]
            pos = skipWs(buf, pos, len);
            let paramName = null;
            let nameCount = 0;
            let resourceCount = 0;
            let resourceSpan = null;

            if (pos < len && buf[pos] !== 0x7D) {
              while (pos < len) {
                const pKey = readJsonString(buf, pos, len);
                if (!pKey) {
                  return null;
                }
                const pkStart = pos + 1;
                const pkEnd = pKey.end - 1;
                const pkEsc = pKey.escaped;
                pos = skipWs(buf, pKey.end, len);
                if (pos >= len || buf[pos] !== 0x3A) {
                  return null;
                }
                pos = skipWs(buf, pos + 1, len);

                if (!pkEsc && bufEqualsAscii(buf, pkStart, pkEnd, 'name')) {
                  nameCount++;
                  const vStr = readJsonString(buf, pos, len);
                  if (vStr) {
                    if (!vStr.escaped && (vStr.end - pos - 2) <= 32) {
                      paramName = buf.toString('ascii', pos + 1, vStr.end - 1);
                    }
                    pos = vStr.end;
                  } else {
                    pos = skipJsonValue(buf, pos, len);
                    if (pos === -1) {
                      return null;
                    }
                  }
                } else if (!pkEsc && bufEqualsAscii(buf, pkStart, pkEnd, 'resource') && pos < len && buf[pos] === 0x7B) {
                  resourceCount++;
                  if (resourceCount > 1) {
                    // Duplicate "resource" key inside a parameter entry: fall back so full
                    // duplicate detection reports exact offsets.
                    return null;
                  }
                  const valStart = pos;
                  const matched = matchCachedResourceAt(buf, len, valStart, cache, fhirVersion);
                  if (matched) {
                    pos = matched.end;
                    resourceSpan = {
                      entryIndex,
                      start: valStart,
                      end: matched.end,
                      sha256: matched.sha256,
                      cachedEntry: matched.cachedEntry
                    };
                  } else {
                    const valEnd = skipJsonObject(buf, valStart, len);
                    if (valEnd === -1) {
                      return null;
                    }
                    pos = valEnd;
                    resourceSpan = {
                      entryIndex,
                      start: valStart,
                      end: valEnd,
                      sha256: null,
                      cachedEntry: null
                    };
                  }
                } else {
                  pos = skipJsonValue(buf, pos, len);
                  if (pos === -1) {
                    return null;
                  }
                }

                pos = skipWs(buf, pos, len);
                if (pos >= len) {
                  return null;
                }
                if (buf[pos] === 0x2C) {
                  pos = skipWs(buf, pos + 1, len);
                  continue;
                }
                if (buf[pos] === 0x7D) {
                  pos++;
                  break;
                }
                return null;
              }
            } else if (pos < len && buf[pos] === 0x7D) {
              pos++;
            } else {
              return null;
            }

            if (nameCount > 1) {
              return null;
            }
            if (resourceSpan && CACHEABLE_PARAM_NAMES.has(paramName) && (resourceSpan.end - resourceSpan.start) >= minSliceBytes) {
              spans.push(resourceSpan);
            }
          } else {
            pos = skipJsonValue(buf, pos, len);
            if (pos === -1) {
              return null;
            }
          }

          entryIndex++;
          pos = skipWs(buf, pos, len);
          if (pos >= len) {
            return null;
          }
          if (buf[pos] === 0x2C) {
            pos = skipWs(buf, pos + 1, len);
            continue;
          }
          if (buf[pos] === 0x5D) {
            pos++;
            break;
          }
          return null;
        }
      } else if (pos < len && buf[pos] === 0x5D) {
        pos++;
      } else {
        return null;
      }
    } else {
      pos = skipJsonValue(buf, pos, len);
      if (pos === -1) {
        return null;
      }
    }

    pos = skipWs(buf, pos, len);
    if (pos >= len) {
      return null;
    }
    if (buf[pos] === 0x2C) {
      pos = skipWs(buf, pos + 1, len);
      continue;
    }
    if (buf[pos] === 0x7D) {
      pos++;
      break;
    }
    return null;
  }

  pos = skipWs(buf, pos, len);
  if (pos !== len || !sawParameters || spans.length === 0) {
    return null;
  }
  return { spans };
}

/**
 * Parse, duplicate-check, and R5-convert large JSON `Parameters` request bodies while
 * reusing content-hashed (SHA-256) inline canonical resources (`tx-resource`, `valueSet`,
 * `codeSystem`, `conceptMap`) from `cache`.
 *
 * Returns `{ body, preConverted }` on success (where `preConverted` is a `Set` of
 * `param.resource` objects already converted to R5 for `fhirVersion`), or `null` when
 * the caller should fall back to standard full parsing + duplicate checking (small body,
 * non-Parameters, no large eligible slices, malformed JSON, or duplicate properties — so
 * error precedence and full-body line/column/expression diagnostics stay 100% identical).
 *
 * @param {Buffer} buf
 * @param {Object} opts
 * @param {string} opts.fhirVersion
 * @param {RawUploadCache} opts.cache
 * @param {Function} [opts.convertResource]
 * @param {Function} [opts.findDuplicates]
 * @returns {Promise<{ body: Object, preConverted: Set<Object> }|null>}
 */
async function parseParametersBufferAsync(buf, {
  fhirVersion,
  cache,
  convertResource = convertResourceToR5Async,
  findDuplicates = fhirJson.findDuplicatesAsync,
  parseJson = parseJsonAsync,
  asyncParseBytes = Infinity,
  asyncSliceBytes = asyncParseBytes === Infinity ? Infinity : Math.min(asyncParseBytes, ASYNC_SLICE_BYTES),
  pause = defaultPause
}) {
  if (!cache || !Buffer.isBuffer(buf) || buf.byteLength < cache.minBodyBytes) {
    return null;
  }
  if (!buf.includes(BUF_PARAMETERS) || !buf.includes(BUF_RESOURCE)) {
    return null;
  }
  const located = locateParameterResourceSpans(buf, {
    minSliceBytes: cache.minSliceBytes,
    cache,
    fhirVersion
  });
  if (!located) {
    return null;
  }
  const { spans } = located;

  // Build the outer placeholder shell by replacing each large resource slice with `null`.
  const shellBufParts = [];
  let cursor = 0;
  let shellByteLength = 0;
  for (const span of spans) {
    if (span.start > cursor) {
      const piece = buf.subarray(cursor, span.start);
      shellBufParts.push(piece);
      shellByteLength += piece.byteLength;
    }
    shellBufParts.push(BUF_NULL);
    shellByteLength += BUF_NULL.byteLength;
    cursor = span.end;
  }
  if (cursor < buf.length) {
    const tail = buf.subarray(cursor, buf.length);
    shellBufParts.push(tail);
    shellByteLength += tail.byteLength;
  }

  let body;
  if (shellByteLength >= asyncParseBytes) {
    // Large outer shell (e.g. one big resource plus thousands of small <4 KB parameters):
    // decode and parse asynchronously above asyncParseMB so the event loop is never stalled.
    const shellBuf = shellBufParts.length === 1 ? shellBufParts[0] : Buffer.concat(shellBufParts, shellByteLength);
    const shell = await decodeUtf8Async(shellBuf);
    const checkDupsInline = findDuplicates === fhirJson.findDuplicatesAsync;
    let asyncResult;
    try {
      asyncResult = await parseJson(shell, { duplicates: checkDupsInline });
    } catch (e) {
      if (e instanceof SyntaxError) {
        return null;
      }
      throw e;
    }
    if (checkDupsInline) {
      if (asyncResult.duplicates.length > 0) {
        return null;
      }
    } else {
      const shellDups = await findDuplicates(shell);
      if (shellDups.length > 0) {
        return null;
      }
    }
    body = asyncResult.value;
    if (!body || body.resourceType !== 'Parameters' || !Array.isArray(body.parameter)) {
      return null;
    }
  } else {
    const shell = shellBufParts.map(p => p.toString('utf8')).join('');
    try {
      body = JSON.parse(shell);
    } catch (e) {
      return null;
    }
    if (!body || body.resourceType !== 'Parameters' || !Array.isArray(body.parameter)) {
      return null;
    }

    // Any duplicate key in the outer shell falls back to the standard full parser + scanner
    // so syntax-error precedence and exact full-body line/col offsets are preserved.
    const shellDups = await findDuplicates(shell);
    if (shellDups.length > 0) {
      return null;
    }
  }

  const preConverted = new Set();
  let paused = Date.now();
  for (const span of spans) {
    if (Date.now() - paused >= SLICE_PAUSE_MS) {
      await pause();
      paused = Date.now();
    }
    let r5Obj;
    if (span.cachedEntry) {
      // Touch LRU & hit count
      cache.get(fhirVersion, span.sha256);
      r5Obj = span.cachedEntry.r5Object;
    } else {
      const sliceBuf = buf.subarray(span.start, span.end);
      const sha256 = crypto.createHash('sha256').update(sliceBuf).digest('hex');
      const hit = cache.get(fhirVersion, sha256);
      if (hit) {
        r5Obj = hit.r5Object;
      } else {
        cache.misses++;
        let parsed;
        if (sliceBuf.byteLength >= asyncSliceBytes && findDuplicates === fhirJson.findDuplicatesAsync) {
          const sliceStr = await decodeUtf8Async(sliceBuf);
          let asyncResult;
          try {
            asyncResult = await parseJson(sliceStr, { duplicates: true });
          } catch (e) {
            if (e instanceof SyntaxError) {
              return null;
            }
            throw e;
          }
          if (asyncResult.duplicates.length > 0) {
            // Fall back to standard full parsing + duplicate check (never cache dirty slices).
            return null;
          }
          parsed = asyncResult.value;
        } else {
          const sliceStr = buf.toString('utf8', span.start, span.end);
          try {
            parsed = JSON.parse(sliceStr);
          } catch (e) {
            return null;
          }
          const sliceDups = await findDuplicates(sliceStr);
          if (sliceDups.length > 0) {
            // Fall back to standard full parsing + duplicate check (never cache dirty slices).
            return null;
          }
        }
        r5Obj = await convertResource(parsed, fhirVersion);
        if (r5Obj && typeof r5Obj === 'object' && CACHEABLE_RESOURCE_TYPES.has(r5Obj.resourceType)) {
          const prefix = buf.toString('latin1', span.start, Math.min(span.end, span.start + PREFIX_BYTES));
          cache.put(fhirVersion, sha256, span.end - span.start, prefix, r5Obj);
        }
      }
    }
    const paramEntry = body.parameter[span.entryIndex];
    if (!paramEntry || typeof paramEntry !== 'object') {
      return null;
    }
    paramEntry.resource = r5Obj;
    preConverted.add(r5Obj);
  }

  return { body, preConverted };
}

function defaultPause() {
  return new Promise(resolve => setImmediate(resolve));
}

module.exports = {
  RawUploadCache,
  getCachedWrapper,
  setCachedWrapper,
  locateParameterResourceSpans,
  parseParametersBufferAsync,
  DEFAULT_BUDGET_BYTES,
  DEFAULT_MAX_ENTRIES,
  DEFAULT_MIN_BODY_BYTES,
  DEFAULT_MIN_SLICE_BYTES,
  DEFAULT_MAX_PREFIX_CANDIDATES,
  PREFIX_BYTES
};
