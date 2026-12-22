'use strict';

// meta grammar `cpt` (README.md "Grammar", tx/sqlite-v2/cpt.js), as "Using CPT with HL7 Standards"
// describes the code system: expressions (a 5-character code followed by `:`-separated modifiers
// and further codes) and the rules they follow, an expression's display (` | ` between its parts'),
// kind and inactive; the properties of codes and modifiers in $lookup; the filters kind (=, in,
// not-in, with `expression`), mod-*, code in ranges, modifier and modified; designations with the
// descriptor type as their use. The fixture is written by the importers' own writer
// (tx/importers/cpt-v2-common.js) with invented texts: no CPT content is in this file.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { CPT, USE_SYSTEM, writeCptTerminology, copyrightOf } = require('../../tx/importers/cpt-v2-common');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { checkExpression, CptPart } = require('../../tx/sqlite-v2/cpt');
const { OperationContext } = require('../../tx/operation-context');

let app, tx, dir, factory, saved;

const CONCEPTS = [
  { code: '00100', kind: 'cat-I', display: 'Anesthesia for something' },
  { code: '23040', kind: 'cat-I', display: 'Opening a joint',
    designations: [{ use: 'medium', text: 'OPEN JOINT' }, { use: 'short', text: 'OPN JNT' }, { use: 'consumer', text: 'Joint surgery' },
      { use: 'consumer', language: 'es', text: 'Cirugía articular' }, { use: 'clinician', text: 'Arthrotomy one' }, { use: 'clinician', text: 'Arthrotomy two' }] },
  { code: '43200', kind: 'cat-I', display: 'Looking down the throat' },
  { code: '45378', kind: 'cat-I', display: 'Looking up the other way' },
  { code: '0001F', kind: 'cat-II', display: 'A measure' },
  { code: '0095T', kind: 'cat-III', display: 'A new procedure' },
  { code: '0001U', kind: 'pla', display: 'A proprietary test' },
  { code: '0002M', kind: 'amaaa', display: 'An algorithm' },
  { code: '25', kind: 'mod', flags: ['mod-cat-I-and-III', 'mod-hou'], display: 'Separate Service', definition: 'It may be necessary.' },
  { code: '51', kind: 'mod', flags: ['mod-cat-I-and-III'], display: 'Multiple Procedures', definition: 'When several are done.' },
  { code: '52', kind: 'mod', flags: ['mod-cat-I-and-III', 'mod-hou'], display: 'Reduced Services', definition: 'When less is done.' },
  { code: '59', kind: 'mod', flags: ['mod-cat-I-and-III', 'mod-hou'], display: 'Distinct Service', definition: 'When it is distinct.' },
  { code: '73', kind: 'mod', flags: ['mod-hou'], display: 'Discontinued', definition: 'Before anesthesia.' },
  { code: 'P1', kind: 'mod', flags: ['mod-aps'], display: 'A healthy patient' },
  { code: '1P', kind: 'mod', flags: ['mod-cat-II'], display: 'Exclusion', definition: 'Medical reasons.' },
  { code: 'LT', kind: 'mod-hcpcs', display: 'Left side' },
  { code: '0001A', kind: 'cat-I', active: false, display: 'An old vaccination' },
  { code: '0042T', kind: 'cat-III', active: false, display: 'An old new procedure' },
];

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-cpt-'));
  const file = path.join(dir, 'cpt.db');
  await writeCptTerminology(new TerminologyBuilder(file, { overwrite: true, importer: 'test', log: () => {} }), '2027-1', CONCEPTS);
  app = await getTestApp();
  tx = getTxModule();
  factory = await loadSqliteV2Factory(tx.i18n, file);
  const factories = tx.endpoints[0].provider.codeSystemFactories;
  // (as the library registers it: under its system, its version and its partial version, the year)
  saved = [CPT, CPT + '|2027-1', CPT + '|' + factory.getPartialVersion()].map((k) => [k, factories.has(k), factories.get(k)]);
  for (const [k] of saved) factories.set(k, factory);
}, 60000);

afterAll(async () => {
  const factories = tx.endpoints[0].provider.codeSystemFactories;
  for (const [k, had, f] of saved || []) {
    if (had) factories.set(k, f);
    else factories.delete(k);
  }
  factory.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

const vs = (include) => ({ resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: CPT, ...include }] } });
const f = (property, op, value) => ({ property, op, value });

