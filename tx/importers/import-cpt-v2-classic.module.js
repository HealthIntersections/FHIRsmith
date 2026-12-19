'use strict';

// FHIRsmith classic CPT db (the file the retired cpt: source served, made by org.hl7.fhir.core's
// CPTImporter; tx/data/cpt-fragment.db has its shape) -> a terminology file, served by the sqlite-v2
// reader with the grammar `cpt` (tx/sqlite-v2/cpt.js). For a release whose AMA files aren't at hand:
// the importer for a release is cpt-v2 (import-cpt-v2.module.js), and both write the code system as
// "Using CPT with HL7 Standards" describes it (cpt-v2-common.js). What the classic db has is read
// into that:
//   Information    `version` is the file's version.
//   Concepts       the concepts, in the table's row order; `modifier` = 1 is a modifier.
//   Properties     `kind`, of a modifier: general -> mod-cat-I-and-III, cat-1 -> mod-hou,
//                  physical-status -> mod-aps, cat-2 -> mod-cat-II, hcpcs -> the kind mod-hcpcs.
//                  A code's kind is from its last character (the classic db knew only `code` and
//                  `cat-2`); a concept of kind `metadata` is not a code, and is left out.
//                  telemedicine and orthopox are not read (the page has nothing for them yet).
//   Designations   `display` is the display (else the first row); med -> medium, short, consumer,
//                  clinician; `upper` is not read. A modifier's display was its name, `: `, and its
//                  description: it is split there into display and definition.
// The classic db has no deleted codes and no Spanish descriptors, so neither has the file.

const fs = require('fs');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const Database = require('../../library/sql/better-sqlite3');
const { BaseTerminologyModule } = require('./tx-import-base');
const { TerminologyBuilder } = require('./sqlite-v2/builder');
const { kindOfCode, writeCptTerminology } = require('./cpt-v2-common');

/** a classic modifier kind -> the mod-* property it means */
const MODIFIER_FLAGS = new Map([['general', 'mod-cat-I-and-III'], ['cat-1', 'mod-hou'], ['physical-status', 'mod-aps'], ['cat-2', 'mod-cat-II']]);
/** classic designation type -> descriptor type */
const USES = new Map([['med', 'medium'], ['short', 'short'], ['consumer', 'consumer'], ['clinician', 'clinician']]);

/** @param {object} cfg { source (classic .db), dest, version (default: Information version), overwrite, log } */
async function importCptV2FromClassic(cfg) {
  const log = cfg.log || console.log;
  if (!fs.existsSync(cfg.source)) throw new Error(`classic CPT db not found: ${cfg.source}`);
  const src = new Database(cfg.source, { readonly: true, fileMustExist: true });
  let b = null;
  try {
    const tables = new Set(src.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name));
    for (const t of ['Information', 'Concepts', 'Properties', 'Designations']) {
      if (!tables.has(t)) throw new Error(`not a classic CPT db (no ${t} table): ${cfg.source}`);
    }
    const info = src.prepare("SELECT value FROM Information WHERE name = 'version'").pluck().get();
    const version = cfg.version || info;
    if (!version) throw new Error('no version: pass one (the classic Information has no version)');
    if (cfg.version && info && cfg.version !== info) throw new Error(`version ${cfg.version} given, but the classic db says ${info}`);

    b = new TerminologyBuilder(cfg.dest, { overwrite: cfg.overwrite, log, importer: 'cpt-v2-classic' });
    b.addSource(cfg.source);
    const kinds = new Map();
    for (const r of src.prepare("SELECT code, value FROM Properties WHERE name = 'kind' ORDER BY rowid").iterate()) {
      if (!kinds.has(r.code)) kinds.set(r.code, []);
      kinds.get(r.code).push(r.value);
    }
    const rows = new Map();
    for (const r of src.prepare('SELECT code, type, value FROM Designations ORDER BY rowid').iterate()) {
      if (!rows.has(r.code)) rows.set(r.code, []);
      rows.get(r.code).push(r);
    }
    const stats = { conceptsLeftOut: 0 };
    const concepts = function* () {
      for (const r of src.prepare('SELECT code, modifier FROM Concepts ORDER BY rowid').iterate()) {
        const old = kinds.get(r.code) || [];
        const texts = rows.get(r.code) || [];
        const text = (texts.find((d) => d.type === 'display') || texts[0] || {}).value;
        // (metadata: the kinds and designation types as concepts; no text: nothing to show)
        if (old.includes('metadata') || !text) { stats.conceptsLeftOut++; continue; }
        const designations = texts.filter((d) => USES.has(d.type)).map((d) => ({ use: USES.get(d.type), language: 'en', text: d.value }));
        if (r.modifier === 1) {
          const at = old.includes('hcpcs') || old.includes('physical-status') ? -1 : text.indexOf(': ');
          yield { code: r.code, kind: old.includes('hcpcs') ? 'mod-hcpcs' : 'mod', flags: old.filter((k) => MODIFIER_FLAGS.has(k)).map((k) => MODIFIER_FLAGS.get(k)),
            display: at > 0 ? text.substring(0, at) : text, definition: at > 0 ? text.substring(at + 2).trim() : null, designations };
        } else {
          const kind = kindOfCode(r.code);
          if (!kind) throw new Error(`${r.code} ends with a letter this importer has no kind for`);
          yield { code: r.code, kind, display: text, designations };
        }
      }
    };
    return await writeCptTerminology(b, version, concepts(), stats);
  } catch (e) {
    // the stage and build files go; an existing destination is left as it was
    if (b) b.abort();
    throw e;
  } finally {
    src.close();
  }
}

class CptV2ClassicModule extends BaseTerminologyModule {
  getName() { return 'cpt-v2-classic'; }
  getDescription() { return 'FHIRsmith classic CPT db -> SQLite terminology file (sqlite-v2 provider)'; }
  getSupportedFormats() { return ['sqlite']; }

  registerCommands(cmd) {
    const version = { arg: 'version', help: 'checked against the classic Information (default: its version)', oldFlag: 'cpt-version' };
    addCommonOptions(cmd.command('import')
      .description('Convert a classic FHIRsmith CPT .db into a terminology file')
      .requiredOption('-s, --source <file>', 'classic CPT .db (e.g. CodeSystem-cpt-2023.db)')
      .requiredOption('-d, --dest <file>', 'destination .db'), version)
      .action(importAction(this, async (o) => {
        const c = await resolveCommonOptions(o, version);
        const s = await importCptV2FromClassic({ source: o.source, dest: o.dest, version: c.version,
          overwrite: c.overwrite, log: (m) => this.logInfo(m) });
        this.logSuccess(`${s.concepts.toLocaleString()} concepts -> ${o.dest}`);
      }));
  }
}

module.exports = { CptV2ClassicModule, importCptV2FromClassic };
