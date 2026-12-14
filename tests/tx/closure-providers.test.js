/**
 * $closure gives the same table with a provider's own ancestorsOf as without it, for the
 * built-in providers that implement it (see tests/cs/ancestors-of.test.js for the provider
 * level check against subsumesTest).
 *
 * Each case runs the same sequence of adds twice against a new table: once with the provider
 * as it is, and once with its ancestorsOf answering null, so that every pair goes through
 * subsumesTest as before the hook. Every response, and the table as a resync from 0 reads it,
 * must be the same, and with the hook no pair of codes the provider has sets for may need a
 * subsumesTest.
 *
 * The codes are a mix of related and unrelated ones read from the provider's own data: SNOMED CT
 * concepts (inactive ones included) and their descendants, from the test edition in the
 * repository (tx/data/snomed, imported as a sqlite-v2 file), a CodeSystem resource with several
 * parents per code and a cycle, and ICD-11 when FHIRSMITH_TEST_ICD11_DB names a release.
 */

const fs = require('fs');
const path = require('path');
const { SqliteDatabase } = require('../../library/sql/node-sqlite');
const ClosureWorker = require('../../tx/workers/closure');
const { ClosureStore } = require('../../tx/closure/closure-store');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { FhirCodeSystemFactory } = require('../../tx/cs/cs-cs');
const { CodeSystem } = require('../../tx/library/codesystem');
const { ICD11ServicesFactory } = require('../../tx/cs/cs-icd11');
const { CPTServicesFactory } = require('../../tx/cs/cs-cpt');
const { OMOPServicesFactory } = require('../../tx/cs/cs-omop');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

