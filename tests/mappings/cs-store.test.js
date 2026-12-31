// The mappings module's database: loading code system versions, the current version, search,
// a code's details and history, discarding, and the task queue. On SQLite (the view of the tx
// server's content: a file in a temporary folder) always, and on MySQL when
// FHIRSMITH_TEST_MAPPINGS_MYSQL says where (host:port/database:user, the password in
// FHIRSMITH_TEST_MAPPINGS_MYSQL_PASSWORD); that database is emptied. The task queue and what the
// tx server publishes are MySQL only.

const { MappingsDatabase } = require('../../mappings/db');
const { migrate } = require('../../mappings/schema');
const { MappingsSqliteDatabase } = require('../../tx/view/db-sqlite');
const sqliteSchema = require('../../tx/view/schema-sqlite');
const { CodeSystemStore } = require('../../tx/view/cs-store');
const { TaskManager } = require('../../mappings/tasks');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { readCodeSystem, extractVersion, contentSource } = require('../../tx/view/cs-content');
const { v2Source } = require('../../tx/view/cs-v2');
const { makeV2File } = require('./v2-file');
const { ConceptMapStore } = require('../../tx/view/cm-store');
const { readConceptMap, extractMap } = require('../../tx/view/cm-content');
const { testMysqlConfig } = require('../helpers/mysql-config');

const cfg = testMysqlConfig('FHIRSMITH_TEST_MAPPINGS_MYSQL');

function codeSystem(version, concepts, extra = {}) {
  return { resourceType: 'CodeSystem', url: 'http://example.org/cs', version, status: 'active', content: 'complete',
    versionAlgorithmString: 'semver', concept: concepts, ...extra };
}

const V1 = codeSystem('1.0.0', [
  { code: 'A', display: 'Alpha', concept: [{ code: 'A1', display: 'Alpha one' }, { code: 'A2', display: 'Alpha two' }] },
  { code: 'B', display: 'Bravo' }
]);
const V2 = codeSystem('2.0.0', [
  { code: 'A', display: 'Alpha', concept: [{ code: 'A1', display: 'Alpha 1 (renamed)', concept: [{ code: 'A1x', display: 'Alpha one x' }] }] },
  { code: 'B', display: 'Bravo', property: [{ code: 'status', valueCode: 'retired' }] }
], { property: [{ code: 'status', uri: 'http://hl7.org/fhir/concept-properties#status', type: 'code' }] });

async function content(json) {
  return contentSource(extractVersion(await readCodeSystem(JSON.parse(JSON.stringify(json)), 'R4')));
}

