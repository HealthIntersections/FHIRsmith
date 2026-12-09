//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Canonical URLs in what the terminology, validation and jurisdictions views show (the
 * validator's and the terminology server's messages, profiles, concept maps): found in the
 * text, looked up (by the module: ips.js resolveCanonicals), and shown as a link to the
 * definition, with its title or name as the text, when they were found. What isn't found is
 * shown as it was.
 *
 * A canonical is an http(s) URL, with a |version perhaps (which can be a URL itself:
 * http://snomed.info/sct|http://snomed.info/sct/32506021000036107). A URL with a #fragment is
 * a system and a code (http://loinc.org#81338-6), and is left alone.
 *
 * @module ips/canonicals
 */

const escape = require('escape-html');

// what ends a URL in a message: space, quotes, brackets
const STOP = new Set([' ', '\t', '\n', '\r', '\'', '"', '`', '<', '>', '(', ')', '[', ']', '{', '}']);
// what ends a sentence, not the URL, at the end of one
const TRAILING = new Set(['.', ',', ';', ':', '!', '?']);

const isWordChar = (ch) => (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9') || ch === '_';

/**
 * The canonicals in a text, in order: {start, end, raw, url, version}. raw is the text as it
 * is (url|version); start and end are where it is.
 * @param {string} s
 */
function canonicalsIn(s) {
  const out = [];
  if (typeof s !== 'string') {
    return out;
  }
  let i = 0;
  while (i < s.length) {
    const h = s.indexOf('http', i);
    if (h < 0) {
      break;
    }
    if (!(s.startsWith('http://', h) || s.startsWith('https://', h)) || (h > 0 && isWordChar(s[h - 1]))) {
      i = h + 4;
      continue;
    }
    let e = h;
    while (e < s.length && !STOP.has(s[e]) && s.charCodeAt(e) > 32) {
      e++;
    }
    while (e > h && TRAILING.has(s[e - 1])) {
      e--;
    }
    const raw = s.substring(h, e);
    i = Math.max(e, h + 4);
    if (raw.includes('#')) {
      continue;
    }
    const bar = raw.indexOf('|');
    const url = bar < 0 ? raw : raw.substring(0, bar);
    const version = bar < 0 ? null : raw.substring(bar + 1);
    // just the scheme, or nothing after the |, isn't one
    if (url.length <= (url.startsWith('https') ? 8 : 7) || version === '') {
      continue;
    }
    out.push({ start: h, end: e, raw, url, version });
  }
  return out;
}

/**
 * Every canonical in some texts, once each (raw), at most max of them.
 * @param {Array<string>} texts
 * @param {number} [max=200]
 * @returns {string[]}
 */
function canonicalsInAll(texts, max = 200) {
  const out = new Set();
  for (const t of texts) {
    for (const c of canonicalsIn(t)) {
      if (out.size >= max) {
        return [...out];
      }
      out.add(c.raw);
    }
  }
  return [...out];
}

/**
 * A text as html, with the canonicals that were found as links to their definitions: the
 * title (or name) as the text, the canonical on hover.
 *
 * @param {string} s
 * @param {Map<string, {title: string, href: string|null, hover?: string}>|null} found - raw -> what it is
 * @returns {string} html
 */
function linkCanonicals(s, found) {
  if (typeof s !== 'string') {
    return '';
  }
  if (!found || found.size === 0) {
    return escape(s);
  }
  let h = '';
  let at = 0;
  for (const c of canonicalsIn(s)) {
    const f = found.get(c.raw);
    if (!f || !f.title) {
      continue;
    }
    h += escape(s.substring(at, c.start));
    const hover = escape(f.hover ? `${f.hover} (${c.raw})` : c.raw);
    h += f.href ? `<a href="${escape(f.href)}" title="${hover}">${escape(f.title)}</a>` : `<span title="${hover}">${escape(f.title)}</span>`;
    at = c.end;
  }
  return h + escape(s.substring(at));
}

module.exports = { canonicalsIn, canonicalsInAll, linkCanonicals };