/** a seeded random number generator (mulberry32), so a failure can be reproduced */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(random, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function dbAll(file, sql, params = []) {
  const db = new SqliteDatabase(file, { readOnly: true });
  try {
    return db.all(sql, params);
  } finally {
    db.close();
  }
}

function entriesOf(cm) {
  const out = [];
  for (const g of cm.group || []) {
    for (const e of g.element || []) {
      for (const t of e.target || []) {
        out.push(`${g.source}|${e.code} > ${g.target}|${t.code} : ${t.relationship}${t.equivalence ? '/' + t.equivalence : ''}`);
      }
    }
  }
  return out;
}

/**
 * The codes in batches: a first large one, then smaller ones (fractions of the list), each
 * after the first with one code that is already in the table.
 */
function batches(random, codes, fractions) {
  const order = shuffle(random, codes);
  const adds = [];
  let at = 0;
  for (const f of fractions) {
    const size = Math.max(1, Math.round(order.length * f));
    const batch = order.slice(at, Math.min(order.length, at + size));
    if (batch.length === 0) {
      break;
    }
    at += batch.length;
    if (adds.length > 0) {
      batch.push(order[Math.floor(random() * (at - batch.length))]);
    }
    adds.push(batch);
  }
  if (at < order.length) {
    adds.push(order.slice(at));
  }
  return adds;
}

const SIZES = [0.4, 0.2, 0.002, 0.15, 0.1];

let i18n;
let languages;
let opContext;
beforeAll(async () => {
  languages = await TestUtilities.loadLanguageDefinitions();
  i18n = await TestUtilities.loadTranslations(languages);
  opContext = new OperationContext('en', i18n);
});

/**
 * Run the adds against a new table, with the provider's ancestorsOf or (hook false) without.
 * @returns {Object} every response's entries, the resync, and the provider calls made
 */
async function run(provider, adds, hook) {
  const calls = { subsumesTest: 0, ancestorsOf: 0, sets: 0 };
  // counted on the provider's class, so that a provider which checks it has its class's own
  // subsumesTest (cs-cs does, for subclasses) still sees it
  const proto = Object.getPrototypeOf(provider);
  const own = { subsumesTest: proto.subsumesTest, ancestorsOf: proto.ancestorsOf };
  proto.subsumesTest = async function (a, b) {
    calls.subsumesTest++;
    return own.subsumesTest.call(this, a, b);
  };
  proto.ancestorsOf = async function (code) {
    calls.ancestorsOf++;
    const set = hook ? await own.ancestorsOf.call(this, code) : null;
    if (set) {
      calls.sets++;
    }
    return set;
  };
  const system = provider.system();
  const store = new ClosureStore({ database: ':memory:' });
  store.open();
  try {
    store.createTable('t', []);
    const responses = [];
    for (const codes of adds) {
      const ctx = new OperationContext('en', i18n);
      const worker = new ClosureWorker(ctx, { info() {}, debug() {}, warn() {}, error() {} }, null, languages, i18n, store, {});
      worker.setupAdditionalResources = () => {};
      worker.seeSourceProvider = () => {};
      worker.findCodeSystem = async () => provider;
      const params = codes.map(code => ({ name: 'concept', valueCoding: { system, code } }));
      const cm = await worker.add(store.getTable('t'), 't', params, '5.0');
      responses.push({ version: cm.version, entries: entriesOf(cm) });
    }
    const table = store.getTable('t');
    const resync = store.entriesSince(table.id, 0)
      .map(e => `${e.source_system}|${e.source_code} > ${e.target_system}|${e.target_code} : ${e.relationship}`).sort();
    return { responses, resync, calls };
  } finally {
    store.close();
    proto.subsumesTest = own.subsumesTest;
    proto.ancestorsOf = own.ancestorsOf;
  }
}

/** the same table both ways; returns the number of entries */
async function sameBothWays(provider, adds) {
  const pairwise = await run(provider, adds, false);
  const hooked = await run(provider, adds, true);
  expect(hooked.responses).toEqual(pairwise.responses);
  expect(hooked.resync).toEqual(pairwise.resync);
  expect(pairwise.calls.subsumesTest).toBeGreaterThan(0);
  expect(hooked.calls.sets).toBeGreaterThan(0);
  // every code here has a set, so no pair is left to subsumesTest
  expect(hooked.calls.subsumesTest).toBe(0);
  if (process.env.FHIRSMITH_TEST_VERBOSE) {
    // eslint-disable-next-line no-console
    console.log(`${provider.system()}: ${adds.flat().length} codes in ${adds.length} adds, ${pairwise.resync.length} entries; `
      + `subsumesTest ${pairwise.calls.subsumesTest} -> ${hooked.calls.subsumesTest}, ancestorsOf sets ${hooked.calls.sets}`);
  }
  return pairwise.resync.length;
}

// -- SNOMED CT: concepts, inactive ones included, and their descendants ----------------------

describe('$closure with SNOMED CT ancestorsOf (sqlite-v2 test edition)', () => {
  let dir;
  let factory;
  beforeAll(async () => {
    dir = tmpDir('sct-closure-');
    factory = new SnomedV2Factory(i18n, await importSnomedTestEdition(dir));
    await factory.load();
  }, 300000);
  afterAll(() => {
    if (factory) factory.store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  test('the same table with and without the hook, inactive concepts included', async () => {
    const provider = await factory.build(opContext, []);
    const svc = provider._native();
    const random = rng(23);
    const all = factory.store.db.prepare('SELECT id, code FROM concept ORDER BY id').all();
    const codes = new Set();
    // inactive concepts: no active is-a, so related to nothing, whatever inactive rows they have
    const inactive = all.filter(r => !svc.isActive(r.id)).map(r => r.code);
    for (const id of shuffle(random, inactive).slice(0, 30)) {
      codes.add(id);
    }
    let tries = 0;
    while (codes.size < 330 && tries++ < 100000) {
      const c = all[Math.floor(random() * all.length)];
      if (!svc.isActive(c.id)) {
        continue;
      }
      codes.add(c.code);
      const desc = svc.descendants(c.id).toArray().filter(d => d !== c.id);
      if (desc.length > 0) {
        for (let i = 0; i < 2; i++) {
          codes.add(svc.getConceptId(desc[Math.floor(random() * desc.length)]));
        }
      }
    }
    expect(inactive.length).toBeGreaterThan(0);
    const adds = batches(random, [...codes], SIZES);
    expect(await sameBothWays(provider, adds)).toBeGreaterThan(20);
  }, 300000);
});

// -- CodeSystem resources: several parents per code, a cycle, case sensitive or not ----------

describe('$closure with CodeSystem resource ancestorsOf', () => {
  function codeSystem(random, caseSensitive) {
    const concept = [];
    for (let i = 0; i < 200; i++) {
      const property = [];
      if (i >= 3) {
        const n = 1 + Math.floor(random() * 3);
        for (let j = 0; j < n; j++) {
          property.push({ code: 'parent', valueCode: 'C' + Math.floor(random() * i) });
        }
      }
      concept.push({ code: 'C' + i, display: 'Concept ' + i, property });
    }
    concept[1].property.push({ code: 'parent', valueCode: 'C2' });
    concept[2].property.push({ code: 'parent', valueCode: 'C1' });
    return new CodeSystem({
      resourceType: 'CodeSystem', url: 'http://example.org/cs/closure-providers-' + caseSensitive, version: '1', status: 'active',
      content: 'complete', caseSensitive, hierarchyMeaning: 'is-a',
      property: [{ code: 'parent', type: 'code' }], concept
    });
  }

  test.each([true, false])('the same table with and without the hook (caseSensitive %s)', async (caseSensitive) => {
    const random = rng(caseSensitive ? 31 : 32);
    const provider = new FhirCodeSystemFactory(opContext.i18n).build(opContext, [], codeSystem(random, caseSensitive));
    const codes = Array.from({ length: 200 }, (_, i) => 'C' + i);
    const adds = batches(random, codes, SIZES);
    expect(await sameBothWays(provider, adds)).toBeGreaterThan(100);
  });

  test('a nested concept hierarchy (concept.concept)', async () => {
    const random = rng(33);
    let n = 0;
    const level = depth => Array.from({ length: depth > 0 ? 3 : 0 }, () => {
      const code = 'N' + (n++);
      return { code, display: code, concept: level(depth - 1) };
    });
    const cs = new CodeSystem({
      resourceType: 'CodeSystem', url: 'http://example.org/cs/closure-providers-nested', version: '1', status: 'active',
      content: 'complete', hierarchyMeaning: 'is-a', concept: level(4)
    });
    const provider = new FhirCodeSystemFactory(opContext.i18n).build(opContext, [], cs);
    const codes = Array.from({ length: n }, (_, i) => 'N' + i);
    const adds = batches(random, codes, SIZES);
    expect(await sameBothWays(provider, adds)).toBeGreaterThan(50);
  });
});

// -- ICD-11 (only with a real database) ---------------------------------------------------------

const icd11Db = process.env.FHIRSMITH_TEST_ICD11_DB;
describe('$closure with ICD-11 ancestorsOf', () => {
  if (!(icd11Db && fs.existsSync(icd11Db))) {
    test.skip('needs the ICD-11 database (FHIRSMITH_TEST_ICD11_DB)', () => {});
    return;
  }
  test.each(['mms', 'foundation'])('the same table with and without the hook (%s)', async (systemCode) => {
    const factory = new ICD11ServicesFactory(opContext.i18n, icd11Db, systemCode);
    await factory.load();
    const provider = await factory.build(opContext, []);
    const [{ id: systemId }] = await dbAll(icd11Db, 'SELECT id FROM system WHERE code = ?', [systemCode]);
    const code = r => (systemCode === 'foundation' ? r.uri : r.entity_id);
    const related = await dbAll(icd11Db, `SELECT a.uri AS auri, a.entity_id AS aid, d.uri AS duri, d.entity_id AS did
        FROM concept_closure cl JOIN concept a ON a.id = cl.ancestor JOIN concept d ON d.id = cl.descendant
        WHERE a.system = ? AND cl.ancestor <> cl.descendant ORDER BY random() LIMIT 100`, [systemId]);
    const other = (await dbAll(icd11Db, 'SELECT uri, entity_id FROM concept WHERE system = ? ORDER BY random() LIMIT 100', [systemId])).map(code);
    const codes = [...new Set([...related.flatMap(r => [code({ uri: r.auri, entity_id: r.aid }), code({ uri: r.duri, entity_id: r.did })]), ...other])];
    const adds = batches(rng(41), codes, SIZES);
    expect(await sameBothWays(provider, adds)).toBeGreaterThan(20);
  }, 300000);
});

// -- code systems without a hierarchy -----------------------------------------------------------

const flat = [
  ['CPT', () => new CPTServicesFactory(opContext.i18n, path.resolve(__dirname, '../../tx/data/cpt-fragment.db')),
    path.resolve(__dirname, '../../tx/data/cpt-fragment.db'), 'SELECT code FROM Concepts'],
  ['OMOP', () => new OMOPServicesFactory(opContext.i18n, path.resolve(__dirname, '../../tx/data/omop-fragment.db')),
    path.resolve(__dirname, '../../tx/data/omop-fragment.db'), 'SELECT concept_id AS code FROM Concepts LIMIT 60']
].filter(([, , file]) => fs.existsSync(file));

describe.each(flat)('$closure with %s ancestorsOf', (label, makeFactory, file, sql) => {
  test('no entries, with and without the hook', async () => {
    const factory = makeFactory();
    if (factory.load) {
      await factory.load();
    }
    const provider = await factory.build(opContext, []);
    try {
      const codes = dbAll(file, sql).map(r => String(r.code));
      const pairwise = await run(provider, batches(rng(51), codes, SIZES), false);
      const hooked = await run(provider, batches(rng(51), codes, SIZES), true);
      expect(hooked.responses).toEqual(pairwise.responses);
      expect(hooked.resync).toEqual([]);
      expect(pairwise.calls.subsumesTest).toBeGreaterThan(0);
      expect(hooked.calls.subsumesTest).toBe(0);
    } finally {
      provider.close();
      if (factory.close) {
        await factory.close();
      }
    }
  });
});
