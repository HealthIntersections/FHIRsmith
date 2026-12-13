'use strict';

// SNOMED CT on sqlite-v2 against main's provider (tx/cs/cs-snomed.js) through the real router,
// both over the SNOMED CT test edition, imported in the run from tx/data/snomed: code spellings main
// reads as a concept id (cs-snomed.js stringToIdOrZero: BigInt), a text filter of digits only,
// and an unknown concept in a `concept in` / `not-in` filter.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { importSnomedV2FromCache } = require('../../tx/importers/import-sct-v2-cache.module');
const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');

const SCT = 'http://snomed.info/sct';
const { importSnomedTestCache } = require('./sqlite-v2-sct-test-cache');
let app, tx, dir, v2, classic;

function use(f) {
  const p = tx.endpoints[0].provider;
  for (const key of [...p.codeSystemFactories.keys()]) if (key === SCT || key.startsWith(SCT + '|')) p.codeSystemFactories.delete(key);
  p.codeSystemFactories.set(SCT, f);
  p.codeSystemFactories.set(SCT + '|' + f.version(), f);
  for (const e of tx.endpoints) e.expansionCache.clearAll();
}

const issuesOf = (body) => (body.issue || []).map((i) => [i.severity, i.code, i.details && i.details.text]);

async function call(method, url, body) {
  const res = method === 'get' ? await request(app).get(url) : await request(app).post(url).send(body);
  return res;
}

async function both(fn) {
  use(v2);
  const a = await fn();
  use(classic);
  const b = await fn();
  use(v2);
  return { v2: a, main: b };
}

const param = (body, name) => {
  const p = (body.parameter || []).find((x) => x.name === name);
  return p ? (p.valueString ?? p.valueBoolean ?? p.valueCode ?? p.valueUri) : undefined;
};

beforeAll(async () => {
  app = await getTestApp();
  tx = getTxModule();
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-sct-http-'));
  // main's cache, imported in this run from the RF2 test subset; the v2 file from that cache
  const CACHE = await importSnomedTestCache(path.join(dir, 'sct.cache'));
  await importSnomedV2FromCache({ source: CACHE, dest: path.join(dir, 'sct.db'), overwrite: true, force: true, normalForms: false, log: () => {} });
  v2 = new SnomedV2Factory(tx.i18n, path.join(dir, 'sct.db'));
  await v2.load();
  classic = new SnomedServicesFactory(tx.i18n, CACHE);
  await classic.load();
  use(v2);
}, 180000);

