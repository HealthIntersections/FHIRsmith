'use strict';

// An AMA CPT release (the unzipped "CPT Standard" data files, as distributed: nothing is edited
// first) -> a terminology file, served by the sqlite-v2 reader with the grammar `cpt`
// (tx/sqlite-v2/cpt.js), as "Using CPT with HL7 Standards" describes the code system
// (cpt-v2-common.js says how, and what it adds).
//
// The source is the release folder (or its `Current Format` folder). The files of
// `Current Format/Primary Data Files` are read, found by name anywhere under the source (the copy
// under `Current Format` where there are two). The `Legacy Format` files are not read: they lack
// codes the Current Format has (2027: 34 Category III codes), the PLA codes are in a file of their
// own, and they have no Spanish descriptors.
//   ConsolidatedCodeList.txt        the codes, in this order: display (Long), and designations
//                                   medium, short, consumer (en), consumer (es, Spanish Consumer)
//   ClinicianDescriptor.txt         designation clinician (several per code); a descriptor for a
//                                   code the code list does not have is left out, with a warning
//   Modifiers.txt                   the modifiers: display is the Modifier Name, definition the
//                                   Modifier Description; kind and the mod-* properties from the
//                                   section (MODIFIER_SECTIONS)
//   Historically Deleted Codes.txt  the codes the AMA has deleted, inactive: display is the
//                                   descriptor (optional: releases before 2025 have none). A code
//                                   deleted more than once has its latest descriptor. A code that
//                                   is in the code list too was deleted and later given to
//                                   something else (313 of them in 2027, most deleted in the
//                                   1970s): it is the current code, and active
// Each file starts with the AMA's copyright notice, then a row of column names: the columns are
// found by name. After that row, a line that is not data is an error.
//
// With `fragment`, only the few codes HL7 may publish are written (cpt-v2-common.js
// FRAGMENT_CODES), as content `fragment`: the file a server without a CPT licence falls back to
// (`cpt-v2:cpt-2027.db|cpt-2027-fragment.db`). Name it with `fragment`: the server syndicates a
// CPT file only when its name says it is one.
//
// A code's kind is from its last character (cpt-v2-common.js kindOfCode). Not imported, because
// the page has nothing for them yet: the telemedicine codes (Appendix P, which the release has
// only as a PDF) and the orthopoxvirus codes.

const fs = require('fs');
const path = require('path');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const { BaseTerminologyModule } = require('./tx-import-base');
const { TerminologyBuilder } = require('./sqlite-v2/builder');
const { isCode, isModifierCode, kindOfCode, checkVersion, writeCptTerminology } = require('./cpt-v2-common');

const SECTION_ASC = 'Modifiers Approved for Ambulatory Surgery Center (ASC) Hospital Outpatient Use';
/** Modifiers.txt `Section (Main Section)` -> the modifier's kind and the mod-* properties that are true */
const MODIFIER_SECTIONS = new Map([
  ['Modifiers', { kind: 'mod', flags: ['mod-cat-I-and-III'] }],
  [`Modifiers/${SECTION_ASC}`, { kind: 'mod', flags: ['mod-cat-I-and-III', 'mod-hou'] }],
  ['Anesthesia Physical Status Modifiers', { kind: 'mod', flags: ['mod-aps'] }],
  [`${SECTION_ASC}/CPT Level I Modifiers`, { kind: 'mod', flags: ['mod-hou'] }],
  ['Category II Modifiers', { kind: 'mod', flags: ['mod-cat-II'] }],
  ['Level II (HCPCS/National) Modifiers', { kind: 'mod-hcpcs', flags: [] }],
]);

/** a file's name as it is looked for: lower case, without spaces (2024: `Consolidated Code List.txt`) */
const nameKey = (name) => name.toLowerCase().split(' ').join('');

/** every file under dir, by name key */
function listFiles(dir, found = new Map()) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listFiles(p, found);
    else if (e.isFile()) {
      const k = nameKey(e.name);
      if (!found.has(k)) found.set(k, []);
      found.get(k).push(p);
    }
  }
  return found;
}

/** the one file of that name: the copy under `Current Format` when the release has it in both formats */
function pick(files, name, source, optional = false) {
  const all = files.get(nameKey(name)) || [];
  const preferred = all.filter((p) => path.resolve(p).split(path.sep).includes('Current Format'));
  const from = preferred.length ? preferred : all;
  if (from.length === 1) return from[0];
  if (from.length === 0) {
    if (optional) return null;
    throw new Error(`${name} not found under ${source}: the source is the release folder (the one that holds "Current Format"), of a release from 2024 on`);
  }
  throw new Error(`${name} found more than once under ${source}: ${from.join(', ')}`);
}

