//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * JSON parsing that lets other work run: for big request bodies, which JSON.parse takes seconds
 * over with nothing else running (tx.fhir.org, 2026-12: code systems of 50,000 to 100,000
 * concepts sent as tx-resources, 20-30 MB, 2-3 s each).
 *
 * It is not a JSON parser of its own: JSON.parse still reads every value, so the result is what
 * JSON.parse gives. It goes in two passes, each a piece at a time:
 *  1. a scan (fhir-json.js duplicateScanner) that notes where each object or array longer than
 *     SLICE characters ends, and the properties given twice (when asked);
 *  2. a walk through those long containers, giving each of their items to JSON.parse on its own
 *     (an item shorter than SLICE, or a value that isn't a container), and building the long ones
 *     from them, with a pause after each SLICE or so of text.
 * A property named __proto__ is set as an own property, as JSON.parse does; given twice, the last
 * is kept, as JSON.parse does.
 *
 * @module library/fhir/json-async-parse
 */

const { StringDecoder } = require('string_decoder');
const fhirJson = require('./fhir-json');

// how long (characters) a container is before it is built here rather than by JSON.parse, and
// about how much text is parsed between pauses
const SLICE = 256 * 1024;
// how many bytes are decoded between pauses (decodeUtf8Async)
const DECODE_CHUNK = 1024 * 1024;

function defaultPause() {
  return new Promise(resolve => setImmediate(resolve));
}

/**
 * A Buffer as UTF-8 text, decoded a piece at a time (a 36 MB body took 80 ms in one go, here)
 * @param {Buffer} buf
 * @param {Function} [pause] - awaited between the pieces
 * @returns {Promise<string>}
 */
async function decodeUtf8Async(buf, pause = defaultPause) {
  // byteLength, not length: only a Buffer has it (a request body that isn't one can't get this far
  // with a length of its own - and CodeQL can see that)
  if (buf.byteLength <= module.exports.DECODE_CHUNK) {
    return buf.toString('utf8');
  }
  const decoder = new StringDecoder('utf8');
  const parts = [];
  for (let i = 0; i < buf.byteLength; i += module.exports.DECODE_CHUNK) {
    parts.push(decoder.write(buf.subarray(i, i + module.exports.DECODE_CHUNK)));
    await pause();
  }
  parts.push(decoder.end());
  return parts.join('');
}

function isWhitespace(c) {
  return c === 32 || c === 9 || c === 10 || c === 13;
}

function skipWhitespace(s, i) {
  while (i < s.length && isWhitespace(s.charCodeAt(i))) {
    i++;
  }
  return i;
}

function syntaxError(message, offset) {
  return new SyntaxError(`${message} at position ${offset}`);
}

/** the offset after the string that starts at i (at its opening quote) */
function endOfString(s, i) {
  if (s.charCodeAt(i) !== 34) {
    throw syntaxError('Expected a string', i);
  }
  let j = i + 1;
  while (j < s.length) {
    const d = s.charCodeAt(j);
    if (d === 92) {
      j += 2;
    } else if (d === 34) {
      return j + 1;
    } else {
      j++;
    }
  }
  throw syntaxError('Unterminated string', i);
}

/**
 * The offset after the value that starts at i, which the scan didn't note as long: a string, a
 * number or a literal (up to the next delimiter), or a container shorter than SLICE. Whether it
 * is valid is for JSON.parse to say.
 */
function endOfShortValue(s, i) {
  const c = s.charCodeAt(i);
  if (c === 34) {
    return endOfString(s, i);
  }
  if (c !== 123 && c !== 91) {
    let j = i;
    while (j < s.length) {
      const d = s.charCodeAt(j);
      if (d === 44 || d === 125 || d === 93 || isWhitespace(d)) {
        break;
      }
      j++;
    }
    return j;
  }
  let depth = 0;
  let j = i;
  while (j < s.length) {
    const d = s.charCodeAt(j);
    if (d === 34) {
      j = endOfString(s, j);
      continue;
    }
    if (d === 123 || d === 91) {
      depth++;
    } else if ((d === 125 || d === 93) && --depth === 0) {
      return j + 1;
    }
    j++;
  }
  throw syntaxError('Unterminated object or array', i);
}

/** JSON.parse of s from start to end, its error saying where in s */
function parseSlice(s, start, end) {
  try {
    return JSON.parse(s.substring(start, end));
  } catch (e) {
    const m = /position (\d+)/.exec(e.message);
    const at = m ? start + Number(m[1]) : start;
    throw syntaxError((e.message || 'Invalid JSON').replace(/ (at|in JSON at) position \d+.*$/, ''), at);
  }
}

function setProperty(o, key, value) {
  if (key === '__proto__') {
    Object.defineProperty(o, key, { value, enumerable: true, writable: true, configurable: true });
  } else {
    o[key] = value;
  }
}

/** [the value that starts at i, the offset after it] */
async function parseValueAt(s, i, ctx) {
  const end = ctx.ends.get(i);
  if (end === undefined) {
    const e = endOfShortValue(s, i);
    const value = parseSlice(s, i, e);
    ctx.done += e - i;
    if (ctx.done >= module.exports.SLICE) {
      ctx.done = 0;
      await ctx.pause();
    }
    return [value, e];
  }
  const isObject = s.charCodeAt(i) === 123;
  const close = isObject ? 125 : 93;
  const out = isObject ? {} : [];
  let j = skipWhitespace(s, i + 1);
  if (s.charCodeAt(j) === close) {
    return [out, j + 1];
  }
  for (;;) {
    let key;
    if (isObject) {
      const keyEnd = endOfString(s, j);
      key = parseSlice(s, j, keyEnd);
      j = skipWhitespace(s, keyEnd);
      if (s.charCodeAt(j) !== 58) {
        throw syntaxError('Expected \':\' after property name', j);
      }
      j = skipWhitespace(s, j + 1);
    }
    const [value, valueEnd] = await parseValueAt(s, j, ctx);
    if (isObject) {
      setProperty(out, key, value);
    } else {
      out.push(value);
    }
    j = skipWhitespace(s, valueEnd);
    const d = s.charCodeAt(j);
    if (d === 44) {
      j = skipWhitespace(s, j + 1);
    } else if (d === close) {
      return [out, j + 1];
    } else {
      throw syntaxError(`Expected ',' or '${isObject ? '}' : ']'}'`, j);
    }
  }
}

/**
 * Parse JSON text, letting other work run: the same value as JSON.parse, and (with
 * options.duplicates) the properties given twice, as fhir-json.js findDuplicates finds them.
 * Invalid JSON is a SyntaxError that says the position.
 * @param {string} text
 * @param {Object} [options]
 * @param {boolean} [options.duplicates] - look for properties given twice (default true)
 * @param {Function} [options.pause] - awaited between pieces (default: setImmediate); given the
 *   offset reached, while scanning
 * @returns {Promise<{value: *, duplicates: Array<{path: string, name: string, offset: number}>}>}
 */
async function parseJsonAsync(text, options = {}) {
  const pause = options.pause || defaultPause;
  const ends = new Map();
  const scanner = fhirJson.duplicateScanner(text, { names: options.duplicates !== false, ends, minSize: module.exports.SLICE });
  for (let limit = fhirJson.DUPLICATE_SCAN_CHUNK; !scanner.scan(limit); limit += fhirJson.DUPLICATE_SCAN_CHUNK) {
    await pause(scanner.offset);
  }
  const start = skipWhitespace(text, 0);
  if (start >= text.length) {
    throw syntaxError('Unexpected end of JSON input', start);
  }
  const [value, end] = await parseValueAt(text, start, { ends, done: 0, pause });
  const after = skipWhitespace(text, end);
  if (after < text.length) {
    throw syntaxError('Unexpected non-whitespace character after JSON', after);
  }
  return { value, duplicates: scanner.out };
}

module.exports = { parseJsonAsync, decodeUtf8Async, SLICE, DECODE_CHUNK };