async function post(op, parameter) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  return request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
}

async function validate(code, include, display, version) {
  const parameter = [{ name: 'system', valueUri: CPT }, { name: 'code', valueCode: code }];
  if (display) parameter.push({ name: 'display', valueString: display });
  if (version) parameter.push({ name: 'version', valueString: version });
  if (include) parameter.push({ name: 'valueSet', resource: vs(include) });
  const res = await post(include ? 'ValueSet/$validate-code' : 'CodeSystem/$validate-code', parameter);
  expect(res.status).toBe(200);
  const p = (n) => (res.body.parameter.find((x) => x.name === n) || {});
  // (the locate message is one of the issues' texts)
  return { result: p('result').valueBoolean, display: p('display').valueString, inactive: p('inactive').valueBoolean, message: JSON.stringify(res.body) };
}

async function expand(include, extra = []) {
  const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs(include) }, ...extra]);
  expect(res.status).toBe(200);
  const open = (res.body.expansion.extension || []).some((e) => /valueset-unclosed/.test(e.url) && e.valueBoolean);
  return { codes: (res.body.expansion.contains || []).map((c) => c.code).sort(), open };
}

async function lookup(code, extra = []) {
  const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: CPT }, { name: 'code', valueCode: code }, ...extra]);
  expect(res.status).toBe(200);
  const value = (x) => x.valueString ?? x.valueCode ?? x.valueBoolean ?? x.valueCoding;
  const one = (n) => value(res.body.parameter.find((p) => p.name === n) || {});
  return {
    display: one('display'), definition: one('definition'), version: one('version'),
    properties: res.body.parameter.filter((p) => p.name === 'property').map((p) => [p.part[0].valueCode, value(p.part[1])]),
    designations: res.body.parameter.filter((p) => p.name === 'designation').map((p) => {
      const part = (n) => p.part.find((x) => x.name === n);
      const use = part('use') ? part('use').valueCoding : null;
      return [use ? `${use.system}|${use.code}` : null, part('language') ? part('language').valueCode : null, part('value').valueString];
    }),
  };
}

const CODES = ['00100', '0001F', '0001U', '0002M', '0095T', '23040', '43200', '45378'];
const INACTIVE = ['0001A', '0042T'];
const MODS = ['1P', '25', '51', '52', '59', '73', 'P1'];

test('the file loads: the grammar cpt is served', () => {
  expect(factory.constructor.grammar).toBe('cpt');
});

