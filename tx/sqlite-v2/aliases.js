'use strict';
// Alternate codes & alias schemes (README.md "Alternate codes"): identifier schemes with
// alias_parameter, alias_extension, or alias_literals (codes in their own right read through an
// identifier scheme with resolves = 2, such as NDC 11-digit codes, and alias forms such as ICD-11
// classification codes).

const { RoaringBitmap32 } = require('roaring-js');
const { cmpBinary } = require('./text-index');
const regexUtilities = require('../../library/utils/regex-utilities');

/**
 * The alias schemes whose alias_literals name a property a filter reads: [{scheme, template, row}]
 * (a filter row that understands prop and op).
 */
function aliasReads(store, prop, op) {
  if (!store.aliasSchemes.length) return [];
  const out = [];
  for (const hit of store.filterRows(prop, op)) {
    for (const x of hit.row.reads) {
      const d = store.catalog.get(x === '{1}' ? hit.capture : x);
      if (!d) continue;
      for (const s of store.aliasSchemes) {
        if (s.aliasLiterals && Object.prototype.hasOwnProperty.call(s.aliasLiterals, d.name)) {
          out.push({ scheme: s, template: s.aliasLiterals[d.name], row: hit.row });
        }
      }
    }
  }
  return out;
}

/**
 * Whether a filter holds for a code read through the scheme's identifier, whose property values
 * are the scheme's alias_literals ({code}: the concept's own code): true or false; null when the
 * filter reads no property the scheme's alias_literals names (then the concept's own values decide).
 */
function aliasHolds(store, spec, scheme, conceptCode) {
  const r = aliasReads(store, spec.prop, spec.op).find((x) => x.scheme === scheme);
  if (!r) return null;
  const v = r.template.split('{code}').join(conceptCode == null ? '' : conceptCode);
  const row = r.row;
  const value = String(spec.value == null ? '' : spec.value);
  if (spec.op === 'exists') return value === 'true';
  let vals = spec.op === 'in' || spec.op === 'not-in' ? value.split(',').map((x) => x.trim()).filter(Boolean) : [value];
  if (row.prefix != null) vals = vals.map((x) => (x.startsWith(row.prefix) ? x.substring(row.prefix.length) : null)).filter((x) => x != null);
  const eq = (x) => (row.exactCase ? x === v : x.toLowerCase() === v.toLowerCase());
  switch (spec.op) {
    case '=': return vals.length === 1 && eq(vals[0]);
    case 'in': return vals.some(eq);
    case 'not-in': return !vals.some(eq);
    // (the request's pattern, through RE2 as every other regex filter: engine/evaluate.js compileRe)
    case 'regex': try { return regexUtilities.compile('^(?:' + value + ')$').test(v); } catch (e) { return false; }
    default: return false;
  }
}

/**
 * The schemes whose codes in their own right a filter lists: a filter `=` (or `in`) on a property
 * the scheme's alias_literals names, with the template's value (one without {code}).
 */
function aliasListingSchemes(store, specs) {
  const out = [];
  for (const sp of specs) {
    if (sp.op !== '=' && sp.op !== 'in') continue;
    for (const r of aliasReads(store, sp.prop, sp.op)) {
      if (!r.template.includes('{code}') && aliasHolds(store, sp, r.scheme, null) && !out.includes(r.scheme)) out.push(r.scheme);
    }
  }
  return out;
}

/**
 * The codes in their own right a set of filters lists (README.md "Alternate codes"): the
 * identifiers with resolves 2 of each scheme a filter lists by its template value, for which every
 * filter holds (on a property the alias_literals name: the template's value; else the concept's
 * own), in the order of their concepts, then value. [{id, code, scheme}]
 */
