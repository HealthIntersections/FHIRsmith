//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Checks the types of the values of a request's parameters, before any of them is read: a value
 * that isn't what its value[x] says it is (valueCode: 42 - not valid FHIR JSON), or a parameter
 * the operations know with a value of the wrong kind (url as a valueInteger), is a 400 with an
 * OperationOutcome saying which parameter, not a crash, or an answer that echoes invalid content.
 *
 * Parameters this doesn't know aren't checked here (the operations ignore or refuse them).
 */

const { Issue } = require('./operation-outcome');

// value[x] primitive types, by the JSON type FHIR represents them with
const JSON_STRING = ['String', 'Code', 'Uri', 'Url', 'Canonical', 'Id', 'Oid', 'Uuid', 'Markdown', 'Base64Binary',
  'Date', 'DateTime', 'Instant', 'Time', 'Integer64'];
const JSON_NUMBER = ['Integer', 'PositiveInt', 'UnsignedInt', 'Decimal'];
const JSON_BOOLEAN = ['Boolean'];
const WHOLE = ['Integer', 'PositiveInt', 'UnsignedInt'];

// the kind of value each parameter the operations read must have
const KINDS = {
  string: ['url', 'valueSetVersion', 'system', 'systemVersion', 'version', 'code', 'display', 'displayLanguage',
    'filter', 'context', 'property', 'designation', 'useSupplement', 'system-version', 'check-system-version',
    'force-system-version', 'default-valueset-version', 'check-valueset-version', 'force-valueset-version',
    'codeA', 'codeB', 'sourceCode', 'sourceSystem', 'sourceScope', 'targetCode', 'targetSystem', 'targetScope',
    'conceptMapVersion', 'cache-id', 'date'],
  boolean: ['activeOnly', 'excludeNested', 'excludeNotForUI', 'excludePostCoordinated', 'includeDesignations',
    'includeDefinition', 'abstract', 'lenient-display-validation', 'membershipOnly', 'inferSystem',
    'default-to-latest-version', 'no-cache', 'valueset-membership-only', 'diagnostics', 'reverse'],
  integer: ['count', 'offset', 'limit'],
  Coding: ['coding', 'codingA', 'codingB', 'sourceCoding', 'targetCoding'],
  CodeableConcept: ['codeableConcept', 'sourceCodeableConcept']
};
const KIND_OF = new Map();
for (const [kind, names] of Object.entries(KINDS)) {
  for (const n of names) {
    KIND_OF.set(n, kind);
  }
}

/** whether a parameter is one the operations read as a string (a query string's 'true' is the string 'true' then) */
function isStringParameter(name) {
  return KIND_OF.get(name) === 'string';
}

/** the value[x] of a parameter: [type (e.g. 'Code'), value], or null */
function valueOf(p) {
  for (const key of Object.keys(p)) {
    if (key.startsWith('value') && key.length > 5 && key[5] === key[5].toUpperCase()) {
      return [key.substring(5), p[key]];
    }
  }
  return null;
}

/** why the value isn't valid JSON for its type, or null */
function jsonProblem(type, value) {
  if (JSON_STRING.includes(type)) {
    return typeof value === 'string' ? null : 'string';
  }
  if (JSON_NUMBER.includes(type)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return 'number';
    }
    return WHOLE.includes(type) && !Number.isInteger(value) ? 'whole number' : null;
  }
  if (JSON_BOOLEAN.includes(type)) {
    return typeof value === 'boolean' ? null : 'boolean';
  }
  return null; // a complex type: its own content isn't looked at here
}

/** whether a value of this type is a value of this kind */
function kindAccepts(kind, type, value) {
  switch (kind) {
    case 'string':
      return JSON_STRING.includes(type);
    case 'boolean':
      return type === 'Boolean' || (JSON_STRING.includes(type) && (value === 'true' || value === 'false'));
    case 'integer':
      return WHOLE.includes(type) || (JSON_STRING.includes(type) && /^-?[0-9]+$/.test(value));
    default:
      return type === kind;
  }
}

