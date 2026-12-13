'use strict';

// FHIRsmith classic ICD-11 db (tx/importers/import-icd11.js, schema tx/importers/icd11-schema.md,
// served by tx/cs/cs-icd11.js) -> a terminology file, one per code system: the MMS
// (http://id.who.int/icd/release/11/mms) and ICF (.../icf) linearizations, and the Foundation
// (http://id.who.int/icd/entity). The classic db holds all three; `--system` names the one to write.
// The db may carry the text index designation_text (the FTS5 tables of newer builds), which is not
// read: the file's word index is built from the items.
//
// What is read, and how it maps (cs-icd11.js is the behaviour reproduced):
//   system, system_title  code_system (uri, version, name ICD11<SYSTEM>, title, description = title;
//                  compositional for the linearizations, which take postcoordinated expressions),
//                  meta titles (the $lookup name per language), the stored resource (id
//                  x-icd11-<system>, the classic factory's id, and its name).
//   concept        concepts. The code is the entity id in MMS and ICF (the uri is the system url +
//                  '/' + the id), the entity uri in the Foundation. Literals: code (the same),
//                  classificationCode (the short code), classKind, residual (stored, never
//                  reported), blockId, codeRange, browserUrl. The short code is also an alias
//                  identifier (shortCode, resolves 1): accepted as a code, answered with the entity
//                  id, reported as classificationCode. Numbered in the classic order (COALESCE(lft,
//                  id), the order cs-icd11.js lists every selection in): the nested-set order of
//                  the trees is the numbering's own; the Foundation (a DAG, no lft) stores it as
//                  the ix_order rank / ids, with order.expansion stored, and stores the walk an
//                  include of the whole system lists (walkOf: in a tree, the nested-set order).
//   concept_parent parent links. link.seq is the row's place in (seq, rowid) order: a concept's
//                  parents in seq order (cs-icd11.js $lookup parent, and parent()), and, through
//                  the inverse child row, a concept's children in seq then row order ($lookup
//                  child).
//   designation    items, in (language, seq) order as cs-icd11.js lists designations: the title is a
//                  preferred item without a use (concept.display is the English title), the
//                  definition a definition item (preferred in English, the definition cs-icd11.js
//                  gives when no display language is asked for), every other kind an item with the
//                  use http://id.who.int/icd/schema|<kind>. Texts trimmed (definitions as stored),
//                  empty ones dropped.
//   concept.source_uri  a mapping row (source): the Foundation entity, with its English title.
//   pc_scale, pc_scale_entity  the record relations the grammar icd11 reads: postcoordinationAxis
//                  (axis, axisCode, required, allowMultiple, valueSet; one row per axis in seq
//                  order) and postcoordinationRoot (target the root, axisSeq the record seq of its
//                  axis row).
//   concept_closure  not read: the descendants come from the parent links (the closure the
//                  importer stores is the same transitive closure).
//   concept_reference, fhir_sample, the native JSON  not read (cs-icd11.js reports none of them).
// Not a classic behaviour the file can carry: the definition and the source Coding's display in a
// requested language (cs-icd11.js gives them in the display language; the file in English).

const fs = require('fs');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const Database = require('../../library/sql/better-sqlite3');
const { BaseTerminologyModule } = require('./tx-import-base');
const { TerminologyBuilder } = require('./sqlite-v2/builder');
const { writeOrderArray } = require('./sqlite-v2/indexes');

const SCHEMA_NS = 'http://id.who.int/icd/schema';
const FHIR_CP = 'http://hl7.org/fhir/concept-properties';
const CLASSIFICATION_CODE_EXT = `${SCHEMA_NS}/extension/classificationCode`;
const SYSTEMS = ['mms', 'icf', 'foundation'];
const NAMES = { mms: 'ICD-11 MMS', icf: 'ICD-11 ICF', foundation: 'ICD-11 Foundation' };
const DEFAULT_LANGUAGE = 'en';
// cs-icd11.js: blocks, chapters and windows are groupers (a category with a short code is selectable)
const GROUPERS = ['block', 'chapter', 'window'];

