const auth = require('../../library/security/auth');
const MappingsModule = require('../../mappings/mappings');
const { Proposals } = require('../../mappings/proposals');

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

  test('roles from a group count as the user\'s own', () => {
    const viaGroup = new auth.Principal({ id: 6, login: 'u6' }, {
      groupRoles: [{ module: 'mappings', role: 'manager', scope: 'http://example.org/a', group_id: 3, group_name: 'Team' },
        { module: 'mappings', role: 'mapper', scope: '', group_id: 3, group_name: 'Team' }],
      groups: [{ id: 3, name: 'Team' }]
    });
    expect(m.isManager(viaGroup, 'http://example.org/a')).toBe(true);
    expect(m.isManager(viaGroup, 'http://example.org/b')).toBe(false);
    expect(m.canView(viaGroup, { uri: 'http://example.org/a', visibility: 'managers' })).toBe(true);
    expect(m.isMapper(viaGroup)).toBe(true);
    expect(m.canUpload(viaGroup)).toBe(true);
  });

  test('a map: its owners are users and groups of users', () => {
    const inGroup = (id, groups) => new auth.Principal({ id, login: 'u' + id }, { groups });
    const owners = [{ user_id: 2, login: 'u2', name: 'Two' }, { auth_group_id: 3 }];
    const member = inGroup(7, [{ id: 3, name: 'Team' }]);
    const elsewhere = inGroup(8, [{ id: 4, name: 'Other' }]);
    expect(m.ownsMap(user(2), owners)).toBe(true);
    expect(m.ownsMap(member, owners)).toBe(true);
    expect(m.ownsMap(elsewhere, owners)).toBe(false);
    // a user's id is not a group's: user 3 is not in group 3
    expect(m.ownsMap(user(3), owners)).toBe(false);
    // a group that is turned off is not in the principal's groups, so gives nothing
    expect(m.ownsMap(inGroup(7, []), owners)).toBe(false);
    expect(m.ownsMap(null, owners)).toBe(false);
    expect(m.ownsMap(user(9, [], true), [])).toBe(true);

    const hidden = { map_id: 1, url: 'http://example.org/map', visibility: 'managers' };
    expect(m.canViewMap(member, hidden, owners)).toBe(true);
    expect(m.canViewMap(elsewhere, hidden, owners)).toBe(false);
    // an owner is an editor of the map's proposals
    const proposals = new Proposals(m);
    expect(proposals.isEditor(member, hidden, owners)).toBe(true);
    expect(proposals.isEditor(elsewhere, hidden, owners)).toBe(false);
    // a user offers the groups they are in
    expect(m.ownerGroupChoices(member)).toEqual([{ id: 3, name: 'Team' }]);
  });

  test('the map page: the groups that own it, and the owner\'s form to change them', () => {
    const pages = require('../../mappings/pages');
    const map = { map_id: 5, url: 'http://example.org/map' };
    const options = {
      group: null, elements: null, q: '', owners: [{ userName: 'Two' }], csrf: 'c',
      ownerGroups: [{ id: 3, name: 'Te<am', enabled: true }, { id: 4, name: 'Old', enabled: false }], groupChoices: [{ id: 9, name: 'Mine' }]
    };
    const shown = pages.mapPage(map, [], { ...options, canDelete: false });
    expect(shown).toContain('owned by Two, the group Te&lt;am, the group Old (turned off)');
    expect(shown).not.toContain('/owners/groups');
    const owner = pages.mapPage(map, [], { ...options, canDelete: true });
    expect(owner).toContain('action="/mappings/maps/5/owners/groups/3/remove"');
    expect(owner).toContain('action="/mappings/maps/5/owners/groups"');
    expect(owner).toContain('<option value="9">Mine</option>');
  });
});
