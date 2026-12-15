/**
 * CodeSystem supplement lookups must honor the base CodeSystem's case sensitivity.
 *
 * A supplement commonly omits CodeSystem.caseSensitive because case sensitivity belongs to the
 * supplemented code system (e.g. UCUM is case-sensitive: 'A' is ampere, 'a' is year; 'H' is
 * henry, 'h' is hour; 'S' is siemens, 's' is second). Previously, supplement.getConceptByCode()
 * consulted the supplement's own caseInsensitive(), indexing into lowercase codeMapNC and
 * colliding 'A' with 'a' and 'H' with 'h'.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const UCUM = 'http://unitsofmeasure.org';
const DISPLAY_USE = { system: 'http://terminology.hl7.org/CodeSystem/designation-usage', code: 'display' };
const NOTE_URI = 'http://example.org/prop/unitNote';

// Mirrors real-world UCUM supplements (no caseSensitive declared on the supplement resource)
const UCUM_SUPP_RU = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/ucum-supp-ru',
  version: '1.0.0',
  status: 'active',
  content: 'supplement',
  supplements: UCUM,
  property: [{ code: 'unitNote', uri: NOTE_URI, type: 'string' }],
  concept: [
    {
      code: 'A',
      designation: [{ language: 'ru', use: DISPLAY_USE, value: 'ампер' }],
      property: [{ code: 'unitNote', valueString: 'ampere-note' }]
    },
    {
      code: 'a',
      designation: [{ language: 'ru', use: DISPLAY_USE, value: 'год' }],
      property: [{ code: 'unitNote', valueString: 'year-note' }]
    },
    {
      code: 'H',
      designation: [{ language: 'ru', use: DISPLAY_USE, value: 'генри' }],
      property: [{ code: 'unitNote', valueString: 'henry-note' }]
    },
    {
      code: 'h',
      designation: [{ language: 'ru', use: DISPLAY_USE, value: 'час' }],
      property: [{ code: 'unitNote', valueString: 'hour-note' }]
    },
    // Only lowercase 's' (second) is translated; uppercase 'S' (siemens) is intentionally absent
    {
      code: 's',
      designation: [{ language: 'ru', use: DISPLAY_USE, value: 'секунда' }],
      property: [{ code: 'unitNote', valueString: 'second-note' }]
    }
  ]
};

const UCUM_VS = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/ucum-supp-case',
  version: '1.0.0',
  status: 'active',
  extension: [{
    url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement',
    valueCanonical: UCUM_SUPP_RU.url
  }],
  compose: {
    include: [{
      system: UCUM,
      concept: [
        { code: 'A' },
        { code: 'a' },
        { code: 'H' },
        { code: 'h' },
        { code: 'S' },
        { code: 's' }
      ]
    }]
  }
};

const CS_SENSITIVE = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/case-sensitive',
  version: '1.0.0',
  status: 'active',
  caseSensitive: true,
  content: 'complete',
  concept: [
    { code: 'A', display: 'Upper A' },
    { code: 'a', display: 'Lower a' }
  ]
};

const CS_SENSITIVE_SUPP = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/case-sensitive-ru',
  version: '1.0.0',
  status: 'active',
  language: 'ru',
  content: 'supplement',
  supplements: CS_SENSITIVE.url,
  concept: [
    { code: 'A', display: 'Большая А' },
    { code: 'a', display: 'Малая а' }
  ]
};

const CS_SENSITIVE_VS = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/case-sensitive',
  version: '1.0.0',
  status: 'active',
  extension: [{
    url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement',
    valueCanonical: CS_SENSITIVE_SUPP.url
  }],
  compose: {
    include: [{ system: CS_SENSITIVE.url }]
  }
};

const CS_INSENSITIVE = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/case-insensitive',
  version: '1.0.0',
  status: 'active',
  caseSensitive: false,
  content: 'complete',
  concept: [
    { code: 'Alpha', display: 'Alpha' }
  ]
};

const CS_INSENSITIVE_SUPP = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/cs/case-insensitive-ru',
  version: '1.0.0',
  status: 'active',
  language: 'ru',
  content: 'supplement',
  supplements: CS_INSENSITIVE.url,
  property: [{ code: 'note', uri: NOTE_URI, type: 'string' }],
  concept: [
    {
      code: 'alpha',
      display: 'Альфа',
      property: [{ code: 'note', valueString: 'alpha-note' }]
    }
  ]
};

const CS_INSENSITIVE_VS = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/case-insensitive',
  version: '1.0.0',
  status: 'active',
  extension: [{
    url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement',
    valueCanonical: CS_INSENSITIVE_SUPP.url
  }],
  compose: {
    include: [{ system: CS_INSENSITIVE.url }]
  }
};

function param(res, name) {
  return (res.body.parameter || []).find(p => p.name === name);
}

function expectCaseSensitiveMismatch422(res) {
  expect(res.status).toBe(422);
  expect(res.body.resourceType).toBe('OperationOutcome');
  const issue = res.body.issue[0];
  expect(issue.severity).toBe('error');
  expect(issue.code).toBe('invalid');
  expect(issue.expression).toEqual(['CodeSystem.caseSensitive']);
  expect(issue.extension).toEqual([{
    url: 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id',
    valueString: 'CODESYSTEM_CS_SUPP_CASE_SENSITIVE'
  }]);
}

describe('CodeSystem supplement lookup respects base CodeSystem case sensitivity', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json({ limit: '10mb' }));
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library-ucum-uri.yaml'),
      endpoints: [{ path: '/tx/r5', fhirVersion: '5.0', context: null }]
    }, app);
  });

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  test('UCUM $expand with displayLanguage=ru does not collide case-distinct codes (A/a, H/h, S/s)', async () => {
    const res = await request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: UCUM_VS },
          { name: 'displayLanguage', valueCode: 'ru' },
          { name: 'property', valueCode: 'unitNote' },
          { name: 'tx-resource', resource: UCUM_SUPP_RU }
        ]
      });

    expect(res.status).toBe(200);
    const byCode = new Map(res.body.expansion.contains.map(c => [c.code, c]));
    expect(byCode.get('A').display).toBe('ампер');
    expect(byCode.get('a').display).toBe('год');
    expect(byCode.get('H').display).toBe('генри');
    expect(byCode.get('h').display).toBe('час');
    expect(byCode.get('s').display).toBe('секунда');
    // 'S' (siemens) is not in the Russian supplement and must not inherit 's' (second)
    expect(byCode.get('S').display).not.toBe('секунда');

    const noteOf = (code) => {
      const p = (byCode.get(code).property || []).find(x => x.code === 'unitNote');
      return p ? p.valueString : null;
    };
    expect(noteOf('A')).toBe('ampere-note');
    expect(noteOf('a')).toBe('year-note');
    expect(noteOf('H')).toBe('henry-note');
    expect(noteOf('h')).toBe('hour-note');
    expect(noteOf('s')).toBe('second-note');
    expect(noteOf('S')).toBeNull();
  });

  test('UCUM $lookup with Accept-Language=ru does not collide case-distinct codes (A/a, H/h, S/s)', async () => {
    const lookup = async (code) => {
      const res = await request(app)
        .post('/tx/r5/CodeSystem/$lookup')
        .set('Content-Type', 'application/json')
        .set('Accept-Language', 'ru')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'system', valueUri: UCUM },
            { name: 'code', valueCode: code },
            { name: 'useSupplement', valueCanonical: UCUM_SUPP_RU.url },
            { name: 'property', valueCode: 'unitNote' },
            { name: 'tx-resource', resource: UCUM_SUPP_RU }
          ]
        });
      expect(res.status).toBe(200);
      const display = res.body.parameter.find(p => p.name === 'display')?.valueString;
      const noteProp = res.body.parameter.find(
        p => p.name === 'property' && p.part.some(x => x.name === 'code' && x.valueCode === 'unitNote')
      );
      const note = noteProp ? noteProp.part.find(x => x.name === 'value').valueString : null;
      return { display, note };
    };

    expect(await lookup('A')).toEqual({ display: 'ампер', note: 'ampere-note' });
    expect(await lookup('a')).toEqual({ display: 'год', note: 'year-note' });
    expect(await lookup('H')).toEqual({ display: 'генри', note: 'henry-note' });
    expect(await lookup('h')).toEqual({ display: 'час', note: 'hour-note' });
    expect(await lookup('s')).toEqual({ display: 'секунда', note: 'second-note' });
    const siemens = await lookup('S');
    expect(siemens.display).not.toBe('секунда');
    expect(siemens.note).toBeNull();
  });

  test('UCUM $validate-code with displayLanguage=ru distinguishes A vs a supplement displays', async () => {
    const validate = async (code, display) => {
      const res = await request(app)
        .post('/tx/r5/ValueSet/$validate-code')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'valueSet', resource: UCUM_VS },
            { name: 'coding', valueCoding: { system: UCUM, code, display } },
            { name: 'displayLanguage', valueCode: 'ru' },
            { name: 'tx-resource', resource: UCUM_SUPP_RU }
          ]
        });
      expect(res.status).toBe(200);
      return {
        result: param(res, 'result').valueBoolean,
        display: param(res, 'display')?.valueString,
        issues: param(res, 'issues')?.resource?.issue || []
      };
    };

    const goodUpper = await validate('A', 'ампер');
    expect(goodUpper.result).toBe(true);
    expect(goodUpper.display).toBe('ампер');
    expect(goodUpper.issues).toHaveLength(0);

    const goodLower = await validate('a', 'год');
    expect(goodLower.result).toBe(true);
    expect(goodLower.display).toBe('год');
    expect(goodLower.issues).toHaveLength(0);

    // UCUM displays are advisory, so a swapped display emits an informational hint and reports the code's own display
    const swappedUpper = await validate('A', 'год');
    expect(swappedUpper.display).toBe('ампер');
    expect(swappedUpper.issues.some(i => i.severity === 'information')).toBe(true);

    const swappedLower = await validate('a', 'ампер');
    expect(swappedLower.display).toBe('год');
    expect(swappedLower.issues.some(i => i.severity === 'information')).toBe(true);
  });

  test('case-sensitive FHIR CodeSystem honors case sensitivity across $lookup, $expand, and $validate-code', async () => {
    const lookup = async (code, supp = CS_SENSITIVE_SUPP) => {
      const res = await request(app)
        .post('/tx/r5/CodeSystem/$lookup')
        .set('Content-Type', 'application/json')
        .set('Accept-Language', 'ru')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'system', valueUri: CS_SENSITIVE.url },
            { name: 'code', valueCode: code },
            { name: 'useSupplement', valueCanonical: supp.url },
            { name: 'tx-resource', resource: CS_SENSITIVE },
            { name: 'tx-resource', resource: supp }
          ]
        });
      expect(res.status).toBe(200);
      return param(res, 'display').valueString;
    };

    // Supplement omitting caseSensitive
    expect(await lookup('A')).toBe('Большая А');
    expect(await lookup('a')).toBe('Малая а');

    // Supplement explicitly declaring matching caseSensitive: true
    const matchingSupp = { ...CS_SENSITIVE_SUPP, url: 'http://example.org/cs/case-sensitive-ru-explicit', caseSensitive: true };
    expect(await lookup('A', matchingSupp)).toBe('Большая А');
    expect(await lookup('a', matchingSupp)).toBe('Малая а');

    const expRes = await request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: CS_SENSITIVE_VS },
          { name: 'displayLanguage', valueCode: 'ru' },
          { name: 'tx-resource', resource: CS_SENSITIVE },
          { name: 'tx-resource', resource: CS_SENSITIVE_SUPP }
        ]
      });
    expect(expRes.status).toBe(200);
    const byCode = new Map(expRes.body.expansion.contains.map(c => [c.code, c.display]));
    expect(byCode.get('A')).toBe('Большая А');
    expect(byCode.get('a')).toBe('Малая а');

    const valGood = await request(app)
      .post('/tx/r5/ValueSet/$validate-code')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: CS_SENSITIVE_VS },
          { name: 'coding', valueCoding: { system: CS_SENSITIVE.url, code: 'A', display: 'Большая А' } },
          { name: 'displayLanguage', valueCode: 'ru' },
          { name: 'tx-resource', resource: CS_SENSITIVE },
          { name: 'tx-resource', resource: CS_SENSITIVE_SUPP }
        ]
      });
    expect(valGood.status).toBe(200);
    expect(param(valGood, 'result').valueBoolean).toBe(true);

    const valWrongCaseDisplay = await request(app)
      .post('/tx/r5/ValueSet/$validate-code')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: CS_SENSITIVE_VS },
          { name: 'coding', valueCoding: { system: CS_SENSITIVE.url, code: 'A', display: 'Малая а' } },
          { name: 'displayLanguage', valueCode: 'ru' },
          { name: 'tx-resource', resource: CS_SENSITIVE },
          { name: 'tx-resource', resource: CS_SENSITIVE_SUPP }
        ]
      });
    expect(valWrongCaseDisplay.status).toBe(200);
    expect(param(valWrongCaseDisplay, 'result').valueBoolean).toBe(false);
  });

  test('case-insensitive FHIR CodeSystem matches different-case supplement code across $lookup, $expand, and $validate-code', async () => {
    const lookup = async (supp) => {
      const res = await request(app)
        .post('/tx/r5/CodeSystem/$lookup')
        .set('Content-Type', 'application/json')
        .set('Accept-Language', 'ru')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'system', valueUri: CS_INSENSITIVE.url },
            { name: 'code', valueCode: 'Alpha' },
            { name: 'useSupplement', valueCanonical: supp.url },
            { name: 'property', valueCode: 'note' },
            { name: 'tx-resource', resource: CS_INSENSITIVE },
            { name: 'tx-resource', resource: supp }
          ]
        });
      expect(res.status).toBe(200);
      const noteProp = res.body.parameter.find(
        p => p.name === 'property' && p.part.some(x => x.name === 'code' && x.valueCode === 'note')
      );
      return {
        display: param(res, 'display').valueString,
        note: noteProp ? noteProp.part.find(x => x.name === 'value').valueString : null
      };
    };

    // Supplement omitting caseSensitive (lazy codeMapNC)
    expect(await lookup(CS_INSENSITIVE_SUPP)).toEqual({ display: 'Альфа', note: 'alpha-note' });

    // Supplement explicitly declaring matching caseSensitive: false
    const matchingSupp = { ...CS_INSENSITIVE_SUPP, url: 'http://example.org/cs/case-insensitive-ru-explicit', caseSensitive: false };
    expect(await lookup(matchingSupp)).toEqual({ display: 'Альфа', note: 'alpha-note' });

    // $expand
    const expRes = await request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: CS_INSENSITIVE_VS },
          { name: 'displayLanguage', valueCode: 'ru' },
          { name: 'property', valueCode: 'note' },
          { name: 'tx-resource', resource: CS_INSENSITIVE },
          { name: 'tx-resource', resource: CS_INSENSITIVE_SUPP }
        ]
      });
    expect(expRes.status).toBe(200);
    const entry = expRes.body.expansion.contains[0];
    expect(entry.code).toBe('Alpha');
    expect(entry.display).toBe('Альфа');
    expect(entry.property.find(p => p.code === 'note')?.valueString).toBe('alpha-note');

    // $validate-code with supplement display
    const valRes = await request(app)
      .post('/tx/r5/ValueSet/$validate-code')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: CS_INSENSITIVE_VS },
          { name: 'coding', valueCoding: { system: CS_INSENSITIVE.url, code: 'Alpha', display: 'Альфа' } },
          { name: 'displayLanguage', valueCode: 'ru' },
          { name: 'tx-resource', resource: CS_INSENSITIVE },
          { name: 'tx-resource', resource: CS_INSENSITIVE_SUPP }
        ]
      });
    expect(valRes.status).toBe(200);
    expect(param(valRes, 'result').valueBoolean).toBe(true);
  });

  describe('supplement declaring contradictory caseSensitive is rejected with 422', () => {
    const ucumBadSupp = {
      ...UCUM_SUPP_RU,
      url: 'http://example.org/cs/ucum-supp-bad-cs',
      caseSensitive: false
    };
    const ucumBadVs = {
      ...UCUM_VS,
      url: 'http://example.org/vs/ucum-supp-bad-cs',
      extension: [{
        url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement',
        valueCanonical: ucumBadSupp.url
      }]
    };
    const csSensitiveBadSupp = {
      ...CS_SENSITIVE_SUPP,
      url: 'http://example.org/cs/case-sensitive-bad-supp',
      caseSensitive: false
    };
    const csSensitiveBadVs = {
      ...CS_SENSITIVE_VS,
      url: 'http://example.org/vs/case-sensitive-bad-supp',
      extension: [{
        url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement',
        valueCanonical: csSensitiveBadSupp.url
      }]
    };
    const csInsensitiveBadSupp = {
      ...CS_INSENSITIVE_SUPP,
      url: 'http://example.org/cs/case-insensitive-bad-supp',
      caseSensitive: true
    };
    const csInsensitiveBadVs = {
      ...CS_INSENSITIVE_VS,
      url: 'http://example.org/vs/case-insensitive-bad-supp',
      extension: [{
        url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement',
        valueCanonical: csInsensitiveBadSupp.url
      }]
    };

    test('caseSensitive: false supplement on UCUM (case-sensitive) fails across $lookup, $expand, and $validate-code', async () => {
      const lookupRes = await request(app)
        .post('/tx/r5/CodeSystem/$lookup')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'system', valueUri: UCUM },
            { name: 'code', valueCode: 'A' },
            { name: 'useSupplement', valueCanonical: ucumBadSupp.url },
            { name: 'tx-resource', resource: ucumBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(lookupRes);

      const expRes = await request(app)
        .post('/tx/r5/ValueSet/$expand')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'valueSet', resource: ucumBadVs },
            { name: 'tx-resource', resource: ucumBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(expRes);

      const valVsRes = await request(app)
        .post('/tx/r5/ValueSet/$validate-code')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'valueSet', resource: ucumBadVs },
            { name: 'coding', valueCoding: { system: UCUM, code: 'A' } },
            { name: 'tx-resource', resource: ucumBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(valVsRes);

      const valCsRes = await request(app)
        .post('/tx/r5/CodeSystem/$validate-code')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'url', valueUri: UCUM },
            { name: 'code', valueCode: 'A' },
            { name: 'useSupplement', valueCanonical: ucumBadSupp.url },
            { name: 'tx-resource', resource: ucumBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(valCsRes);
    });

    test('caseSensitive: false supplement on caseSensitive: true FHIR CodeSystem fails across $lookup, $expand, and $validate-code', async () => {
      const lookupRes = await request(app)
        .post('/tx/r5/CodeSystem/$lookup')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'system', valueUri: CS_SENSITIVE.url },
            { name: 'code', valueCode: 'A' },
            { name: 'useSupplement', valueCanonical: csSensitiveBadSupp.url },
            { name: 'tx-resource', resource: CS_SENSITIVE },
            { name: 'tx-resource', resource: csSensitiveBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(lookupRes);

      const expRes = await request(app)
        .post('/tx/r5/ValueSet/$expand')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'valueSet', resource: csSensitiveBadVs },
            { name: 'tx-resource', resource: CS_SENSITIVE },
            { name: 'tx-resource', resource: csSensitiveBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(expRes);

      const valVsRes = await request(app)
        .post('/tx/r5/ValueSet/$validate-code')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'valueSet', resource: csSensitiveBadVs },
            { name: 'coding', valueCoding: { system: CS_SENSITIVE.url, code: 'A' } },
            { name: 'tx-resource', resource: CS_SENSITIVE },
            { name: 'tx-resource', resource: csSensitiveBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(valVsRes);
    });

    test('caseSensitive: true supplement on caseSensitive: false FHIR CodeSystem fails across $lookup, $expand, and $validate-code', async () => {
      const lookupRes = await request(app)
        .post('/tx/r5/CodeSystem/$lookup')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'system', valueUri: CS_INSENSITIVE.url },
            { name: 'code', valueCode: 'Alpha' },
            { name: 'useSupplement', valueCanonical: csInsensitiveBadSupp.url },
            { name: 'tx-resource', resource: CS_INSENSITIVE },
            { name: 'tx-resource', resource: csInsensitiveBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(lookupRes);

      const expRes = await request(app)
        .post('/tx/r5/ValueSet/$expand')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'valueSet', resource: csInsensitiveBadVs },
            { name: 'tx-resource', resource: CS_INSENSITIVE },
            { name: 'tx-resource', resource: csInsensitiveBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(expRes);

      const valVsRes = await request(app)
        .post('/tx/r5/ValueSet/$validate-code')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'valueSet', resource: csInsensitiveBadVs },
            { name: 'coding', valueCoding: { system: CS_INSENSITIVE.url, code: 'Alpha' } },
            { name: 'tx-resource', resource: CS_INSENSITIVE },
            { name: 'tx-resource', resource: csInsensitiveBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(valVsRes);

      const valCsRes = await request(app)
        .post('/tx/r5/CodeSystem/$validate-code')
        .set('Content-Type', 'application/json')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'url', valueUri: CS_INSENSITIVE.url },
            { name: 'code', valueCode: 'Alpha' },
            { name: 'useSupplement', valueCanonical: csInsensitiveBadSupp.url },
            { name: 'tx-resource', resource: CS_INSENSITIVE },
            { name: 'tx-resource', resource: csInsensitiveBadSupp }
          ]
        });
      expectCaseSensitiveMismatch422(valCsRes);
    });
  });
});
