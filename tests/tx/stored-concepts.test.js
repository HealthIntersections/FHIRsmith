/**
 * A value set include whose concept list is kept in a store (tx/library/stored-concepts.js):
 * $validate-code asks the list about the one code (lookup) instead of reading every entry, and
 * gives the same answers as for an ordinary array.
 */
const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');
const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');
const { ValueSetChecker } = require('../../tx/workers/validate');
const { STORED_CONCEPTS, INDEX_AFTER, storedList, hasConcepts, listedConcepts, listedConceptsAnyCase, listedIn, listedInAnyCase,
  knownNoModifierExtensions, noModifierExtensions } = require('../../tx/library/stored-concepts');

const CS_URL = 'http://example.org/fhir/CodeSystem/stored-concepts-cs';
const N = 50;
const codes = Array.from({ length: N }, (_, i) => 'c' + i);
const CS = {
  resourceType: 'CodeSystem', url: CS_URL, version: '1.0.0', status: 'active', content: 'complete',
  concept: [...codes, 'unlisted', 'alt7'].map(code => ({ code, display: 'Display ' + code }))
};
const VS_URL = 'http://example.org/fhir/ValueSet/stored-concepts-vs';
const VS = {
  resourceType: 'ValueSet', url: VS_URL, version: '1.0.0', status: 'active',
  compose: { include: [{ system: CS_URL, concept: codes.map(code => ({ code, display: 'VS display ' + code })) }] }
};

/**
 * turn an include into a stored list: `concept` reads (and counts) the list, the handle answers
 * lookups (and, unless anyCase is false, lookups in any case: recorded as '~' + code)
 */
function makeStored(cset, stats, anyCase = true) {
  const list = cset.concept;
  delete cset.concept;
  Object.defineProperty(cset, 'concept', {
    get() { stats.reads++; return list; }, enumerable: false, configurable: true
  });
  cset[STORED_CONCEPTS] = {
    count: list.length,
    lookup: async (code) => { stats.lookups.push(code); return list.filter(cc => cc.code === code); }
  };
  if (anyCase) {
    cset[STORED_CONCEPTS].lookupAnyCase = async (code) => {
      stats.lookups.push('~' + code);
      return list.filter(cc => cc.code.toLowerCase() === code.toLowerCase());
    };
  }
}

describe('stored-concepts helpers', () => {
  test('an ordinary include', async () => {
    const inc = { system: 'x', concept: [{ code: 'a' }, { code: 'b' }, { code: 'a', display: 'again' }] };
    expect(storedList(inc)).toBeNull();
    expect(hasConcepts(inc)).toBe(true);
    expect(hasConcepts({ system: 'x' })).toBe(false);
    expect(hasConcepts({ system: 'x', concept: [] })).toBe(true); // as !!cset.concept
  });

  test('a stored include is asked, not read', async () => {
    const stats = { reads: 0, lookups: [] };
    const inc = { system: 'x', concept: [{ code: 'a' }, { code: 'b' }] };
    makeStored(inc, stats);
    expect(storedList(inc).count).toBe(2);
    expect(hasConcepts(inc)).toBe(true);
    expect(await storedList(inc).lookup('b')).toEqual([{ code: 'b' }]);
    expect(stats).toEqual({ reads: 0, lookups: ['b'] });
  });

  test('listedConcepts keeps only exact matches, whatever a lookup returns', async () => {
    // a lookup that matches without regard to case (a NOCASE column, say) can't make a code
    // listed that the array wouldn't (and so can't stop the search for another form of it)
    const list = [{ code: 'Abc' }, { code: 'ABC' }, { code: 'x' }];
    const inc = { system: 'x', concept: list };
    const nocase = { system: 'x', [STORED_CONCEPTS]: { count: 3, lookup: async (code) => list.filter(cc => cc.code.toLowerCase() === code.toLowerCase()) } };
    for (const code of ['Abc', 'abc', 'ABC', 'x', 'X']) {
      expect(await listedConcepts(nocase, code)).toEqual(await listedConcepts(inc, code));
    }
    expect(await listedConcepts(nocase, 'abc')).toEqual([]);
    expect(await listedConcepts(nocase, 'ABC')).toEqual([{ code: 'ABC' }]);
  });

  test('listedConceptsAnyCase: the code in any case, asked of lookupAnyCase or found in the list (#434)', async () => {
    const list = [{ code: 'Abc' }, { code: 'ABC' }, { code: 'x' }];
    const inc = { system: 'x', concept: list };
    const stats = { reads: 0, lookups: [] };
    const asked = { system: 'x', concept: list.map(cc => ({ ...cc })) };
    makeStored(asked, stats);
    const read = { system: 'x', concept: list.map(cc => ({ ...cc })) };
    const readStats = { reads: 0, lookups: [] };
    makeStored(read, readStats, false);
    for (const code of ['abc', 'ABC', 'X', 'y']) {
      expect(await listedConceptsAnyCase(asked, code)).toEqual(await listedConceptsAnyCase(inc, code));
      expect(await listedConceptsAnyCase(read, code)).toEqual(await listedConceptsAnyCase(inc, code));
    }
    expect(await listedConceptsAnyCase(inc, 'abc')).toEqual([{ code: 'Abc' }, { code: 'ABC' }]);
    expect(stats.reads).toBe(0);
    expect(readStats.reads).toBeGreaterThan(0);
  });
});