afterAll(async () => {
  await shutdownTestApp();
  if (v2 && v2.store) v2.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

describe('SNOMED CT code spellings, as main reads them (BigInt)', () => {
  // 22298006 |Myocardial infarction|; 0x1543d96 is 22298006 in hexadecimal
  test.each(['22298006', '022298006', ' 22298006 ', '+22298006', '0x1543d96', '-22298006', '0', '22298007', 'abc'])('$lookup %j', async (code) => {
    const r = await both(async () => {
      const res = await call('get', `/tx/r5/CodeSystem/$lookup?system=${encodeURIComponent(SCT)}&code=${encodeURIComponent(code)}`);
      return { status: res.status, display: param(res.body, 'display'), issues: issuesOf(res.body) };
    });
    expect(r.v2).toEqual(r.main);
  });

  test.each(['+22298006', '0x1543d96', '-22298006'])('$validate-code %j', async (code) => {
    const r = await both(async () => {
      const res = await call('get', `/tx/r5/CodeSystem/$validate-code?url=${encodeURIComponent(SCT)}&code=${encodeURIComponent(code)}`);
      return { status: res.status, result: param(res.body, 'result'), display: param(res.body, 'display'), message: param(res.body, 'message') };
    });
    expect(r.v2).toEqual(r.main);
  });
});

describe('SNOMED CT text filter of digits only', () => {
  test.each([['0', 0], ['00', 0]])('filter=%s count=%i: both main and v2 count each concept once', async (filter, count) => {
    const r = await both(async () => {
      const res = await call('get', `/tx/r5/ValueSet/$expand?url=${encodeURIComponent(SCT + '?fhir_vs')}&filter=${filter}&count=${count}`);
      return (res.body.expansion || {}).total;
    });
    use(v2);
    const all = await call('get', `/tx/r5/ValueSet/$expand?url=${encodeURIComponent(SCT + '?fhir_vs')}&filter=${filter}&count=100000`);
    expect(r.v2).toBe((all.body.expansion.contains || []).length);
    expect(r.main).toBe(r.v2);
  });

  test.each([['0', 20], ['0', 100000], ['2', 0], ['2229', 20], ['22298006', 0]])('filter=%s count=%i', async (filter, count) => {
    const r = await both(async () => {
      const res = await call('get', `/tx/r5/ValueSet/$expand?url=${encodeURIComponent(SCT + '?fhir_vs')}&filter=${filter}&count=${count}`);
      const e = res.body.expansion || {};
      return { status: res.status, total: e.total, codes: (e.contains || []).map((c) => c.code), issues: issuesOf(res.body) };
    });
    expect(r.v2).toEqual(r.main);
  });
});

describe('SNOMED CT description id as a code: an unknown code, as main', () => {
  // 183388015 is a description of 118696008 |Procedure on mediastinum| in the test cache
  const DESCRIPTION = '183388015';
  const vsBody = { resourceType: 'Parameters', parameter: [
    { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: SCT }] } } },
    { name: 'coding', valueCoding: { system: SCT, code: DESCRIPTION } }] };
  test.each([
    ['$lookup', 'get', `/tx/r5/CodeSystem/$lookup?system=${encodeURIComponent(SCT)}&code=${DESCRIPTION}`, null],
    ['CodeSystem/$validate-code', 'get', `/tx/r5/CodeSystem/$validate-code?url=${encodeURIComponent(SCT)}&code=${DESCRIPTION}`, null],
    ['ValueSet/$validate-code', 'post', '/tx/r5/ValueSet/$validate-code', vsBody],
  ])('%s', async (name, method, url, body) => { // every row has a body (null for a GET): jest passes done as a 4th argument otherwise
    const r = await both(async () => {
      const res = await call(method, url, body);
      return { status: res.status, result: param(res.body, 'result'), message: param(res.body, 'message'), issues: issuesOf(res.body),
        oo: (res.body.parameter || []).filter((p) => p.resource && p.resource.resourceType === 'OperationOutcome').flatMap((p) => issuesOf(p.resource)) };
    });
    expect(r.v2).toEqual(r.main);
    expect(JSON.stringify(r.v2)).not.toContain('description id');
  });
});

describe('SNOMED CT concept in / not-in with an unknown concept', () => {
  // in: expand.js reports an unknown concept and skips the include (filterConceptCodes, since
  // main 4e99d163); not-in: cs-snomed.js doesn't have it (SNOMED_CONCEPT_FILTER_OPS), a 422
  test.each([['in', '22298006,99999999999'], ['in', '22298006, 22298007'], ['not-in', '22298006,99999999999'], ['not-in', '22298006']])('concept %s %s', async (op, value) => {
    const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: SCT, filter: [{ property: 'concept', op, value }] }] } };
    const r = await both(async () => {
      const res = await call('post', '/tx/r5/ValueSet/$expand', { resourceType: 'Parameters', parameter: [{ name: 'valueSet', resource: vs }, { name: 'count', valueInteger: 5 }] });
      const e = res.body.expansion || {};
      const oo = (res.body.contained || []).filter((c) => c.resourceType === 'OperationOutcome').flatMap((c) => issuesOf(c));
      return { status: res.status, total: e.total, codes: (e.contains || []).map((c) => c.code), issues: issuesOf(res.body), oo };
    });
    expect(r.v2).toEqual(r.main);
  });
});

describe('SNOMED CT a reference set whose members are descriptions (1000601000003105, the Dutch language reference set)', () => {
  // ECL ^ R: refused by both, the same 400; concept in R: refused by both, the same 422
  const expand = async (filter) => {
    const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: SCT, filter: [filter] }] } };
    const res = await call('post', '/tx/r5/ValueSet/$expand', { resourceType: 'Parameters', parameter: [{ name: 'valueSet', resource: vs }, { name: 'count', valueInteger: 20 }] });
    return { status: res.status, codes: ((res.body.expansion || {}).contains || []).map((c) => c.code), issues: issuesOf(res.body) };
  };
  const WHY = 'The members of reference set 1000601000003105 are descriptions, not concepts, so';
  test('^ 1000601000003105: refused, as main', async () => {
    const r = await both(() => expand({ property: 'constraint', op: '=', value: '^ 1000601000003105' }));
    expect(r.v2).toEqual(r.main);
    expect(r.v2.status).toBe(400);
    expect(r.v2.issues[0][2]).toContain(`${WHY} ^ cannot be evaluated for it`);
  });
  test('concept in 1000601000003105: refused by both, 422 SNOMED_REFSET_NOT_CONCEPTS', async () => {
    const r = await both(() => expand({ property: 'concept', op: 'in', value: '1000601000003105' }));
    expect(r.v2).toEqual(r.main);
    expect(r.v2.status).toBe(422);
    expect(r.v2.codes).toEqual([]);
    expect(r.v2.issues.map((i) => i.slice(0, 2))).toEqual([['error', 'invalid']]);
    expect(r.v2.issues[0][2]).toContain('The members of reference set 1000601000003105 aren\'t concepts');
  });
});

