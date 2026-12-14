/**
 * An exclude that names a version of a code system, in a value set that includes more than one
 * version: $validate-code agrees with $expand about which version's code is excluded (issue 517:
 * validation applied the exclude to every version, so a code the expansion listed wasn't in the
 * value set).
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const SYSTEM = 'http://example.org/fhir/CodeSystem/exclude-version';
const VERSIONS = ['1.0.0', '0.9.0'];

const resources = VERSIONS.map(version => ({
  name: 'tx-resource',
  resource: {
    resourceType: 'CodeSystem', url: SYSTEM, version, status: 'active', content: 'complete',
    concept: [{ code: 'a', display: 'A' }, { code: 'b', display: 'B' }]
  }
}));

function valueSet(includeVersions, exclude) {
  return {
    resourceType: 'ValueSet', status: 'active',
    compose: { include: includeVersions.map(version => ({ system: SYSTEM, version })), exclude: [exclude] }
  };
}

describe('exclude of one version of a code system', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  async function post(op, parameter) {
    const res = await request(app).post('/tx/r5/ValueSet/$' + op).set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [...parameter, ...resources] });
    expect(res.status).toBe(200);
    return res.body;
  }

  // what the expansion lists, as code@version, and what validation says of each code in each version
  async function both(vs, extra = []) {
    const exp = await post('expand', [{ name: 'valueSet', resource: vs }, ...extra]);
    const expanded = (exp.expansion.contains || []).map(c => c.code + '@' + c.version).sort();
    const valid = [];
    for (const version of VERSIONS) {
      for (const code of ['a', 'b']) {
        const r = await post('validate-code', [{ name: 'valueSet', resource: vs }, ...extra,
          { name: 'coding', valueCoding: { system: SYSTEM, version, code } }]);
        if (r.parameter.find(p => p.name === 'result').valueBoolean) {
          valid.push(code + '@' + version);
        }
      }
    }
    return { expanded, valid: valid.sort() };
  }

  test('both versions included, a code of one excluded: only that version\'s code is out', async () => {
    const r = await both(valueSet(VERSIONS, { system: SYSTEM, version: '0.9.0', concept: [{ code: 'a' }] }));
    expect(r.expanded).toEqual(['a@1.0.0', 'b@0.9.0', 'b@1.0.0']);
    expect(r.valid).toEqual(r.expanded);
  });

  test('the same, excluded by a filter', async () => {
    const r = await both(valueSet(VERSIONS, { system: SYSTEM, version: '0.9.0', filter: [{ property: 'concept', op: '=', value: 'a' }] }));
    expect(r.expanded).toEqual(['a@1.0.0', 'b@0.9.0', 'b@1.0.0']);
    expect(r.valid).toEqual(r.expanded);
  });

  test('the same, with versionsMatch = true: the exclude applies to every version', async () => {
    const r = await both(valueSet(VERSIONS, { system: SYSTEM, version: '0.9.0', concept: [{ code: 'a' }] }),
      [{ name: 'versionsMatch', valueBoolean: true }]);
    expect(r.valid).toEqual(['b@0.9.0', 'b@1.0.0']);
    expect(r.expanded.filter(c => c.startsWith('a@'))).toEqual([]);
  });

  test('an exclude with no version applies to every version', async () => {
    const r = await both(valueSet(VERSIONS, { system: SYSTEM, concept: [{ code: 'a' }] }));
    expect(r.valid).toEqual(['b@0.9.0', 'b@1.0.0']);
  });

  test('one version included, another excluded (no overlap): the exclude applies to the included version', async () => {
    const r = await both(valueSet(['1.0.0'], { system: SYSTEM, version: '0.9.0', concept: [{ code: 'a' }] }));
    expect(r.expanded).toEqual(['b@1.0.0']);
    expect(r.valid).toEqual(['b@1.0.0']);
  });
});
