//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * RFC 9110 §12.5.1 content negotiation for FHIR TX endpoints (HTML, FHIR JSON, FHIR XML).
 *
 * Precedence:
 *   1. An explicit _format / format query (or body) parameter always overrides Accept.
 *   2. Otherwise, parse the Accept header media ranges with q= quality factors:
 *      - q=0 explicitly excludes a media type (even if a wildcard also matches it).
 *      - Higher q wins; ties break by RFC 9110 specificity (exact > type/* > * /*,
 *        plus media-type parameters before q=), then client header order, then
 *        server default (application/fhir+json).
 *      - text/html only matches an explicit text/html media range (not text/* or * /*).
 *   3. An empty or unmatched Accept header defaults to application/fhir+json.
 *
 * @module tx/library/accept
 */

const QVALUE_RE = /^(?:0(?:\.[0-9]*)?|1(?:\.0*)?)$/;

// Bounded memo for pure Accept-header negotiation (no _format override); real clients send only
// a few dozen distinct Accept strings, and the header-length cap bounds cache memory.
const ACCEPT_CACHE_MAX_ENTRIES = 256;
const ACCEPT_CACHE_MAX_HEADER_LEN = 256;
const ACCEPT_FORMAT_CACHE = new Map();

// Server candidates in default preference order when tied on the same wildcard range
const CANDIDATES = [
  { type: 'application', subtype: 'fhir+json', kind: 'json', mime: 'application/fhir+json', exactOnly: false },
  { type: 'application', subtype: 'json+fhir', kind: 'json', mime: 'application/json+fhir', exactOnly: false },
  { type: 'application', subtype: 'json', kind: 'json', mime: 'application/json', exactOnly: false },
  { type: 'application', subtype: 'fhir+xml', kind: 'xml', mime: 'application/fhir+xml', exactOnly: false },
  { type: 'application', subtype: 'xml+fhir', kind: 'xml', mime: 'application/xml+fhir', exactOnly: false },
  { type: 'application', subtype: 'xml', kind: 'xml', mime: 'application/xml', exactOnly: false },
  { type: 'text', subtype: 'xml', kind: 'xml', mime: 'application/fhir+xml', exactOnly: false },
  { type: 'text', subtype: 'html', kind: 'html', mime: 'text/html', exactOnly: true }
];

/**
 * Parse an HTTP Accept header into media ranges per RFC 9110 §12.5.1.
 * @param {string} header
 * @returns {Array<{type: string, subtype: string, q: number, specificity: number, index: number}>}
 */
function parseAcceptHeader(header) {
  if (!header || typeof header !== 'string') {
    return [];
  }
  const ranges = [];
  const parts = header.split(',');
  for (let index = 0; index < parts.length; index++) {
    const raw = parts[index].trim();
    if (!raw) {
      continue;
    }
    const segments = raw.split(';').map(s => s.trim()).filter(Boolean);
    const mediaRange = (segments[0] || '').toLowerCase();
    const slash = mediaRange.indexOf('/');
    if (slash <= 0 || slash === mediaRange.length - 1) {
      continue;
    }
    const type = mediaRange.slice(0, slash).trim();
    const subtype = mediaRange.slice(slash + 1).trim();
    if (!type || !subtype) {
      continue;
    }

    let q = 1;
    let validQ = true;
    let mediaParamCount = 0;
    let seenQ = false;
    for (let i = 1; i < segments.length; i++) {
      const seg = segments[i];
      const eq = seg.indexOf('=');
      if (eq < 0) {
        continue;
      }
      const key = seg.slice(0, eq).trim().toLowerCase();
      const val = seg.slice(eq + 1).trim();
      if (key === 'q') {
        seenQ = true;
        if (!QVALUE_RE.test(val)) {
          validQ = false;
          break;
        }
        q = Number(val);
      } else if (!seenQ) {
        mediaParamCount++;
      }
    }
    if (!validQ) {
      continue;
    }

    let baseSpec = 0;
    if (type !== '*') {
      baseSpec = subtype === '*' ? 1 : 2;
    }
    ranges.push({
      type,
      subtype,
      q,
      specificity: baseSpec + (baseSpec === 2 ? mediaParamCount : 0),
      index
    });
  }
  return ranges;
}

/**
 * Determine whether a parsed media range matches a candidate representation.
 * @param {Object} range
 * @param {Object} candidate
 * @returns {boolean}
 */
function rangeMatches(range, candidate) {
  if (candidate.exactOnly) {
    return range.type === candidate.type && range.subtype === candidate.subtype;
  }
  if (range.type === '*' && range.subtype === '*') {
    return true;
  }
  if (range.type === candidate.type && range.subtype === '*') {
    return true;
  }
  return range.type === candidate.type && range.subtype === candidate.subtype;
}

/**
 * Read an explicit _format/format override from query or body without invoking Express's
 * req.query getter when the request URL has no query string.
 * @param {Object} req
 * @returns {string|null}
 */
function explicitFormat(req) {
  const url = req?.url;
  let fmt = null;
  if (url === undefined || url.indexOf('?') !== -1) {
    const q = req?.query;
    fmt = q?._format || q?.format || null;
  }
  if (!fmt) {
    fmt = req?.body?._format || null;
  }
  return typeof fmt === 'string' && fmt ? fmt : null;
}

/**
 * Negotiate the response format from a request's _format/format parameter or Accept header.
 * @param {Object} req - Express request
 * @returns {{kind: 'html'|'xml'|'json'|'other', mime: string}}
 */
function negotiateFormat(req) {
  const fmt = explicitFormat(req);
  if (fmt) {
    // Express decodes '+' in query strings as space; restore '+' for FHIR media types
    const base = fmt.trim().toLowerCase().replace(/ /g, '+').split(';')[0].trim();
    if (base === 'html' || base.startsWith('html/') || base === 'text/html') {
      return { kind: 'html', mime: 'text/html' };
    }
    if (base === 'xml' || base === 'application/fhir+xml' || base === 'fhir+xml' || base === 'text/xml') {
      return { kind: 'xml', mime: 'application/fhir+xml' };
    }
    if (base === 'application/xml+fhir') {
      return { kind: 'xml', mime: 'application/xml+fhir' };
    }
    if (base === 'application/xml') {
      return { kind: 'xml', mime: 'application/xml' };
    }
    if (base === 'json' || base === 'application/fhir+json' || base === 'fhir+json') {
      return { kind: 'json', mime: 'application/fhir+json' };
    }
    if (base === 'application/json+fhir') {
      return { kind: 'json', mime: 'application/json+fhir' };
    }
    if (base === 'application/json') {
      return { kind: 'json', mime: 'application/json' };
    }
    return { kind: 'other', mime: base };
  }

  const accept = req?.headers?.accept || '';
  const cacheable = typeof accept === 'string' && accept.length <= ACCEPT_CACHE_MAX_HEADER_LEN;
  if (cacheable) {
    const cached = ACCEPT_FORMAT_CACHE.get(accept);
    if (cached) {
      return cached;
    }
  }

  const ranges = parseAcceptHeader(accept);
  let result;
  if (ranges.length === 0) {
    result = { kind: 'json', mime: 'application/fhir+json' };
  } else {
    let best = null;
    for (let priority = 0; priority < CANDIDATES.length; priority++) {
      const candidate = CANDIDATES[priority];
      // Per RFC 9110 §12.5.1, the most specific matching range determines this candidate's q
      let matched = null;
      for (const range of ranges) {
        if (!rangeMatches(range, candidate)) {
          continue;
        }
        if (!matched || range.specificity > matched.specificity ||
            (range.specificity === matched.specificity && range.q > matched.q)) {
          matched = range;
        }
      }
      if (!matched || matched.q <= 0) {
        continue;
      }
      const score = {
        kind: candidate.kind,
        mime: candidate.mime,
        q: matched.q,
        specificity: matched.specificity,
        index: matched.index,
        priority
      };
      if (!best ||
          score.q > best.q ||
          (score.q === best.q && score.specificity > best.specificity) ||
          (score.q === best.q && score.specificity === best.specificity && score.index < best.index) ||
          (score.q === best.q && score.specificity === best.specificity && score.index === best.index && score.priority < best.priority)) {
        best = score;
      }
    }

    result = best ? { kind: best.kind, mime: best.mime } : { kind: 'json', mime: 'application/fhir+json' };
  }

  if (cacheable) {
    if (ACCEPT_FORMAT_CACHE.size >= ACCEPT_CACHE_MAX_ENTRIES) {
      ACCEPT_FORMAT_CACHE.clear();
    }
    Object.freeze(result);
    ACCEPT_FORMAT_CACHE.set(accept, result);
  }
  return result;
}

/**
 * The JSON media type the request's Accept header allows (q > 0), the one it prefers if it allows
 * several, or null: when the request names its format (_format / format), when it has no Accept
 * header, or when the header allows no JSON. For a client that prefers XML but would take JSON:
 * HAPI and the Firely SDK list both, XML first. A wildcard (*\/* or application/*) counts.
 * @param {Object} req - Express request
 * @returns {string|null}
 */
function jsonAcceptable(req) {
  if (explicitFormat(req)) {
    return null;
  }
  const ranges = parseAcceptHeader(req?.headers?.accept || '');
  let best = null;
  for (let priority = 0; priority < CANDIDATES.length; priority++) {
    const candidate = CANDIDATES[priority];
    if (candidate.kind !== 'json') {
      continue;
    }
    let matched = null;
    for (const range of ranges) {
      if (rangeMatches(range, candidate) && (!matched || range.specificity > matched.specificity ||
          (range.specificity === matched.specificity && range.q > matched.q))) {
        matched = range;
      }
    }
    if (matched && matched.q > 0 && (!best || matched.q > best.q)) {
      best = { mime: candidate.mime, q: matched.q };
    }
  }
  return best ? best.mime : null;
}

module.exports = {
  parseAcceptHeader,
  negotiateFormat,
  jsonAcceptable,
  ACCEPT_CACHE_MAX_ENTRIES,
  ACCEPT_CACHE_MAX_HEADER_LEN
};
