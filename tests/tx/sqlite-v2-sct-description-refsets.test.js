'use strict';

// SNOMED CT reference sets whose members are descriptions, not concepts: the language reference
// sets, and any other whose rows are about descriptions (900000000000490003 |Description
// inactivation indicator|, 900000000000531004 |REFERS TO|). Such a reference set has no concept
// members: `^` and `concept in` are refused for one that is named, and it adds nothing to `^` of an
// expression or to `^ *` (tx-ecosystem snomed-expand-ecl-memberOf-descriptions, -memberOf-any).
//
// The sqlite-v2 engine knew only the language reference sets: for the others it gave the concepts
// that own the descriptions (the set the file keeps for them) - `^ 900000000000490003` was 56,554
// concepts on the US edition, and `^ (<< 138875005)` had 229 concepts that `^ *` (which main's ECL
// answers) did not. And main's ECL over a sqlite-v2 file saw a reference set of descriptions as one
// with no members: `^ 900000000000509007` was empty, not refused.
//
// The test edition (tx/data/snomed) has one of each: the language reference sets, and five rows of
// the description inactivation indicator reference set, about inactive descriptions of five of its
// concepts (among them 1368003, whose description 3389018 is one).

const fs = require('fs');
const { RoaringBitmap32 } = require('roaring-js');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { KIND } = require('../../tx/sqlite-v2/store');
const { evaluateEcl } = require('../../tx/sqlite-v2/sct-main-ecl');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

const INACTIVATION = '900000000000490003'; // Description inactivation indicator: rows about descriptions
const LANGUAGE = '900000000000509007'; // US English: a language reference set
const REFSET = '900000000000455006'; // Reference set (the concept the reference sets are below)
const SIMPLE = '723264001'; // a reference set of concepts
const OWNER = '1368003'; // a concept with a description the reference set has a row about (3389018)
const FINDING = '404684003';
// an expression the engine hands to main's ECL (a role group with a cardinality on its attribute)
const MAIN_PART = '(< 404684003 : { [1..1] 363698007 = << 123037004 })';

let dir, i18n, factory, store;

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-sct-description-refsets-');
  i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
  factory = await loadSqliteV2Factory(i18n, await importSnomedTestEdition(dir));
  store = factory.store;
}, 180000);

