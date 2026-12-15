'use strict';

// SNOMED CT RF2 Snapshot -> a terminology file. RF2 parsing only; where each fact goes is the shared
// stage (sct-v2-common.js SnomedSink). What is read, from the Snapshot folder: sct2_Concept,
// sct2_Description and sct2_TextDefinition (every language), sct2_Relationship (inferred; stated is
// not read), sct2_RelationshipConcreteValues (active inferred rows), sct2_Identifier, the language
// refsets and every der2_*Refset_* file under Refset/ (rows on concepts and on descriptions; the
// module dependency refset as meta moduleDependencies). The license the edition is distributed under
// (-k, --license, required) goes in meta provenance.license.
//
// An extension distributed without the edition it extends (only the national modules' rows) is
// read over that edition (-b, --base, its unzipped RF2 release): the base's Snapshot first, then
// the extension's, whose row for a component replaces the base's row for it (sct-v2-common.js layers).

const path = require('path');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const { BaseTerminologyModule } = require('./tx-import-base');
const { tsvRows, firstLine } = require('./sqlite-v2/text');
const {
  SnomedSink, readLicenseFile, discover, layers, layeredRows, MODULE_DEPENDENCY, displayRefsetsFor, checkDisplayRefsets, isoDate, concrete, rf2DefaultLanguage,
  SCT, US_ENGLISH, INFERRED,
} = require('./sct-v2-common');
const { editionName } = require('../sct/editions');

// an alternate identifier has no id of its own: the scheme, the identifier and the concept
const identifierKey = (r) => `${r[4]}|${r[0]}|${r[5]}`;

/** @param {object} cfg { source, base (the edition an extension extends, if it is distributed without it), dest, edition, version (YYYYMMDD), versionUri, language, license (text), overwrite, log, normalForms } */
async function importSnomedV2(cfg) {
  const log = cfg.log || console.log;
  const src = discover(cfg.source, { partial: !!cfg.base });
  const base = cfg.base ? discover(cfg.base) : null;
  const list = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
  /** the files of a kind, the base edition's first (layers) */
  const read = (kind, keyOf) => layers(base ? list(base[kind]) : [], list(src[kind]), keyOf);
  const KINDS = ['concept', 'description', 'relationship', 'concrete', 'identifier', 'language', 'refset'];
  const versionUri = cfg.versionUri || `${SCT}/${cfg.edition}/version/${cfg.version}`;
  const ed = editionName(cfg.edition);
  const name = ed ? `SNOMED CT ${ed}` : `SNOMED CT edition ${cfg.edition}`;
  // the display refsets are known once the concepts are read: the sink gets them by reference
  const displayRefsets = [];
  const sink = new SnomedSink({
    dest: cfg.dest, overwrite: cfg.overwrite, log, importer: 'sct-v2', edition: cfg.edition,
    codeSystem: { uri: SCT, version: versionUri, name, title: name, releaseDate: isoDate(cfg.version),
      description: `SNOMED CT RF2 Snapshot, module ${cfg.edition}, version ${cfg.version}`, defaultLanguage: 'en-US' },
    displayRefsets, preferredRefset: US_ENGLISH, normalForms: cfg.normalForms, license: cfg.license,
  });
  try {
    const b = sink.b;
    for (const f of [base, src].filter(Boolean)) for (const k of KINDS) for (const p of list(f[k])) b.addSource(p);
    const stats = {};
    if (base) log(`extension ${cfg.source} over the base edition ${cfg.base}`);

    const meta = [];
    await sink.stage('parse concepts', async () => {
      for await (const c of layeredRows(await read('concept'))) meta.push(sink.concept(c[0], c[2] === '1'), c[3], c[4], c[1]);
      for (let k = 0; k < meta.length; k += 4) sink.conceptMeta(meta[k], sink.idx(meta[k + 1]), sink.idx(meta[k + 2]), isoDate(meta[k + 3]));
      return meta.length / 4;
    });
    const nConcepts = meta.length / 4;
    meta.length = 0;
    for (const c of displayRefsetsFor(cfg.edition)) if (sink.idx(c) !== undefined) displayRefsets.push(c);
    // an edition without any of its display refsets lists US English
    if (!displayRefsets.length) sink.displayContextsFallback = [US_ENGLISH];

    await sink.stage('parse language refsets', async () => {
      let n = 0;
      for await (const r of layeredRows(await read('language'))) {
        if (r[2] !== '1') continue;
        sink.languageMember(r[5], r[4], r[6]);
        n++;
      }
      return n;
    });
    // the cache importer's display refset check; a release has no defects to force past, so warnings only
    {
      const shown = checkDisplayRefsets(cfg.edition, displayRefsets, (r) => sink.langMembers.get(r), nConcepts);
      stats.displayRefsetWarnings = [...shown.fatal, ...shown.warnings];
      for (const w of stats.displayRefsetWarnings) log(`WARNING: ${w}`);
    }

    const activeLanguages = new Set();
    let orphanDescriptions = 0;
    await sink.stage('parse descriptions', async () => {
      let n = 0;
      for await (const r of layeredRows(await read('description'))) {
        const i = sink.idx(r[4]);
        if (i === undefined) { orphanDescriptions++; continue; }
        const active = r[2] === '1';
        sink.description({ key: r[0], id: r[0], concept: i, language: r[5], type: r[6], term: r[7], active });
        if (active) activeLanguages.add(String(r[5] || '').toLowerCase().split('-')[0]);
        n++;
      }
      sink.descriptionsDone();
      return n;
    });

    // the concrete-value attribute types (active inferred rows of known concepts), with the literal
    // type of each type's first row
    const concreteTypes = new Map();
    const concreteFiles = await read('concrete');
    for await (const r of layeredRows(concreteFiles)) {
      if (r[2] === '1' && r[8] === INFERRED && sink.idx(r[4]) !== undefined && !concreteTypes.has(r[7])) concreteTypes.set(r[7], concrete(r[5]).fhirType);
    }
    sink.setConcreteTypes(concreteTypes);
    await sink.stage('parse relationships', async () => {
      let n = 0;
      for await (const r of layeredRows(await read('relationship'))) {
        sink.relationship(sink.idx(r[4]), sink.idx(r[5]), r[7], Number(r[6]) || 0, r[2] === '1');
        n++;
      }
      return n;
    });
    // descriptions or relationships of concepts the source doesn't have: the mark of an extension
    // distributed without the edition it extends
    if (!base && (orphanDescriptions || sink.stats.relationshipsSkipped)) {
      log(`WARNING: ${orphanDescriptions} description(s) and ${sink.stats.relationshipsSkipped} relationship(s) refer to concepts the source doesn't have, and were left out. ` +
        'If this is an extension, import it with --base <the RF2 directory of the edition it extends>');
    }
    await sink.stage('parse concrete values', async () => {
      let n = 0;
      for await (const r of layeredRows(concreteFiles)) {
        if (r[2] !== '1' || r[8] !== INFERRED) continue;
        sink.concreteValue(sink.idx(r[4]), r[7], Number(r[6]) || 0, r[5]);
        n++;
      }
      sink.concreteDone();
      return n;
    });

    await sink.stage('parse identifiers', async () => {
      let n = 0;
      for await (const r of layeredRows(await read('identifier', identifierKey), identifierKey)) {
        if (r[2] !== '1') continue;
        sink.identifier(r[4], r[0], r[5]);
        n++;
      }
      return n;
    });

    await sink.stage('parse refsets', async () => {
      let n = 0;
      for (const { file: f, skip } of await read('refset')) {
        // der2_<types>Refset_<Name>Snapshot...: <types> = one letter per extra column (c, i, s)
        const m = /^der2_([cis]*)Refset_/.exec(path.basename(f));
        const types = m ? m[1].split('') : [];
        const names = firstLine(f).split('\t').slice(6);
        const def = { names, types: types.length === names.length ? types : names.map(() => 's') };
        for await (const r of tsvRows(f)) {
          // a member the extension has replaces the base edition's row of it (an inactive one retires it)
          if (skip && skip.has(r[0])) continue;
          if (r[2] !== '1') continue;
          n++;
          if (r[4] === MODULE_DEPENDENCY) { sink.moduleDependency([r[3], r[5], r[6] || null, r[7] || null]); continue; }
          sink.refsetMember(r[4], r[5], def, names.length ? r.slice(6) : null, { time: r[1], module: r[3] });
        }
      }
      return n;
    });

    if (sink.displayContextsFallback) sink.displayRefsets.push(...sink.displayContextsFallback);
    const defLang = rf2DefaultLanguage(cfg, activeLanguages);
    if (defLang) b.systems[0].defaultLanguage = defLang;
    return sink.finish(stats);
  } catch (e) {
    // the stage and build files go; an existing destination is left as it was
    sink.abort();
    throw e;
  }
}

