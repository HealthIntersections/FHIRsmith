/**
 * ValueSet/$validate-code against a ValueSet whose compose.include enumerates explicit concepts
 * from a fragment CodeSystem (e.g. NCI Thesaurus EVS/Thesaurus.owl).
 *
 * When a code is listed in compose.include.concept but absent from the loaded fragment,
 * checkConceptSet must treat it symmetrically with whole-system fragment includes: return
 * result = true with an UNKNOWN_CODE_IN_FRAGMENT[_NO_VERSION] warning instead of failing
 * with not-in-vs (and cascading VALUESET_INVALID_FOR_VALIDATION). Unlisted codes and complete
 * CodeSystems must continue to fail.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const FRAG_URL = 'http://example.org/cs/nci-fragment';
const FRAG_UNVERSIONED = {
  resourceType: 'CodeSystem',
  url: FRAG_URL,
  status: 'active',
  content: 'fragment',
  caseSensitive: true,
  concept: [
    { code: 'C1000', display: 'Known Fragment Concept' }
  ]
};

const FRAG_VERSIONED_URL = 'http://example.org/cs/nci-fragment-versioned';
const FRAG_VERSIONED = {
  resourceType: 'CodeSystem',
  url: FRAG_VERSIONED_URL,
  version: '24.01',
  status: 'active',
  content: 'fragment',
  caseSensitive: true,
  concept: [
    { code: 'C1000', display: 'Known Fragment Concept' }
  ]
};

const COMPLETE_URL = 'http://example.org/cs/complete-cs';
const COMPLETE_CS = {
  resourceType: 'CodeSystem',
  url: COMPLETE_URL,
  version: '1.0',
  status: 'active',
  content: 'complete',
  caseSensitive: true,
  concept: [
    { code: 'K1', display: 'Known One' }
  ]
};

const VS_FRAG_LIST = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/frag-concept-list',
  version: '1.0',
  status: 'active',
  compose: {
    include: [{
      system: FRAG_URL,
      concept: [
        { code: 'C1000', display: 'Known Fragment Concept' },
        { code: 'C106046', display: 'MR Conditional' }
      ]
    }]
  }
};

const VS_FRAG_VERSIONED_LIST = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/frag-versioned-list',
  version: '1.0',
  status: 'active',
  compose: {
    include: [{
      system: FRAG_VERSIONED_URL,
      version: '24.01',
      concept: [
        { code: 'C106046', display: 'MR Conditional' }
      ]
    }]
  }
};

const VS_COMPLETE_BAD_LIST = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/complete-bad-list',
  version: '1.0',
  status: 'active',
  compose: {
    include: [{
      system: COMPLETE_URL,
      concept: [
        { code: 'K1' },
        { code: 'MISSING' }
      ]
    }]
  }
};

const VS_FRAG_EXCLUDE_LIST = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/frag-exclude-list',
  version: '1.0',
  status: 'active',
  compose: {
    include: [{ system: FRAG_URL }],
    exclude: [{
      system: FRAG_URL,
      concept: [{ code: 'C9999' }]
    }]
  }
};

const VS_FRAG_WHOLE = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/frag-whole',
  version: '1.0',
  status: 'active',
  compose: {
    include: [{ system: FRAG_URL }]
  }
};

const VS_FRAG_WHOLE_EXCLUDE = {
  resourceType: 'ValueSet',
  url: 'http://example.org/vs/frag-whole-exclude',
  version: '1.0',
  status: 'active',
  compose: {
    include: [{ system: FRAG_URL }],
    exclude: [{ system: FRAG_URL }]
  }
};

function param(res, name) {
  return (res.body.parameter || []).find(p => p.name === name);
}

function issuesOf(res) {
  const oo = param(res, 'issues')?.resource;
  return (oo && oo.issue) || [];
}

function messageIds(res) {
  return issuesOf(res).map(i => {
    const ext = (i.extension || []).find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id');
    return ext ? ext.valueString : null;
  }).filter(Boolean);
}

describe('ValueSet/$validate-code with enumerated concepts from a fragment CodeSystem', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json({ limit: '10mb' }));
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library.yaml'),
      endpoints: [{ path: '/tx/r4', fhirVersion: '4.0', context: null }]
    }, app);
  });

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  async function validate(vs, cs, coding, extraParams = []) {
    return request(app)
      .post('/tx/r4/ValueSet/$validate-code')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: vs },
          { name: 'coding', valueCoding: coding },
          { name: 'tx-resource', resource: cs },
          ...extraParams
        ]
      });
  }

  test('enumerated code absent from unversioned fragment CS validates true with UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION warning', async () => {
    const res = await validate(VS_FRAG_LIST, FRAG_UNVERSIONED, { system: FRAG_URL, code: 'C106046' });
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(param(res, 'system').valueUri).toBe(FRAG_URL);
    expect(param(res, 'code').valueCode).toBe('C106046');

    const issues = issuesOf(res);
    expect(issues.filter(i => i.severity === 'error')).toHaveLength(0);
    expect(messageIds(res)).toContain('UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION');
    expect(messageIds(res)).not.toContain('VALUESET_INVALID_FOR_VALIDATION');
  });

  test('enumerated code absent from versioned fragment CS validates true with UNKNOWN_CODE_IN_FRAGMENT warning', async () => {
    const res = await validate(VS_FRAG_VERSIONED_LIST, FRAG_VERSIONED, { system: FRAG_VERSIONED_URL, code: 'C106046' });
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(param(res, 'version').valueString).toBe('24.01');

    const issues = issuesOf(res);
    expect(issues.filter(i => i.severity === 'error')).toHaveLength(0);
    expect(messageIds(res)).toContain('UNKNOWN_CODE_IN_FRAGMENT');
  });

  test('enumerated code absent from fragment CS does not fail with INVALID_DISPLAY when client sends another display', async () => {
    const res = await validate(VS_FRAG_LIST, FRAG_UNVERSIONED, {
      system: FRAG_URL,
      code: 'C106046',
      display: 'Magnetic Resonance Conditional'
    });
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(issuesOf(res).filter(i => i.severity === 'error')).toHaveLength(0);
    expect(messageIds(res)).toContain('UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION');
  });

  test('enumerated code present in fragment CS validates true without fragment warning', async () => {
    const res = await validate(VS_FRAG_LIST, FRAG_UNVERSIONED, { system: FRAG_URL, code: 'C1000' });
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(param(res, 'display').valueString).toBe('Known Fragment Concept');
    expect(messageIds(res)).not.toContain('UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION');
  });

  test('unlisted code absent from fragment CS still validates false', async () => {
    const res = await validate(VS_FRAG_LIST, FRAG_UNVERSIONED, { system: FRAG_URL, code: 'UNLISTED' });
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);
    expect(issuesOf(res).some(i => i.severity === 'error')).toBe(true);
  });

  test('enumerated code absent from a complete CS still validates false', async () => {
    const res = await validate(VS_COMPLETE_BAD_LIST, COMPLETE_CS, { system: COMPLETE_URL, code: 'MISSING' });
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);
    expect(messageIds(res)).toContain('VALUESET_INVALID_FOR_VALIDATION');
  });

  test('explicitly excluded code absent from fragment CS is still excluded', async () => {
    const res = await validate(VS_FRAG_EXCLUDE_LIST, FRAG_UNVERSIONED, { system: FRAG_URL, code: 'C9999' });
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);
  });

  test('valueset-membership-only=true validates listed fragment code as true without fragment warning', async () => {
    const res = await validate(
      VS_FRAG_LIST,
      FRAG_UNVERSIONED,
      { system: FRAG_URL, code: 'C106046' },
      [{ name: 'valueset-membership-only', valueBoolean: true }]
    );
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(messageIds(res)).not.toContain('UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION');
  });

  test('valueset-membership-only=true validates whole-system fragment code symmetrically as true without fragment warning', async () => {
    const res = await validate(
      VS_FRAG_WHOLE,
      FRAG_UNVERSIONED,
      { system: FRAG_URL, code: 'C106046' },
      [{ name: 'valueset-membership-only', valueBoolean: true }]
    );
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(messageIds(res)).not.toContain('UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION');
  });

  test('explicitly excluded code absent from fragment CS is still excluded under valueset-membership-only=true', async () => {
    const res = await validate(
      VS_FRAG_EXCLUDE_LIST,
      FRAG_UNVERSIONED,
      { system: FRAG_URL, code: 'C9999' },
      [{ name: 'valueset-membership-only', valueBoolean: true }]
    );
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);
  });

  test('whole-system exclude of fragment CS excludes code absent from fragment', async () => {
    const res = await validate(VS_FRAG_WHOLE_EXCLUDE, FRAG_UNVERSIONED, { system: FRAG_URL, code: 'C9999' });
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(false);

    const resMemOnly = await validate(
      VS_FRAG_WHOLE_EXCLUDE,
      FRAG_UNVERSIONED,
      { system: FRAG_URL, code: 'C9999' },
      [{ name: 'valueset-membership-only', valueBoolean: true }]
    );
    expect(resMemOnly.status).toBe(200);
    expect(param(resMemOnly, 'result').valueBoolean).toBe(false);
  });
});