// An ordinary list is searched until it has been asked INDEX_AFTER times, then indexed: the
// answers are the same either way
describe('an ordinary list: searched, then indexed once it keeps being asked', () => {
  // codes in several cases, one listed twice, one that isn't a string
  const make = () => [{ code: 'Alpha' }, { code: 'beta', display: 'first' }, { code: 'ALPHA' }, { code: 'beta', display: 'second' }, { code: 7 }, { code: 'gamma' }];
  const asked = ['Alpha', 'beta', 'ALPHA', 'alpha', 'gamma', 'delta', '7'];

  test('listedIn: the same entries, in list order, before and after the index', () => {
    const list = make();
    const searched = asked.map(code => list.filter(cc => cc.code === code));
    for (let round = 0; round < 6; round++) {
      // (6 rounds of 7 codes: the list is indexed part way through)
      expect(asked.map(code => listedIn(list, code))).toEqual(searched);
    }
    expect(INDEX_AFTER).toBeLessThan(6 * asked.length);
    // the entries themselves, not copies
    expect(listedIn(list, 'beta')[1]).toBe(list[3]);
  });

  test('listedInAnyCase: the same entries, before and after the index', () => {
    const list = make();
    const searched = asked.map(code => list.filter(cc => typeof cc.code === 'string' && cc.code.toLowerCase() === code.toLowerCase()));
    for (let round = 0; round < 6; round++) {
      expect(asked.map(code => listedInAnyCase(list, code))).toEqual(searched);
    }
    expect(listedInAnyCase(list, 'ALPHA')).toEqual([{ code: 'Alpha' }, { code: 'ALPHA' }]);
  });

  test('a list about to be asked for many codes is indexed at once', () => {
    const list = make();
    let reads = 0;
    const counted = new Proxy(list, { get(target, prop, receiver) { if (prop === 'filter') reads++; return Reflect.get(target, prop, receiver); } });
    expect(listedIn(counted, 'beta', true)).toEqual([list[1], list[3]]);
    expect(listedIn(counted, 'nope', true)).toEqual([]);
    expect(reads).toBe(0);
  });

  test('a list that has grown is indexed again', () => {
    const list = make();
    for (let i = 0; i <= INDEX_AFTER; i++) {
      listedIn(list, 'gamma');
    }
    list.push({ code: 'delta' });
    expect(listedIn(list, 'delta')).toEqual([{ code: 'delta' }]);
  });

  test('no list, or an empty one: nothing', () => {
    expect(listedIn(undefined, 'a')).toEqual([]);
    expect(listedIn([], 'a')).toEqual([]);
    expect(listedInAnyCase(null, 'a')).toEqual([]);
  });

  test('the modifier extension check is remembered for a list, once it has been made', () => {
    const list = make();
    expect(knownNoModifierExtensions(list)).toBe(false);
    noModifierExtensions(list);
    expect(knownNoModifierExtensions(list)).toBe(true);
    expect(knownNoModifierExtensions(make())).toBe(false);
    expect(knownNoModifierExtensions([])).toBe(false);
  });
});