class SnomedV2Module extends BaseTerminologyModule {
  getName() { return 'snomed-v2'; }
  getDescription() { return 'SNOMED CT RF2 Snapshot -> SQLite terminology file (sqlite-v2 provider)'; }
  getSupportedFormats() { return ['directory']; }

  registerCommands(cmd) {
    const version = { arg: 'YYYYMMDD', help: 'release date', oldFlag: 'snomed-version', required: true };
    addCommonOptions(cmd.command('import')
      .description('Import an RF2 Snapshot into a terminology file')
      .requiredOption('-s, --source <dir>', 'unzipped RF2 release (the Snapshot folder is used)')
      .requiredOption('-d, --dest <file>', 'destination .db')
      .requiredOption('-e, --edition <module>', 'edition module id')
      .requiredOption('-k, --license <file>', 'the license the edition is distributed under (a text file), carried in the terminology file')
      .option('-b, --base <dir>', 'for an extension distributed without the edition it extends: the unzipped RF2 release of that edition, read first')
      .option('--version-uri <uri>', 'version URI to record')
      .option('-l, --language <code>', 'default language code'), version)
      .action(importAction(this, async (o) => {
        const license = readLicenseFile(o.license);
        const c = await resolveCommonOptions(o, version);
        const s = await importSnomedV2({ source: o.source, base: o.base, dest: o.dest, edition: o.edition, version: c.version,
          versionUri: o.versionUri, language: o.language, license, overwrite: c.overwrite, log: (m) => this.logInfo(m) });
        this.logSuccess(`${s.concepts.toLocaleString()} concepts -> ${o.dest}`);
      }));
  }
}

module.exports = { SnomedV2Module, importSnomedV2, rf2DefaultLanguage };
