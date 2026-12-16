'use strict';

// AMA CPT release -> terminology file (import-cpt-v2.module.js): a made-up release in the layout
// the AMA distributes (the Current Format's Primary Data Files, each file under its copyright
// notice and a row of column names; a Legacy Format folder beside it, which is not read),
// imported as it is, then read back: the codes and their order, kinds, descriptors, the modifiers
// of Modifiers.txt, the deleted codes, and what the importer refuses. What a server answers from
// such a file is sqlite-v2-cpt-grammar.test.js. The descriptors are invented: no CPT content is
// in this file.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');
const { importCptV2 } = require('../../tx/importers/import-cpt-v2.module');
const { copyrightOf, FRAGMENT_CODES } = require('../../tx/importers/cpt-v2-common');

const NOTICE = ['Made-up codes, descriptions, and other data are', 'copyright 1966, 1970 by nobody at all.', '',
  'This file may be given away. See 60611-5885.', '', ''].join('\r\n');
const ASC = 'Modifiers Approved for Ambulatory Surgery Center (ASC) Hospital Outpatient Use';
const CODE_COLUMNS = 'Concept Id\tCPT Code\tLong\tMedium\tShort\tConsumer\tSpanish Consumer\tCurrent Descriptor Effective Date\tTest Name\tLab Name\tManufacturer Name\r\n';
const MODIFIER_COLUMNS = 'ConceptID\tModifier Code\tLevel I/II\tModifier Descriptor Effective\tModifier Name\tModifier Description\tSection (Main Section)\r\n';
const PRIMARY = 'Current Format/Primary Data Files';

let dir, release, dest, summary, db;

function write(rel, text) {
  const p = path.join(release, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
}

function makeRelease() {
  write(`${PRIMARY}/ConsolidatedCodeList.txt`, NOTICE + CODE_COLUMNS +
    '1000001\t99202\tOffice visit, new\tOFFICE VISIT NEW\tOFF NEW\tSeeing the doctor\tVer al médico\t\t\t\t\r\n' +
    '1000002\t99203\tOffice visit, longer\tOFFICE VISIT LONGER\tOFF LONG\t\t\t\t\t\t\r\n' +
    '1000003\t0001F\tA measure\tMEASURE\tMEAS\t\t\t\t\t\t\r\n' +
    '1000004\t0042T\tA new procedure\tNEW PROCEDURE\tNEW PROC\t\t\t\t\t\t\r\n' +
    '1000005\t0002U\tA proprietary lab test\tPROPRIETARY LAB TEST\tPROP LAB\tA lab test\t\t20270101\tThe Test\tThe Lab\tThe Maker\r\n' +
    '1000006\t0002M\tAn algorithm\tALGORITHM\tALG\t\t\t\t\t\t\r\n' +
    '1000007\t86674\tAn antibody test\tANTIBODY TEST\tANTIBODY\t\t\t\t\t\t\r\n');
  write(`${PRIMARY}/ClinicianDescriptor.txt`, NOTICE + 'Concept Id\tCPT Code\tClinician Descriptor Id\tClinician Descriptor\r\n' +
    '1000001\t99202\t2000001\tVisit one\r\n1000001\t99202\t2000002\tVisit two\r\n');
  write(`${PRIMARY}/Modifiers.txt`, NOTICE + MODIFIER_COLUMNS +
    `3000001\t25\tI\t\tSeparate Service\tIt may be necessary.\tModifiers/${ASC}\r\n` +
    '3000002\t95\tI\t\tTelemedicine\tBy video.\tModifiers\r\n' +
    '3000003\tP1\tI\t\tA healthy patient\t\tAnesthesia Physical Status Modifiers\r\n' +
    `3000004\t73\tI\t\tDiscontinued\tBefore anesthesia.\t${ASC}/CPT Level I Modifiers\r\n` +
    '3000005\t1P\tI\t\tExclusion\tReasons.\tCategory II Modifiers\r\n' +
    '3000006\tLT\tII\t\tLeft side\t\tLevel II (HCPCS/National) Modifiers\r\n');
  // no copyright notice on this one, as distributed. 86674 was deleted in 1977 and is a code again;
  // 0054T was deleted twice
  write(`${PRIMARY}/Historically Deleted Codes.txt`, '﻿CPT Code\tYear Deleted\tDescriptor\r\n' +
    '0054T\t2026\tA later procedure\r\n0001A\t2023\tAn old vaccination\r\n86674\t1977\tAn old technique\r\n0054T\t2008\tAn earlier procedure\r\n');
  // the Legacy Format has its own copies: none is read
  write('Legacy Format/Clinician Descriptors/ClinicianDescriptor.txt', 'Concept Id\tCPT Code\tClinician Descriptor Id\tClinician Descriptor\r\n1000001\t99202\t2000001\tNot this one\r\n');
  write('Legacy Format/LONGULT.txt', NOTICE + '99202\tNot this one either\r\n');
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'cpt-release-'));
  release = path.join(dir, 'release');
  dest = path.join(dir, 'cpt.db');
  makeRelease();
  summary = await importCptV2({ source: release, dest, version: '2027-1', overwrite: true, log: () => {} });
  db = new Database(dest, { readonly: true });
}, 60000);

