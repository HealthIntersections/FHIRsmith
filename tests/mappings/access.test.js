// Who sees what of the mappings module's tasks and upload page (no database: the module's
// checks, with stand-in users)

const MappingsModule = require('../../mappings/mappings');

/** a stand-in principal (auth.js's has(): an admin has every role; scope '' is every scope) */
function user(id, roles = [], isAdmin = false) {
  return {
    id, login: `u${id}`, isAdmin,
    has: (module, role, scope) => isAdmin || roles.some(r => r.module === module && r.role === role &&
      (scope === undefined || scope === null || r.scope === '' || r.scope === String(scope)))
  };
}
const manager = (id, scope) => user(id, [{ module: 'mappings', role: 'manager', scope }]);
const mapper = (id) => user(id, [{ module: 'mappings', role: 'mapper', scope: '' }]);

const m = Object.create(MappingsModule.prototype);

describe('mappings: who sees a task', () => {
  const csTask = { user_id: 1, uri: 'http://x/cs', subject: null };
  const mapTask = { user_id: 1, uri: 'http://x/map', subject: 'map' };
  const unknown = { user_id: 1, uri: null, subject: null };

  test('a code system task: who asked, its managers, and managers of every code system', () => {
    expect(m.canSeeTask(user(1), csTask)).toBe(true);
    expect(m.canSeeTask(manager(2, 'http://x/cs'), csTask)).toBe(true);
    expect(m.canSeeTask(manager(3, ''), csTask)).toBe(true);
    expect(m.canSeeTask(manager(4, 'http://x/other'), csTask)).toBe(false);
    expect(m.canSeeTask(mapper(5), csTask)).toBe(false);
    expect(m.canSeeTask(null, csTask)).toBe(false);
  });

  test('a map task: who asked, and mappers, not managers', () => {
    expect(m.canSeeTask(user(1), mapTask)).toBe(true);
    expect(m.canSeeTask(mapper(5), mapTask)).toBe(true);
    expect(m.canSeeTask(user(6, [], true), mapTask)).toBe(true);
    expect(m.canSeeTask(manager(3, ''), mapTask)).toBe(false);
    // (a manager scoped to the map's url: still a code system role)
    expect(m.canSeeTask(manager(2, 'http://x/map'), mapTask)).toBe(false);
  });

  test('a task not yet known to be about anything: who asked, and managers of every code system', () => {
    expect(m.canSeeTask(manager(3, ''), unknown)).toBe(true);
    expect(m.canSeeTask(manager(2, 'http://x/cs'), unknown)).toBe(false);
  });

  test('an upload of a code system the uploader does not manage is refused before the task is said to be about it', async () => {
    const uris = [];
    const ctx = { progress: async () => {}, setUri: async (u) => uris.push(u), params: {} };
    const json = { resourceType: 'CodeSystem', url: 'http://x/someone-elses', version: '1', status: 'active', content: 'complete', concept: [{ code: 'a' }] };
    await expect(m.loadCodeSystemResource({ task_id: 1, user_id: null, user_login: 'alice' }, ctx, json, 'R4')).rejects.toThrow(/does not manage/);
    expect(uris).toEqual([]);
  });
});

describe('mappings: the upload page', () => {
  test('lists only the SNOMED CT editions the uploader may see', async () => {
    const editions = [
      { line_id: 1, uri: 'http://snomed.info/sct', edition: '900000000000207008', title: 'International', visibility: 'public' },
      { line_id: 2, uri: 'http://snomed.info/sct', edition: '32506021000036107', title: 'Australian', visibility: 'managers' }
    ];
    let shown = null;
    const page = Object.assign(Object.create(MappingsModule.prototype), {
      maps: { snomedEditions: async () => editions },
      render: (res, title, html) => {
        shown = html;
      },
      navFor: () => ''
    });
    await page.uploadPage({ user: mapper(5) }, { locals: {} });
    expect(shown).toContain('International');
    expect(shown).not.toContain('Australian');
    // a mapper who manages SNOMED CT (the editions are offered to mappers only)
    const both = user(3, [{ module: 'mappings', role: 'mapper', scope: '' }, { module: 'mappings', role: 'manager', scope: 'http://snomed.info/sct' }]);
    await page.uploadPage({ user: both }, { locals: {} });
    expect(shown).toContain('Australian');
  });
});