afterAll(() => {
  if (store) store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

const newOp = () => new OperationContext('en', i18n, 'description-refsets', 30);
const id = (code) => store.idOf(code);
const codes = (ids) => store.codesOf([...ids]).map(String).sort();

/** the codes a filter selects (an expansion), sorted */
async function select(prop, op, value) {
  const p = await factory.build(newOp(), []);
  const prep = await p.getPrepContext(true, null);
  await p.filter(prep, true, prop, op, value);
  const sets = await p.executeFilters(prep);
  const out = [];
  while (await p.filterMore(prep, sets[0])) out.push(await p.code(await p.filterConcept(prep, sets[0])));
  return out.sort();
}
const ecl = (text) => select('constraint', '=', text);
/** the expression evaluated by main's ECL as a whole */
const main = async (text) => codes(await evaluateEcl(store, text, newOp()));

/** the members of every reference set of concepts at or below `REFSET` */
function conceptRefsetMembers() {
  const below = store.getSet(KIND.descendants, 0, id(REFSET));
  const out = new RoaringBitmap32();
  for (const [rid, rel] of store.relations) {
    if (below.has(rid) && rel.subjectKind !== 'item' && rel.role !== 'language') out.orInPlace(store.getSet(KIND.refset, 0, rid));
  }
  return out;
}

describe('reference sets of descriptions have no concept members', () => {
  test('the test edition: a reference set with rows about descriptions, which the file keeps the owning concepts of', () => {
    const rel = store.relations.get(id(INACTIVATION));
    expect([rel.subjectKind, rel.role || null]).toEqual(['item', null]);
    // the trap: the stored set is the concepts that own the descriptions
    const owners = codes(store.getSet(KIND.refset, 0, id(INACTIVATION)));
    expect(owners.length).toBe(5);
    expect(owners).toContain(OWNER);
    expect(store.isDescriptionRefset(id(INACTIVATION))).toBe(true);
    expect(store.isDescriptionRefset(id(LANGUAGE))).toBe(true);
    expect(store.isLanguageRefset(id(INACTIVATION))).toBe(false);
    expect(store.isDescriptionRefset(id(SIMPLE))).toBe(false);
    expect(store.isDescriptionRefset(id(FINDING))).toBe(false);
    expect([store.refsetHasRows(id(INACTIVATION)), store.refsetHasRows(id(FINDING))]).toEqual([true, false]);
  });

  describe.each([['a language reference set', LANGUAGE], ['a reference set of other rows about descriptions', INACTIVATION]])('%s', (_name, R) => {
    const refused = { statusCode: 400, message: expect.stringMatching(new RegExp(R + '.*descriptions')) };

    test('^ of it is refused, by the engine and by main\'s ECL', async () => {
      await expect(ecl(`^ ${R}`)).rejects.toMatchObject(refused);
      await expect(ecl(`(^ ${R})`)).rejects.toMatchObject(refused);
      await expect(ecl(`<< (^ ${R})`)).rejects.toMatchObject(refused);
      await expect(main(`^ ${R}`)).rejects.toThrow(/descriptions, not concepts/);
    });

    test('^ of it with a member filter is refused', async () => {
      await expect(ecl(`^ ${R} {{ M active = true }}`)).rejects.toMatchObject(refused);
    });

    test('in an expression with a part main\'s ECL evaluates, it is refused wherever it is', async () => {
      await expect(ecl(`(^ ${R}) OR ${MAIN_PART}`)).rejects.toMatchObject(refused);
      await expect(ecl(`< 404684003 : { [1..1] 363698007 = (^ ${R}) }`)).rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('descriptions') });
    });

    test('`concept in` it is refused: SNOMED_REFSET_NOT_CONCEPTS', async () => {
      await expect(select('concept', 'in', R)).rejects.toMatchObject({ statusCode: 422, message: expect.stringContaining(R) });
      await expect(select('concept', 'in', `${SIMPLE},${R}`)).rejects.toMatchObject({ statusCode: 422 });
    });

    test('it adds nothing to ^ of an expression', async () => {
      const simple = await ecl(`^ ${SIMPLE}`);
      expect(simple.length).toBeGreaterThan(0);
      expect(await ecl(`^ (${R} OR ${SIMPLE})`)).toEqual(simple);
      expect(await ecl(`^ (${R})`).catch(() => 'refused')).toBe('refused'); // (brackets alone are the reference set named)
      expect(await main(`^ (${R} OR ${SIMPLE})`)).toEqual(simple);
    });
  });

  test('^ of every reference set, and ^ *: the members of the reference sets of concepts, the same from both', async () => {
    const want = codes(conceptRefsetMembers());
    expect(want.length).toBeGreaterThan(100);
    // (the concepts that own the descriptions are members only if a reference set of concepts has them)
    const owners = store.getSet(KIND.refset, 0, id(INACTIVATION));
    expect(RoaringBitmap32.andNot(owners, conceptRefsetMembers()).size).toBeGreaterThan(0);
    expect(await ecl(`^ (<< ${REFSET})`)).toEqual(want);
    expect(await ecl('^ (<< 138875005)')).toEqual(want);
    expect(await ecl('^ *')).toEqual(want);
    expect(await main(`^ (<< ${REFSET})`)).toEqual(want);
    expect(await main('^ *')).toEqual(want);
  });

  test('a membership check ($validate-code): the owning concept is no member', async () => {
    const p = await factory.build(newOp(), []);
    const prep = await p.getPrepContext(false, null);
    await p.filter(prep, false, 'constraint', '=', `^ (<< ${REFSET})`);
    const sets = await p.executeFilters(prep);
    const outside = codes(RoaringBitmap32.andNot(store.getSet(KIND.refset, 0, id(INACTIVATION)), conceptRefsetMembers()))[0];
    const r = await p.filterLocate(prep, sets[0], outside);
    expect(!!r && typeof r === 'object').toBe(false);
  });

  test('dialect filters still read the language reference sets', async () => {
    const got = await ecl('<< 404684003 {{ term = "finding", dialect = en-us }}');
    expect(got).toContain(FINDING);
    expect(await main('<< 404684003 {{ term = "finding", dialect = en-us }}')).toEqual(got);
  });
});