afterAll(() => {
  if (db) db.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

const literals = (code) => db.prepare(`SELECT p.code AS name, l.value FROM literal l JOIN property p ON p.id = l.property_id
  JOIN concept c ON c.id = l.subject_id WHERE c.code = ? AND p.code <> 'modifier' ORDER BY p.id`).all(code).map((r) => `${r.name}=${r.value}`);
const designations = (code) => db.prepare(`SELECT u.code AS type, i.language, i.text FROM item i JOIN item_use u ON u.use_id = i.use_id
  JOIN concept c ON c.id = i.concept_id WHERE c.code = ? ORDER BY i.id`).all(code).map((r) => `${r.type}/${r.language}=${r.text}`);
const concept = (code) => db.prepare('SELECT display, active FROM concept WHERE code = ?').get(code);

test('the codes, then the modifiers, then the deleted codes; the version and copyright', () => {
  expect(db.prepare('SELECT code FROM concept ORDER BY id').pluck().all().sort()).toEqual(
    ['99202', '99203', '0001F', '0042T', '0002U', '0002M', '86674', '25', '95', 'P1', '73', '1P', 'LT', '0001A', '0054T'].sort());
  expect(summary.importer).toMatchObject({ concepts: 15, codes: 9, modifiers: 6, inactive: 2, reusedCodes: 1 });
  expect(db.prepare('SELECT version FROM code_system WHERE cs_id = 1').pluck().get()).toBe('2027-1');
  expect(JSON.parse(db.prepare('SELECT resource FROM code_system WHERE cs_id = 1').pluck().get()).copyright).toBe(copyrightOf(2027));
  expect(copyrightOf(2027)).toMatch(/CPT® Copyright 2026 American Medical Association/);
});

test('a code: its long descriptor is the display, the others designations by type; Spanish is consumer in es', () => {
  expect(concept('99202')).toEqual({ display: 'Office visit, new', active: 1 });
  expect(designations('99202')).toEqual(['medium/en=OFFICE VISIT NEW', 'short/en=OFF NEW', 'consumer/en=Seeing the doctor', 'consumer/es=Ver al médico',
    'clinician/en=Visit one', 'clinician/en=Visit two']);
  expect(designations('99203')).toEqual(['medium/en=OFFICE VISIT LONGER', 'short/en=OFF LONG']);
});

test('a code\'s kind is from its last character', () => {
  expect(literals('99202')).toEqual(['kind=cat-I']);
  expect(literals('0001F')).toEqual(['kind=cat-II']);
  expect(literals('0042T')).toEqual(['kind=cat-III']);
  expect(literals('0002U')).toEqual(['kind=pla']);
  expect(literals('0002M')).toEqual(['kind=amaaa']);
});

test('a modifier: its name is the display, its description the definition; kind and mod-* from its section', () => {
  expect(concept('25').display).toBe('Separate Service');
  expect(db.prepare("SELECT i.text FROM item i JOIN concept c ON c.id = i.concept_id WHERE c.code = '25' AND i.kind = 1").pluck().all()).toEqual(['It may be necessary.']);
  expect(literals('25')).toEqual(['kind=mod', 'mod-cat-I-and-III=1', 'mod-hou=1']);
  expect(literals('95')).toEqual(['kind=mod', 'mod-cat-I-and-III=1']);
  expect(literals('P1')).toEqual(['kind=mod', 'mod-aps=1']);
  expect(literals('73')).toEqual(['kind=mod', 'mod-hou=1']);
  expect(literals('1P')).toEqual(['kind=mod', 'mod-cat-II=1']);
  expect(literals('LT')).toEqual(['kind=mod-hcpcs']);
});

test('deleted codes are inactive, with their latest descriptor; a code that is a code again is active', () => {
  expect(concept('0001A')).toEqual({ display: 'An old vaccination', active: 0 });
  expect(literals('0001A')).toEqual(['kind=cat-I']);
  expect(concept('0054T')).toEqual({ display: 'A later procedure', active: 0 });
  expect(concept('86674')).toEqual({ display: 'An antibody test', active: 1 });
});

describe('a fragment', () => {
  test('only the codes of the public fragment, as content fragment; the ones the release lacks are named', async () => {
    const warnings = [];
    const file = path.join(dir, 'cpt-2027-fragment.db');
    const s = await importCptV2({ source: release, dest: file, version: '2027', fragment: true, overwrite: true, log: () => {}, warn: (m) => warnings.push(m) });
    expect(s.importer).toMatchObject({ fragment: true, concepts: 7, inactive: 1 });
    const f = new Database(file, { readonly: true });
    try {
      expect(f.prepare('SELECT code FROM concept ORDER BY code').pluck().all()).toEqual(['0001A', '1P', '25', '95', '99202', '99203', 'P1']);
      expect(f.prepare('SELECT content FROM code_system WHERE cs_id = 1').pluck().get()).toBe('fragment');
      expect(JSON.parse(f.prepare('SELECT resource FROM code_system WHERE cs_id = 1').pluck().get()).content).toBe('fragment');
    } finally { f.close(); }
    expect(warnings.join()).toMatch(/does not have these codes of the fragment: 99252, F1/);
    expect(FRAGMENT_CODES).toEqual(['99202', '99203', '99252', '0001A', '25', '95', 'P1', '1P', 'F1']);
  });

  test('the file name says which it is', async () => {
    await expect(importCptV2({ source: release, dest: path.join(dir, 'cpt-2027-part.db'), version: '2027', fragment: true, overwrite: true, log: () => {} }))
      .rejects.toThrow(/a fragment's file name has "fragment" in it/);
    await expect(importCptV2({ source: release, dest: path.join(dir, 'cpt-fragment-2027.db'), version: '2027', overwrite: true, log: () => {} }))
      .rejects.toThrow(/is named as a fragment/);
  });
});

describe('what the importer refuses', () => {
  const run = (cfg) => importCptV2({ source: release, dest: path.join(dir, 'refused.db'), version: '2027', overwrite: true, log: () => {}, ...cfg });
  const withFile = async (rel, text, fn) => {
    const p = path.join(release, rel);
    const before = fs.readFileSync(p);
    if (text == null) fs.rmSync(p); else fs.writeFileSync(p, text);
    try { await fn(); } finally { fs.writeFileSync(p, before); }
  };

  test('a folder without the Current Format files', async () => {
    await expect(run({ source: path.join(release, 'Legacy Format') })).rejects.toThrow(/ConsolidatedCodeList.txt not found/);
  });

  test('a version that is not YYYY or YYYY-N', async () => {
    await expect(run({ version: undefined })).rejects.toThrow(/no version/);
    for (const v of ['27', '2027.1', '2027-', '2027-1.1', 'CPT 2027']) await expect(run({ version: v })).rejects.toThrow(/is not a CPT version/);
  });

  test('a line with the wrong number of columns', async () => {
    await withFile(`${PRIMARY}/ConsolidatedCodeList.txt`, NOTICE + CODE_COLUMNS + '1000001\t99202\tOffice visit, new\r\n', () =>
      expect(run({})).rejects.toThrow(/ConsolidatedCodeList.txt line 7 has 3 columns, not 11/));
  });

  test('a file without its column names', async () => {
    await withFile(`${PRIMARY}/ConsolidatedCodeList.txt`, NOTICE + '1000001\t99202\tOffice visit, new\r\n', () =>
      expect(run({})).rejects.toThrow(/has no row of column names/));
  });

  test('a code ending in a letter it has no kind for', async () => {
    await withFile(`${PRIMARY}/ConsolidatedCodeList.txt`, NOTICE + CODE_COLUMNS + '1000001\t0001Z\tSomething new\tNEW\tNEW\t\t\t\t\t\t\r\n', () =>
      expect(run({})).rejects.toThrow(/0001Z ends with a letter this importer has no kind for/));
  });

  test('a modifier section it does not know', async () => {
    await withFile(`${PRIMARY}/Modifiers.txt`, MODIFIER_COLUMNS + '3000001\t25\tI\t\tName\t\tA New Section\r\n', () =>
      expect(run({})).rejects.toThrow(/modifier 25 is in a section this importer does not know: "A New Section"/));
    expect(fs.existsSync(path.join(dir, 'refused.db'))).toBe(false);
  });

  test('a clinician descriptor for a code the code list does not have is left out, with a warning', async () => {
    const warnings = [];
    await withFile(`${PRIMARY}/ClinicianDescriptor.txt`, 'Concept Id\tCPT Code\tClinician Descriptor Id\tClinician Descriptor\r\n1\t99999\t2\tWho knows\r\n', async () => {
      const s = await run({ warn: (m) => warnings.push(m) });
      expect(s.importer.descriptorCodesNotListed).toBe(1);
    });
    expect(warnings.join()).toMatch(/descriptors for 1 codes that ConsolidatedCodeList.txt does not list \(not imported\): 99999/);
  });

  test('without the deleted codes file it warns, and the file has no inactive codes', async () => {
    const warnings = [];
    await withFile(`${PRIMARY}/Historically Deleted Codes.txt`, null, async () => {
      const s = await run({ warn: (m) => warnings.push(m) });
      expect(s.importer.inactive).toBe(0);
    });
    expect(warnings.join()).toMatch(/no inactive codes/);
  });
});
