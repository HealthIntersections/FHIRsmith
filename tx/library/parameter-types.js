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

const INT32_MIN = -2147483648;
const INT32_MAX = 2147483647;

/** all value[x] entries of a parameter: Array<[type (e.g. 'Code'), value]> */
function valuesOf(p) {
  const result = [];
  for (const key of Object.keys(p)) {
    if (key.startsWith('value') && key.length > 5 && key[5] === key[5].toUpperCase() && p[key] !== undefined) {
      result.push([key.substring(5), p[key]]);
    }
  }
  return result;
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
    if (WHOLE.includes(type)) {
      if (!Number.isInteger(value)) {
        return 'whole number';
      }
      if (type === 'Integer' && (value < INT32_MIN || value > INT32_MAX)) {
        return '32-bit signed integer';
      }
      if (type === 'PositiveInt' && (value < 1 || value > INT32_MAX)) {
        return 'positive 32-bit integer';
      }
      if (type === 'UnsignedInt' && (value < 0 || value > INT32_MAX)) {
        return 'non-negative 32-bit integer';
      }
    }
    return null;
  }
  if (JSON_BOOLEAN.includes(type)) {
    return typeof value === 'boolean' ? null : 'boolean';
  }
  return null; // a complex type: its own content isn't looked at here
}

// the primitive elements of the complex types the operations read, by the JSON type they are
const COMPLEX = {
  Coding: { system: 'string', version: 'string', code: 'string', display: 'string', userSelected: 'boolean' },
  CodeableConcept: { text: 'string' }
};

/**
 * What isn't valid JSON in a Coding or CodeableConcept value (a code that is a number, say):
 * { at: the element ('Coding.code'), path (from the value), value, wanted }, or null. These are
 * returned in answers (echoed, or as the code found), so they are checked like primitive values
 * (triage B1)
 * @param {string} type - Coding or CodeableConcept
 * @param {*} value
 * @returns {Object|null}
 */
function complexProblem(type, value) {
  if (!COMPLEX[type]) {
    return null;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { at: type, path: '', value, wanted: 'object' };
  }
  for (const [name, json] of Object.entries(COMPLEX[type])) {
    if (value[name] !== undefined && typeof value[name] !== json) {
      return { at: type + '.' + name, path: '.' + name, value: value[name], wanted: json };
    }
  }
  if (type === 'CodeableConcept' && value.coding !== undefined) {
    if (!Array.isArray(value.coding)) {
      return { at: 'CodeableConcept.coding', path: '.coding', value: value.coding, wanted: 'array' };
    }
    for (let i = 0; i < value.coding.length; i++) {
      const problem = complexProblem('Coding', value.coding[i]);
      if (problem) {
        return { ...problem, at: 'CodeableConcept.' + problem.at.replace(/^Coding/, 'coding'), path: `.coding[${i}]` + problem.path };
      }
    }
  }
  return null;
}

/** whether a value of this type is a value of this kind */
function kindAccepts(kind, type, value) {
  switch (kind) {
    case 'string':
      return JSON_STRING.includes(type);
    case 'boolean':
      return type === 'Boolean' || (JSON_STRING.includes(type) && (value === 'true' || value === 'false'));
    case 'integer': {
      if (WHOLE.includes(type)) {
        return typeof value === 'number' && Number.isInteger(value) && value >= INT32_MIN && value <= INT32_MAX;
      }
      if (JSON_STRING.includes(type) && /^-?[0-9]+$/.test(value)) {
        const n = Number(value);
        return Number.isSafeInteger(n) && n >= INT32_MIN && n <= INT32_MAX;
      }
      return false;
    }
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
  // top: the list is an operation's parameters (not parts), so the known names are checked
  const check = (list, path, top) => {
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
      const values = valuesOf(p);
      const contentCount = values.length + (p.resource !== undefined ? 1 : 0) + (p.part !== undefined ? 1 : 0);
      if (contentCount > 1) {
        const msg = i18n.translate('TX_PARAM_MULTIPLE_VALUES', langs, [p.name]);
        return new Issue('error', 'invalid', here, 'TX_PARAM_MULTIPLE_VALUES', msg, 'invalid-data', 400).handleAsOO(400);
      }
      const v = values.length === 1 ? values[0] : null;
      if (v) {
        const [type, value] = v;
        const wanted = jsonProblem(type, value);
        if (wanted) {
          const msg = i18n.translate('TX_PARAM_INVALID_VALUE', langs, [p.name, display(value), 'value' + type, wanted]);
          return new Issue('error', 'invalid', here, 'TX_PARAM_INVALID_VALUE', msg, 'invalid-data', 400).handleAsOO(400);
        }
        const problem = complexProblem(type, value);
        if (problem) {
          const msg = i18n.translate('TX_PARAM_INVALID_VALUE', langs, [p.name, display(problem.value), problem.at, problem.wanted]);
          return new Issue('error', 'invalid', here + '.value' + type + problem.path, 'TX_PARAM_INVALID_VALUE', msg, 'invalid-data', 400).handleAsOO(400);
        }
      }
      const kind = top ? KIND_OF.get(p.name) : null;
      if (kind) {
        const ok = v ? kindAccepts(kind, v[0], v[1]) : false;
        if (!ok && (v || p.resource || p.part)) {
          const actual = v ? 'a value' + v[0] : p.resource ? 'a resource' : 'parts';
          const msg = i18n.translate('TX_PARAM_WRONG_TYPE', langs, [p.name, actual, KIND_NAMES[kind]]);
          return new Issue('error', 'invalid', here, 'TX_PARAM_WRONG_TYPE', msg, 'invalid-data', 400).handleAsOO(400);
        }
      }
      if (p.part) {
        const issue = check(p.part, here + '.part', false);
        if (issue) {
          return issue;
        }
      }
      // a Parameters inside a parameter: a $batch-validate-code validation entry is a
      // $validate-code's parameters, checked as the top level's are; another (a profile, say)
      // only for the cache-id, as its parameters' types are its own business
      if (p.resource && p.resource.resourceType === 'Parameters') {
        const inner = p.name === 'validation' ? check(p.resource.parameter, here + '.resource.parameter', true)
          : cacheIdIn(p.resource.parameter, here + '.resource.parameter', i18n, langs);
        if (inner) {
          return inner;
        }
      }
    }
    return null;
  };
  return params ? check(params.parameter, 'Parameters.parameter', true) : null;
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