const KIND_NAMES = {
  string: 'a string (or code, uri...)',
  boolean: 'a boolean',
  integer: 'an integer',
  Coding: 'a Coding',
  CodeableConcept: 'a CodeableConcept'
};

function display(value) {
  const s = JSON.stringify(value);
  return s && s.length > 60 ? s.substring(0, 60) + '...' : String(s);
}

/**
 * The first problem with the types of the parameters' values, as a 400 Issue, or null
 * @param {Object} params - the Parameters resource (JSON)
 * @param {Object} i18n - the worker's I18nSupport
 * @param {Object} langs - the languages for the message
 * @returns {Issue|null}
 */
function parameterTypeIssue(params, i18n, langs) {
  const check = (list, path) => {
    let i = 0;
    for (const p of Array.isArray(list) ? list : []) {
      const here = `${path}[${i}]`;
      i++;
      if (!p || typeof p !== 'object') {
        continue;
      }
      // the cache-id parameter is withdrawn (it's the X-Cache-Id header now), wherever it is
      if (p.name === 'cache-id') {
        return cacheIdIssue(here, i18n, langs);
      }
      const v = valueOf(p);
      if (v) {
        const [type, value] = v;
        const wanted = jsonProblem(type, value);
        if (wanted) {
          const msg = i18n.translate('TX_PARAM_INVALID_VALUE', langs, [p.name, display(value), 'value' + type, wanted]);
          return new Issue('error', 'invalid', here, 'TX_PARAM_INVALID_VALUE', msg, 'invalid-data', 400).handleAsOO(400);
        }
      }
      const kind = path === 'Parameters.parameter' ? KIND_OF.get(p.name) : null;
      if (kind) {
        const ok = v ? kindAccepts(kind, v[0], v[1]) : false;
        if (!ok && (v || p.resource || p.part)) {
          const actual = v ? 'a value' + v[0] : p.resource ? 'a resource' : 'parts';
          const msg = i18n.translate('TX_PARAM_WRONG_TYPE', langs, [p.name, actual, KIND_NAMES[kind]]);
          return new Issue('error', 'invalid', here, 'TX_PARAM_WRONG_TYPE', msg, 'invalid-data', 400).handleAsOO(400);
        }
      }
      if (p.part) {
        const issue = check(p.part, here + '.part');
        if (issue) {
          return issue;
        }
      }
      // a Parameters inside a parameter (e.g. $batch-validate-code's validation): only for the
      // cache-id, as its parameters' types are the inner operation's business
      if (p.resource && p.resource.resourceType === 'Parameters') {
        const inner = cacheIdIn(p.resource.parameter, here + '.resource.parameter', i18n, langs);
        if (inner) {
          return inner;
        }
      }
    }
    return null;
  };
  return params ? check(params.parameter, 'Parameters.parameter') : null;
}

/** the 400 for a cache-id parameter at the path */
function cacheIdIssue(path, i18n, langs) {
  const msg = i18n.translate('TX_PARAM_CACHE_ID_WITHDRAWN', langs, []);
  return new Issue('error', 'not-supported', path, 'TX_PARAM_CACHE_ID_WITHDRAWN', msg, 'not-supported', 400).handleAsOO(400);
}

/** a cache-id parameter anywhere in the list (parts and nested Parameters too), as a 400 Issue, or null */
function cacheIdIn(list, path, i18n, langs) {
  let i = 0;
  for (const p of Array.isArray(list) ? list : []) {
    const here = `${path}[${i}]`;
    i++;
    if (!p || typeof p !== 'object') {
      continue;
    }
    if (p.name === 'cache-id') {
      return cacheIdIssue(here, i18n, langs);
    }
    const inner = cacheIdIn(p.part, here + '.part', i18n, langs)
      || (p.resource && p.resource.resourceType === 'Parameters' ? cacheIdIn(p.resource.parameter, here + '.resource.parameter', i18n, langs) : null);
    if (inner) {
      return inner;
    }
  }
  return null;
}

module.exports = { parameterTypeIssue, isStringParameter };