describe.each(cfg ? ['sqlite', 'mysql'] : ['sqlite'])('mappings: the database (%s)', (engine) => {
  // what only the MySQL database has: the task queue, and the resources the tx server publishes
  const mysqlTest = engine === 'mysql' ? test : test.skip;
  let db;
  let store;
  let sqliteDir = null;

  beforeAll(async () => {
    if (engine === 'sqlite') {
      sqliteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mappings-sqlite-'));
      db = new MappingsSqliteDatabase(path.join(sqliteDir, 'view.db'));
      await db.open();
      expect(await sqliteSchema.migrate(db)).toBe(true);
      expect(await sqliteSchema.migrate(db)).toBe(false); // a second time changes nothing
    } else {
      db = new MappingsDatabase(cfg);
      await db.open();
      await db.read(async (q) => {
        for (const t of ['cm_proposal_event', 'cm_proposal_target', 'cm_proposal', 'cm_category', 'cm_target_attr', 'cm_target', 'cm_element', 'cm_group_scope', 'cm_group', 'cm_attr_def', 'cm_owner', 'cm_commit', 'concept_map', 'app_user',
          'cs_version_source', 'cs_closure', 'cs_rel', 'cs_property', 'code_property', 'code_designation', 'code_version', 'code', 'cs_version', 'cs_line', 'task', 'schema_info']) {
          await q.run(`DROP TABLE IF EXISTS ${t}`);
        }
      });
      await migrate(db);
      await migrate(db); // a second time changes nothing
    }
    store = new CodeSystemStore(db);
  });

  afterAll(async () => {
    await db.close();
    if (sqliteDir) {
      fs.rmSync(sqliteDir, { recursive: true, force: true });
    }
  });

  test('loading versions: current by version, relationships kept for every version, history across versions', async () => {
    // loaded out of order: 2.0.0 first, then 1.0.0, which is not current
    const r2 = await store.loadVersion(await content(V2), {});
    expect(r2).toMatchObject({ concepts: 4, edges: 2, closure: 3, current: true });
    const r1 = await store.loadVersion(await content(V1), {});
    expect(r1).toMatchObject({ concepts: 4, edges: 2, closure: 2, current: false });
    await expect(store.loadVersion(await content(V1), {})).rejects.toThrow(/already loaded/);

    const line = await store.line(r2.lineId);
    expect(line.current_version_id).toBe(r2.versionId);
    const versions = await store.versions(r2.lineId);
    expect(versions.map(v => v.version)).toEqual(['1.0.0', '2.0.0']);

    // A2 is only in 1.0.0: found only when asking for codes not in the current version
    expect((await store.search(r2.lineId, 'A2')).length).toBe(0);
    expect((await store.search(r2.lineId, 'A2', { all: true })).map(r => r.code)).toEqual(['A2']);
    // the latest display is the current version's
    expect((await store.search(r2.lineId, 'renamed')).map(r => r.code)).toEqual(['A1']);
    // exact code first, then codes that start with it
    expect((await store.search(r2.lineId, 'A1')).map(r => r.code)).toEqual(['A1', 'A1x']);

    const d = await store.codeDetail(r2.lineId, 'A1', null);
    expect(d.facts.display).toBe('Alpha 1 (renamed)');
    expect(d.parents.map(p => p.code)).toEqual(['A']);
    expect(d.children.map(p => p.code)).toEqual(['A1x']);
    expect([d.descendantCount, d.ancestorCount]).toEqual([1, 1]);
    expect(d.versions.map(v => [v.version, v.display])).toEqual([['1.0.0', 'Alpha one'], ['2.0.0', 'Alpha 1 (renamed)']]);
    const old = await store.codeDetail(r2.lineId, 'A1', r1.versionId);
    expect(old.facts.display).toBe('Alpha one');
    expect(old.parents.map(p => p.code)).toEqual(['A']);
    expect((await store.codeDetail(r2.lineId, 'A', r1.versionId)).children.map(c => c.code)).toEqual(['A1', 'A2']);
    expect((await store.codeDetail(r2.lineId, 'B', null)).facts.inactive).toBe(1);

    const anc = await db.read(q => q.all(`SELECT a.code AS ancestor FROM cs_closure x JOIN code a ON a.code_id = x.ancestor_id
      JOIN code d ON d.code_id = x.descendant_id WHERE x.version_id = ? AND d.code = 'A1x' ORDER BY a.code`, [r2.versionId]));
    expect(anc.map(r => r.ancestor)).toEqual(['A', 'A1']);

    // with no search text: the first codes, in code order (current version only unless asked)
    expect((await store.search(r2.lineId, '')).map(r => r.code)).toEqual(['A', 'A1', 'A1x', 'B']);
    expect((await store.search(r2.lineId, '', { all: true })).map(r => r.code)).toEqual(['A', 'A1', 'A1x', 'A2', 'B']);
    expect((await store.search(r2.lineId, '', { limit: 2 })).length).toBe(2);

    // within a code's descendants or ancestors (not the code itself), in a version
    const within = async (focus, text, options = {}) => {
      const r = await store.searchWithin(r2.lineId, text, { focus, ...options });
      return [r.focus.count, r.results.map(x => x.code)];
    };
    expect(await within('A', '')).toEqual([2, ['A1', 'A1x']]);
    expect(await within('A', 'e x')).toEqual([2, ['A1x']]);
    // a display is searched for with 3 characters or more
    expect(await within('A', 'x')).toEqual([2, []]);
    expect((await store.search(r2.lineId, 'on')).length).toBe(0);
    expect((await store.search(r2.lineId, 'one')).map(r => r.code)).toEqual(['A1x']);
    expect(await within('A', 'renamed')).toEqual([2, ['A1']]);
    expect(await within('A1x', '', { axis: 'ancestors' })).toEqual([2, ['A', 'A1']]);
    expect(await within('B', '')).toEqual([0, []]);
    expect(await within('A', '', { versionId: r1.versionId })).toEqual([2, ['A1', 'A2']]);
    // a code not in the version
    const gone = await store.searchWithin(r2.lineId, '', { focus: 'A2' });
    expect(gone.focus).toMatchObject({ present: false, isA: true });
    expect(gone.results).toEqual([]);
    expect((await store.searchWithin(r2.lineId, '', { focus: 'nope' })).focus.present).toBe(false);

    // the older version can be made current (its relationships are there), and back again
    await store.updateLine(r2.lineId, { currentVersionId: r1.versionId });
    expect((await store.line(r2.lineId)).current_version).toBe('1.0.0');
    expect((await store.codeDetail(r2.lineId, 'A', null)).children.map(c => c.code)).toEqual(['A1', 'A2']);
    await store.updateLine(r2.lineId, { currentVersionId: null });
    expect((await store.line(r2.lineId)).current_version).toBe('2.0.0');
  });

  test('discarding the current version makes the other current, and removes codes only it had', async () => {
    const line = (await store.lines()).find(l => l.uri === 'http://example.org/cs');
    const v2 = (await store.versions(line.line_id)).find(v => v.version === '2.0.0');
    await store.discardVersion(v2.version_id);
    const after = await store.line(line.line_id);
    expect(after.current_version).toBe('1.0.0');
    expect((await store.search(line.line_id, 'A1x', { all: true })).length).toBe(0);
    expect((await store.search(line.line_id, 'A2')).map(r => r.code)).toEqual(['A2']);
    const v1 = (await store.versions(line.line_id))[0];
    await store.discardVersion(v1.version_id);
    expect(await store.line(line.line_id)).toBeUndefined();
  });

  test('loading a terminology file: properties with groups and target displays, the closure, editions', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mappings-store-'));
    try {
      const file = path.join(dir, 'ex-v2.db');
      makeV2File(file);
      const source = v2Source(file);
      let r;
      try {
        r = await store.loadVersion(source, {});
      } finally {
        source.close();
      }
      expect(r).toMatchObject({ concepts: 4, edges: 2, closure: 3, current: true });
      const c = await store.codeDetail(r.lineId, 'C', null);
      expect(c.parents.map(p => p.code)).toEqual(['B']);
      expect(c.properties.map(p => [p.property, p.property_display, p.group_no, p.value, p.target_display])).toEqual([['hasX', 'Has X', 1, 'A', 'Alpha']]);
      const a = await store.codeDetail(r.lineId, 'A', null);
      expect(a.facts.definition).toBe('The first');
      expect(a.properties.map(p => [p.value, p.value_display, p.target_display])).toEqual([['ACTIVE', 'Active', null]]);
      expect((await store.codeDetail(r.lineId, 'D', null)).facts.inactive).toBe(1);
      expect((await store.version(r.versionId)).source).toBe('ex-v2.db');

      // two SNOMED CT editions: two lines with the same URL
      const sct = (edition, date) => {
        const f = path.join(dir, `sct_${edition}_${date}.cache`);
        makeV2File(f, { url: 'http://snomed.info/sct', version: `http://snomed.info/sct/${edition}/version/${date}`, edition });
        return f;
      };
      const ids = [];
      for (const f of [sct('111', '20260101'), sct('222', '20260101'), sct('111', '20250101')]) {
        const s = v2Source(f);
        try {
          ids.push(await store.loadVersion(s, {}));
        } finally {
          s.close();
        }
      }
      expect(ids[0].lineId).not.toBe(ids[1].lineId);
      expect(ids[2].lineId).toBe(ids[0].lineId);
      // loaded after, but older: not current
      expect(ids[2].current).toBe(false);
      const lines = (await store.lines()).filter(l => l.uri === 'http://snomed.info/sct');
      expect(lines.map(l => l.edition).sort()).toEqual(['111', '222']);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  mysqlTest('the tx server publishes the uploaded code systems that are public, every version, and follows changes', async () => {
    const { MappingsCodeSystemProvider, MappingsSource } = require('../../tx/mappings/mappings-source');
    const pub = codeSystem('1.0.0', [{ code: 'P', display: 'Published' }], { url: 'http://example.org/pub', id: 'same' });
    const resource = (json) => {
      const text = JSON.stringify(json);
      return { fhirVersion: 'R4', size: text.length, content: zlib.gzipSync(text) };
    };
    const r1 = await store.loadVersion(await content(pub), { resource: resource(pub) });
    const pub2 = { ...pub, version: '2.0.0' };
    const r2 = await store.loadVersion(await content(pub2), { resource: resource(pub2) });
    // one without a stored resource (as from a terminology file): not published
    await store.loadVersion(await content(codeSystem('1.0.0', [{ code: 'X' }], { url: 'http://example.org/unpub' })), {});
    // (the terminology files loaded before are the ones the library must name)
    expect((await store.versionsFromFiles()).map(v => v.source)).toContain('ex-v2.db');

    const provider = new MappingsCodeSystemProvider(new MappingsSource({ db }));
    provider.assignIds('mappings');
    const list = await provider.listCodeSystems('5.0', null);
    expect(list.map(cs => [cs.url, cs.version, cs.id]).sort()).toEqual([
      ['http://example.org/pub', '1.0.0', `mappings-${r1.versionId}`], ['http://example.org/pub', '2.0.0', `mappings-${r2.versionId}`]]);
    expect(list.every(cs => cs.versionPrecedence && !cs.takesPrecedence)).toBe(true);
    expect(await provider.getCodeSystemChanges(5, null)).toBeNull();

    // no longer public: taken away; public again: back
    await store.updateLine(r1.lineId, { visibility: 'login' });
    expect((await provider.getCodeSystemChanges(5, null)).deleted.map(cs => cs.version).sort()).toEqual(['1.0.0', '2.0.0']);
    await store.updateLine(r1.lineId, { visibility: 'public' });
    expect((await provider.getCodeSystemChanges(5, null)).added.length).toBe(2);
    // a version deleted, and loaded again: it replaces the one there
    await store.discardVersion(r2.versionId);
    const r3 = await store.loadVersion(await content(pub2), { resource: resource(pub2) });
    const changes = await provider.getCodeSystemChanges(5, null);
    expect([changes.added.length, changes.deleted.length, changes.changed.map(cs => cs.id)]).toEqual([0, 0, [`mappings-${r3.versionId}`]]);
    // gone
    await store.discardVersion(r1.versionId);
    expect((await provider.getCodeSystemChanges(5, null)).deleted.map(cs => cs.version)).toEqual(['1.0.0']);
    await store.discardVersion(r3.versionId);
  });

  test('concept maps: scopes from the versions named, checks, elements, and deleting', async () => {
    const maps = new ConceptMapStore(db);
    const src1 = codeSystem('1.0.0', [{ code: 'A', display: 'Apple' }, { code: 'B', display: 'Banana' }, { code: 'C', display: 'Cherry' }],
      { url: 'http://example.org/src' });
    const src2 = codeSystem('2.0.0', [{ code: 'A', display: 'Apple' }, { code: 'B', display: 'Banana' }], { url: 'http://example.org/src' });
    const tgt = codeSystem('1', [{ code: 'X', display: 'Ex' }, { code: 'Y', display: 'Why' }], { url: 'http://example.org/tgt' });
    const s1 = await store.loadVersion(await content(src1), {});
    const s2 = await store.loadVersion(await content(src2), {});
    const t1 = await store.loadVersion(await content(tgt), {});
    const r4 = {
      resourceType: 'ConceptMap', url: 'http://example.org/map', version: '1', status: 'draft',
      group: [
        { source: 'http://example.org/src', sourceVersion: '1.0.0', target: 'http://example.org/tgt',
          element: [
            { code: 'A', display: 'apple', target: [{ code: 'X', equivalence: 'equal' }] },
            { code: 'B', target: [{ equivalence: 'unmatched' }] },
            { code: 'C', target: [{ code: 'Y', equivalence: 'narrower' }] },
            { code: 'D', target: [{ code: 'Q', equivalence: 'relatedto' }] }] },
        // SNOMED CT with no version: the edition chosen; and a system not held here
        { source: 'http://snomed.info/sct', target: 'http://example.org/nowhere',
          element: [{ code: 'A', target: [{ code: 'z', equivalence: 'equivalent' }] }] }
      ]
    };
    const mapContent = () => extractMap(readConceptMap(JSON.parse(JSON.stringify(r4)), 'R4'));
    const r = await maps.loadMap(mapContent(), { user: { id: 42, login: 'mapper@example.org', name: 'Map Per' }, snomedEdition: '222' });
    expect(r).toMatchObject({ groups: 2, elements: 5, targets: 4, noMap: 1, merged: 0 });
    expect(r.notes).toEqual(['http://example.org/nowhere is not held here: its codes are not checked']);
    // source: A, B, C, D (D not found; C not in 2.0.0); target: X, Y, Q (Q not found)
    expect(r.checks.map(c => [c.side, c.codes, c.notFound, c.gaps])).toEqual([['source', 4, 1, 1], ['target', 3, 1, 0], ['source', 1, 0, 0]]);
    await expect(maps.loadMap(mapContent(), {})).rejects.toThrow(/already loaded/);
    // a code system the uploader may not see is as if it weren't held (its codes would be told)
    const hidden = await maps.resolveSide({ uri: 'http://example.org/src', version: '1.0.0' }, { canView: () => false });
    expect(hidden).toEqual({ lines: [], note: 'http://example.org/src is not held here: its codes are not checked' });

    const groups = await maps.groups(r.mapId);
    expect(groups[0].scope.source.map(x => [x.line_id, x.from_version, x.to_version])).toEqual([[s1.lineId, '1.0.0', null]]);
    expect(groups[0].scope.target.map(x => [x.line_id, x.from_version])).toEqual([[t1.lineId, null]]);
    expect(groups[1].scope.source.map(x => x.edition)).toEqual(['222']);
    expect(groups[1].scope.target).toEqual([]);
    const els = await maps.elements(groups[0]);
    expect(els.total).toBe(4);
    const shown = (line) => line && line.display;
    expect(els.rows.map(e => [e.code, shown(e.line), e.targets.map(t => [t.code, t.relationship, shown(t.line)])])).toEqual([
      ['A', 'Apple', [['X', 'equivalent', 'Ex']]],
      ['B', 'Banana', []],
      ['C', 'Cherry', [['Y', 'source-is-broader-than-target', 'Why']]],
      ['D', null, [['Q', 'related-to', null]]]]);
    // a code system the viewer may not see gives no displays
    expect((await maps.elements(groups[0], { canView: (l) => l.line_id !== t1.lineId })).rows[0].targets[0].line).toBeNull();
    expect((await maps.elements(groups[0], { q: 'cher' })).rows.map(e => e.code)).toEqual(['C']);
    expect((await maps.owners(r.mapId)).map(o => [o.user_id, o.name])).toEqual([[42, 'Map Per']]);
    // a group of users (its id in the auth store) as an owner: after the users, added once
    expect(await maps.addOwnerGroup(r.mapId, 7)).toBe(true);
    expect(await maps.addOwnerGroup(r.mapId, 7)).toBe(false);
    expect((await maps.owners(r.mapId)).map(o => [o.user_id, o.auth_group_id])).toEqual([[42, undefined], [undefined, 7]]);
    await maps.removeOwnerGroup(r.mapId, 7);
    expect((await maps.owners(r.mapId)).map(o => o.user_id)).toEqual([42]);
    expect((await maps.maps()).map(m => [m.url, Number(m.element_count)])).toEqual([['http://example.org/map', 5]]);

    // a code's maps: as the source, and as a target (the whole element, with displays)
    const fromA = await maps.codeMappings(s1.lineId, 'A');
    expect(fromA.asSource.total).toBe(1);
    expect(fromA.asTarget.total).toBe(0);
    const ea = fromA.asSource.elements[0];
    expect([ea.code, ea.line.display, ea.map_url, ea.scope.source.map(x => x.from_version_id)]).toEqual(['A', 'Apple', 'http://example.org/map', [s1.versionId]]);
    expect(ea.targets.map(t => [t.code, t.relationship, t.line && t.line.display])).toEqual([['X', 'equivalent', 'Ex']]);
    const toY = await maps.codeMappings(t1.lineId, 'Y');
    expect(toY.asTarget.elements.map(e => [e.code, e.line.display, e.targets.map(t => t.code)])).toEqual([['C', 'Cherry', ['Y']]]);
    // the maps and code systems the viewer may see
    expect((await maps.codeMappings(s1.lineId, 'A', { canViewMap: () => false })).asSource.total).toBe(0);
    const hidden2 = (await maps.codeMappings(s1.lineId, 'A', { canView: (l) => l.line_id !== t1.lineId })).asSource.elements[0];
    expect([hidden2.scope.target, hidden2.targets[0].line]).toEqual([[], null]);
    // the search results' counts: the same, for many codes at once (only those with some)
    expect([...(await maps.codeMappingCounts(s1.lineId, ['A', 'C', 'nothing']))]).toEqual([['A', { asSource: 1, asTarget: 0 }], ['C', { asSource: 1, asTarget: 0 }]]);
    expect([...(await maps.codeMappingCounts(t1.lineId, ['X', 'Y']))]).toEqual([['X', { asSource: 0, asTarget: 1 }], ['Y', { asSource: 0, asTarget: 1 }]]);
    expect((await maps.codeMappingCounts(s1.lineId, ['A'], { canViewMap: () => false })).size).toBe(0);
    expect((await maps.codeMappingCounts(s1.lineId, [])).size).toBe(0);

    // the version a group starts at can't go; the others can
    expect(await maps.versionInScope(s1.versionId)).toBe(true);
    expect(await maps.versionInScope(s2.versionId)).toBe(false);

    await maps.discardMap(r.mapId);
    expect(await maps.map(r.mapId)).toBeUndefined();
    for (const t of ['cm_element', 'cm_target', 'cm_group', 'cm_group_scope', 'cm_commit', 'cm_owner']) {
      expect(Number((await db.read(q => q.get(`SELECT COUNT(*) AS n FROM ${t}`))).n)).toBe(0);
    }
    expect(await maps.versionInScope(s1.versionId)).toBe(false);
  });

  test('the concept maps a terminology file defines: loaded with its version, read-only, one version\'s shown, deleted with it', async () => {
    const MappingsModule = require('../../mappings/mappings');
    const { ProposalStore } = require('../../mappings/proposal-store');
    const maps = new ConceptMapStore(db);
    // the module's own glue, on these stores
    const m = { store, maps, refreshMapList: async () => {} };
    const task = { task_id: null, user_id: null, user_login: null };
    const ctx = { progress: async () => {}, params: {} };
    const url = 'http://example.org/filemaps';
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mappings-filemaps-'));
    const load = async (version) => {
      const file = path.join(dir, `fm-${version}.db`);
      makeV2File(file, { url, version, maps: true });
      const source = v2Source(file);
      try {
        const r = await store.loadVersion(source, {});
        r.conceptMaps = await MappingsModule.prototype.loadFileMaps.call(m, task, ctx, source, r);
        // (again: already loaded, so skipped, and the version is still loaded)
        r.again = await MappingsModule.prototype.loadFileMaps.call(m, task, ctx, source, r);
        return r;
      } finally {
        source.close();
      }
    };
    try {
      const v1 = await load('1.0');
      expect(v1.conceptMaps.map(x => [x.url, x.version, x.loaded, x.elements])).toEqual([
        ['http://example.org/cm/other', '1.0', true, 2], [`${url}?fhir_cm=A`, '1.0', true, 1]]);
      expect(v1.again.map(x => [x.loaded, /already loaded/.test(x.reason)])).toEqual([[false, true], [false, true]]);
      const [other, assoc] = v1.conceptMaps.map(x => x.mapId);
      const row = await maps.map(other);
      expect([row.defined_by, row.visibility]).toEqual([v1.versionId, 'public']);
      expect(await maps.owners(other)).toEqual([]);
      expect((await db.read(q => q.all('SELECT kind FROM cm_commit WHERE map_id = ?', [other]))).map(r => r.kind)).toEqual(['file']);
      expect(await maps.definedBy(row)).toMatchObject({ version_id: v1.versionId, version: '1.0', line_id: v1.lineId, uri: url });
      // the file's code system: that version only; a system not held here: no scope
      const groups = await maps.groups(other);
      expect(groups.map(g => [g.scope.source.map(x => [x.line_id, x.from_version_id, x.to_version_id]), g.scope.target.length])).toEqual([
        [[[v1.lineId, v1.versionId, v1.versionId]], 0], [[[v1.lineId, v1.versionId, v1.versionId]], 0]]);
      expect((await maps.groups(assoc))[0].scope.target.map(x => [x.from_version_id, x.to_version_id])).toEqual([[v1.versionId, v1.versionId]]);
      // its own maps don't stop the version being deleted
      expect(await maps.versionInScope(v1.versionId)).toBe(false);
      expect((await maps.mapsDefinedBy(v1.versionId)).map(x => x.map_id)).toEqual([other, assoc]);
      // no proposals: not offered for a new mapping from its codes, and the group says it is read-only
      const proposals = new ProposalStore(db, maps);
      expect(await proposals.groupsFrom(v1.lineId)).toEqual([]);
      expect((await proposals.group(groups[0].group_id)).defined_by).toBe(v1.versionId);

      // another version: its own maps
      const v2 = await load('2.0');
      expect(v2.conceptMaps.map(x => [x.url, x.version, x.loaded])).toEqual([
        ['http://example.org/cm/other', '2.0', true], [`${url}?fhir_cm=A`, '2.0', true]]);
      // a code's page: the version shown's (default: the current one), not every version's
      const shownFor = async (code, shownVersionId) => {
        const r = await maps.codeMappings(v1.lineId, code, { shownVersionId });
        return { from: r.asSource.elements.map(e => [e.map_url, e.map_version, e.defined_by_version]), to: r.asTarget.elements.map(e => [e.map_url, e.map_version]) };
      };
      expect(await shownFor('A', v1.versionId)).toEqual({ from: [['http://example.org/cm/other', '1.0', '1.0']], to: [] });
      expect(await shownFor('A', v2.versionId)).toEqual({ from: [['http://example.org/cm/other', '2.0', '2.0']], to: [] });
      expect(await shownFor('A', null)).toEqual({ from: [['http://example.org/cm/other', '2.0', '2.0']], to: [] });
      expect(await shownFor('B', v1.versionId)).toEqual({ from: [['http://example.org/cm/other', '1.0', '1.0']], to: [[`${url}?fhir_cm=A`, '1.0']] });
      // the search results' counts: the version shown's file maps too
      expect((await maps.codeMappingCounts(v1.lineId, ['B'], { shownVersionId: v1.versionId })).get('B')).toEqual({ asSource: 1, asTarget: 1 });
      const card = (await maps.codeMappings(v1.lineId, 'D', { shownVersionId: v1.versionId })).asSource.elements[0];
      expect([card.defined_by, card.defined_by_line, card.defined_by_title, card.defined_by_version]).toEqual([v1.versionId, v1.lineId, 'Example', '1.0']);
      // in the list's order: by title ('Ex to http://other.org' before 'Ex: Alpha'), then url and version
      expect((await maps.maps()).filter(x => x.defined_by_line === v1.lineId).map(x => [x.title, x.url, x.defined_by_version])).toEqual([
        ['Ex to http://other.org', 'http://example.org/cm/other', '1.0'], ['Ex to http://other.org', 'http://example.org/cm/other', '2.0'],
        ['Ex: Alpha', `${url}?fhir_cm=A`, '1.0'], ['Ex: Alpha', `${url}?fhir_cm=A`, '2.0']]);

      // the settings page's count of each version's maps from its file
      expect((await store.versions(v1.lineId)).map(v => [v.version, Number(v.file_map_count)])).toEqual([['1.0', 2], ['2.0', 2]]);

      // visible as the code system is
      await store.updateLine(v1.lineId, { visibility: 'login' });
      expect((await maps.map(other)).visibility).toBe('login');
      await store.updateLine(v1.lineId, { visibility: 'public' });

      // deleting a version deletes its maps, not the other version's
      for (const v of [v1, v2]) {
        await MappingsModule.prototype.runDelete.call({ ...m, refreshLineList: async () => {} }, task, { progress: async () => {}, params: { versionId: v.versionId } });
      }
      expect(await maps.map(other)).toBeFalsy();
      expect((await maps.maps()).filter(x => x.url.startsWith(url) || x.url === 'http://example.org/cm/other')).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('concept maps loaded before their code systems get their scope when the code systems are loaded', async () => {
    const maps = new ConceptMapStore(db);
    const r5 = { resourceType: 'ConceptMap', url: 'http://example.org/early', status: 'draft', group: [{
      source: 'http://example.org/later-src|2.0.0', target: 'http://example.org/later-tgt',
      element: [{ code: 'A', target: [{ code: 'X', relationship: 'equivalent' }] }] }] };
    const r = await maps.loadMap(extractMap(readConceptMap(r5, 'R5')), {});
    expect(r.notes).toHaveLength(2);
    const scope = async () => (await maps.groups(r.mapId))[0].scope;
    expect(await scope()).toEqual({ source: [], target: [] });

    // the source's 1.0.0 (not the version the map named): every version, for now
    const src = (version) => codeSystem(version, [{ code: 'A', display: 'Apple' }], { url: 'http://example.org/later-src' });
    const s1 = await store.loadVersion(await content(src('1.0.0')), {});
    expect(await maps.refreshScopes(s1.lineId)).toBe(1);
    expect((await scope()).source.map(x => [x.line_id, x.from_version])).toEqual([[s1.lineId, null]]);
    expect(await maps.refreshScopes(s1.lineId)).toBe(0);
    // then 2.0.0: the range starts there
    const s2 = await store.loadVersion(await content(src('2.0.0')), {});
    expect(await maps.refreshScopes(s2.lineId)).toBe(1);
    expect((await scope()).source.map(x => x.from_version)).toEqual(['2.0.0']);

    const t = await store.loadVersion(await content(codeSystem('1', [{ code: 'X', display: 'Ex' }], { url: 'http://example.org/later-tgt' })), {});
    // (at start up: every line some group names)
    expect(await maps.refreshAllScopes()).toBe(1);
    expect((await scope()).target.map(x => x.line_id)).toEqual([t.lineId]);
    const els = await maps.elements((await maps.groups(r.mapId))[0]);
    expect(els.rows.map(e => [e.line.display, e.targets[0].line.display])).toEqual([['Apple', 'Ex']]);

    // the target's only version deleted: the line goes, and the group no longer applies to it
    await store.discardVersion(t.versionId);
    expect((await scope()).target).toEqual([]);
    await maps.discardMap(r.mapId);
  });

  test('a code\'s ancestors that maps use, nearest first', async () => {
    const maps = new ConceptMapStore(db);
    const tree = codeSystem('1', [{ code: 'P', display: 'Parent', concept: [{ code: 'C', display: 'Child', concept: [{ code: 'G', display: 'Grandchild' }] }] },
      { code: 'Q', display: 'Other' }], { url: 'http://example.org/tree' });
    const t = await store.loadVersion(await content(tree), {});
    const r = await maps.loadMap(extractMap(readConceptMap({ resourceType: 'ConceptMap', url: 'http://example.org/treemap', status: 'draft',
      group: [{ source: 'http://example.org/tree', target: 'http://example.org/tree', element: [
        { code: 'P', target: [{ code: 'Q', relationship: 'related-to' }] },
        { code: 'Q', target: [{ code: 'P', relationship: 'related-to' }, { code: 'C', relationship: 'source-is-broader-than-target' }] }] }] }, 'R5')), {});
    const ancestors = async (code, options = {}) => (await maps.codeMappings(t.lineId, code, { versionId: t.versionId, ...options })).ancestors;
    expect(await ancestors('G')).toEqual([
      { code: 'C', display: 'Child', asSource: 0, asTarget: 1 },
      { code: 'P', display: 'Parent', asSource: 1, asTarget: 1 }]);
    expect(await ancestors('P')).toEqual([]);
    // no version (not an is-a hierarchy), or maps the viewer can't see: none
    expect((await maps.codeMappings(t.lineId, 'G')).ancestors).toEqual([]);
    expect(await ancestors('G', { canViewMap: () => false })).toEqual([]);
    await maps.discardMap(r.mapId);
  });

  mysqlTest('tasks: queued, claimed, run, and the result kept', async () => {
    const log = { info: () => {}, warn: () => {}, error: () => {} };
    const tasks = new TaskManager(db, log, { pollMs: 50, staleMs: 60000 });
    let ran = null;
    tasks.register('test', { run: async (task, ctx) => {
      await ctx.progress('half way');
      ran = ctx.params;
      return { ok: true };
    } });
    tasks.register('fails', { run: async () => {
      throw new Error('it broke');
    } });
    const ok = await tasks.submit('test', 'A test', { n: 1 }, { id: 7, login: 'tester' });
    const bad = await tasks.submit('fails', 'Fails', {}, null);
    tasks.start();
    for (let i = 0; i < 100; i++) {
      const [a, b] = [await tasks.get(ok), await tasks.get(bad)];
      if (['done', 'failed'].includes(a.state) && ['done', 'failed'].includes(b.state)) {
        break;
      }
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    tasks.stop();
    expect(ran).toEqual({ n: 1 });
    const a = await tasks.get(ok);
    expect(a).toMatchObject({ state: 'done', progress: 'half way', user_login: 'tester' });
    expect(JSON.parse(a.result)).toEqual({ ok: true });
    expect(await tasks.get(bad)).toMatchObject({ state: 'failed', message: 'it broke' });
  });

  mysqlTest('tasks: a running task whose process stopped is failed and cleaned up after', async () => {
    const log = { info: () => {}, warn: () => {}, error: () => {} };
    const tasks = new TaskManager(db, log, { staleMs: 1000 });
    const cleaned = [];
    tasks.register('orphan', { run: async () => null, abandoned: async (t) => {
      cleaned.push(t.task_id);
    } });
    const id = await db.write(async (q) => (await q.run(`INSERT INTO task (kind, state, title, params, owner, heartbeat, created, started)
      VALUES ('orphan', 'running', 'Orphan', '{}', 'gone:1', NOW(3) - INTERVAL 1 HOUR, NOW(3), NOW(3))`)).lastId);
    await tasks.recover();
    expect(await tasks.get(id)).toMatchObject({ state: 'failed' });
    expect(cleaned).toEqual([id]);
  });
});
