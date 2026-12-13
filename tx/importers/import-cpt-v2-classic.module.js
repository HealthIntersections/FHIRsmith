'use strict';

// FHIRsmith classic CPT db (the file tx/cs/cs-cpt.js serves; tx/data/cpt-fragment.db has its
// shape) -> a terminology file, served by the sqlite-v2 reader with the grammar `cpt`
// (tx/sqlite-v2/cpt.js). What is read, and how it maps:
//   Information    `version` is the file's version (code_system.version).
//   Concepts       concepts, in the table's row order (cs-cpt.js's conceptList: the order of the
//                  whole system and of every filter, kept as concept id order). Every concept is
//                  active. `modifier` = 1 is the literal modifier 'true', anything else 'false'
//                  (cs-cpt.js's modifierList / baseList: the filter `modifier`); the literal is
//                  never reported ($lookup does not list it).
//   Properties     a literal per row, its property named by `name` (kind; telemedicine where the
//                  file has it), in row order: literal.seq is the row's place, and meta
//                  order.literals `stored` lists a concept's values in that order, as cs-cpt.js's
//                  $lookup does (`25`: kind general before cat-1). `kind` = metadata is
//                  notSelectable (cs-cpt.js isAbstract), through meta conceptStatus.
//   Designations   an item per row, language en, use the row's `type` (display, upper, med,
//                  short, consumer, clinician), in row order (cs-cpt.js's designation order);
//                  the item of type display is the preferred one. The concept's display is the
//                  text of its first row (cs-cpt.js display: designations[0], which is not a
//                  `display` row for a code that has none), and that text is also the concept's
//                  definition (a kind 1 item without a use: cs-cpt.js definition is display).
// The reading reproduces cs-cpt.js: filters kind (exact), modifier and modified (the grammar),
// expansions limited to 1000 codes, designations with no use, $lookup listing the copyright and
// each typed designation, code_system.compositional (expressions: no expansion is closed).

const fs = require('fs');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const Database = require('../../library/sql/better-sqlite3');
const { BaseTerminologyModule } = require('./tx-import-base');
const { TerminologyBuilder } = require('./sqlite-v2/builder');

const CPT = 'http://www.ama-assn.org/go/cpt';
// what cs-cpt.js's $lookup lists as the property `copyright`
const COPYRIGHT = 'This response content from CPT, which is copyright © 2002+ American Medical Association, and distributed by agreement between AMA and HL7.';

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
    b.codeSystem({ uri: CPT, version, name: 'CPT', defaultLanguage: 'en', caseSensitive: true, compositional: true,
      resource: { resourceType: 'CodeSystem', id: 'x-cpt' + version, url: CPT, version, name: 'CPT', status: 'active',
        content: 'complete', copyright: COPYRIGHT } });
    const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'string' });
    const modifier = b.property({ code: 'modifier', shape: 'literal', fhirType: 'string', lookup: 'never', expansion: 'never' });
    const stats = { concepts: 0, modifiers: 0, propertyRowsSkipped: 0, designationRowsSkipped: 0, conceptsWithoutText: 0 };

    // each code's first Designations row: its display (cs-cpt.js designations[0])
    const first = new Map();
    for (const r of src.prepare('SELECT code, value FROM Designations ORDER BY rowid').iterate()) {
      if (!first.has(r.code)) first.set(r.code, r.value);
    }

    await b.stage('read Concepts', async () => {
      for (const r of src.prepare('SELECT code, modifier FROM Concepts ORDER BY rowid').iterate()) {
        const text = first.get(r.code);
        // sortKey: the row's place, so concept ids keep the table's order
        const c = b.concept(r.code, { display: text ?? null, sortKey: stats.concepts });
        const mod = r.modifier === 1;
        b.literal(c, modifier, mod ? 'true' : 'false');
        if (mod) stats.modifiers++;
        if (text == null) stats.conceptsWithoutText++;
        else b.item(c, { kind: 1, language: 'en', text, preferred: true });
        stats.concepts++;
      }
      return stats.concepts;
    });

    await b.stage('read Properties', async () => {
      let n = 0;
      const props = new Map([['kind', kind]]);
      for (const r of src.prepare('SELECT rowid, code, name, value FROM Properties ORDER BY rowid').iterate()) {
        const c = b.idx(r.code);
        if (c === undefined || !r.name) { stats.propertyRowsSkipped++; continue; }
        if (!props.has(r.name)) props.set(r.name, b.property({ code: r.name, shape: 'literal', fhirType: 'string' }));
        b.literal(c, props.get(r.name), r.value, { seq: r.rowid });
        n++;
      }
      return n;
    });

    await b.stage('read Designations', async () => {
      let n = 0;
      for (const r of src.prepare('SELECT code, type, value FROM Designations ORDER BY rowid').iterate()) {
        const c = b.idx(r.code);
        if (c === undefined) { stats.designationRowsSkipped++; continue; }
        b.item(c, { language: 'en', use: { code: r.type, display: r.type }, text: r.value, preferred: r.type === 'display' });
        n++;
      }
      return n;
    });

    b.reading({
      meta: {
        conceptStatus: [{ property: 'kind', values: { metadata: ['notSelectable'] } }],
        order: { literals: ['stored'] },
        expansionLimits: { maxCodes: 1000 },
        version: { match: 'prefix' },
        grammar: 'cpt',
        compatibility: { designationUse: 'none', typedDesignationsInLookup: true, lookupListsCopyright: true },
      },
      filters: [
        { code: 'kind', operators: ['='], reads: 'kind', valueCase: 'exact' },
        { code: 'modifier', operators: ['='], reads: 'modifier', allowedValues: ['true', 'false'] },
        { code: 'modified', operators: ['='], reads: 'grammar', allowedValues: ['true', 'false'] },
      ],
    });
    return b.finish(stats);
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