describe('expressions', () => {
  test('the forms the page gives: a modifier, a HCPCS modifier, several, further codes, a modifier for the second code', async () => {
    for (const code of ['23040:52', '23040:LT', '23040:52:LT', '45378:43200', '45378:43200:51', '23040:0095T', '00100:P1', '0001F:1P']) {
      expect([code, (await validate(code)).result]).toEqual([code, true]);
    }
  });

  test('#546: the ranges of the physical status modifiers and of 63 are of Category I codes', () => {
    const part = (code, kind, flags = []) => new CptPart({ code }, kind, new Set(flags));
    const p1 = part('P1', 'mod', ['mod-aps']);
    const m63 = part('63', 'mod', ['mod-cat-I-and-III']);
    const errors = (code, kind, m) => [code, m.code, checkExpression([part(code, kind), m]).length];
    // Category III, II, PLA and AMAAA codes that fall in the ranges alphabetically
    for (const [code, kind] of [['0042T', 'cat-III'], ['0123U', 'pla'], ['0012M', 'amaaa'], ['0150F', 'cat-II']]) {
      expect(errors(code, kind, p1)).toEqual([code, 'P1', 1]);
    }
    for (const [code, kind] of [['3006F', 'cat-II'], ['2010T', 'cat-III'], ['5000U', 'pla']]) {
      expect(errors(code, kind, m63)).toEqual([code, '63', 1]);
    }
    // Category I codes in the ranges, and the codes 63 may also be used with
    expect(errors('00100', 'cat-I', p1)).toEqual(['00100', 'P1', 0]);
    expect(errors('01999', 'cat-I', p1)).toEqual(['01999', 'P1', 0]);
    expect(errors('02000', 'cat-I', p1)).toEqual(['02000', 'P1', 1]);
    expect(errors('20100', 'cat-I', m63)).toEqual(['20100', '63', 0]);
    expect(errors('69990', 'cat-I', m63)).toEqual(['69990', '63', 0]);
    expect(errors('93312', 'cat-I', m63)).toEqual(['93312', '63', 0]);
    expect(errors('70010', 'cat-I', m63)).toEqual(['70010', '63', 1]);
  });

  test('#546: the CPT statement (X-Copyright-Statement) for a valid expression, not for one the rules refuse', async () => {
    const statement = async (code) => {
      const res = await post('CodeSystem/$validate-code', [{ name: 'system', valueUri: CPT }, { name: 'code', valueCode: code }]);
      return [code, res.body.parameter.find((p) => p.name === 'result').valueBoolean, !!res.headers['x-copyright-statement']];
    };
    expect(await statement('23040:52')).toEqual(['23040:52', true, true]);
    expect(await statement('23040')).toEqual(['23040', true, true]);
    expect(await statement('23040:P1')).toEqual(['23040:P1', false, false]);
    expect(await statement('23040:LT:LT')).toEqual(['23040:LT:LT', false, false]);
    expect(await statement('99999')).toEqual(['99999', false, false]);
  });

  test('the display is the parts\' displays joined by " | ", and is accepted as the display', async () => {
    expect((await validate('23040:52:LT')).display).toBe('Opening a joint | Reduced Services | Left side');
    expect((await validate('45378:43200:51')).display).toBe('Looking up the other way | Looking down the throat | Multiple Procedures');
    expect((await validate('23040:52:LT', null, 'Opening a joint | Reduced Services | Left side')).result).toBe(true);
    expect((await validate('23040:52:LT', null, 'Opening a joint')).result).toBe(false);
  });

  test('the rules: what a modifier may follow, and modifiers of which a code takes one', async () => {
    const no = async (code, re) => {
      const r = await validate(code);
      expect([code, r.result]).toEqual([code, false]);
      expect(r.message).toMatch(re);
    };
    await no('0095T:1P', /The modifier 1P is a Category II modifier that can only be used with Category II codes/);
    await no('23040:P1', /The modifier P1 is a physical status modifier that can only be used with codes in the range 00100 - 01999/);
    await no('0001F:51', /The modifier 51 cannot be used with Category II codes/);
    // (#546: Category III codes that fall between 00100 and 01999 alphabetically)
    await no('0042T:P1', /The modifier P1 is a physical status modifier/);
    await no('0095T:P1', /The modifier P1 is a physical status modifier/);
    await no('23040:25:59', /There can only be one modifier in the set 25, 57, 59 but found 25, 59/);
    await no('23040:52:73', /There can only be one modifier in the set 52, 53, 73, 74/);
    // (#546: a modifier used twice with a code, whether or not it is one of a set)
    await no('23040:LT:LT', /The modifier LT is used more than once with the code 23040/);
    await no('23040:51:52:51', /The modifier 51 is used more than once with the code 23040/);
    const twice = await validate('23040:52:52');
    expect(twice.message).toMatch(/The modifier 52 is used more than once with the code 23040/);
    expect(twice.message).not.toMatch(/There can only be one modifier in the set/);
    // (with each code once: 51 for the second code too)
    expect((await validate('45378:51:43200:51')).result).toBe(true);
    await no('LT:52', /The modifier LT cannot start an expression/);
    await no('23040:ZZ', /Modifier CPT code 'ZZ' not found/);
    await no('23040:99999', /CPT code '99999' not found/);
    await no('99999:52', /Base CPT Code '99999' not found/);
    await no('23040::52', /has an empty part/);
    await no('23040-52', /./);
    // a modifier is about the code before it: one 25 for each code is no conflict, 1P follows the Category II code
    expect((await validate('23040:25:43200:59')).result).toBe(true);
    expect((await validate('23040:0001F:1P')).result).toBe(true);
    await no('0001F:23040:1P', /Category II modifier/);
  });

  test('a long expression stops at its first unknown part', async () => {
    const long = '23040:ZZ:' + Array.from({ length: 20000 }, (_, k) => (k % 2 ? '25' : '59')).join(':');
    const t0 = Date.now();
    expect((await validate(long)).message).toMatch(/Modifier CPT code 'ZZ' not found/);
    expect(Date.now() - t0).toBeLessThan(10000);
  });

  test('an expression with an inactive part is inactive', async () => {
    const r = await validate('0042T:52');
    expect(r.result).toBe(true);
    expect(r.inactive).toBe(true);
    expect((await validate('23040:52')).inactive).toBeUndefined();
  });

  test('$lookup: the copyright, kind expression, each part and its display', async () => {
    const r = await lookup('23040:52:LT');
    expect(r.display).toBe('Opening a joint | Reduced Services | Left side');
    expect(r.properties.filter((p) => p[0] !== 'inactive')).toEqual([['copyright', copyrightOf(2027)], ['kind', 'expression'],
      ['code', '23040'], ['code-display', 'Opening a joint'], ['modifier', '52'], ['modifier-display', 'Reduced Services'],
      ['modifier', 'LT'], ['modifier-display', 'Left side']]);
    expect(r.designations.map((d) => d[2])).toEqual(['Opening a joint | Reduced Services | Left side']);
    expect((await lookup('0042T:52')).properties).toContainEqual(['inactive', true]);
  });
});

