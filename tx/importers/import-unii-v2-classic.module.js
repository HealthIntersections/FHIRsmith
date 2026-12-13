'use strict';

// FHIRsmith classic UNII db (import-unii.module.js, served by tx/cs/cs-unii.js) -> a terminology
// file (sqlite-v2 provider). What is read, and how it maps:
//   UniiVersion    the version (code_system.version and release_date).
//   Unii           concepts, all active (cs-unii.js has no status), numbered in UniiKey order:
//                  cs-unii.js walks the whole system in that order, and the file's default
//                  expansion order (concept id) keeps it. display = Display, trimmed (the "Display
//                  Name" column of the source file). Older source files have no such column and
//                  Display is NULL: cs-unii.js then gives no display designation, and expansions
//                  show its first designation, so the display is the first UniiDesc text.
//   UniiDesc       designations, in UniiDescKey order: language en, no use, not preferred; texts
//                  trimmed, blank ones skipped, a repeat of a text the concept already has dropped
//                  (cs-unii.js lists each text once). The Type column (sys, cn, cd, bn, of, mn) is
//                  not reported by cs-unii.js and is not carried.
// The FHIR reading: no properties, filters, status or search; version matching by prefix; an
// unknown code is UNII_CODE_NOT_FOUND (compatibility.unknownCodeMessageId). Where Display has
// values, compatibility.displayDesignation always: cs-unii.js lists its display and then every
// other text, a text equal to the display included. Without displays, the designations only (no
// member). A file where only some codes have a Display is served as one with displays: a code
// without one then lists its first text twice (once as the display designation, preferred).

const fs = require('fs');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const Database = require('../../library/sql/better-sqlite3');
const { BaseTerminologyModule } = require('./tx-import-base');
const { TerminologyBuilder } = require('./sqlite-v2/builder');

const UNII = 'http://fdasis.nlm.nih.gov';

/** @param {object} cfg { source (classic .db), dest, version (default: UniiVersion), overwrite, log } */
async function importUniiV2FromClassic(cfg) {
  const log = cfg.log || console.log;
  if (!fs.existsSync(cfg.source)) throw new Error(`classic UNII db not found: ${cfg.source}`);
  const src = new Database(cfg.source, { readonly: true, fileMustExist: true });
  let b = null;
  try {
    const tables = new Set(src.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name));
    for (const t of ['Unii', 'UniiDesc', 'UniiVersion']) {
      if (!tables.has(t)) throw new Error(`not a classic UNII db (no ${t} table): ${cfg.source}`);
    }
    const stored = (src.prepare('SELECT Version FROM UniiVersion').pluck().get() || '').trim();
    const version = cfg.version || stored;
    if (!version) throw new Error('no version: pass one (the classic UniiVersion is empty)');
    if (cfg.version && stored && cfg.version !== stored) {
      throw new Error(`version ${cfg.version} given, but the classic db says ${stored}`);
    }

    b = new TerminologyBuilder(cfg.dest, { overwrite: cfg.overwrite, log, importer: 'unii-v2-classic' });
    b.addSource(cfg.source);
    b.codeSystem({
      uri: UNII, version, name: 'UNII Codes', description: 'UNII Codes', releaseDate: version,
      caseSensitive: true, defaultLanguage: 'en',
      resource: { resourceType: 'CodeSystem', id: 'x-unii', url: UNII, version, name: 'UNII Codes', status: 'active', content: 'complete' },
    });
    const stats = { concepts: 0, withDisplay: 0, displayFromFirstName: 0, designations: 0, repeatsDropped: 0, blankSkipped: 0 };

    // classic UniiKey -> staging index
    const idx = new Map();
    await b.stage('read Unii', async () => {
      for (const r of src.prepare('SELECT UniiKey, Code, Display FROM Unii ORDER BY UniiKey').iterate()) {
        const code = (r.Code || '').trim();
        if (!code) throw new Error(`Unii row ${r.UniiKey} has no code`);
        const display = (r.Display || '').trim() || null;
        if (display) stats.withDisplay++;
        idx.set(r.UniiKey, b.concept(code, { display, sortKey: r.UniiKey }));
        stats.concepts++;
      }
      return stats.concepts;
    });

    await b.stage('read UniiDesc', async () => {
      let key = null, seen = new Set();
      for (const r of src.prepare('SELECT UniiKey, Display FROM UniiDesc ORDER BY UniiKey, UniiDescKey').iterate()) {
        const i = idx.get(r.UniiKey);
        if (i === undefined) continue;
        if (r.UniiKey !== key) { key = r.UniiKey; seen = new Set(); }
        const text = (r.Display || '').trim();
        if (!text) { stats.blankSkipped++; continue; }
        if (seen.has(text)) { stats.repeatsDropped++; continue; }
        seen.add(text);
        // no Display: the first text is the display (expand.js shows cs-unii.js's first
        // designation for a code whose display is empty)
        if (b.display[i] == null) { b.setDisplay(i, text); stats.displayFromFirstName++; }
        b.item(i, { language: 'en', text });
        stats.designations++;
      }
      return stats.designations;
    });

    // cs-unii.js lists its display (where Display has one) and then every other text: with
    // displays, the display designation and then every designation; without (an older source
    // file), the designations only
    const compatibility = { unknownCodeMessageId: { id: 'UNII_CODE_NOT_FOUND', params: ['code'] } };
    if (stats.withDisplay > 0) compatibility.displayDesignation = 'always';
    b.reading({ meta: { version: { match: 'prefix' }, compatibility }, filters: [] });
    return b.finish(stats);
  } catch (e) {
    // the stage and build files go; an existing destination is left as it was
    if (b) b.abort();
    throw e;
  } finally {
    src.close();
  }
}

class UniiV2ClassicModule extends BaseTerminologyModule {
  getName() { return 'unii-v2-classic'; }
  getDescription() { return 'FHIRsmith classic UNII db -> SQLite terminology file (sqlite-v2 provider)'; }
  getSupportedFormats() { return ['sqlite']; }

  registerCommands(cmd) {
    const version = { arg: 'version', help: 'checked against the classic UniiVersion (default: its version)', oldFlag: 'unii-version' };
    addCommonOptions(cmd.command('import')
      .description('Convert a classic FHIRsmith UNII .db into a terminology file')
      .requiredOption('-s, --source <file>', 'classic UNII .db (made by tx-import unii)')
      .requiredOption('-d, --dest <file>', 'destination .db'), version)
      .action(importAction(this, async (o) => {
        const c = await resolveCommonOptions(o, version);
        const s = await importUniiV2FromClassic({ source: o.source, dest: o.dest, version: c.version,
          overwrite: c.overwrite, log: (m) => this.logInfo(m) });
        this.logSuccess(`${s.concepts.toLocaleString()} concepts -> ${o.dest}`);
      }));
  }
}

module.exports = { UniiV2ClassicModule, importUniiV2FromClassic };