/**
 * The catalog (cs-icd11.js propertyDefinitions, extendLookup and properties): $lookup lists code,
 * classificationCode, classKind, notSelectable, blockId, codeRange, source, browserUrl (named),
 * parent, child (named), in that order; an expansion row code, classKind, classificationCode
 * (always), notSelectable
 */
function icd11Catalog(b, { grammar, aliases }) {
  const parent = b.property({ code: 'parent', uri: `${FHIR_CP}#parent`, display: 'Parent', shape: 'link', subsumption: true, byTarget: true,
    lookupRank: 8, expansion: 'never' });
  b.property({ code: 'child', uri: `${FHIR_CP}#child`, display: 'Child', shape: 'link', inverseOf: parent, lookup: 'named', lookupRank: 9, expansion: 'never' });
  const lit = (code, uri, fhirType, reading) => b.property({ code, uri: `${SCHEMA_NS}/${uri}`, shape: 'literal', fhirType, ...reading });
  const p = {
    parent,
    code: lit('code', 'entityId', 'code', { lookupRank: 0, expansionRank: 0 }),
    classificationCode: lit('classificationCode', 'code', 'code', { lookupRank: 1, expansion: 'always', expansionRank: 2 }),
    classKind: lit('classKind', 'classKind', 'code', { lookupRank: 2, expansionRank: 1 }),
    residual: lit('residual', 'residual', 'code', { lookup: 'never', expansion: 'never' }),
    blockId: lit('blockId', 'blockId', 'string', { lookupRank: 4, expansion: 'never' }),
    codeRange: lit('codeRange', 'codeRange', 'string', { lookupRank: 5, expansion: 'never' }),
    browserUrl: lit('browserUrl', 'browserUrl', 'string', { lookup: 'named', lookupRank: 7, expansion: 'never' }),
    // the short code as an alias; the Foundation has none, but its scheme names the extension, which
    // a Foundation coding may not carry (ICD11_CLASSIFICATION_CODE_SYSTEM)
    shortCode: b.property({ code: 'shortCode', uri: `${SCHEMA_NS}/code`, shape: 'identifier', lookup: 'never', expansion: 'never',
      aliasParameter: aliases ? 'classificationCode' : undefined, aliasExtension: CLASSIFICATION_CODE_EXT }),
    source: b.property({ code: 'source', uri: `${SCHEMA_NS}/source`, shape: 'mapping', fhirType: 'Coding', lookupRank: 6, expansion: 'never' }),
  };
  if (grammar) {
    p.axis = b.property({ code: 'postcoordinationAxis', shape: 'record', fields: [{ name: 'axis', type: 's' }, { name: 'axisCode', type: 's' },
      { name: 'required', type: 'i' }, { name: 'allowMultiple', type: 's' }, { name: 'valueSet', type: 's' }] });
    p.root = b.property({ code: 'postcoordinationRoot', shape: 'record', fields: [{ name: 'root', type: 'c', target: true }, { name: 'axisSeq', type: 'i' }] });
  }
  return p;
}

