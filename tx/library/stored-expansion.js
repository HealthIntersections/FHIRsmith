//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Whether a value set's stored expansion (ValueSet.expansion, in the value set as it came: sent
 * in the request, or in a package) can answer a request - for $expand (and an import, which is
 * expanded the same way) and for $validate-code.
 *
 * A stored expansion is an expansion made with the parameters in its expansion.parameter; one
 * that isn't there was the default. It can answer a request only if what the request asks for can
 * be had from it:
 * - count, offset and filter are applied to it (they needn't match), and so are activeOnly,
 *   excludeNotForUI and excludeNested - unless it was made with a narrower one (activeOnly=true,
 *   and the request wants inactive codes, which aren't there)
 * - what can't be made from it must match: the display language (a request for the language
 *   it's in - by default, the value set's language, or the default, English - matches),
 *   designations, properties, the code system versions it was made from, the supplements used
 * - one that is only part of an expansion (paged), or was made with a text filter, isn't the
 *   value set, and can't answer anything else
 * For $validate-code only what decides membership matters: displays are checked against the code
 * system, not the stored expansion.
 *
 * When it can't, the caller expands the compose if it can; if it can't (there isn't one, or a
 * code system it includes isn't available), the request is refused (422) - a stored expansion
 * made some other way is not the answer to this request.
 */

const { Issue } = require('./operation-outcome');
const { Language } = require('../../library/i18n/languages');
const { VersionUtilities } = require('../../library/fhir/version-utilities');

const SUPPLEMENT_EXT = 'http://hl7.org/fhir/StructureDefinition/valueset-supplement';

/** The values of each parameter of an expansion, as strings, by name */
function parametersOf(expansion) {
  const map = new Map();
  for (const p of expansion.parameter || []) {
    const vn = Object.keys(p).find(k => k.startsWith('value'));
    if (!p.name || !vn) {
      continue;
    }
    if (!map.has(p.name)) {
      map.set(p.name, []);
    }
    map.get(p.name).push(String(p[vn]));
  }
  return map;
}

/** the codes in the expansion: entries with a code (not the ones that only group others) */
function countCodes(list) {
  let n = 0;
  for (const c of list || []) {
    n += (c.code ? 1 : 0) + countCodes(c.contains);
  }
  return n;
}

/** an integer parameter of the stored expansion (absent or not an integer: 0) */
function storedInt(stored, name) {
  const v = stored.get(name);
  const i = v ? parseInt(v[0], 10) : NaN;
  return Number.isInteger(i) ? i : 0;
}

/** a boolean parameter of the stored expansion (absent: false, the default) */
function storedBool(stored, name) {
  const v = stored.get(name);
  return !!v && v[0] === 'true';
}

/** The versions of a code system the stored expansion records using */
function versionsUsed(expansion, stored, system) {
  const versions = new Set();
  for (const name of ['used-codesystem', 'version']) {
    for (const v of stored.get(name) || []) {
      const i = v.indexOf('|');
      if (i > 0 && v.substring(0, i) === system) {
        versions.add(v.substring(i + 1));
      }
    }
  }
  const walk = list => {
    for (const c of list || []) {
      if (c.system === system && c.version) {
        versions.add(c.version);
      }
      walk(c.contains);
    }
  };
  walk(expansion.contains);
  return [...versions];
}

/** Whether the stored expansion has codes from the code system, or records using it */
function usesSystem(expansion, stored, system) {
  for (const name of ['used-codesystem', 'version']) {
    for (const v of stored.get(name) || []) {
      const i = v.indexOf('|');
      if ((i < 0 ? v : v.substring(0, i)) === system) {
        return true;
      }
    }
  }
  const walk = list => (list || []).some(c => c.system === system || walk(c.contains));
  return walk(expansion.contains);
}

/**
 * Whether a version of a code system (used) is one a request asks for (wanted): as versions are compared elsewhere
 * (VersionUtilities.versionSearchMatches - by the version's format, so a SNOMED CT edition on its own matches any
 * version of that edition)
 */
function versionMatches(wanted, used) {
  return VersionUtilities.versionSearchMatches(wanted, used, null);
}

/**
 * Whether the value set fixes the version of a code system: it has includes for it, and they all have a version.
 * system-version is a default, for a code system whose version the value set doesn't fix
 */
function composeFixesVersion(vs, system) {
  const includes = ((vs.compose || {}).include || []).filter(inc => inc.system === system);
  return includes.length > 0 && includes.every(inc => !!inc.version);
}

/**
 * Why a value set's stored expansion can't answer a request, if it can't
 * @param {Object} vs - the value set (JSON), with an expansion
 * @param {TxParameters} params - the request's parameters
 * @param {string} purpose - 'expand' or 'validate'
 * @param {string} [filterText] - the request's text filter ($expand), if any
 * @returns {{msgId: string, args: string[]}|null} null if it can
 */
function storedExpansionProblem(vs, params, purpose, filterText = null) {
  const expansion = vs.expansion;
  const stored = parametersOf(expansion);
  const expand = purpose === 'expand';

  // only part of an expansion: a page of one. Servers echo offset = 0 and a big count on a complete
  // expansion, so it's a page if it doesn't start at the beginning, if the total says there's more, or
  // (no total) if it has filled the count it was made with
  const n = countCodes(expansion.contains);
  const offset = typeof expansion.offset === 'number' ? expansion.offset : storedInt(stored, 'offset');
  if (offset > 0) {
    return { msgId: 'VALUESET_STORED_EXPANSION_PARTIAL', args: [`offset ${offset}`] };
  }
  if (typeof expansion.total === 'number') {
    if (expansion.total > n) {
      return { msgId: 'VALUESET_STORED_EXPANSION_PARTIAL', args: [`${n} of ${expansion.total} codes`] };
    }
  } else {
    const count = storedInt(stored, 'count');
    if (count > 0 && n >= count) {
      return { msgId: 'VALUESET_STORED_EXPANSION_PARTIAL', args: [`${n} codes, made with count ${count}`] };
    }
  }

  // made with a text filter: only some of the value set
  const storedFilter = (stored.get('filter') || [])[0];
  if (storedFilter !== undefined) {
    const same = expand && filterText && filterText.trim().toLowerCase() === storedFilter.trim().toLowerCase();
    if (!same) {
      return { msgId: 'VALUESET_STORED_EXPANSION_PARAMETER', args: ['filter', storedFilter, expand && filterText ? filterText : ''] };
    }
  }

  // made with a narrower selection than the request wants
  for (const [name, requested] of [['activeOnly', params.activeOnly], ['excludeNotForUI', params.excludeNotForUI],
    ['excludePostCoordinated', params.excludePostCoordinated]]) {
    if (storedBool(stored, name) && !requested) {
      return { msgId: 'VALUESET_STORED_EXPANSION_PARAMETER', args: [name, 'true', String(!!requested)] };
    }
  }

  // the code system versions it was made from
  for (const rule of params.versionRules || []) {
    if (rule.vs || !rule.system || !rule.version) {
      continue;
    }
    if (!usesSystem(expansion, stored, rule.system)) {
      // a rule about a code system the stored expansion has nothing from (the context's system-version for
      // SNOMED CT, on a value set of LOINC codes): it doesn't apply
      continue;
    }
    if (rule.mode === 'default' && composeFixesVersion(vs, rule.system)) {
      // a default: the value set says which version, so it doesn't apply
      continue;
    }
    const used = versionsUsed(expansion, stored, rule.system);
    if (used.length === 0 || used.some(u => !versionMatches(rule.version, u))) {
      const name = { default: 'system-version', override: 'force-system-version', check: 'check-system-version' }[rule.mode] || 'system-version';
      return { msgId: 'VALUESET_STORED_EXPANSION_VERSION', args: [used.length ? used.join(', ') : '(none recorded)', rule.system, rule.version, name] };
    }
  }

  if (!expand) {
    // $validate-code checks displays against the code system: the rest doesn't matter
    return null;
  }

  // the display language: a request for the language it's in (by default, the value set's,
  // or the default, English) matches
  const requested = params.hasDisplayLanguages ? params.DisplayLanguages : (params.hasHTTPLanguages ? params.HTTPLanguages : null);
  const preferred = requested && requested.length > 0 ? requested.get(0) : null;
  if (preferred && preferred.code !== '*') {
    const storedLang = (stored.get('displayLanguage') || [])[0] || vs.language || '';
    const first = storedLang.split(',')[0].split(';')[0].trim();
    const lang = new Language(first);
    if (!lang.matchesForDisplay(preferred) && !preferred.matchesForDisplay(first)) {
      return { msgId: 'VALUESET_STORED_EXPANSION_PARAMETER',
        args: ['displayLanguage', first || '(none: the default, en)', preferred.code] };
    }
  }

  // designations
  if (params.includeDesignations && !storedBool(stored, 'includeDesignations')) {
    return { msgId: 'VALUESET_STORED_EXPANSION_PARAMETER', args: ['includeDesignations', 'false', 'true'] };
  }
  const storedDesignations = stored.get('designation') || [];
  for (const d of params.designations || []) {
    if (!storedDesignations.includes(d)) {
      return { msgId: 'VALUESET_STORED_EXPANSION_MISSING', args: ['designation', d] };
    }
  }

  // properties: each one asked for must be one it has (by code or uri); '*' is all of them,
  // which it can't be said to have unless it was made that way
  const declared = expansion.property || [];
  const storedProperties = stored.get('property') || [];
  for (const p of params.properties || []) {
    if (storedProperties.includes(p) || storedProperties.includes('*')) {
      continue;
    }
    if (p === '*' || !declared.some(d => d.code === p || d.uri === p)) {
      return { msgId: 'VALUESET_STORED_EXPANSION_MISSING', args: ['property', p] };
    }
  }

  // the supplements: each one the request (or the value set) uses must have been used
  const used = stored.get('used-supplement') || [];
  const wanted = new Set([...(params.supplements || [])]);
  for (const ext of vs.extension || []) {
    if (ext.url === SUPPLEMENT_EXT && (ext.valueCanonical || ext.valueUri)) {
      wanted.add(ext.valueCanonical || ext.valueUri);
    }
  }
  for (const s of wanted) {
    const url = s.split('|')[0];
    if (!used.some(u => u === s || u.split('|')[0] === url && !s.includes('|'))) {
      return { msgId: 'VALUESET_STORED_EXPANSION_MISSING', args: ['supplement', s] };
    }
  }
  return null;
}

/**
 * storedExpansionProblem, as the issue that refuses the request (422)
 * @param {Object} vs - the value set (JSON)
 * @param {string} label - how the value set is named (url|version, or id)
 * @param {TxParameters} params
 * @param {string} purpose - 'expand' or 'validate'
 * @param {Object} i18n - the worker's I18nSupport
 * @param {string} [filterText]
 * @returns {Issue|null}
 */
function storedExpansionIssue(vs, label, params, purpose, i18n, filterText = null) {
  const problem = storedExpansionProblem(vs, params, purpose, filterText);
  if (!problem) {
    return null;
  }
  const message = i18n.translate(problem.msgId, params.HTTPLanguages, [label, ...problem.args]);
  return new Issue('error', 'not-supported', null, problem.msgId, message, 'vs-invalid', 422).handleAsOO(422);
}

module.exports = { storedExpansionProblem, storedExpansionIssue, countCodes };