describe('SNOMED CT filter properties and operators: accepted and refused as main', () => {
  // 235856003 |Disease of liver| (41 children in the test cache), 64572001 |Disease|, 10200004 |Liver structure|
  const props = ['concept', 'code', 'inactive', 'moduleId', 'constraint', 'expressions', 'display', 'parent', 'child', '116680003', '363698007', 'mapped:30051010000102', 'nonsense'];
  const ops = ['=', 'in', 'not-in', 'is-a', 'descendent-of', 'child-of', 'generalizes', 'descendent-leaf', 'is-not-a', 'regex', 'exists'];
  const valueFor = (prop, op) => {
    if (op === 'exists') return 'true';
    if (prop === 'inactive' || prop === 'expressions') return 'false';
    if (prop === 'constraint') return '<< 235856003';
    if (prop === 'display') return op === 'regex' ? 'Disease of.*' : 'Disease of liver';
    if (prop === 'moduleId') return '900000000000207008';
    if (prop === '363698007') return op === 'in' || op === 'not-in' ? '10200004,1340143004' : '10200004';
    if (op === 'regex') return '2358.*';
    if (op === 'in' || op === 'not-in') return '235856003,64572001';
    return '235856003';
  };
  // known differences, listed in the PR (not compared here): the order of `concept in` (main: the
  // list's order; v2: by id) and `generalizes` (main: its ancestor walk; v2: by id); `expressions`
  // as the only filter (main: no codes; v2: every concept); `116680003 = X` (main: one concept; v2:
  // none); an unknown concept in is-not-a (main: 500; v2: 400)
  const KNOWN = new Set(['concept in', 'code in', 'concept generalizes', 'code generalizes', 'expressions =', '116680003 =']);
  const cases = [...props.flatMap((p) => ops.map((o) => [p, o, valueFor(p, o)])), ['expressions', '=', 'true'], ['inactive', '=', 'true'],
    ['concept', '=', '22298006']].filter(([p, o]) => !KNOWN.has(p + ' ' + o));
  test.each(cases)('%s %s %s', async (property, op, value) => {
    const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: SCT, filter: [{ property, op, value }] }] } };
    const r = await both(async () => {
      const res = await call('post', '/tx/r5/ValueSet/$expand', { resourceType: 'Parameters', parameter: [{ name: 'valueSet', resource: vs }, { name: 'count', valueInteger: 10 }] });
      const e = res.body.expansion || {};
      return { status: res.status, total: e.total, codes: (e.contains || []).map((c) => c.code), issues: issuesOf(res.body) };
    });
    expect(r.v2).toEqual(r.main);
  });
});

describe('SNOMED CT closedness of unions and excludes, as main', () => {
  // main decides one include and exclude at a time (expand.js includeCodes / excludeCodes): an
  // include of the whole system, or an include or exclude whose filters are not closed
  // (cs-snomed.js filtersNotClosed: none of them `expressions = false`), makes the expansion
  // unclosed; one include with `expressions = false` does not close a union
  // 235856003 |Disease of liver|, 10200004 |Liver structure|, 192008 |Congenital syphilitic hepatomegaly| (a disease of liver)
  const E = { property: 'expressions', op: '=', value: 'false' };
  const isa = (code, closed) => ({ system: SCT, filter: [{ property: 'concept', op: 'is-a', value: code }, ...(closed ? [E] : [])] });
  const cases = [
    ['is-a+E', [isa('235856003', true)], [], false],
    ['is-a', [isa('235856003', false)], [], true],
    ['is-a+E, is-a+E', [isa('235856003', true), isa('10200004', true)], [], false],
    ['is-a+E, is-a', [isa('235856003', true), isa('10200004', false)], [], true],
    ['is-a, is-a+E', [isa('235856003', false), isa('10200004', true)], [], true],
    ['is-a+E, whole system', [isa('235856003', true), { system: SCT }], [], true],
    ['is-a+E exclude is-a', [isa('235856003', true)], [isa('192008', false)], true],
    ['is-a+E exclude is-a+E', [isa('235856003', true)], [isa('192008', true)], false],
    ['is-a+E, is-a+E exclude is-a', [isa('235856003', true), isa('10200004', true)], [isa('192008', false)], true],
  ];
  test.each(cases)('%s', async (name, include, exclude, unclosed) => {
    const compose = exclude.length ? { include, exclude } : { include };
    const vs = { resourceType: 'ValueSet', status: 'active', compose };
    const r = await both(async () => {
      const res = await call('post', '/tx/r5/ValueSet/$expand', { resourceType: 'Parameters', parameter: [{ name: 'valueSet', resource: vs }, { name: 'count', valueInteger: 10 }] });
      const ext = (res.body.expansion || {}).extension || [];
      return { status: res.status, unclosed: ext.some((e) => e.url.endsWith('valueset-unclosed') && e.valueBoolean),
        reasons: ext.filter((e) => e.url.endsWith('valueset-unclosed-reason')).map((e) => e.valueString) };
    });
    expect(r.v2).toEqual(r.main);
    expect(r.v2.status).toBe(200);
    expect(r.v2.unclosed).toBe(unclosed);
  });
});