describe('$validate-code against a stored concept list', () => {
  let app;
  let stats;
  let stored; // whether the next request's include is turned into a stored list
  const spies = [];

  beforeAll(async () => {
    app = await getTestApp();
    const origPrepare = ValueSetChecker.prototype.prepare;
    spies.push(jest.spyOn(ValueSetChecker.prototype, 'prepare').mockImplementation(async function (...args) {
      const compose = this.valueSet && this.valueSet.jsonObj.compose;
      if (stored && compose && this.valueSet.url === VS_URL) {
        for (const inc of compose.include) {
          if (!storedList(inc)) {
            makeStored(inc, stats);
          }
        }
      }
      return origPrepare.apply(this, args);
    }));
  }, 60000);

  afterAll(async () => {
    spies.forEach(s => s.mockRestore());
    await shutdownTestApp();
  });

  async function validate(coding, extra = []) {
    const res = await request(app).post('/tx/r5/ValueSet/$validate-code')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [
        { name: 'tx-resource', resource: CS },
        { name: 'valueSet', resource: structuredClone(VS) },
        ...(coding ? [{ name: 'coding', valueCoding: coding }] : []),
        ...extra
      ] });
    expect(res.status).toBe(200);
    const out = {};
    for (const p of res.body.parameter) {
      if (p.name !== 'issues') {
        out[p.name] = p.valueBoolean ?? p.valueString ?? p.valueCode ?? p.valueUri;
      }
    }
    return out;
  }

  /** the answer for an ordinary list, then for the stored list (and what the stored list was asked) */
  async function both(coding, extra) {
    stored = false;
    const plain = await validate(coding, extra);
    stored = true;
    stats = { reads: 0, lookups: [] };
    const fromStore = await validate(coding, extra);
    return { plain, fromStore, stats };
  }

  test('a listed code: one lookup, the list is not read, same answer', async () => {
    const { plain, fromStore, stats } = await both({ system: CS_URL, code: 'c25' });
    expect(plain.result).toBe(true);
    expect(fromStore).toEqual(plain);
    expect(stats.lookups).toEqual(['c25']);
    expect(stats.reads).toBe(0);
  });

  test('a code that is not listed: the list is not read, same answer', async () => {
    const { plain, fromStore, stats } = await both({ system: CS_URL, code: 'unlisted' });
    expect(plain.result).toBe(false);
    expect(fromStore).toEqual(plain);
    expect(stats.reads).toBe(0);
  });

  test('a code listed in another case, the code system not saying it is case sensitive: asked of the list in any case, same answer (#434)', async () => {
    const { plain, fromStore, stats } = await both({ system: CS_URL, code: 'C25' });
    expect(plain.result).toBe(true);
    expect(plain['normalized-code']).toBe('c25');
    expect(fromStore).toEqual(plain);
    expect(stats.lookups).toEqual(['C25', 'c25']);
    expect(stats.reads).toBe(0);
  });

  test('inferring the system from the value set asks the list too', async () => {
    const { plain, fromStore, stats } = await both(null, [{ name: 'code', valueCode: 'c3' }, { name: 'inferSystem', valueBoolean: true }]);
    expect(plain.result).toBe(true);
    expect(plain.system).toBe(CS_URL);
    expect(fromStore).toEqual(plain);
    expect(stats.lookups).toContain('c3');
    expect(stats.reads).toBe(0);
  });

  test('a code listed in another form (ICD-11 short code vs id): the list is asked for that form, same answer', async () => {
    // 'alt7' stands for the same concept as the listed 'c7': it has a classification code, and
    // its code() is 'c7' (otherFormMatch asks the list for code() first: #434)
    const origCode = FhirCodeSystemProvider.prototype.code;
    const s1 = jest.spyOn(FhirCodeSystemProvider.prototype, 'classificationCode').mockImplementation(async function (ctx) {
      return this.system() === CS_URL && (await origCode.call(this, ctx)) === 'alt7' ? 'x' : null;
    });
    const s2 = jest.spyOn(FhirCodeSystemProvider.prototype, 'code').mockImplementation(async function (ctx) {
      const c = await origCode.call(this, ctx);
      return this.system() === CS_URL && c === 'alt7' ? 'c7' : c;
    });
    try {
      const { plain, fromStore, stats } = await both({ system: CS_URL, code: 'alt7' });
      expect(plain.result).toBe(true);
      expect(fromStore).toEqual(plain);
      expect(stats.lookups).toEqual(['alt7', 'c7']);
      expect(stats.reads).toBe(0);
    } finally {
      s1.mockRestore();
      s2.mockRestore();
    }
  });
});

