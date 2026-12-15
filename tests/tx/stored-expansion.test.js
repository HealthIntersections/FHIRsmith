//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A value set's stored expansion (tx/library/stored-expansion.js), used when its compose can't be
 * (there isn't one, or a code system it includes isn't available): an expansion made with the
 * parameters it records. A request's count, offset, filter, activeOnly, excludeNotForUI and
 * excludeNested are applied to it (A8: they were ignored); the rest must match, or the request is
 * refused (422) - for $expand, an import, and $validate-code.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const CS = 'http://example.org/fhir/CodeSystem/stored';
const CODESYSTEM = { resourceType: 'CodeSystem', url: CS, version: '1.0.0', status: 'active', content: 'complete', hierarchyMeaning: 'is-a',
  property: [{ code: 'inactive', uri: 'http://hl7.org/fhir/concept-properties#inactive', type: 'boolean' }],
  concept: [{ code: 'a', display: 'Alpha' }, { code: 'b', display: 'Beta', property: [{ code: 'inactive', valueBoolean: true }] },
    { code: 'c', display: 'Gamma', concept: [{ code: 'c1', display: 'Gamma one' }] }] };

// a value set with no compose, and its stored expansion
function vs(expansion = {}, extra = {}) {
  return { resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/stored', version: '1', status: 'active', ...extra,
    expansion: { identifier: 'urn:uuid:3c1f9a52-7b4e-4f0a-8d2c-5e6f7a8b9c0d', timestamp: '2026-01-01T00:00:00Z', total: 4,
      parameter: [{ name: 'used-codesystem', valueUri: CS + '|1.0.0' }],
      contains: [{ system: CS, version: '1.0.0', code: 'a', display: 'Alpha' },
        { system: CS, version: '1.0.0', code: 'b', display: 'Beta', inactive: true },
        { system: CS, version: '1.0.0', code: 'c', display: 'Gamma', abstract: true,
          contains: [{ system: CS, version: '1.0.0', code: 'c1', display: 'Gamma one' }] }],
      ...expansion } };
}