describe('SNOMED CT a compose with many ECL filters only main\'s ECL evaluates (sct-main-ecl.js), as main', () => {
  // each include's ECL is one the engine hands to main's evaluator: the compose is compiled again
  // after each is evaluated, so 20 distinct ones need 20 passes (a limit of 16 threw NeedsMainEcl)
  test('20 includes, each a different fallback ECL: the same expansion as main', async () => {
    const texts = Array.from({ length: 20 }, (_, k) => `< 404684003 : { [1..${k + 1}] 363698007 = << 123037004 }`);
    const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: texts.map((t) => ({ system: SCT, filter: [{ property: 'constraint', op: '=', value: t }] })) } };
    const r = await both(async () => {
      const res = await call('post', '/tx/r5/ValueSet/$expand', { resourceType: 'Parameters', parameter: [{ name: 'valueSet', resource: vs }, { name: 'count', valueInteger: 1000 }] });
      const e = res.body.expansion || {};
      return { status: res.status, total: e.total, codes: (e.contains || []).map((c) => c.code).sort(), issues: issuesOf(res.body) };
    });
    expect(r.v2).toEqual(r.main);
    expect(r.v2.status).toBe(200);
    expect(r.v2.codes.length).toBeGreaterThan(0);
    // main's evaluator answered each (none was the engine's own)
    for (const t of texts) expect([t, v2.store._mainEcl.has(t)]).toEqual([t, true]);
  });
});

describe('SNOMED CT row order of ancestor and is-a filters, as main', () => {
  // main lists ancestors level by level from the concept's parents (cs-snomed.js filterGeneralizes;
  // ECL >> adds the concept last), and walks an include's first filter, the others narrowing it
  // 129249002 |Needle biopsy|, 86273004 |Biopsy|, 192008 (several levels of ancestors)
  const f = (property, op, value) => ({ property, op, value });
  const cases = [
    ['generalizes', [f('concept', 'generalizes', '129249002')]],
    ['generalizes, deep', [f('concept', 'generalizes', '192008')]],
    ['ECL >', [f('constraint', '=', '> 192008')]],
    ['ECL >>', [f('constraint', '=', '>> 192008')]],
    ['generalizes + expressions = false', [f('concept', 'generalizes', '192008'), f('expressions', '=', 'false')]],
    ['is-a + expressions = false', [f('concept', 'is-a', '86273004'), f('expressions', '=', 'false')]],
    ['is-a + expressions = true', [f('concept', 'is-a', '86273004'), f('expressions', '=', 'true')]],
    ['is-a + inactive = false', [f('concept', 'is-a', '86273004'), f('inactive', '=', 'false')]],
  ];
  test.each(cases)('%s', async (name, filter) => {
    const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: SCT, filter }] } };
    const r = await both(async () => {
      const res = await call('post', '/tx/r5/ValueSet/$expand', { resourceType: 'Parameters', parameter: [{ name: 'valueSet', resource: vs }, { name: 'count', valueInteger: 50 }] });
      return { status: res.status, codes: ((res.body.expansion || {}).contains || []).map((c) => c.code) };
    });
    expect(r.v2).toEqual(r.main);
    expect(r.v2.status).toBe(200);
    expect(r.v2.codes.length).toBeGreaterThan(1);
  });
});

