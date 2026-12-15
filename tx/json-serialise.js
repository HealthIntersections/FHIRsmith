//
// JSON of large resources, with the JSON of their large arrays kept for next time
//

/**
 * JSON.stringify(resource), but with the JSON of the resource's arrays - a CodeSystem's
 * concepts, an expansion's contains - taken from the cache the XML uses (XmlFragmentCache,
 * under the key 'json'), and put there when one took long enough to be worth keeping. The
 * same rules as for XML: only an array that was expensive twice is kept, keyed on the array
 * itself, so the R3/R4/R5 conversions that share it share its JSON too.
 *
 * JSON.stringify can't let other work run while it runs, so the first two requests for a large
 * resource still hold the event loop; after that, it's a string join.
 *
 * Arrays are looked for at the top of the resource and one level down (expansion.contains). The
 * output is what JSON.stringify gives, key order included.
 *
 * @param {Object} resource
 * @param {XmlFragmentCache|null} cache
 * @returns {string}
 */
function resourceToJson(resource, cache) {
  if (!cache || resource === null || typeof resource !== 'object' || Array.isArray(resource)) {
    return JSON.stringify(resource);
  }
  return objectJson(resource, cache, 0);
}

const KEY = 'json';
const DEPTH = 1;

function objectJson(obj, cache, depth) {
  if (typeof obj.toJSON === 'function') {
    return JSON.stringify(obj);
  }
  const parts = [];
  for (const [key, value] of Object.entries(obj)) {
    let text;
    if (Array.isArray(value)) {
      text = arrayJson(value, cache);
    } else if (depth < DEPTH && value !== null && typeof value === 'object') {
      text = objectJson(value, cache, depth + 1);
    } else {
      text = JSON.stringify(value);
    }
    if (text !== undefined) { // undefined, functions, symbols: left out, as JSON.stringify does
      parts.push(JSON.stringify(key) + ':' + text);
    }
  }
  return '{' + parts.join(',') + '}';
}

function arrayJson(array, cache) {
  const kept = cache.get(array, KEY);
  if (kept !== null) {
    if (Array.isArray(kept)) {
      return kept.map(p => (typeof p === 'string' ? p : p.toString('utf8'))).join('');
    }
    return typeof kept === 'string' ? kept : kept.toString('utf8');
  }
  const start = performance.now();
  const text = JSON.stringify(array);
  if (cache.wants(array, KEY, performance.now() - start)) {
    cache.put(array, KEY, text);
  }
  return text;
}

// An array with at least this many items, or holding one, is written an item at a time, letting
// other work run between them; one with fewer is written in one go
const SPLIT = 16;
// the text is joined into parts of about this many characters
const PART_CHARS = 1 << 20;

function plainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && typeof value.toJSON !== 'function';
}

// Whether a value is worth writing in parts: an array of at least SPLIT items, or something
// that holds one (within `levels` levels of arrays and objects)
const LEVELS = 3;