async function aliasEntries(provider, specs) {
  const S = provider.store;
  const schemes = aliasListingSchemes(S, specs);
  if (!schemes.length) return [];
  const st = provider._stats();
  const listed = S.listed(st);
  const sets = new Map();
  const setOf = async (sp) => {
    if (!sets.has(sp)) sets.set(sp, await provider.engine.evaluateAsync(sp.node, provider._trace, provider._pause()));
    return sets.get(sp);
  };
  const out = [];
  for (const scheme of schemes) {
    let rows = S.codeIdentifiersOf(scheme, st);
    if (listed) rows = rows.filter(([id]) => listed.has(id));
    // the concepts' own codes, where a template of a filter names {code}
    let codes = null;
    for (const sp of specs) {
      const r = aliasReads(S, sp.prop, sp.op).find((x) => x.scheme === scheme);
      if (r && r.template.includes('{code}') && !codes) {
        const ids = [...new Set(rows.map(([id]) => id))];
        const cr = S.conceptRows(ids, st);
        codes = new Map(ids.map((id) => [id, (cr.get(id) || {}).code]));
      }
    }
    for (const sp of specs) {
      const r = aliasReads(S, sp.prop, sp.op).find((x) => x.scheme === scheme);
      if (!r) {
        const bm = await setOf(sp);
        rows = rows.filter(([id]) => bm.has(id));
      } else if (!r.template.includes('{code}')) {
        if (!aliasHolds(S, sp, scheme, null)) rows = [];
      } else rows = rows.filter(([id]) => aliasHolds(S, sp, scheme, codes.get(id)));
    }
    // in the order of their concepts (the expansion order), then value
    const ids = [...new Set(rows.map(([id]) => id))];
    const order = provider.engine._order ? provider.engine._ordered(new RoaringBitmap32(ids)) : ids.sort((a, b) => a - b);
    const pos = new Map(order.map((id, i) => [id, i]));
    rows.sort((a, b) => (pos.get(a[0]) - pos.get(b[0])) || cmpBinary(a[1], b[1]));
    for (const [id, code] of rows) out.push({ id, code, scheme });
  }
  return out;
}

/** whether a code read through a scheme's identifier is in a filter set: every filter holds for it */
async function aliasMember(provider, set, c) {
  const S = provider.store;
  const listed = S.listed(provider._stats());
  if (listed && !listed.has(c.id)) return false;
  for (const sp of set.specs || []) {
    const h = aliasHolds(S, sp, c.alias.scheme, c.alias.conceptCode);
    if (h === false) return false;
    if (h === null && !(await provider.engine.containsAsync(sp.node, c.id, provider._trace, provider._pause()))) return false;
  }
  return true;
}

/** whether a compose names codes in their own right of a scheme: in a filter that lists them, or a listed code that is no concept code */
function composeHasAliasCodes(provider, includes, excludes) {
  const S = provider.store;
  if (!S.hasCodeIdentifiers) return false;
  const listed = [];
  for (const cset of [...includes, ...excludes]) {
    if (cset.filter && aliasListingSchemes(S, cset.filter.map((f) => ({ prop: f.property, op: f.op, value: f.value }))).length) return true;
    for (const cc of cset.concept || []) listed.push(provider.normaliseCode(cc.code));
  }
  if (!listed.length) return false;
  const ids = S.resolveCodes(listed, provider._stats());
  return listed.some((n) => ids.get(n) == null && !!S.identifierAsCode(n, provider._stats()));
}

/**
 * The Coding extension of the scheme's alias_extension restates the code's alias form, and must be
 * right: only defined where a scheme has alias_parameter (_SYSTEM), beside the canonical code
 * (_NOT_ID), of a code that has an alias form (_NONE), and equal to it (_WRONG).
 */
async function checkCodingExtensions(provider, coding, context) {
  const S = provider.store;
  const d = S.aliasExtensionScheme;
  if (!d) return [];
  const out = [];
  const exts = coding.extension || [];
  for (let index = 0; index < exts.length; index++) {
    const ext = exts[index];
    if (!ext || ext.url !== d.aliasExtension) continue;
    const value = ext.valueCode ?? '';
    if (!S.aliasParameterScheme) {
      out.push({ index, msgId: 'ICD11_CLASSIFICATION_CODE_SYSTEM', params: [provider.system()] });
      continue;
    }
    const id = await provider.code(context);
    const expected = await provider.classificationCode(context);
    if (coding.code !== id) out.push({ index, msgId: 'ICD11_CLASSIFICATION_CODE_NOT_ID', params: [coding.code, id] });
    else if (!expected) out.push({ index, msgId: 'ICD11_CLASSIFICATION_CODE_NONE', params: [value, coding.code] });
    else if (value !== expected) out.push({ index, msgId: 'ICD11_CLASSIFICATION_CODE_WRONG', params: [value, coding.code, expected] });
  }
  return out;
}

module.exports = {
  aliasReads, aliasHolds, aliasListingSchemes, aliasEntries, aliasMember, composeHasAliasCodes, checkCodingExtensions,
};
