//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * What the IPA runs check search results with: reading elements from a resource, choosing a
 * value to search with from a resource the server returned, and whether a result matches it.
 *
 * Searches are made with values taken from the patient's own data, so that the resource the
 * value came from must be found, and every other match must have the value too:
 *
 * - token: system|code from the first coding with both (or the code alone, for a code element);
 *   a match has a coding (or code) with that code, and that system when one was searched for
 * - date: a date-only value is searched for as eq at that day; a value with a time is searched for
 *   as ge the day before and le the day after, so the server's time zone can't change what is
 *   found. A match's date (or period) must overlap the day(s) searched for, widened by 14 hours
 *   either side (the most a time zone is from UTC)
 * - string: starts with, ignoring case and accents, as FHIR's string search
 * - reference: Patient/[id], relative or absolute
 *
 * @module tester/ipa/matching
 */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
// the most a time zone is from UTC
const ZONE_MS = 14 * HOUR_MS;

/**
 * The values at a path in a resource: 'code', 'content.attachment.contentType', and a choice as
 * 'onset[x]' (every onset...) or a list of alternatives (['onsetDateTime', 'onsetPeriod']).
 * Arrays are flattened.
 * @param {Object} resource
 * @param {string|string[]} path
 * @returns {Array<*>}
 */
function valuesAt(resource, path) {
  if (Array.isArray(path)) {
    return path.flatMap(p => valuesAt(resource, p));
  }
  let nodes = [resource];
  for (const seg of path.split('.')) {
    const next = [];
    for (const n of nodes) {
      if (n === null || typeof n !== 'object') {
        continue;
      }
      const keys = seg.endsWith('[x]')
        ? Object.keys(n).filter(k => k.startsWith(seg.slice(0, -3)) && /^[A-Z]/.test(k.substring(seg.length - 3)))
        : [seg];
      for (const k of keys) {
        const v = n[k];
        if (Array.isArray(v)) {
          next.push(...v.filter(x => x !== null && x !== undefined));
        } else if (v !== undefined && v !== null) {
          next.push(v);
        }
      }
    }
    nodes = next;
  }
  return nodes;
}

/** The codings a value has: a CodeableConcept's, a Coding, or a code ({code}) */
function codingsOf(v) {
  if (typeof v === 'string') {
    return [{ code: v }];
  }
  if (v && typeof v === 'object') {
    if (Array.isArray(v.coding)) {
      return v.coding.filter(c => c && typeof c.code === 'string');
    }
    if (typeof v.code === 'string') {
      return [v];
    }
  }
  return [];
}

/**
 * A token to search for, from a resource's values at a path: 'system|code', or 'code' for a
 * code element (or a coding with no system); null if there is none
 * @param {Array<*>} values
 * @param {Object} [options] - { codeOnly: true: just the code, even when there is a system }
 */
function tokenFrom(values, options = {}) {
  const codings = values.flatMap(codingsOf);
  const withSystem = codings.find(c => typeof c.system === 'string' && c.system);
  if (withSystem && !options.codeOnly) {
    return `${withSystem.system}|${withSystem.code}`;
  }
  return codings.length ? codings[0].code : null;
}

/** Whether values have the token searched for ('system|code', or 'code') */
function tokenMatches(values, token) {
  const bar = token.indexOf('|');
  const system = bar >= 0 ? token.substring(0, bar) : null;
  const code = bar >= 0 ? token.substring(bar + 1) : token;
  return values.flatMap(codingsOf).some(c => c.code === code && (system === null || c.system === system));
}

/**
 * The range of time a date, dateTime, instant or Period covers, in ms: [low, high), with a
 * date-only value as the UTC day (month, year), widened by ZONE_MS either side if widen; null
 * if it isn't a date
 */
function rangeOf(v, widen = false) {
  if (v && typeof v === 'object' && (typeof v.start === 'string' || typeof v.end === 'string')) {
    const s = typeof v.start === 'string' ? rangeOf(v.start, widen) : null;
    const e = typeof v.end === 'string' ? rangeOf(v.end, widen) : null;
    return [s ? s[0] : -Infinity, e ? e[1] : Infinity];
  }
  if (typeof v !== 'string') {
    return null;
  }
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?/.exec(v);
  if (!m) {
    return null;
  }
  if (v.length > 10) {
    const t = Date.parse(v);
    if (Number.isNaN(t)) {
      return null;
    }
    return [t, t + 1000];
  }
  const y = Number(m[1]);
  const w = widen ? ZONE_MS : 0;
  if (m[3]) {
    const lo = Date.UTC(y, Number(m[2]) - 1, Number(m[3]));
    return [lo - w, lo + DAY_MS + w];
  }
  if (m[2]) {
    return [Date.UTC(y, Number(m[2]) - 1, 1) - w, Date.UTC(y, Number(m[2]), 1) + w];
  }
  return [Date.UTC(y, 0, 1) - w, Date.UTC(y + 1, 0, 1) + w];
}

