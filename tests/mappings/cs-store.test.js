// The mappings module's database: loading code system versions, the current version, search,
// a code's details and history, discarding, and the task queue. MySQL only, so these run when
// FHIRSMITH_TEST_MAPPINGS_MYSQL says where (host:port/database:user, the password in
// FHIRSMITH_TEST_MAPPINGS_MYSQL_PASSWORD); that database is emptied. Without it they are skipped.

const { MappingsDatabase } = require('../../mappings/db');
const { migrate } = require('../../mappings/schema');
const { CodeSystemStore } = require('../../mappings/cs-store');
const { TaskManager } = require('../../mappings/tasks');
const { readCodeSystem, extractVersion, closure } = require('../../mappings/cs-content');

function mysqlConfig() {
  const v = process.env.FHIRSMITH_TEST_MAPPINGS_MYSQL;
  if (!v) {
    return null;
  }
  const m = /^([^:/]+)(?::(\d+))?\/([^:]+):(.+)$/.exec(v);
  if (!m) {
    throw new Error('FHIRSMITH_TEST_MAPPINGS_MYSQL is host:port/database:user');
  }
  return { host: m[1], port: m[2] ? Number(m[2]) : 3306, database: m[3], user: m[4], passwordEnv: 'FHIRSMITH_TEST_MAPPINGS_MYSQL_PASSWORD' };
}

const cfg = mysqlConfig();
// skipped without a MySQL database to run on (see above)
const maybe = cfg ? describe : describe.skip;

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
  return extractVersion(await readCodeSystem(JSON.parse(JSON.stringify(json)), 'R4'));
}

maybe('mappings: the database', () => {
  let db;
  let store;

  beforeAll(async () => {
    db = new MappingsDatabase(cfg);
    await db.open();
    await db.read(async (q) => {
      for (const t of ['cs_closure', 'cs_rel', 'cs_property', 'code_property', 'code_designation', 'code_version', 'code', 'cs_version', 'cs_line', 'task', 'schema_info']) {
        await q.run(`DROP TABLE IF EXISTS ${t}`);
      }
    });
    await migrate(db);
    await migrate(db); // a second time changes nothing
    store = new CodeSystemStore(db);
  });

  afterAll(async () => {
    await db.close();
  });

  test('loading versions: current by version, structure kept only for the current one, history across versions', async () => {
    // loaded out of order: 2.0.0 first, then 1.0.0, which is not current, so has no structure
    const r2 = await store.loadVersion(await content(V2), { closure });
    expect(r2).toMatchObject({ concepts: 4, edges: 2, closure: 3, current: true });
    const r1 = await store.loadVersion(await content(V1), { closure });
    expect(r1).toMatchObject({ concepts: 4, edges: 0, current: false });
    await expect(store.loadVersion(await content(V1), { closure })).rejects.toThrow(/already loaded/);

    const line = await store.line(r2.lineId);
    expect(line.current_version_id).toBe(r2.versionId);
    const versions = await store.versions(r2.lineId);
    expect(versions.map(v => [v.version, v.structure])).toEqual([['1.0.0', 'dropped'], ['2.0.0', 'present']]);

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
    expect(d.versions.map(v => [v.version, v.display])).toEqual([['1.0.0', 'Alpha one'], ['2.0.0', 'Alpha 1 (renamed)']]);
    const old = await store.codeDetail(r2.lineId, 'A1', r1.versionId);
    expect(old.facts.display).toBe('Alpha one');
    expect(old.parents).toBeNull(); // not kept for 1.0.0
    expect((await store.codeDetail(r2.lineId, 'B', null)).facts.inactive).toBe(1);

    const anc = await db.read(q => q.all(`SELECT a.code AS ancestor FROM cs_closure x JOIN code a ON a.code_id = x.ancestor_id
      JOIN code d ON d.code_id = x.descendant_id WHERE x.version_id = ? AND d.code = 'A1x' ORDER BY a.code`, [r2.versionId]));
    expect(anc.map(r => r.ancestor)).toEqual(['A', 'A1']);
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

  test('tasks: queued, claimed, run, and the result kept', async () => {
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

  test('tasks: a running task whose process stopped is failed and cleaned up after', async () => {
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