describe('codes and modifiers', () => {
  test('a code: its long descriptor as display, the other descriptors as designations with their type as use', async () => {
    const r = await lookup('23040');
    expect(r.display).toBe('Opening a joint');
    expect(r.version).toBe('2027-1');
    expect(r.properties.filter((p) => p[0] !== 'inactive')).toEqual([['copyright', copyrightOf(2027)], ['kind', 'cat-I']]);
    expect(r.designations.filter((d) => d[0] && d[0].startsWith(USE_SYSTEM))).toEqual([[`${USE_SYSTEM}|medium`, 'en', 'OPEN JOINT'], [`${USE_SYSTEM}|short`, 'en', 'OPN JNT'],
      [`${USE_SYSTEM}|consumer`, 'en', 'Joint surgery'], [`${USE_SYSTEM}|consumer`, 'es', 'Cirugía articular'],
      [`${USE_SYSTEM}|clinician`, 'en', 'Arthrotomy one'], [`${USE_SYSTEM}|clinician`, 'en', 'Arthrotomy two']]);
  });

  test('any descriptor is a correct display; another code\'s is not', async () => {
    for (const d of ['Opening a joint', 'OPEN JOINT', 'OPN JNT', 'Joint surgery', 'Arthrotomy two']) {
      expect([d, (await validate('23040', null, d)).result]).toEqual([d, true]);
    }
    expect((await validate('23040', null, 'A measure')).result).toBe(false);
  });

  test('the kinds', async () => {
    for (const [code, kind] of [['0001F', 'cat-II'], ['0095T', 'cat-III'], ['0001U', 'pla'], ['0002M', 'amaaa'], ['52', 'mod'], ['LT', 'mod-hcpcs']]) {
      expect([code, (await lookup(code)).properties.find((p) => p[0] === 'kind')[1]]).toEqual([code, kind]);
    }
  });

  test('a modifier: its name as display, its description as definition, the mod-* properties that are true', async () => {
    const r = await lookup('25');
    expect(r.display).toBe('Separate Service');
    expect(r.definition).toBe('It may be necessary.');
    expect(r.properties.filter((p) => p[0] !== 'inactive' && p[0] !== 'copyright')).toEqual([['kind', 'mod'], ['mod-cat-I-and-III', true], ['mod-hou', true]]);
    expect((await lookup('P1')).properties).toContainEqual(['mod-aps', true]);
    expect((await lookup('1P')).properties).toContainEqual(['mod-cat-II', true]);
    expect((await lookup('LT')).properties.filter((p) => p[0].startsWith('mod-'))).toEqual([]);
  });

  test('a deleted code is a code, and inactive', async () => {
    const r = await validate('0001A');
    expect(r.result).toBe(true);
    expect(r.inactive).toBe(true);
    expect((await lookup('0001A')).properties).toContainEqual(['inactive', true]);
    expect((await lookup('0001A')).properties).toContainEqual(['kind', 'cat-I']);
  });

  test('a version asked for by its year is the update of that year; another year is not', async () => {
    // (the library registers a file under its version; the provider says which requested versions it answers)
    const cs = await factory.build(new OperationContext('en', tx.i18n), []);
    expect(cs.versionMatches('2027')).toBe(true);
    expect(cs.versionMatches('2027-1')).toBe(true);
    expect(cs.versionMatches('2026')).toBe(false);
    expect(cs.versionMatches('2027-2')).toBe(false);
    expect((await validate('23040', null, null, '2027-1')).result).toBe(true);
  });

  test('#546: a request that names the year gets the update; check-system-version needs the whole year', async () => {
    expect(factory.getPartialVersion()).toBe('2027');
    const r = await validate('23040', null, null, '2027');
    expect(r.result).toBe(true);
    expect((await validate('23040', { version: '2027' })).result).toBe(true);
    expect((await expand({ version: '2027', concept: [{ code: '23040' }] })).codes).toEqual(['23040']);
    const sv = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs({ concept: [{ code: '23040' }] }) },
      { name: 'system-version', valueCanonical: `${CPT}|2027` }]);
    expect(sv.status).toBe(200);
    expect(sv.body.expansion.parameter.filter((x) => x.name === 'used-codesystem').map((x) => x.valueUri)).toEqual([`${CPT}|2027-1`]);
    const check = async (v) => {
      const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs({ concept: [{ code: '23040' }] }) },
        { name: 'check-system-version', valueCanonical: `${CPT}|${v}` }]);
      return res.status;
    };
    expect(await check('2027')).toBe(200);
    expect(await check('2027-1')).toBe(200);
    expect(await check('202')).toBe(400);
    expect(await check('2')).toBe(400);
  });

  test('codes are case sensitive', async () => {
    expect((await validate('0001f')).result).toBe(false);
    expect((await validate('23040:lt')).result).toBe(false);
  });
});