describe('SNOMED CT expressions in $validate-code and $lookup, as main (<<< kept, triage B8)', () => {
  // 64572001 |Disease|; 128241005 |Inflammatory disease of liver|, 363698007 |Finding site|, 181268008 |Entire liver|.
  // A single concept written <<< X has the code <<<X and is the concept X otherwise (display, status);
  // a refined expression is displayed as rendered. Neither has a classificationCode (it was a 500).
  const codes = ['<<<64572001', '<<< 64572001 |Disease|', '<<<128241005:{363698007=181268008}', '128241005:{363698007=181268008}', '===64572001'];
  const P = (...parameter) => ({ resourceType: 'Parameters', parameter });

  test.each(codes)('$validate-code %j', async (code) => {
    const r = await both(async () => {
      const res = await call('post', '/tx/r5/CodeSystem/$validate-code', P({ name: 'url', valueUri: SCT }, { name: 'code', valueCode: code }));
      return { status: res.status, body: res.body };
    });
    expect(r.v2.status).toBe(200);
    expect(r.v2).toEqual(r.main);
  });

  test.each([['<<<64572001', 'Disease'], ['<<<64572001', 'Not the display']])('$validate-code %j with display %j', async (code, display) => {
    const r = await both(async () => {
      const res = await call('post', '/tx/r5/CodeSystem/$validate-code', P({ name: 'url', valueUri: SCT }, { name: 'code', valueCode: code }, { name: 'display', valueString: display }));
      return { status: res.status, body: res.body };
    });
    expect(r.v2.status).toBe(200);
    expect(r.v2).toEqual(r.main);
  });

  test.each(codes)('$lookup %j', async (code) => {
    const r = await both(async () => {
      const res = await call('post', '/tx/r5/CodeSystem/$lookup', P({ name: 'system', valueUri: SCT }, { name: 'code', valueCode: code },
        { name: 'property', valueCode: 'inactive' }, { name: 'property', valueCode: 'parent' }, { name: 'property', valueCode: 'designation' }));
      return { status: res.status, body: res.body };
    });
    expect(r.v2.status).toBe(200);
    expect(r.v2).toEqual(r.main);
  });
});

describe('SNOMED CT implicit association ConceptMap scope parity (V2-NEW-1)', () => {
  const { conceptMapFromR5 } = require('../../tx/xversion/xv-conceptmap');
  const CM_URL = `${SCT}?fhir_cm=900000000000526001`;
  const P = (...parameter) => ({ resourceType: 'Parameters', parameter });

  test('implicit association ConceptMap declares source/target scope across R3, R4, and R5', async () => {
    const cm = await v2.findImplicitConceptMap(CM_URL);
    expect(cm).toBeTruthy();
    expect(cm.sourceScope).toBe(`${SCT}?fhir_vs`);
    expect(cm.targetScope).toBe(`${SCT}?fhir_vs`);
    expect(conceptMapFromR5(cm.jsonObj, 'R5')).toMatchObject({
      sourceScopeUri: `${SCT}?fhir_vs`,
      targetScopeUri: `${SCT}?fhir_vs`,
    });
    for (const ver of ['R4', 'R3']) {
      const out = conceptMapFromR5(cm.jsonObj, ver);
      expect(out.sourceUri).toBe(`${SCT}?fhir_vs`);
      expect(out.targetUri).toBe(`${SCT}?fhir_vs`);
      expect(out.sourceScopeUri).toBeUndefined();
      expect(out.targetScopeUri).toBeUndefined();
    }
  });

  test.each([
    ['unknown code fails sourceScope check', '999999999999', false],
    ['known code without association returns no translations', '64572001', false],
    ['known inactive code with active REPLACED BY translates', '1000381000003107', true],
  ])('$translate %s (%s)', async (_label, code, expectedResult) => {
    const r = await both(async () => {
      const res = await call('post', '/tx/r5/ConceptMap/$translate', P(
        { name: 'url', valueUri: CM_URL },
        { name: 'system', valueUri: SCT },
        { name: 'code', valueCode: code },
      ));
      return { status: res.status, body: res.body };
    });
    expect(r.v2.status).toBe(200);
    expect(r.v2).toEqual(r.main);
    expect(param(r.v2.body, 'result')).toBe(expectedResult);
    if (code === '999999999999') {
      expect(param(r.v2.body, 'message')).toContain(`'${SCT}#${code}' in scope`);
      expect(param(r.v2.body, 'used-system')).toBeUndefined();
    }
  });
});
