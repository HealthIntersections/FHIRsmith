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
    return kept;
  }
  const start = performance.now();
  const text = JSON.stringify(array);
  if (cache.wants(array, KEY, performance.now() - start)) {
    cache.put(array, KEY, text);
  }
  return text;
}

/**
 * resourceToJson, for a Bundle, in parts, letting other work run between its entries: each entry
 * is serialised on its own (its resource's large arrays from the cache, as resourceToJson does),
 * so no single step is more than one entry. A search for CodeSystems, 200 a page, made a page of
 * 89 MB and held the event loop for 3 seconds (tx.fhir.org, 2026-12). The parts, joined, are
 * what resourceToJson gives. Anything but a Bundle with entries is one part.
 *
 * @param {Object} resource
 * @param {XmlFragmentCache|null} cache
 * @param {function(): Promise} [pause] - awaited between entries, once they've taken a while
 * @param {function(): boolean} [wanted] - false when no one is waiting for it any more: stops (err.abandoned)
 * @returns {Promise<string[]>}
 */
async function resourceToJsonParts(resource, cache, pause = defaultPause, wanted = () => true) {
  if (resource === null || typeof resource !== 'object' || resource.resourceType !== 'Bundle'
      || !Array.isArray(resource.entry) || resource.entry.length < 2 || typeof resource.toJSON === 'function') {
    return [resourceToJson(resource, cache)];
  }
  const parts = [];
  let head = '{';
  let first = true;
  for (const [key, value] of Object.entries(resource)) {
    if (key === 'entry') {
      parts.push(head + (first ? '' : ',') + '"entry":[');
      head = '';
      let started = performance.now();
      for (let i = 0; i < value.length; i++) {
        const e = value[i];
        const text = e !== null && typeof e === 'object' && !Array.isArray(e) && cache ? objectJson(e, cache, 0) : JSON.stringify(e);
        // (an undefined, function or symbol entry is null in an array, as JSON.stringify writes it)
        parts.push((i > 0 ? ',' : '') + (text === undefined ? 'null' : text));
        if (performance.now() - started > 20) {
          await pause();
          if (!wanted()) {
            const err = new Error('the client has gone');
            err.abandoned = true;
            throw err;
          }
          started = performance.now();
        }
      }
      head = ']';
      first = false;
      continue;
    }
    let text;
    if (Array.isArray(value)) {
      text = cache ? arrayJson(value, cache) : JSON.stringify(value);
    } else if (cache && value !== null && typeof value === 'object') {
      text = objectJson(value, cache, 1);
    } else {
      text = JSON.stringify(value);
    }
    if (text !== undefined) {
      head += (first ? '' : ',') + JSON.stringify(key) + ':' + text;
      first = false;
    }
  }
  parts.push(head + '}');
  return parts;
}

function defaultPause() {
  return new Promise(resolve => setImmediate(resolve));
}

module.exports = { resourceToJson, resourceToJsonParts };