describe('filters', () => {
  test('kind =, in, not-in', async () => {
    expect((await expand({ filter: [f('kind', '=', 'cat-I')] })).codes).toEqual(['0001A', '00100', '23040', '43200', '45378']);
    expect((await expand({ filter: [f('kind', '=', 'mod')] })).codes).toEqual(MODS);
    expect((await expand({ filter: [f('kind', '=', 'mod-hcpcs')] })).codes).toEqual(['LT']);
    expect((await expand({ filter: [f('kind', 'in', 'pla, amaaa')] })).codes).toEqual(['0001U', '0002M']);
    expect((await expand({ filter: [f('kind', 'not-in', 'mod,mod-hcpcs')] })).codes).toEqual([...CODES, ...INACTIVE].sort());
    const bad = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs({ filter: [f('kind', '=', 'cat-1')] }) }]);
    expect(bad.status).not.toBe(200);
  });

  test('kind and expressions: expression is no concept and an open selection; not-in mod admits expressions', async () => {
    expect(await expand({ filter: [f('kind', '=', 'expression')] })).toEqual({ codes: [], open: true });
    expect((await expand({ filter: [f('kind', 'in', 'pla,expression')] }))).toEqual({ codes: ['0001U'], open: true });
    expect((await expand({ filter: [f('kind', '=', 'cat-I')] })).open).toBe(false);
    const notMod = await expand({ filter: [f('kind', 'not-in', 'mod')] });
    expect(notMod.open).toBe(true);
    expect(notMod.codes).toEqual([...CODES, ...INACTIVE, 'LT'].sort());
    expect((await validate('23040:52', { filter: [f('kind', '=', 'expression')] })).result).toBe(true);
    expect((await validate('23040:52', { filter: [f('kind', 'not-in', 'mod')] })).result).toBe(true);
    expect((await validate('23040:52', { filter: [f('kind', 'in', 'cat-I,expression')] })).result).toBe(true);
    expect((await validate('23040:52', { filter: [f('kind', '=', 'cat-I')] })).result).toBe(false);
    expect((await validate('23040:52', { filter: [f('kind', 'not-in', 'expression')] })).result).toBe(false);
    expect((await validate('23040', { filter: [f('kind', '=', 'expression')] })).result).toBe(false);
  });

  test('the mod-* filters: true the modifiers with the property, false every other concept', async () => {
    expect((await expand({ filter: [f('mod-cat-I-and-III', '=', 'true')] })).codes).toEqual(['25', '51', '52', '59']);
    expect((await expand({ filter: [f('mod-hou', '=', 'true')] })).codes).toEqual(['25', '52', '59', '73']);
    expect((await expand({ filter: [f('mod-aps', '=', 'true')] })).codes).toEqual(['P1']);
    expect((await expand({ filter: [f('mod-cat-II', '=', 'true')] })).codes).toEqual(['1P']);
    expect((await expand({ filter: [f('mod-cat-II', '=', 'false')] })).codes).toEqual([...CODES, ...INACTIVE, ...MODS.filter((m) => m !== '1P'), 'LT'].sort());
    expect((await expand({ filter: [f('kind', '=', 'mod'), f('mod-hou', '=', 'false')] })).codes).toEqual(['1P', '51', 'P1']);
  });

  test('code in: codes and ranges, alphabetical, over codes as long as the ends', async () => {
    expect((await expand({ filter: [f('code', 'in', '23040')] })).codes).toEqual(['23040']);
    // (25, 51, 52, 59 and 73 are between 20000 and 49999 alphabetically: they are not 5 characters)
    expect((await expand({ filter: [f('code', 'in', '20000-49999')] })).codes).toEqual(['23040', '43200', '45378']);
    expect((await expand({ filter: [f('code', 'in', '00100-00100, 43200-45378 ,0001A-0001U')] })).codes).toEqual(['0001A', '0001F', '0001U', '00100', '43200', '45378']);
    expect((await expand({ filter: [f('code', 'in', '1P-52')] })).codes).toEqual(['1P', '25', '51', '52']);
    expect((await expand({ filter: [f('code', 'in', '90000-99999')] })).codes).toEqual([]);
    expect((await validate('23040', { filter: [f('code', 'in', '20000-29999')] })).result).toBe(true);
    expect((await validate('43200', { filter: [f('code', 'in', '20000-29999')] })).result).toBe(false);
    expect((await validate('23040:52', { filter: [f('code', 'in', '20000-29999')] })).result).toBe(false);
    for (const bad of ['29999-20000', '20000-299', '1-2-3', '-']) {
      const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs({ filter: [f('code', 'in', bad)] }) }]);
      expect([bad, res.status === 200]).toEqual([bad, false]);
    }
  });

  test('modifier and modified: THO\'s value sets of base codes, modifiers and usable codes', async () => {
    expect(await expand({ filter: [f('modified', '=', 'true')] })).toEqual({ codes: [], open: true });
    // cpt-base: modified = false and modifier = false
    const base = await expand({ filter: [f('modified', '=', 'false'), f('modifier', '=', 'false')] });
    expect(base).toEqual({ codes: [...CODES, ...INACTIVE].sort(), open: false });
    expect((await validate('23040:52', { filter: [f('modified', '=', 'false'), f('modifier', '=', 'false')] })).result).toBe(false);
    // cpt-modifiers: modifier = true
    expect((await expand({ filter: [f('modifier', '=', 'true')] })).codes).toEqual([...MODS, 'LT'].sort());
    expect((await validate('23040:52', { filter: [f('modified', '=', 'true')] })).result).toBe(true);
    expect((await validate('23040:52', { filter: [f('modifier', '=', 'false')] })).result).toBe(false);
    expect((await validate('23040', { filter: [f('modified', '=', 'true')] })).result).toBe(false);
  });

  test('activeOnly leaves the deleted codes out', async () => {
    expect((await expand({ filter: [f('kind', '=', 'cat-III')] })).codes).toEqual(['0042T', '0095T']);
    expect((await expand({ filter: [f('kind', '=', 'cat-III')] }, [{ name: 'activeOnly', valueBoolean: true }])).codes).toEqual(['0095T']);
  });

  test('invalid expressions against open vs closed filters (#486): open reports the parse reason, closed does not', async () => {
    const open = await validate('23040:ZZ', { filter: [f('modified', '=', 'true')] });
    expect(open.result).toBe(false);
    expect(open.message).toMatch(/Modifier CPT code 'ZZ' not found/);
    for (const flt of [f('modified', '=', 'false'), f('kind', '=', 'cat-I'), f('modifier', '=', 'false')]) {
      const closed = await validate('23040:ZZ', { filter: [flt] });
      expect(closed.result).toBe(false);
      expect(closed.message).not.toMatch(/Modifier CPT code 'ZZ' not found/);
    }
  });
});
