/**
 * CodeSystemProvider.ancestorsOf, for each provider that implements it, agrees with the same
 * provider's subsumesTest (the contract $closure relies on - see cs-api.js):
 *
 *   for two different codes a and b with ancestor sets, subsumesTest(a, b) is
 *   'subsumes' when a is in ancestorsOf(b), else 'subsumed-by' when b is in ancestorsOf(a),
 *   else 'not-subsumed' - never 'equivalent'.
 *
 * Pairs are drawn at random, half of them from the provider's own descendant data (so most
 * are related, in one direction or the other) and half uniformly (mostly unrelated).
 *
 * SNOMED CT runs on the test edition in the repository (tx/data/snomed, imported as a sqlite-v2
 * file). ICD-11 runs when given a real database: FHIRSMITH_TEST_ICD11_DB (an icd11 .db). The other
 * sqlite-v2 providers (LOINC, ...) are checked in the sqlite-v2 suites.
 */

const fs = require('fs');
const path = require('path');
const { SqliteDatabase } = require('../../library/sql/node-sqlite');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { FhirCodeSystemFactory, FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');
const { CodeSystem } = require('../../tx/library/codesystem');
const { ICD11ServicesFactory } = require('../../tx/cs/cs-icd11');
const { CPTServicesFactory } = require('../../tx/cs/cs-cpt');
const { OMOPServicesFactory } = require('../../tx/cs/cs-omop');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

/** a seeded random number generator (mulberry32) */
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
const pick = (random, list) => list[Math.floor(random() * list.length)];

/** what the ancestor sets say about a pair, in subsumesTest's terms */
function fromSets(a, b, ancA, ancB) {
  return ancB.has(a) ? 'subsumes' : ancA.has(b) ? 'subsumed-by' : 'not-subsumed';
}

/**
 * Compare ancestorsOf with subsumesTest over the pairs; every code must have a set.
 * @returns {Object} counts of each outcome, so a test can check related pairs were seen
 */
async function agree(provider, pairs) {
  const sets = new Map();
  const ancestors = async code => {
    if (!sets.has(code)) {
      const s = await provider.ancestorsOf(code);
      expect({ code, set: s instanceof Set }).toEqual({ code, set: true });
      sets.set(code, s);
    }
    return sets.get(code);
  };
  const counts = { subsumes: 0, 'subsumed-by': 0, 'not-subsumed': 0 };
  const wrong = [];
  for (const [a, b] of pairs) {
    if (a === b) {
      continue;
    }
    const expected = await provider.subsumesTest(a, b);
    const got = fromSets(a, b, await ancestors(a), await ancestors(b));
    if (got !== expected) {
      wrong.push(`${a} vs ${b}: subsumesTest ${expected}, ancestorsOf ${got}`);
    }
    counts[expected] = (counts[expected] || 0) + 1;
  }
  expect(wrong.slice(0, 20)).toEqual([]);
  if (process.env.FHIRSMITH_TEST_VERBOSE) {
    // eslint-disable-next-line no-console
    console.log(`${provider.system()}: ${JSON.stringify(counts)} over ${sets.size} codes`);
  }
  return counts;
}

function dbAll(file, sql, params = []) {
  const db = new SqliteDatabase(file, { readOnly: true });
  try {
    return db.all(sql, params);
  } finally {
    db.close();
  }
}

let opContext;
beforeAll(async () => {
  opContext = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
});

// -- SNOMED CT (sqlite-v2, the test edition) --------------------------------------------

describe('SNOMED CT ancestorsOf (sqlite-v2 test edition)', () => {
  let dir;
  let factory;
  let provider;
  beforeAll(async () => {
    dir = tmpDir('sct-ancestors-');
    factory = new SnomedV2Factory(opContext.i18n, await importSnomedTestEdition(dir));
    await factory.load();
    provider = await factory.build(opContext, []);
  }, 300000);
  afterAll(() => {
    if (factory) factory.store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  test('agrees with subsumesTest over random pairs, inactive concepts included', async () => {
    const random = rng(7);
    const svc = provider._native();
    const all = factory.store.db.prepare('SELECT id, code FROM concept ORDER BY id').all();
    expect(all.some(r => !svc.isActive(r.id))).toBe(true);
    const conceptAt = () => all[Math.floor(random() * all.length)];
    const codes = [];
    for (let i = 0; i < 2000; i++) {
      codes.push(conceptAt().code);
    }
    const pairs = [];
    // related pairs from the descendant closure subsumesTest reads (not the parent walk)
    let tries = 0;
    while (pairs.length < 3000 && tries++ < 200000) {
      const c = conceptAt();
      const desc = svc.descendants(c.id).toArray().filter(d => d !== c.id);
      if (desc.length === 0) {
        continue;
      }
      const d = svc.getConceptId(pick(random, desc));
      pairs.push(random() < 0.5 ? [c.code, d] : [d, c.code]);
      pairs.push([d, pick(random, codes)]);
    }
    for (let i = 0; i < 2000; i++) {
      pairs.push([pick(random, codes), pick(random, codes)]);
    }
    const counts = await agree(provider, pairs);
    expect(counts.subsumes).toBeGreaterThan(200);
    expect(counts['subsumed-by']).toBeGreaterThan(200);
    expect(counts['not-subsumed']).toBeGreaterThan(200);
  }, 300000);

  test('an expression, or a concept written another way, has no set', async () => {
    const svc = provider._native();
    const row = factory.store.db.prepare('SELECT id, code FROM concept ORDER BY id').all()
      .find(r => svc.getConceptParents(r.id).length > 0);
    const id = row.code;
    const display = await provider.display(id);
    expect((await provider.ancestorsOf(id)).size).toBeGreaterThan(0);
    expect(await provider.ancestorsOf(`${id} |${display}|`)).toBeNull();
    expect(await provider.ancestorsOf('999999999999999999')).toBeNull();
  });
});

// -- FHIR CodeSystem resources ----------------------------------------------------------

describe('CodeSystem resource ancestorsOf', () => {
  /** a random multi-parent hierarchy as `parent` properties, plus one cycle */
  function codeSystem(random, caseSensitive) {
    const concept = [];
    for (let i = 0; i < 120; i++) {
      const property = [];
      if (i >= 3) {
        const n = 1 + Math.floor(random() * 3);
        for (let j = 0; j < n; j++) {
          property.push({ code: 'parent', valueCode: 'C' + Math.floor(random() * i) });
        }
      }
      concept.push({ code: 'C' + i, display: 'Concept ' + i, property });
    }
    // C1 and C2 sit under each other
    concept[1].property.push({ code: 'parent', valueCode: 'C2' });
    concept[2].property.push({ code: 'parent', valueCode: 'C1' });
    return new CodeSystem({
      resourceType: 'CodeSystem', url: 'http://example.org/cs/ancestors-' + caseSensitive, version: '1', status: 'active',
      content: 'complete', caseSensitive, hierarchyMeaning: 'is-a',
      property: [{ code: 'parent', type: 'code' }], concept
    });
  }

  test.each([true, false])('agrees with subsumesTest on every pair (caseSensitive %s)', async (caseSensitive) => {
    const random = rng(caseSensitive ? 3 : 4);
    const factory = new FhirCodeSystemFactory(opContext.i18n);
    const provider = factory.build(opContext, [], codeSystem(random, caseSensitive));
    const codes = Array.from({ length: 120 }, (_, i) => 'C' + i);
    const pairs = [];
    for (const a of codes) {
      for (const b of codes) {
        pairs.push([a, b]);
      }
    }
    const counts = await agree(provider, pairs);
    expect(counts.subsumes).toBeGreaterThan(100);
    // every related pair is seen both ways; the C1/C2 cycle is 'subsumes' both ways (A is checked first)
    expect(counts.subsumes).toBe(counts['subsumed-by'] + 2);
    expect(await provider.ancestorsOf('no-such-code')).toBeNull();
    if (!caseSensitive) {
      // another spelling of C5 is located, but is not in the form code() gives
      expect(await provider.ancestorsOf('c5')).toBeNull();
    }
  });

  test('a subclass with its own subsumesTest has no sets', async () => {
    class Own extends FhirCodeSystemProvider {
      async subsumesTest() { return 'not-subsumed'; }
    }
    const factory = new FhirCodeSystemFactory(opContext.i18n);
    const base = factory.build(opContext, [], codeSystem(rng(5), true));
    const own = Object.setPrototypeOf(base, Own.prototype);
    expect(await own.ancestorsOf('C5')).toBeNull();
  });
});

// -- ICD-11 (only with a real database) ---------------------------------------------------

const icd11Db = process.env.FHIRSMITH_TEST_ICD11_DB;
describe('ICD-11 ancestorsOf', () => {
  if (!(icd11Db && fs.existsSync(icd11Db))) {
    test.skip('needs the ICD-11 database (FHIRSMITH_TEST_ICD11_DB)', () => {});
    return;
  }
  test.each(['mms', 'foundation'])('agrees with subsumesTest over random pairs (%s)', async (systemCode) => {
    const factory = new ICD11ServicesFactory(opContext.i18n, icd11Db, systemCode);
    await factory.load();
    const provider = await factory.build(opContext, []);
    const random = rng(13);
    const [{ id: systemId }] = await dbAll(icd11Db, 'SELECT id FROM system WHERE code = ?', [systemCode]);
    const code = r => (systemCode === 'foundation' ? r.uri : r.entity_id);
    const related = await dbAll(icd11Db, `SELECT a.uri AS auri, a.entity_id AS aid, d.uri AS duri, d.entity_id AS did
        FROM concept_closure cl JOIN concept a ON a.id = cl.ancestor JOIN concept d ON d.id = cl.descendant
        WHERE a.system = ? AND cl.ancestor <> cl.descendant ORDER BY random() LIMIT 1000`, [systemId]);
    const codes = (await dbAll(icd11Db, 'SELECT uri, entity_id FROM concept WHERE system = ? ORDER BY random() LIMIT 1000', [systemId])).map(code);
    const pairs = [];
    for (const r of related) {
      const a = code({ uri: r.auri, entity_id: r.aid });
      const d = code({ uri: r.duri, entity_id: r.did });
      pairs.push(random() < 0.5 ? [a, d] : [d, a]);
      pairs.push([d, pick(random, codes)]);
    }
    for (let i = 0; i < 1000; i++) {
      pairs.push([pick(random, codes), pick(random, codes)]);
    }
    const counts = await agree(provider, pairs);
    expect(counts.subsumes).toBeGreaterThan(100);
    expect(counts['subsumed-by']).toBeGreaterThan(100);
  }, 300000);
});

// -- code systems without a hierarchy: every known code sits under nothing ------------------

const flat = [
  ['CPT', () => new CPTServicesFactory(opContext.i18n, path.resolve(__dirname, '../../tx/data/cpt-fragment.db')),
    path.resolve(__dirname, '../../tx/data/cpt-fragment.db'), 'SELECT code FROM Concepts LIMIT 20'],
  ['OMOP', () => new OMOPServicesFactory(opContext.i18n, path.resolve(__dirname, '../../tx/data/omop-fragment.db')),
    path.resolve(__dirname, '../../tx/data/omop-fragment.db'), 'SELECT concept_id AS code FROM Concepts LIMIT 20']
].filter(([, , file]) => file && fs.existsSync(file));

describe.each(flat)('%s ancestorsOf', (label, makeFactory, file, sql) => {
  test('a known code has an empty set, an unknown one none; pairs agree with subsumesTest', async () => {
    const factory = makeFactory();
    if (factory.load) {
      await factory.load();
    }
    const provider = await factory.build(opContext, []);
    const codes = (await dbAll(file, sql)).map(r => String(r.code));
    for (const c of codes) {
      expect([...(await provider.ancestorsOf(c))]).toEqual([]);
    }
    expect(await provider.ancestorsOf('no-such-code-xyz')).toBeNull();
    const pairs = codes.flatMap(a => codes.slice(0, 5).map(b => [a, b]));
    await agree(provider, pairs);
  }, 120000);
});