describe('stored expansions', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library-snomed.yaml'),
      endpoints: [{ path: '/tx/r5', fhirVersion: '5.0', context: null }]
    }, app);
  }, 60000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  const post = (op, parameter, lang = null) => {
    let r = request(app).post('/tx/r5/ValueSet/$' + op).set('Accept', 'application/json').set('Content-Type', 'application/json');
    if (lang) {
      r = r.set('Accept-Language', lang);
    }
    return r.send({ resourceType: 'Parameters', parameter });
  };
  const expand = (valueSet, more = [], lang = null) => post('expand', [{ name: 'valueSet', resource: valueSet }, ...more], lang);
  const codes = (res) => {
    const out = [];
    const walk = list => (list || []).forEach(c => { out.push(c.code); walk(c.contains); });
    walk(res.body.expansion.contains);
    return out;
  };
  const refused = (res, msgId) => {
    expect(res.status).toBe(422);
    expect(res.body.issue[0].code).toBe('not-supported');
    expect(res.body.issue[0].extension[0].valueString).toBe(msgId);
  };

  describe('$expand: what is applied to it (A8)', () => {
    test('nothing asked: all of it, the hierarchy kept', async () => {
      const res = await expand(vs());
      expect(res.status).toBe(200);
      expect(codes(res)).toEqual(['a', 'b', 'c', 'c1']);
      expect(res.body.expansion.total).toBe(4);
      expect(res.body.expansion.contains[2].contains[0].code).toBe('c1');
    });

    test('count and offset page it', async () => {
      let res = await expand(vs(), [{ name: 'count', valueInteger: 1 }]);
      expect(res.status).toBe(200);
      expect(codes(res)).toEqual(['a']);
      expect(res.body.expansion.total).toBe(4);
      res = await expand(vs(), [{ name: 'offset', valueInteger: 1 }, { name: 'count', valueInteger: 2 }]);
      expect(codes(res)).toEqual(['b', 'c']);
    });

    test('filter selects from it', async () => {
      const res = await expand(vs(), [{ name: 'filter', valueString: 'beta' }]);
      expect(res.status).toBe(200);
      expect(codes(res)).toEqual(['b']);
    });

    test('activeOnly leaves out its inactive codes', async () => {
      const res = await expand(vs(), [{ name: 'activeOnly', valueBoolean: true }]);
      expect(codes(res)).toEqual(['a', 'c', 'c1']);
    });

    test('excludeNotForUI leaves out its abstract codes, and what is under them moves up', async () => {
      const res = await expand(vs(), [{ name: 'excludeNotForUI', valueBoolean: true }]);
      expect(codes(res)).toEqual(['a', 'b', 'c1']);
      expect(res.body.expansion.contains.map(c => c.code)).toEqual(['a', 'b', 'c1']);
    });

    test('excludeNested flattens it', async () => {
      const res = await expand(vs(), [{ name: 'excludeNested', valueBoolean: true }]);
      expect(res.body.expansion.contains.map(c => c.code)).toEqual(['a', 'b', 'c', 'c1']);
    });

    test('the parameters it was made with are carried over', async () => {
      const res = await expand(vs());
      expect(res.body.expansion.parameter).toContainEqual({ name: 'used-codesystem', valueUri: CS + '|1.0.0' });
    });
  });

  describe('$expand: what must match', () => {
    test('display language: the default (en) matches, another does not', async () => {
      expect((await expand(vs(), [{ name: 'displayLanguage', valueCode: 'en' }])).status).toBe(200);
      expect((await expand(vs(), [], 'en-US')).status).toBe(200);
      refused(await expand(vs(), [{ name: 'displayLanguage', valueCode: 'de' }]), 'VALUESET_STORED_EXPANSION_PARAMETER');
      refused(await expand(vs(), [], 'de'), 'VALUESET_STORED_EXPANSION_PARAMETER');
    });

    test('display language: the value set\'s language, or the one it was made with, matches', async () => {
      expect((await expand(vs({}, { language: 'de' }), [{ name: 'displayLanguage', valueCode: 'de' }])).status).toBe(200);
      const made = vs({ parameter: [{ name: 'displayLanguage', valueCode: 'fr' }] });
      expect((await expand(made, [{ name: 'displayLanguage', valueCode: 'fr' }])).status).toBe(200);
      refused(await expand(made, [{ name: 'displayLanguage', valueCode: 'en' }]), 'VALUESET_STORED_EXPANSION_PARAMETER');
    });

    test('made with activeOnly: it has no inactive codes to give a request that wants them', async () => {
      const made = vs({ parameter: [{ name: 'activeOnly', valueBoolean: true }] });
      refused(await expand(made), 'VALUESET_STORED_EXPANSION_PARAMETER');
      expect((await expand(made, [{ name: 'activeOnly', valueBoolean: true }])).status).toBe(200);
    });

    test('only part of an expansion: offset, or fewer codes than the total', async () => {
      refused(await expand(vs({ total: 10 })), 'VALUESET_STORED_EXPANSION_PARTIAL');
      refused(await expand(vs({ offset: 2 })), 'VALUESET_STORED_EXPANSION_PARTIAL');
      refused(await expand(vs({ parameter: [{ name: 'offset', valueInteger: 2 }] })), 'VALUESET_STORED_EXPANSION_PARTIAL');
    });

    test('only part of an expansion: no total, and it filled the count it was made with', async () => {
      const count = (c, extra = {}) => vs({ total: undefined, parameter: [{ name: 'count', valueInteger: c }], ...extra });
      refused(await expand(count(4)), 'VALUESET_STORED_EXPANSION_PARTIAL');
      expect((await expand(count(10))).status).toBe(200);
      // a total says how many there are, whatever the count was
      expect((await expand(count(4, { total: 4 }))).status).toBe(200);
    });

    test('only part of an expansion: an entry that only groups others is not a code', async () => {
      const grouped = vs({ total: 5 });
      grouped.expansion.contains = [{ display: 'All of them', abstract: true, contains: grouped.expansion.contains }];
      refused(await expand(grouped), 'VALUESET_STORED_EXPANSION_PARTIAL');
      const right = vs();
      right.expansion.contains = [{ display: 'All of them', abstract: true, contains: right.expansion.contains }];
      expect((await expand(right)).status).toBe(200);
    });

    test('made with a filter: only the same filter', async () => {
      const made = vs({ parameter: [{ name: 'filter', valueString: 'gamma' }] });
      refused(await expand(made), 'VALUESET_STORED_EXPANSION_PARAMETER');
      expect((await expand(made, [{ name: 'filter', valueString: 'gamma' }])).status).toBe(200);
    });

    test('properties and designations it does not have', async () => {
      refused(await expand(vs(), [{ name: 'property', valueString: 'inactive' }]), 'VALUESET_STORED_EXPANSION_MISSING');
      const declares = vs({ property: [{ code: 'inactive', uri: 'http://hl7.org/fhir/concept-properties#inactive' }] });
      expect((await expand(declares, [{ name: 'property', valueString: 'inactive' }])).status).toBe(200);
      refused(await expand(vs(), [{ name: 'includeDesignations', valueBoolean: true }]), 'VALUESET_STORED_EXPANSION_PARAMETER');
    });

    test('code system versions', async () => {
      expect((await expand(vs(), [{ name: 'force-system-version', valueCanonical: CS + '|1.0.0' }])).status).toBe(200);
      refused(await expand(vs(), [{ name: 'force-system-version', valueCanonical: CS + '|2.0.0' }]), 'VALUESET_STORED_EXPANSION_VERSION');
      refused(await expand(vs(), [{ name: 'check-system-version', valueCanonical: CS + '|2.0.0' }]), 'VALUESET_STORED_EXPANSION_VERSION');
    });

    test('system-version is a default: not for a code system whose version the value set fixes', async () => {
      const pinned = vs();
      pinned.compose = { include: [{ system: CS, version: '1.0.0' }] };
      expect((await expand(pinned, [{ name: 'system-version', valueCanonical: CS + '|2.0.0' }])).status).toBe(200);
      refused(await expand(pinned, [{ name: 'force-system-version', valueCanonical: CS + '|2.0.0' }]), 'VALUESET_STORED_EXPANSION_VERSION');
      const unpinned = vs();
      unpinned.compose = { include: [{ system: CS }] };
      refused(await expand(unpinned, [{ name: 'system-version', valueCanonical: CS + '|2.0.0' }]), 'VALUESET_STORED_EXPANSION_VERSION');
    });

    test('a SNOMED CT edition on its own matches any version of that edition', async () => {
      const SCT = 'http://snomed.info/sct';
      const AU = 'http://snomed.info/sct/32506021000036107';
      const sct = vs({ parameter: [{ name: 'used-codesystem', valueUri: SCT + '|' + AU + '/version/20261130' }],
        contains: [{ system: SCT, version: AU + '/version/20261130', code: '22298006', display: 'Myocardial infarction' }], total: 1 });
      expect((await expand(sct, [{ name: 'system-version', valueCanonical: SCT + '|' + AU }])).status).toBe(200);
      refused(await expand(sct, [{ name: 'system-version', valueCanonical: SCT + '|http://snomed.info/sct/900000000000207008' }]), 'VALUESET_STORED_EXPANSION_VERSION');
    });

    test('code system versions for a code system it has nothing from', async () => {
      for (const name of ['system-version', 'force-system-version', 'check-system-version']) {
        expect((await expand(vs(), [{ name, valueCanonical: 'http://snomed.info/sct|http://snomed.info/sct/32506021000036107' }])).status).toBe(200);
      }
    });

    test('a supplement it was not made with', async () => {
      refused(await expand(vs(), [{ name: 'useSupplement', valueCanonical: 'http://example.org/fhir/CodeSystem/stored-supplement' }]),
        'VALUESET_STORED_EXPANSION_MISSING');
    });

    test('a compose whose code system is available is expanded, whatever the stored expansion', async () => {
      const withCompose = vs({ parameter: [{ name: 'activeOnly', valueBoolean: true }] });
      withCompose.compose = { include: [{ system: CS }] };
      const res = await expand(withCompose, [{ name: 'tx-resource', resource: CODESYSTEM }]);
      expect(res.status).toBe(200);
      expect(codes(res).sort()).toEqual(['a', 'b', 'c', 'c1']);
    });

    test('a compose whose code system is not available: the stored expansion, if it matches', async () => {
      const withCompose = vs({ parameter: [{ name: 'activeOnly', valueBoolean: true }] });
      withCompose.compose = { include: [{ system: CS }] };
      refused(await expand(withCompose), 'VALUESET_STORED_EXPANSION_PARAMETER');
      expect((await expand(withCompose, [{ name: 'activeOnly', valueBoolean: true }])).status).toBe(200);
    });
  });

  describe('a compose that imports a value set that is not available', () => {
    const importing = (expansion = {}) => {
      const v = vs(expansion);
      v.compose = { include: [{ valueSet: ['http://example.org/fhir/ValueSet/not-here'] }] };
      return v;
    };

    test('$expand: the stored expansion, if it matches', async () => {
      const res = await expand(importing(), [{ name: 'tx-resource', resource: CODESYSTEM }]);
      expect(res.status).toBe(200);
      expect(codes(res).sort()).toEqual(['a', 'b', 'c', 'c1']);
      refused(await expand(importing({ parameter: [{ name: 'activeOnly', valueBoolean: true }] })), 'VALUESET_STORED_EXPANSION_PARAMETER');
    });

    test('$validate-code: membership is the stored expansion\'s', async () => {
      const validate = (valueSet, code) => post('validate-code', [{ name: 'valueSet', resource: valueSet },
        { name: 'system', valueUri: CS }, { name: 'code', valueCode: code }, { name: 'tx-resource', resource: CODESYSTEM }]);
      const result = res => res.body.parameter.find(p => p.name === 'result').valueBoolean;
      const res = await validate(importing(), 'a');
      expect(res.status).toBe(200);
      expect(result(res)).toBe(true);
      expect(res.body.parameter.find(p => p.name === 'issues')).toBeUndefined();
      refused(await validate(importing({ total: 10 }), 'a'), 'VALUESET_STORED_EXPANSION_PARTIAL');
    });

    test('with no stored expansion, the import is still reported as not found', async () => {
      const v = importing();
      delete v.expansion;
      expect((await expand(v)).status).toBe(422);
    });
  });

  describe('imports', () => {
    const outer = { resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/outer', status: 'active',
      compose: { include: [{ valueSet: ['http://example.org/fhir/ValueSet/stored'] }] } };

    test('what is applied to it is applied to the import', async () => {
      const res = await expand(outer, [{ name: 'tx-resource', resource: vs() }, { name: 'activeOnly', valueBoolean: true }]);
      expect(res.status).toBe(200);
      expect(codes(res).sort()).toEqual(['a', 'c', 'c1']);
    });

    test('what must match must match', async () => {
      refused(await expand(outer, [{ name: 'tx-resource', resource: vs() }, { name: 'displayLanguage', valueCode: 'de' }]),
        'VALUESET_STORED_EXPANSION_PARAMETER');
    });
  });

  describe('$validate-code', () => {
    const validate = (valueSet, code, more = []) => post('validate-code', [{ name: 'valueSet', resource: valueSet },
      { name: 'system', valueUri: CS }, { name: 'code', valueCode: code }, { name: 'tx-resource', resource: CODESYSTEM }, ...more]);
    const result = res => res.body.parameter.find(p => p.name === 'result').valueBoolean;

    test('membership is the stored expansion\'s', async () => {
      expect(result(await validate(vs(), 'a'))).toBe(true);
    });

    test('activeOnly: an inactive code is not in it', async () => {
      expect(result(await validate(vs(), 'b'))).toBe(true);
      expect(result(await validate(vs(), 'b', [{ name: 'activeOnly', valueBoolean: true }]))).toBe(false);
    });

    test('only what decides membership must match: not the display language', async () => {
      expect((await validate(vs(), 'a', [{ name: 'displayLanguage', valueCode: 'de' }])).status).toBe(200);
      refused(await validate(vs({ total: 10 }), 'a'), 'VALUESET_STORED_EXPANSION_PARTIAL');
      refused(await validate(vs({ parameter: [{ name: 'activeOnly', valueBoolean: true }] }), 'a'), 'VALUESET_STORED_EXPANSION_PARAMETER');
    });
  });
});