/**
 * The rows of a release file as objects by column name. The row of column names is the first
 * line with every one of `columns`; the lines before it are the copyright notice. Blank lines are
 * skipped; a line with another number of columns is an error. A column that has had another name
 * is given as a list, its current name first (the 2024 code list's `Code` is `CPT Code` since):
 * the row has it under the first
 */
function table(file, columns) {
  let text = fs.readFileSync(file, 'utf8');
  if (text.charCodeAt(0) === 0xFEFF) text = text.substring(1);
  const lines = text.split('\n').map((l) => (l.endsWith('\r') ? l.substring(0, l.length - 1) : l));
  let names = null;
  const rows = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const f = lines[i].split('\t').map((c) => c.trim());
    if (!names) {
      if (columns.every((c) => [].concat(c).some((n) => f.includes(n)))) {
        names = f.map((n) => { const c = columns.find((x) => Array.isArray(x) && x.includes(n)); return c ? c[0] : n; });
      }
      continue;
    }
    if (f.length !== names.length) throw new Error(`${file} line ${i + 1} has ${f.length} columns, not ${names.length}: ${lines[i].substring(0, 60)}`);
    const row = { line: i + 1 };
    names.forEach((n, k) => { row[n] = f[k]; });
    rows.push(row);
  }
  if (!names) throw new Error(`${file} has no row of column names (${columns.map((c) => [].concat(c)[0]).join(', ')})`);
  if (!rows.length) throw new Error(`${file} has no lines of data`);
  return rows;
}