function big(value, levels = LEVELS) {
  if (value === null || typeof value !== 'object') {
    return false;
  }
  if (Array.isArray(value)) {
    if (value.length >= SPLIT) {
      return true;
    }
    if (levels <= 0) {
      return false;
    }
    const next = levels - 1;
    for (let i = 0; i < value.length; i++) {
      if (big(value[i], next)) {
        return true;
      }
    }
    return false;
  }
  if (levels > 0 && typeof value.toJSON !== 'function') {
    const next = levels - 1;
    for (const key in value) {
      if (Object.prototype.hasOwnProperty.call(value, key) && big(value[key], next)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Fast synchronous JSON serialisation for small plain resources that have no
 * large arrays (and are not Bundles) and no already-cached array fragments.
 * Returns null when the caller should use the full async/caching path.
 *
 * @param {Object} resource
 * @param {XmlFragmentCache|null} cache
 * @returns {string|null}
 */
function tryFastSmallJson(resource, cache) {
  if (!plainObject(resource) || resource.resourceType === 'Bundle') {
    return null;
  }
  if (cache && cache.minMs <= 0) {
    return null;
  }
  for (const key in resource) {
    if (!Object.prototype.hasOwnProperty.call(resource, key)) {
      continue;
    }
    const v = resource[key];
    if (v === null || typeof v !== 'object') {
      continue;
    }
    if (Array.isArray(v)) {
      if (v.length >= SPLIT || (cache && cache.get(v, KEY) !== null) || big(v, LEVELS - 1)) {
        return null;
      }
    } else {
      if (typeof v.toJSON === 'function' || big(v, LEVELS - 1)) {
        return null;
      }
      if (cache) {
        for (const k2 in v) {
          if (Object.prototype.hasOwnProperty.call(v, k2)) {
            const v2 = v[k2];
            if (Array.isArray(v2) && cache.get(v2, KEY) !== null) {
              return null;
            }
          }
        }
      }
    }
  }
  return JSON.stringify(resource);
}

/**
 * Writes JSON in parts, letting other work run once it has been busy for a while. The parts,
 * joined, are what JSON.stringify gives.
 */
class JsonParts {
  constructor(cache, pause, wanted) {
    this.cache = cache;
    this.pause = pause;
    this.wanted = wanted;
    this.parts = [];
    this.pieces = [];
    this.chars = 0;
    this.started = performance.now();
    this.busy = 0; // time spent working before this.started, not counting pauses
  }

  add(text) {
    this.pieces.push(text);
    this.chars += text.length;
    if (this.chars >= PART_CHARS) {
      this.flush();
    }
  }

  flush() {
    if (this.pieces.length > 0) {
      this.parts.push(this.pieces.length === 1 ? this.pieces[0] : this.pieces.join(''));
      this.pieces = [];
      this.chars = 0;
    }
  }

  busyNow() {
    return this.busy + performance.now() - this.started;
  }

  async tick(now = performance.now()) {
    if (now - this.started > 20) {
      this.busy += now - this.started;
      await this.pause();
      if (!this.wanted()) {
        const err = new Error('the client has gone');
        err.abandoned = true;
        throw err;
      }
      this.started = performance.now();
    }
  }

  // An object's members. At depth 0 and 1 (the resource, and an object in it, such as
  // expansion), the JSON of its arrays is kept in the cache, as resourceToJson does; a
  // Bundle's entries are each depth 0
  async object(obj, depth) {
    this.add('{');
    let first = true;
    for (const [key, value] of Object.entries(obj)) {
      const name = (first ? '' : ',') + JSON.stringify(key) + ':';
      if (Array.isArray(value)) {
        this.add(name);
        await this.array(value, depth <= 1, key === 'entry' && obj.resourceType === 'Bundle');
      } else if (plainObject(value) && (depth < 1 || big(value))) {
        this.add(name);
        await this.object(value, depth + 1);
      } else {
        const text = JSON.stringify(value);
        if (text === undefined) { // undefined, functions, symbols: left out, as JSON.stringify does
          continue;
        }
        this.add(name + text);
      }
      first = false;
    }
    this.add('}');
  }

  async array(array, cacheable, entries) {
    cacheable = cacheable && !entries && this.cache !== null;
    if (cacheable) {
      const kept = this.cache.get(array, KEY);
      if (kept !== null) {
        if (Array.isArray(kept)) {
          this.flush();
          this.parts.push(...kept);
        } else if (Buffer.isBuffer(kept)) {
          this.flush();
          this.parts.push(kept);
        } else {
          this.add(kept);
        }
        return;
      }
    }
    if (!entries && !big(array)) {
      const start = performance.now();
      const text = JSON.stringify(array);
      if (cacheable && this.cache.wants(array, KEY, performance.now() - start)) {
        const buf = Buffer.from(text, 'utf8');
        this.cache.put(array, KEY, buf);
        this.flush();
        this.parts.push(buf);
        return;
      }
      this.add(text);
      return;
    }
    // the array starts a part, so the parts that are its JSON can be kept
    if (cacheable) {
      this.flush();
    }
    const first = this.parts.length;
    const busy = this.busyNow();
    this.add('[');
    for (let i = 0; i < array.length; i++) {
      if (i > 0) {
        this.add(',');
      }
      const e = array[i];
      if (Array.isArray(e) ? big(e) : plainObject(e) && (entries || big(e))) {
        if (Array.isArray(e)) {
          await this.array(e, false, false);
        } else {
          await this.object(e, entries ? 0 : 2);
        }
      } else {
        const text = JSON.stringify(e);
        // (an undefined, function or symbol item is null in an array, as JSON.stringify writes it)
        this.add(text === undefined ? 'null' : text);
      }
      const now = performance.now();
      if (now - this.started > 20) {
        await this.tick(now);
      }
    }
    this.add(']');
    if (cacheable) {
      this.flush();
      if (this.cache.wants(array, KEY, this.busyNow() - busy)) {
        // Keep cached JSON array fragments pre-encoded as UTF-8 Buffers (matching XML fragments)
        // so repeat writes skip Buffer.byteLength() and UTF-8 string-to-buffer re-encoding.
        const encoded = [];
        for (let c = first; c < this.parts.length; c++) {
          const b = Buffer.isBuffer(this.parts[c]) ? this.parts[c] : Buffer.from(this.parts[c], 'utf8');
          this.parts[c] = b;
          encoded.push(b);
        }
        this.cache.put(array, KEY, encoded);
      }
    }
  }
}

/**
 * resourceToJson, in parts, letting other work run between them: the items of a large array
 * (a CodeSystem's concepts, an expansion's contains, a Bundle's entries) are written one at a
 * time, and an item that holds a large array itself (an ICD-10-CM chapter, its blocks) the same
 * way, so no single step is much more than one small item. A search for CodeSystems, 200 a page,
 * made a page of 89 MB and held the event loop for 3 seconds; the whole of ICD-10-CM, 28.7 MB,
 * held it for 2.4-2.8 s (tx.fhir.org, 2026-12). The JSON of the resource's arrays is kept and
 * taken from the cache, as for resourceToJson, as the parts it was written in (never joined).
 * The parts are about 1 MB each.
 *
 * @param {Object} resource
 * @param {XmlFragmentCache|null} cache
 * @param {function(): Promise} [pause] - awaited between items, once they've taken a while
 * @param {function(): boolean} [wanted] - false when no one is waiting for it any more: stops (err.abandoned)
 * @returns {Promise<string[]>}
 */
async function resourceToJsonParts(resource, cache, pause = defaultPause, wanted = () => true) {
  if (!plainObject(resource)) {
    return [resourceToJson(resource, cache)];
  }
  const writer = new JsonParts(cache || null, pause, wanted);
  await writer.object(resource, 0);
  writer.flush();
  return writer.parts;
}

function defaultPause() {
  return new Promise(resolve => setImmediate(resolve));
}

module.exports = { resourceToJson, resourceToJsonParts, tryFastSmallJson };