/** @param {object} cfg { source (classic .db), dest, system (mms | icf | foundation), version (checked), overwrite, log } */
async function importIcd11V2FromClassic(cfg) {
  const log = cfg.log || console.log;
  if (!SYSTEMS.includes(cfg.system)) throw new Error(`--system is one of ${SYSTEMS.join(', ')}, not ${cfg.system}`);
  if (!fs.existsSync(cfg.source)) throw new Error(`classic ICD-11 db not found: ${cfg.source}`);
  const src = new Database(cfg.source, { readonly: true, fileMustExist: true });
  let b = null;
  try {
    const tables = new Set(src.prepare("SELECT name FROM sqlite_master WHERE type='table'").pluck().all());
    for (const t of ['system', 'concept', 'concept_parent', 'designation', 'pc_scale', 'pc_scale_entity']) {
      if (!tables.has(t)) throw new Error(`not a classic ICD-11 db (no ${t} table): ${cfg.source}`);
    }
    const sys = src.prepare('SELECT * FROM system WHERE code = ?').get(cfg.system);
    if (!sys) throw new Error(`the classic db has no '${cfg.system}' code system (it has ${src.prepare('SELECT code FROM system ORDER BY code').pluck().all().join(', ')})`);
    if (cfg.version && cfg.version !== sys.version) throw new Error(`version ${cfg.version} given, but the classic db says ${sys.version}`);
    const foundation = cfg.system === 'foundation';
    const titles = {};
    if (tables.has('system_title')) {
      for (const r of src.prepare('SELECT lang, title FROM system_title WHERE system = ? ORDER BY lang').all(sys.id)) titles[r.lang] = r.title;
    }
    const title = sys.title || NAMES[cfg.system];

    b = new TerminologyBuilder(cfg.dest, { overwrite: cfg.overwrite, log, importer: 'icd11-v2-classic' });
    b.addSource(cfg.source);
    b.codeSystem({ uri: sys.url, version: sys.version, name: `ICD11${cfg.system.toUpperCase()}`, title, description: title,
      caseSensitive: true, hierarchyMeaning: 'is-a', defaultLanguage: DEFAULT_LANGUAGE, compositional: !foundation,
      resource: { resourceType: 'CodeSystem', id: `x-icd11-${cfg.system}`, url: sys.url, version: sys.version, name: NAMES[cfg.system],
        title, status: 'active', content: 'complete' } });
    if (Object.keys(titles).length) b.setMeta('titles', titles);
    const p = icd11Catalog(b, { grammar: !foundation, aliases: !foundation });
    const stats = { system: cfg.system, concepts: 0, withoutEnglishTitle: 0, parentLinks: 0, items: 0, aliases: 0, maps: 0, mapsUnresolved: 0,
      axes: 0, axisRoots: 0, unboundRoots: 0, selectableMismatches: 0 };

    // classic concept id -> staging handle; the classic order (cs-icd11.js: COALESCE(lft, id))
    const idx = new Map();
    const classicOrder = [];
    const englishTitle = src.prepare("SELECT value FROM designation WHERE concept = ? AND kind = 'title' AND lang = ? ORDER BY seq LIMIT 1").pluck();
    await b.stage('read concept', async () => {
      for (const r of src.prepare(`SELECT id, entity_id, uri, code, class_kind, selectable, residual, block_id, code_range, source_uri, browser_url
          FROM concept WHERE system = ? ORDER BY COALESCE(lft, id)`).iterate(sys.id)) {
        const code = foundation ? r.uri : r.entity_id;
        const t = englishTitle.get(r.id, DEFAULT_LANGUAGE);
        const display = t != null && t.trim() ? t.trim() : null;
        if (!display) stats.withoutEnglishTitle++;
        const i = b.concept(code, { display, sortKey: classicOrder.length });
        idx.set(r.id, i);
        classicOrder.push(i);
        b.literal(i, p.code, code);
        if (!foundation) {
          // (the Foundation's rows have neither; cs-icd11.js reports every Foundation entity selectable)
          b.literal(i, p.classificationCode, r.code);
          b.literal(i, p.classKind, r.class_kind);
          if (!!r.selectable === GROUPERS.includes(r.class_kind)) stats.selectableMismatches++;
          if (r.code) { b.identifier(p.shortCode, r.code, i, { resolves: 1 }); stats.aliases++; }
        }
        b.literal(i, p.residual, r.residual);
        b.literal(i, p.blockId, r.block_id);
        b.literal(i, p.codeRange, r.code_range);
        b.literal(i, p.browserUrl, r.browser_url);
      }
      stats.concepts = classicOrder.length;
      return stats.concepts;
    });
    if (stats.selectableMismatches) {
      throw new Error(`${stats.selectableMismatches} concepts whose selectable flag is not "a category" (class kinds ${GROUPERS.join(', ')} are not selectable): the file's conceptStatus cannot reproduce it`);
    }

    const children = new Map();   // parent handle -> children, in link seq order
    const hasParent = new Set();
    await b.stage('read concept_parent', async () => {
      let seq = 0;
      for (const r of src.prepare(`SELECT cp.child, cp.parent FROM concept_parent cp JOIN concept c ON c.id = cp.child
          WHERE c.system = ? ORDER BY cp.seq, cp.rowid`).iterate(sys.id)) {
        const s = idx.get(r.child), t = idx.get(r.parent);
        if (s === undefined || t === undefined) continue;
        b.link(s, p.parent, t, { seq: ++seq });
        if (!children.has(t)) children.set(t, []);
        children.get(t).push(s);
        hasParent.add(s);
      }
      stats.parentLinks = seq;
      return seq;
    });

    await b.stage('read designation', async () => {
      const definitionShown = new Set();
      for (const r of src.prepare(`SELECT d.concept, d.lang, d.kind, d.value FROM designation d JOIN concept c ON c.id = d.concept
          WHERE c.system = ? ORDER BY d.concept, d.lang, d.seq, d.rowid`).iterate(sys.id)) {
        const i = idx.get(r.concept);
        if (r.kind === 'definition') {
          if (!String(r.value).trim()) continue;
          // the first English one: what cs-icd11.js definition() gives without a display language
          const preferred = r.lang === DEFAULT_LANGUAGE && !definitionShown.has(i);
          if (preferred) definitionShown.add(i);
          b.item(i, { kind: 1, language: r.lang, text: String(r.value), preferred });
        } else {
          const text = String(r.value).trim();
          if (!text) continue;
          b.item(i, r.kind === 'title' ? { language: r.lang, text, preferred: true }
            : { language: r.lang, use: { system: SCHEMA_NS, code: r.kind }, text });
        }
        stats.items++;
      }
      return stats.items;
    });

    if (!foundation) {
      await b.stage('read source', async () => {
        const fsys = src.prepare("SELECT id, url, version FROM system WHERE code = 'foundation'").get();
        const entity = fsys ? src.prepare('SELECT id FROM concept WHERE system = ? AND uri = ?').pluck() : null;
        for (const r of src.prepare('SELECT id, source_uri FROM concept WHERE system = ? AND source_uri IS NOT NULL ORDER BY id').iterate(sys.id)) {
          const fid = entity ? entity.get(fsys.id, r.source_uri) : undefined;
          const t = fid != null ? englishTitle.get(fid, DEFAULT_LANGUAGE) : null;
          if (fid == null) stats.mapsUnresolved++;
          b.mapping(idx.get(r.id), { property: p.source, system: fsys ? fsys.url : 'http://id.who.int/icd/entity', version: fsys ? fsys.version : null,
            code: r.source_uri, display: t != null && t.trim() ? t.trim() : null, relationship: 'relatedto' });
          stats.maps++;
        }
        return stats.maps;
      });

      await b.stage('read pc_scale', async () => {
        // a root's axisSeq is its axis row's record seq: the axis rows' arrival order (TerminologyBuilder
        // numbers a relation's records in arrival order)
        const roots = src.prepare('SELECT target FROM pc_scale_entity WHERE scale = ? ORDER BY seq, rowid').pluck();
        let axisSeq = 0;
        for (const r of src.prepare(`SELECT s.id, s.concept, s.axis, s.axis_name, s.required, s.allow_multiple, s.value_set_uri
            FROM pc_scale s JOIN concept c ON c.id = s.concept WHERE c.system = ? ORDER BY s.concept, s.seq, s.id`).iterate(sys.id)) {
          const i = idx.get(r.concept);
          b.record(p.axis, i, { fields: [r.axis, r.axis_name, r.required ? 1 : 0, r.allow_multiple ?? null, r.value_set_uri ?? null] });
          for (const t of roots.iterate(r.id)) {
            const target = t == null ? undefined : idx.get(t);
            if (target === undefined) { stats.unboundRoots++; continue; }
            b.record(p.root, i, { target, fields: [axisSeq] });
            stats.axisRoots++;
          }
          axisSeq++;
        }
        stats.axes = axisSeq;
        return axisSeq;
      });
    }

    // the numbering (TerminologyBuilder: depth first over the parent links, siblings by sort key)
    // follows the nested-set order of a tree; the Foundation's classic order is stored
    const storeOrder = !sys.is_tree;
    const order = { searchTies: [storeOrder ? 'stored' : 'id'], links: ['property-id', 'stored', 'code'] };
    if (storeOrder) order.expansion = ['stored'];
    b.reading({
      meta: {
        ...(foundation ? {} : { grammar: 'icd11', conceptStatus: [{ property: 'classKind', values: Object.fromEntries(GROUPERS.map((g) => [g, ['notSelectable']])) }] }),
        order,
        search: { names: { items: { designations: true, includeUses: [null, 'indexTerm', 'inclusion', 'fullySpecifiedName'] } } },
        version: { match: 'prefix' },
        compatibility: { lookupNameIsTitle: true, expansionKeepsRepeatedDesignations: true },
      },
      newProperties: [{ code: 'notSelectable', shape: 'reading', fhirType: 'boolean', uri: `${FHIR_CP}#notSelectable` }],
      rows: [{ code: 'notSelectable', lookupRank: 3, expansionRank: 3 }],
      filters: [{ code: 'concept', operators: ['is-a', 'descendent-of'], reads: 'concept' }],
    });
    if (storeOrder) b.setMeta('derived-by-importer', ['rank', 'ids', 'walk'].map((name) => ({ table: 'ix_order', name })));
    b.deriveIndexes((db, { n, idOf }) => {
      if (!storeOrder) {
        const off = classicOrder.findIndex((h, k) => idOf[h] !== k + 1);
        if (off >= 0) throw new Error(`the numbering does not follow the classic order at place ${off}: store it (the tree is not a tree?)`);
        return;
      }
      const rank = new Uint32Array(n + 1), ids = new Uint32Array(n + 1);
      classicOrder.forEach((h, k) => { rank[idOf[h]] = k; ids[k] = idOf[h]; });
      db.exec('BEGIN');
      writeOrderArray(db, 'rank', rank);
      writeOrderArray(db, 'ids', ids);
      const walk = walkOf(classicOrder, children, hasParent).map((h) => idOf[h]);
      walk.reached = walk.length;
      writeOrderArray(db, 'walk', walk);
      db.exec('COMMIT');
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

/**
 * The whole system in the order cs-icd11.js expands it (expand.js includeCodeAndDescendants over its
 * iterator): the roots in the classic order, each concept followed by its children in link seq
 * order, depth first, a concept where it is first reached. In a tree it is the nested-set order.
 * @returns {Uint32Array} handles
 */
function walkOf(classicOrder, children, hasParent) {
  const out = new Uint32Array(classicOrder.length);
  const seen = new Set();
  let k = 0;
  for (const root of classicOrder) {
    if (hasParent.has(root)) continue;
    const stack = [root];
    while (stack.length) {
      const c = stack.pop();
      if (seen.has(c)) continue;
      seen.add(c);
      out[k++] = c;
      const kids = children.get(c) || [];
      for (let j = kids.length - 1; j >= 0; j--) if (!seen.has(kids[j])) stack.push(kids[j]);
    }
  }
  return out.subarray(0, k);
}

class Icd11V2ClassicModule extends BaseTerminologyModule {
  getName() { return 'icd11-v2-classic'; }
  getDescription() { return 'FHIRsmith classic ICD-11 db -> SQLite terminology file of one of its code systems (sqlite-v2 provider)'; }
  getSupportedFormats() { return ['sqlite']; }

  registerCommands(cmd) {
    const version = { arg: 'version', help: 'checked against the classic db (default: its release, e.g. 2026-01)', oldFlag: 'icd11-version' };
    addCommonOptions(cmd.command('import')
      .description('Convert one code system of a classic FHIRsmith ICD-11 .db into a terminology file')
      .requiredOption('-s, --source <file>', 'classic ICD-11 .db (made by import-icd11.js, e.g. icd11-2026-01.db)')
      .requiredOption('-d, --dest <file>', 'destination .db')
      .requiredOption('--system <system>', `the code system to write: ${SYSTEMS.join(', ')}`), version)
      .action(importAction(this, async (o) => {
        const c = await resolveCommonOptions(o, version);
        const s = await importIcd11V2FromClassic({ source: o.source, dest: o.dest, system: o.system, version: c.version,
          overwrite: c.overwrite, log: (m) => this.logInfo(m) });
        this.logSuccess(`${s.concepts.toLocaleString()} concepts -> ${o.dest}`);
      }));
  }
}

module.exports = { Icd11V2ClassicModule, importIcd11V2FromClassic };