/** @param {object} cfg { source (release folder), dest, version (YYYY or YYYY-N), fragment, overwrite, log, warn } */
async function importCptV2(cfg) {
  const log = cfg.log || console.log;
  const warn = cfg.warn || log;
  if (!cfg.version) throw new Error('no version: pass the release\'s (2027 for the annual release, 2027-1 for its first update)');
  checkVersion(cfg.version);
  if (cfg.fragment && !path.basename(cfg.dest).toLowerCase().includes('fragment')) {
    throw new Error(`a fragment's file name has "fragment" in it (the server syndicates a CPT file only when its name says it is a fragment): ${path.basename(cfg.dest)}`);
  }
  if (!cfg.fragment && path.basename(cfg.dest).toLowerCase().includes('fragment')) {
    throw new Error(`${path.basename(cfg.dest)} is named as a fragment, which the server would syndicate: use --fragment, or another name`);
  }
  if (!fs.existsSync(cfg.source) || !fs.statSync(cfg.source).isDirectory()) throw new Error(`CPT release folder not found: ${cfg.source}`);
  const files = listFiles(cfg.source);
  const src = {
    codes: pick(files, 'ConsolidatedCodeList.txt', cfg.source),
    clinician: pick(files, 'ClinicianDescriptor.txt', cfg.source),
    modifiers: pick(files, 'Modifiers.txt', cfg.source),
    deleted: pick(files, 'Historically Deleted Codes.txt', cfg.source, true),
  };

  const concepts = new Map();
  const stats = { reusedCodes: 0 };
  const codeOf = (file, r, column) => {
    const code = r[column];
    if (!isCode(code)) throw new Error(`${file} line ${r.line}: ${code.substring(0, 20)} is not a CPT code`);
    const kind = kindOfCode(code);
    if (!kind) throw new Error(`${file} line ${r.line}: ${code} ends with a letter this importer has no kind for`);
    return { code, kind };
  };

  for (const r of table(src.codes, [['CPT Code', 'Code'], 'Long', 'Medium', 'Short', 'Consumer'])) {
    const { code, kind } = codeOf(src.codes, r, 'CPT Code');
    if (concepts.has(code)) throw new Error(`${src.codes} line ${r.line}: ${code} is listed twice`);
    if (!r.Long) throw new Error(`${src.codes} line ${r.line}: ${code} has no long descriptor`);
    const designations = [];
    if (r.Medium) designations.push({ use: 'medium', language: 'en', text: r.Medium });
    if (r.Short) designations.push({ use: 'short', language: 'en', text: r.Short });
    if (r.Consumer) designations.push({ use: 'consumer', language: 'en', text: r.Consumer });
    if (r['Spanish Consumer']) designations.push({ use: 'consumer', language: 'es', text: r['Spanish Consumer'] });
    concepts.set(code, { code, kind, display: r.Long, designations });
  }
  log(`${concepts.size.toLocaleString()} codes in ${path.basename(src.codes)}`);

  const orphans = new Set();
  for (const r of table(src.clinician, [['CPT Code', 'Code'], 'Clinician Descriptor'])) {
    const c = concepts.get(r['CPT Code']);
    // (an update's code list is newer than its descriptor file: a code it has deleted still has descriptors there)
    if (!c) { orphans.add(r['CPT Code']); continue; }
    if (r['Clinician Descriptor']) c.designations.push({ use: 'clinician', language: 'en', text: r['Clinician Descriptor'] });
  }
  stats.descriptorCodesNotListed = orphans.size;
  if (orphans.size) warn(`${path.basename(src.clinician)} has descriptors for ${orphans.size} codes that ${path.basename(src.codes)} does not list (not imported): ${[...orphans].slice(0, 10).join(', ')}${orphans.size > 10 ? ', ...' : ''}`);

  for (const r of table(src.modifiers, ['Modifier Code', 'Modifier Name', 'Modifier Description', 'Section (Main Section)'])) {
    const code = r['Modifier Code'];
    if (!isModifierCode(code) || !r['Modifier Name']) throw new Error(`${src.modifiers} line ${r.line} is not a modifier: ${code.substring(0, 20)}`);
    const section = MODIFIER_SECTIONS.get(r['Section (Main Section)']);
    if (!section) throw new Error(`${src.modifiers} line ${r.line}: modifier ${code} is in a section this importer does not know: "${r['Section (Main Section)']}"`);
    if (concepts.has(code)) throw new Error(`${src.modifiers} line ${r.line}: modifier ${code} is listed twice`);
    concepts.set(code, { code, kind: section.kind, flags: section.flags, display: r['Modifier Name'], definition: r['Modifier Description'] || null, designations: [] });
  }

  if (src.deleted) {
    // the latest deletion of each code that is not a code now, in code order
    const latest = new Map();
    for (const r of table(src.deleted, [['CPT Code', 'Code'], 'Year Deleted', 'Descriptor'])) {
      const { code, kind } = codeOf(src.deleted, r, 'CPT Code');
      if (!r.Descriptor) throw new Error(`${src.deleted} line ${r.line}: ${code} has no descriptor`);
      const was = latest.get(code);
      if (!was || r['Year Deleted'] > was.year) latest.set(code, { code, kind, year: r['Year Deleted'], display: r.Descriptor });
    }
    for (const code of [...latest.keys()].sort()) {
      if (concepts.has(code)) { stats.reusedCodes++; continue; }
      const d = latest.get(code);
      concepts.set(code, { code, kind: d.kind, active: false, display: d.display, designations: [] });
    }
    log(`${(latest.size - stats.reusedCodes).toLocaleString()} deleted codes in ${path.basename(src.deleted)} (and ${stats.reusedCodes} that are codes again)`);
  } else {
    warn('No "Historically Deleted Codes.txt": the file has no inactive codes');
  }

  let b = null;
  try {
    b = new TerminologyBuilder(cfg.dest, { overwrite: cfg.overwrite, log, importer: 'cpt-v2' });
    for (const f of Object.values(src)) if (f) b.addSource(f);
    return await writeCptTerminology(b, cfg.version, concepts.values(), stats, { fragment: !!cfg.fragment, warn });
  } catch (e) {
    // the stage and build files go; an existing destination is left as it was
    if (b) b.abort();
    throw e;
  }
}

class CptV2Module extends BaseTerminologyModule {
  getName() { return 'cpt-v2'; }
  getDescription() { return 'AMA CPT release -> SQLite terminology file (sqlite-v2 provider)'; }
  getSupportedFormats() { return ['txt']; }

  registerCommands(cmd) {
    const version = { arg: 'version', help: 'the CPT release: 2027 (the annual release), 2027-1 (its first update)', oldFlag: 'cpt-version', required: true };
    addCommonOptions(cmd.command('import')
      .description('Import an AMA CPT release (the unzipped data files) into a terminology file')
      .requiredOption('-s, --source <dir>', 'the release folder (holds "Current Format")')
      .requiredOption('-d, --dest <file>', 'destination .db')
      .option('--fragment', 'write only the few codes HL7 may publish (the public CPT fragment)'), version)
      .action(importAction(this, async (o) => {
        const c = await resolveCommonOptions(o, version);
        const s = await importCptV2({ source: o.source, dest: o.dest, version: c.version, fragment: !!o.fragment,
          overwrite: c.overwrite, log: (m) => this.logInfo(m), warn: (m) => this.logWarning(m) });
        this.logSuccess(`${s.concepts.toLocaleString()} concepts -> ${o.dest}`);
      }));
  }
}

module.exports = { CptV2Module, importCptV2 };
