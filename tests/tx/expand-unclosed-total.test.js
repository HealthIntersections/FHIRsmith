/**
 * An expansion that includes a code system with a grammar (urn:ietf:bcp:47) has infinite
 * members, so it reports no total, even when the value set has other includes (#488)
 */

const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { IETFLanguageCodeFactory } = require('../../tx/cs/cs-lang');

const UNCLOSED = 'http://hl7.org/fhir/StructureDefinition/valueset-unclosed';
const UNCLOSED_REASON = 'http://hl7.org/fhir/StructureDefinition/valueset-unclosed-reason';

function expandRequest(includes, count) {
  const parameter = [
    { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: includes } } },
    { name: 'tx-resource', resource: {
      resourceType: 'CodeSystem', url: 'urn:frag1', version: '1', status: 'active', content: 'fragment', caseSensitive: true,
      concept: [{ code: 'a', display: 'Apple' }, { code: 'd', display: 'Date' }] } },
    // the test library has no THO: a stand in for the value set that bcp:47 is enumerated from
    { name: 'tx-resource', resource: {
      resourceType: 'ValueSet', url: 'http://terminology.hl7.org/ValueSet/Languages', version: '1', status: 'active',
      compose: { include: [{ system: 'urn:ietf:bcp:47', concept: [{ code: 'aa' }, { code: 'ab' }, { code: 'de' }, { code: 'en' }] }] } } }
  ];
  if (count !== undefined) {
    parameter.push({ name: 'count', valueInteger: count });
  }
  return { resourceType: 'Parameters', parameter };
}

const FRAG = { system: 'urn:frag1', concept: [{ code: 'a' }] };
const LANG = { system: 'urn:ietf:bcp:47' };

describe('$expand: unclosed expansions report no total (#488)', () => {
  let app;
  let factories;
  let hadLang;
  let previousLang;

  beforeAll(async () => {
    app = await getTestApp();
    factories = getTxModule().endpoints[0].provider.codeSystemFactories;
    hadLang = factories.has('urn:ietf:bcp:47');
    previousLang = factories.get('urn:ietf:bcp:47');
    factories.set('urn:ietf:bcp:47', new IETFLanguageCodeFactory(getTxModule().i18n));
  }, 60000);

  afterAll(async () => {
    if (hadLang) {
      factories.set('urn:ietf:bcp:47', previousLang);
    } else {
      factories.delete('urn:ietf:bcp:47');
    }
    await shutdownTestApp();
  });

  async function expand(includes, count) {
    const res = await request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send(expandRequest(includes, count));
    if (res.status !== 200) {
      throw new Error('expand failed: ' + JSON.stringify(res.body));
    }
    return res.body.expansion;
  }

  function expectUnclosedNoTotal(exp) {
    const ext = exp.extension || [];
    expect(ext.find(e => e.url === UNCLOSED)?.valueBoolean).toBe(true);
    expect(ext.find(e => e.url === UNCLOSED_REASON)?.valueString).toMatch(/urn:ietf:bcp:47.*infinite members/);
    expect(exp.total).toBeUndefined();
  }

  test.each([
    ['bcp:47 alone', [LANG], undefined],
    ['another include first', [FRAG, LANG], undefined],
    ['another include first, count 3', [FRAG, LANG], 3],
    ['another include first, count 0', [FRAG, LANG], 0],
    ['another include second', [LANG, FRAG], undefined]
  ])('%s', async (name, includes, count) => {
    const exp = await expand(includes, count);
    expectUnclosedNoTotal(exp);
    if (count === 3) {
      expect((exp.contains || []).length).toBe(3);
    }
  });
});
