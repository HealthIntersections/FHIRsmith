const auth = require('../../library/security/auth');
const MappingsModule = require('../../mappings/mappings');

const user = (id, roles = [], isAdmin = false) => new auth.Principal({ id, login: 'u' + id }, { roles, isAdmin });
const manager = (scope) => ({ module: 'mappings', role: 'manager', scope });

describe('mappings: who may see what', () => {
  const m = new MappingsModule(null);
  const task = (userId, uri) => ({ task_id: 1, user_id: userId, uri });

  test('a task: who asked for it, managers of its code system, and managers of every code system', () => {
    const scoped = user(2, [manager('http://example.org/a')]);
    const all = user(3, [manager('')]);
    expect(m.canSeeTask(scoped, task(2, 'http://example.org/b'))).toBe(true); // their own
    expect(m.canSeeTask(scoped, task(9, 'http://example.org/a'))).toBe(true);
    expect(m.canSeeTask(scoped, task(9, 'http://example.org/b'))).toBe(false);
    // not yet known to be about a code system: only the unscoped managers' (and the asker's)
    expect(m.canSeeTask(scoped, task(9, null))).toBe(false);
    expect(m.canSeeTask(all, task(9, null))).toBe(true);
    expect(m.canSeeTask(all, task(9, 'http://example.org/b'))).toBe(true);
    expect(m.canSeeTask(user(4, [], true), task(9, 'http://example.org/b'))).toBe(true);
    expect(m.canSeeTask(null, task(9, null))).toBe(false);
  });

  test('a code system, by its visibility', () => {
    const line = (visibility) => ({ uri: 'http://example.org/a', visibility });
    const scoped = user(2, [manager('http://example.org/a')]);
    const other = user(5, [manager('http://example.org/b')]);
    expect(m.canView(null, line('public'))).toBe(true);
    expect(m.canView(null, line('login'))).toBe(false);
    expect(m.canView(other, line('login'))).toBe(true);
    expect(m.canView(other, line('managers'))).toBe(false);
    expect(m.canView(scoped, line('managers'))).toBe(true);
  });
});