/**
 * How a listed code is matched: exactly, when the code system is case-sensitive - and a stored
 * list's lookup can't change that by matching more loosely; in any case, when it isn't (#434),
 * whether the list is ordinary or stored, and whether a stored list can be asked in any case or
 * is read.
 */
describe('a listed code is matched by case only when the code system is case-sensitive, for an ordinary and a stored list', () => {
  let app;
  let mode; // null: an ordinary list; 'exact' / 'nocase': a stored list whose lookup matches that way; 'anycase': one with lookupAnyCase too
  let lookups;
  const spies = [];
  const CI_URL = 'http://example.org/fhir/CodeSystem/stored-concepts-ci';
  const CI_VS_URL = 'http://example.org/fhir/ValueSet/stored-concepts-ci';
  const ciCs = (caseSensitive) => ({
    resourceType: 'CodeSystem', url: CI_URL, version: '1.0.0', status: 'active', content: 'complete', caseSensitive,
    concept: [{ code: 'Abc', display: 'A b c' }, { code: 'Def', display: 'D e f' }]
  });
  const ciVs = () => ({
    resourceType: 'ValueSet', url: CI_VS_URL, version: '1.0.0', status: 'active',
    compose: { include: [{ system: CI_URL, concept: [{ code: 'Abc' }] }] }
  });

  beforeAll(async () => {
    app = await getTestApp();
    const origPrepare = ValueSetChecker.prototype.prepare;
    spies.push(jest.spyOn(ValueSetChecker.prototype, 'prepare').mockImplementation(async function (...args) {
      const compose = this.valueSet && this.valueSet.jsonObj.compose;
      if (mode && compose && this.valueSet.url === CI_VS_URL) {
        for (const inc of compose.include) {
          if (!storedList(inc)) {
            const list = inc.concept;
            inc[STORED_CONCEPTS] = {
              count: list.length,
              lookup: async (code) => {
                lookups.push(code);
                return list.filter(cc => mode === 'nocase' ? cc.code.toLowerCase() === code.toLowerCase() : cc.code === code);
              }
            };
            if (mode === 'anycase') {
              inc[STORED_CONCEPTS].lookupAnyCase = async (code) => {
                lookups.push('~' + code);
                return list.filter(cc => cc.code.toLowerCase() === code.toLowerCase());
              };
            }
          }
        }
      }
      return origPrepare.apply(this, args);
    }));
  }, 60000);

  afterAll(async () => {
    spies.forEach(s => s.mockRestore());
    await shutdownTestApp();
  });

  async function resultFor(caseSensitive, code) {
    const res = await request(app).post('/tx/r5/ValueSet/$validate-code')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [
        { name: 'tx-resource', resource: ciCs(caseSensitive) },
        { name: 'valueSet', resource: ciVs() },
        { name: 'coding', valueCoding: { system: CI_URL, code } }
      ] });
    expect(res.status).toBe(200);
    return res.body.parameter.find(p => p.name === 'result').valueBoolean;
  }

  test.each([[true, false], [false, true]])('caseSensitive %s: the listed spelling is in, another case is in: %s, whichever way the list is held', async (caseSensitive, otherCase) => {
    for (const m of [null, 'exact', 'nocase', 'anycase']) {
      mode = m;
      lookups = [];
      expect(await resultFor(caseSensitive, 'Abc')).toBe(true);
      expect(await resultFor(caseSensitive, 'abc')).toBe(otherCase);
      expect(await resultFor(caseSensitive, 'Def')).toBe(false);
      if (m) {
        expect(lookups).toEqual(expect.arrayContaining(['Abc', 'abc', 'Def']));
      }
      if (m === 'anycase' && !caseSensitive) {
        expect(lookups).toContain('~Def');
      }
    }
  });
});
