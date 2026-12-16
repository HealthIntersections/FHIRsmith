// A retired value set or code system is reported in an expansion (warning-retired) by the same
// check as a withdrawn one (warning-withdrawn)

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const STANDARDS_STATUS = 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status';

describe('$expand: warning-retired is given where warning-withdrawn is', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 240000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const expand = async (valueSet) => {
    const res = await request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({ resourceType: 'Parameters', parameter: [{ name: 'valueSet', resource: valueSet }, { name: 'count', valueInteger: 5 }] });
    expect(res.status).toBe(200);
    return (res.body.expansion.parameter || []).filter(p => p.name.startsWith('warning-'));
  };

  const valueSet = (id, extra) => ({
    resourceType: 'ValueSet',
    url: `http://example.org/ValueSet/${id}`,
    version: '1.0.0',
    compose: { include: [{ system: 'http://hl7.org/fhir/administrative-gender' }] },
    ...extra
  });

  test('a withdrawn value set says so about itself', async () => {
    const warnings = await expand(valueSet('withdrawn', { status: 'retired', extension: [{ url: STANDARDS_STATUS, valueCode: 'withdrawn' }] }));
    expect(warnings).toEqual([{ name: 'warning-withdrawn', valueUri: 'http://example.org/ValueSet/withdrawn|1.0.0' }]);
  });

  test('a retired value set says so about itself, as a withdrawn one does', async () => {
    const warnings = await expand(valueSet('retired', { status: 'retired' }));
    expect(warnings).toEqual([{ name: 'warning-retired', valueUri: 'http://example.org/ValueSet/retired|1.0.0' }]);
  });

  test('an active value set says nothing', async () => {
    expect(await expand(valueSet('active', { status: 'active' }))).toEqual([]);
  });

  test('a retired value set with no url is expanded, with no warning (there is nothing to name)', async () => {
    const vs = valueSet('no-url', { status: 'retired' });
    delete vs.url;
    expect(await expand(vs)).toEqual([]);
  });
});