/** The day (YYYY-MM-DD) a date string is on, and the days either side; null if it has no day */
function dayOf(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (!m) {
    return null;
  }
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const day = (ms) => new Date(ms).toISOString().substring(0, 10);
  return { day: day(t), before: day(t - DAY_MS), after: day(t + DAY_MS) };
}

/**
 * A date search, from a resource's values: { params: [[name, value]], range: [low, high] (what
 * a match must overlap) }, or null if no value has a day
 * @param {string} name - the search parameter
 * @param {Array<*>} values - dates, dateTimes, instants or Periods
 */
function dateSearchFrom(name, values) {
  for (const v of values) {
    const s = typeof v === 'string' ? v : (v && typeof v === 'object' ? v.start || v.end : null);
    const d = typeof s === 'string' ? dayOf(s) : null;
    if (!d) {
      continue;
    }
    if (typeof v === 'string' && v.length === 10) {
      return { params: [[name, `eq${d.day}`]], range: rangeOf(d.day, true) };
    }
    return { params: [[name, `ge${d.before}`], [name, `le${d.after}`]], range: [rangeOf(d.before, true)[0], rangeOf(d.after, true)[1]] };
  }
  return null;
}

/** Whether any of the values (dates, dateTimes, instants, Periods) overlaps a range */
function dateMatches(values, range) {
  return values.some(v => {
    const r = rangeOf(v);
    return r && r[0] < range[1] && r[1] > range[0];
  });
}

/** A string as FHIR's string search compares it: no accents, lower case */
function normal(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Whether any of the strings starts with the value, as FHIR's string search */
function stringMatches(values, value) {
  const v = normal(value);
  return values.some(x => typeof x === 'string' && normal(x).startsWith(v));
}

/**
 * Whether a reference (a Reference, or its reference string) is to [type]/[id] on the server under test:
 * 'yes' (relative, or absolute on one of the server's bases), 'elsewhere' (an absolute [type]/[id] on
 * another base: another server's resource with the same id, or this server behind another address - the
 * test can't tell which), or 'no'
 *
 * @param {Object|string} ref
 * @param {string} type
 * @param {string} id
 * @param {string[]} bases - the server's bases (no trailing slash)
 * @returns {'yes'|'elsewhere'|'no'}
 */
function refersTo(ref, type, id, bases) {
  const r = ref && typeof ref === 'object' ? ref.reference : ref;
  if (typeof r !== 'string') {
    return 'no';
  }
  const clean = r.split(/[?#]/)[0].replace(/\/_history\/[^/]+$/, '');
  const tail = `${type}/${id}`;
  if (clean === tail || (bases || []).some(b => clean === `${b}/${tail}`)) {
    return 'yes';
  }
  return /^https?:\/\//.test(clean) && clean.endsWith(`/${tail}`) ? 'elsewhere' : 'no';
}

/** The Type/id a reference is to, if it's to one of the types on this server (relative, or absolute on base) */
function targetOf(ref, types, base) {
  const r = ref && typeof ref === 'object' ? ref.reference : null;
  if (typeof r !== 'string' || r.startsWith('#') || r.startsWith('urn:')) {
    return null;
  }
  let rel = r.split(/[?#]/)[0].replace(/\/_history\/[^/]+$/, '');
  if (/^https?:\/\//.test(rel)) {
    if (!base || !rel.startsWith(base + '/')) {
      return null;
    }
    rel = rel.substring(base.length + 1);
  }
  const m = /^([A-Za-z]+)\/([A-Za-z0-9\-.]{1,64})$/.exec(rel);
  return m && types.includes(m[1]) ? { type: m[1], id: m[2] } : null;
}

module.exports = { valuesAt, codingsOf, tokenFrom, tokenMatches, rangeOf, dateSearchFrom, dateMatches, stringMatches, normal, refersTo, targetOf };
