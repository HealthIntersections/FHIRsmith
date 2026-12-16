const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

describe('$expand canonical status warnings when ValueSet has no url', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const expand = (ver, valueSet) =>
    request(app)
      .post(`/tx/${ver}/ValueSet/$expand`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: valueSet },
          { name: 'count', valueInteger: 10 }
        ]
      });

  const baseCompose = {
    include: [{ system: 'http://hl7.org/fhir/administrative-gender' }]
  };

  test('expands an inline experimental ValueSet with no url without 500', async () => {
    const vs = {
      resourceType: 'ValueSet',
      id: 'inline-no-url-experimental',
      status: 'active',
      experimental: true,
      compose: baseCompose
    };

    const res = await expand('r5', vs);
    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('ValueSet');
    expect(res.body.expansion).toBeDefined();
    expect(res.body.expansion.contains.length).toBeGreaterThan(0);
    const warnParams = (res.body.expansion.parameter || []).filter(p => p.name.startsWith('warning-'));
    expect(warnParams).toEqual([]);
  });

  test('expands an inline ValueSet with no url and deprecated/withdrawn/retired/draft status without 500', async () => {
    const cases = [
      { status: 'draft' },
      { status: 'retired' },
      {
        status: 'active',
        extension: [{
          url: 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status',
          valueCode: 'deprecated'
        }]
      },
      {
        status: 'active',
        extension: [{
          url: 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status',
          valueCode: 'withdrawn'
        }]
      }
    ];

    for (const extra of cases) {
      const res = await expand('r5', {
        resourceType: 'ValueSet',
        id: 'inline-no-url-status',
        ...extra,
        compose: baseCompose
      });
      expect(res.status).toBe(200);
      expect(res.body.resourceType).toBe('ValueSet');
      expect(res.body.expansion.contains.length).toBeGreaterThan(0);
    }
  });

  test('still emits warning-experimental when an experimental ValueSet has a url', async () => {
    const res = await expand('r5', {
      resourceType: 'ValueSet',
      url: 'http://example.org/ValueSet/experimental-with-url',
      version: '1.0.0',
      status: 'active',
      experimental: true,
      compose: baseCompose
    });
    expect(res.status).toBe(200);
    const warn = (res.body.expansion.parameter || []).find(p => p.name === 'warning-experimental');
    expect(warn).toEqual({
      name: 'warning-experimental',
      valueUri: 'http://example.org/ValueSet/experimental-with-url|1.0.0'
    });
  });
});
