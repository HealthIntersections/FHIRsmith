// Groups in the server's login system (library/security/auth): a group has an id that never
// changes, a name, roles and members; a member has the group's roles as well as their own. And
// the user administrator role: the users and groups pages, without the administrator's powers

const express = require('express');
const request = require('supertest');
const { auth, ADMIN_PASSWORD, setupAuth, mountAuth, makeUser, csrfOf, login } = require('../../helpers/auth');

const GOOD = 'a-long-enough-password';

function makeApp(config = {}) {
  setupAuth({ publicUrl: 'https://fhir.example.org', ...config });
  const app = express();
  app.set('trust proxy', 'loopback');
  mountAuth(app);
  return app;
}

const form = async (agent, url, data, page) => {
  const _csrf = await csrfOf(agent, page);
  return agent.post(url).type('form').send({ ...data, _csrf });
};

const box = (r, s) => JSON.stringify(['mod', r, s]);

afterAll(() => auth.shutdown());

describe('groups in the store', () => {
  beforeEach(() => setupAuth());

  test('a group keeps its id through a rename; names are unique, whatever the case', () => {
    const id = auth.store.createGroup(' Mappers ', 'admin');
    expect(auth.store.groupById(id)).toMatchObject({ id, name: 'Mappers', enabled: true, members: 0, created_by: 'admin' });
    expect(() => auth.store.createGroup('MAPPERS')).toThrow(/already a group/);
    expect(() => auth.store.createGroup('  ')).toThrow(/needs a name/);
    expect(() => auth.store.createGroup('x'.repeat(101))).toThrow(/at most 100/);
    expect(() => auth.store.createGroup('a\u0007b')).toThrow(/control characters/);
    // a direction override, a zero width space: a name made to look like another's
    expect(() => auth.store.createGroup('Map\u202Epers')).toThrow(/invisible/);
    expect(() => auth.store.createGroup('Map\u200Bpers')).toThrow(/invisible/);
    const other = auth.store.createGroup('Editors');
    expect(() => auth.store.renameGroup(other, 'mappers')).toThrow(/already a group/);
    expect(auth.store.renameGroup(id, 'Map people')).toBe(true);
    expect(auth.store.groupById(id).name).toBe('Map people');
    expect(auth.store.groupByName('map PEOPLE').id).toBe(id);
    // a group can take back a name in another case
    expect(auth.store.renameGroup(id, 'MAP PEOPLE')).toBe(true);
  });

  test('a member has the group\'s roles as well as their own', async () => {
    const u = await makeUser('person', null, { roles: [['mod', 'use']] });
    const g = auth.store.createGroup('Team');
    auth.store.grantGroup(g, 'mod', 'edit', '2');
    auth.store.grantGroup(g, 'mod', 'use', '');
    expect(auth.principalById(u).has('mod', 'edit', '2')).toBe(false);
    auth.store.addMember(g, u);
    const p = auth.principalById(u);
    expect(p.has('mod', 'edit', '2')).toBe(true);
    expect(p.has('mod', 'edit', '1')).toBe(false);
    expect(p.scopes('mod', 'edit')).toEqual(['2']);
    expect(p.groups).toEqual([{ id: g, name: 'Team' }]);
    // their own roles are told apart from the group's; a role held both ways is there once, as their own
    expect(p.ownRoles.map(r => [r.module, r.role, r.scope])).toEqual([['mod', 'use', '']]);
    expect(p.roles.map(r => [r.module, r.role, r.scope, r.group])).toEqual([['mod', 'use', '', undefined], ['mod', 'edit', '2', 'Team']]);
    auth.store.removeMember(g, u);
    expect(auth.principalById(u).has('mod', 'edit')).toBe(false);
  });

  test('a disabled group keeps its members and roles, and gives nothing', async () => {
    const u = await makeUser('person');
    const g = auth.store.createGroup('Team');
    auth.store.grantGroup(g, 'mod', 'use');
    auth.store.addMember(g, u);
    auth.store.setGroupEnabled(g, false);
    let p = auth.principalById(u);
    expect(p.has('mod', 'use')).toBe(false);
    expect(p.groups).toEqual([]);
    expect(auth.store.groupsOf(u)).toEqual([{ id: g, name: 'Team', enabled: false }]);
    expect(auth.store.effectiveHolders('mod', 'use')).toEqual([]);
    auth.store.setGroupEnabled(g, true);
    p = auth.principalById(u);
    expect(p.has('mod', 'use')).toBe(true);
    expect(auth.store.effectiveHolders('mod', 'use')).toEqual([u]);
  });

  test('a group can\'t make its members administrators or user administrators', async () => {
    const u = await makeUser('person');
    const g = auth.store.createGroup('Team');
    auth.store.addMember(g, u);
    expect(() => auth.store.grantGroup(g, auth.SERVER, auth.ADMINISTRATOR)).toThrow(/server role/);
    // even a row that got into the database some other way
    const put = auth.store.db.prepare('INSERT INTO user_group_roles (group_id, module, role, scope, granted_at) VALUES (?, ?, ?, ?, ?)');
    put.run(g, auth.SERVER, auth.ADMINISTRATOR, '', 'x');
    put.run(g, auth.SERVER, auth.USER_ADMINISTRATOR, '', 'x');
    const p = auth.principalById(u);
    expect(p.isAdmin).toBe(false);
    expect(p.isUserAdmin).toBe(false);
    expect(p.roles).toEqual([]);
  });

  test('holders are those given the role themselves; effectiveHolders adds those who have it from a group', async () => {
    const a = await makeUser('aa', null, { roles: [['mod', 'edit', '1']] });
    const b = await makeUser('bb');
    const c = await makeUser('cc', null, { roles: [['mod', 'edit', '1']] });
    const g = auth.store.createGroup('Team');
    auth.store.grantGroup(g, 'mod', 'edit', '1');
    auth.store.setGroupsOf(b, [g]);
    auth.store.setGroupsOf(c, [g, 9999]);
    expect(auth.holders('mod', 'edit', '1').sort()).toEqual([a, c]);
    expect(auth.effectiveHolders('mod', 'edit', '1').sort()).toEqual([a, b, c]);
    expect(auth.effectiveHolders('mod', 'edit', '2')).toEqual([]);
    expect(auth.groups()).toEqual([{ id: g, name: 'Team', enabled: true, members: 2 }]);
    // a deleted user is no longer a member
    auth.store.deleteUser(b);
    expect(auth.store.groupById(g).members).toBe(1);
    auth.store.setGroupsOf(c, []);
    expect(auth.store.groupMembers(g)).toEqual([]);
  });

  test('searchUsers: a page at a time, by login, name or email, or by group; % and _ are themselves', () => {
    const ids = [];
    for (let i = 0; i < 12; i++) {
      ids.push(auth.store.createUser({ login: `user${String(i).padStart(2, '0')}`, name: i === 3 ? 'Odd_One' : `Person ${i}`, email: i === 4 ? 'four@example.org' : null }));
    }
    auth.store.createUser({ login: 'oddxone' });
    let r = auth.store.searchUsers({ limit: 5 });
    expect(r.total).toBe(13);
    expect(r.users.map(u => u.login)).toEqual(['oddxone', 'user00', 'user01', 'user02', 'user03']);
    r = auth.store.searchUsers({ offset: 10, limit: 5 });
    expect(r.users.map(u => u.login)).toEqual(['user09', 'user10', 'user11']);
    expect(auth.store.searchUsers({ text: 'FOUR@' }).users.map(u => u.login)).toEqual(['user04']);
    expect(auth.store.searchUsers({ text: 'd_o' }).users.map(u => u.login)).toEqual(['user03']);
    expect(auth.store.searchUsers({ text: '%' }).total).toBe(0);
    const g = auth.store.createGroup('Team');
    auth.store.addMember(g, ids[1]);
    auth.store.addMember(g, ids[10]);
    expect(auth.store.searchUsers({ groupId: g }).users.map(u => u.login)).toEqual(['user01', 'user10']);
    expect(auth.store.searchUsers({ groupId: g, text: 'user10' }).total).toBe(1);
  });
});

describe('the users and groups pages', () => {
  let app;
  let admin;
  let ua;
  let uaId;
  let adminId;
  beforeEach(async () => {
    app = makeApp();
    auth.defineRoles('mod', [{ role: 'use', label: 'Use it' },
      { role: 'edit', label: 'Edit things', scope: { label: 'Project', values: () => [{ value: '1', label: 'one' }, { value: '2', label: 'two' }] } }]);
    adminId = await makeUser('admin', ADMIN_PASSWORD, { admin: true });
    admin = (await login(app, 'admin', ADMIN_PASSWORD)).agent;
    uaId = await makeUser('useradmin', GOOD, { roles: [[auth.SERVER, auth.USER_ADMINISTRATOR]] });
    ua = (await login(app, 'useradmin', GOOD)).agent;
  });
  afterEach(() => auth.roleDefs.delete('mod'));

  test('for administrators and user administrators only', async () => {
    await makeUser('person', GOOD);
    const { agent } = await login(app, 'person', GOOD);
    for (const url of ['/auth/admin/users', '/auth/admin/groups']) {
      expect((await agent.get(url)).status).toBe(403);
      expect((await request(app).get(url)).status).toBe(302);
      expect((await ua.get(url)).status).toBe(200);
      expect((await admin.get(url)).status).toBe(200);
    }
    const g = auth.store.createGroup('Team');
    expect((await form(agent, `/auth/admin/groups/${g}`, { name: 'Mine', enabled: '1' }, '/auth/account')).status).toBe(403);
    expect(auth.store.groupById(g).name).toBe('Team');
    // the account page offers the pages to those who have them
    expect((await agent.get('/auth/account')).text).not.toContain('/auth/admin/groups');
    const mine = (await ua.get('/auth/account')).text;
    expect(mine).toContain('<b>User administrator</b>');
    expect(mine).toContain('/auth/admin/users');
    expect(mine).toContain('/auth/admin/groups');
    expect(mine).not.toContain('<b>Administrator</b>');
  });

  test('an administrator says who is a user administrator', async () => {
    const id = await makeUser('person', GOOD);
    const page = `/auth/admin/users/${id}`;
    expect((await admin.get(page)).text).toContain('name="useradmin"');
    await form(admin, page, { name: 'P', enabled: '1', useradmin: '1' }, page);
    let p = auth.principalById(id);
    expect(p.isUserAdmin).toBe(true);
    expect(p.isAdmin).toBe(false);
    await form(admin, page, { name: 'P', enabled: '1' }, page);
    p = auth.principalById(id);
    expect(p.isUserAdmin).toBe(false);
    // an administrator is one too
    expect(auth.principalById(adminId).isUserAdmin).toBe(true);
  });

  test('a user administrator makes accounts, and sets their details, roles and groups', async () => {
    const res = await form(ua, '/auth/admin/users', { login: 'newbie', name: 'New' }, '/auth/admin/users');
    expect(res.status).toBe(302);
    const id = auth.store.userByLogin('newbie').id;
    const page = `/auth/admin/users/${id}`;
    const g = auth.store.createGroup('Team');
    await form(ua, page, { name: 'Renamed', email: 'n@example.org', enabled: '1' }, page);
    expect(auth.store.userById(id)).toMatchObject({ name: 'Renamed', email: 'n@example.org', enabled: true });
    await form(ua, `${page}/roles`, { role: [box('use', '')] }, page);
    await form(ua, `${page}/groups`, { group: [String(g)] }, page);
    const p = auth.principalById(id);
    expect(p.has('mod', 'use')).toBe(true);
    expect(p.groups).toEqual([{ id: g, name: 'Team' }]);
    await form(ua, `${page}/groups`, {}, page);
    expect(auth.principalById(id).groups).toEqual([]);
    // disabled
    await form(ua, page, { name: 'Renamed', email: 'n@example.org' }, page);
    expect(auth.store.userById(id).enabled).toBe(false);
  });

  test('a user administrator can\'t make anyone an administrator or a user administrator', async () => {
    const id = await makeUser('person', GOOD);
    const page = `/auth/admin/users/${id}`;
    const text = (await ua.get(page)).text;
    expect(text).not.toContain('name="admin"');
    expect(text).not.toContain('name="useradmin"');
    await form(ua, page, { name: 'P', enabled: '1', admin: '1', useradmin: '1' }, page);
    let p = auth.principalById(id);
    expect(p.isAdmin).toBe(false);
    expect(p.isUserAdmin).toBe(false);
    // nor by a role box for the server's roles
    await form(ua, `${page}/roles`, { role: [JSON.stringify([auth.SERVER, auth.ADMINISTRATOR, '']), JSON.stringify([auth.SERVER, auth.USER_ADMINISTRATOR, ''])] }, page);
    p = auth.principalById(id);
    expect(p.isAdmin).toBe(false);
    expect(p.isUserAdmin).toBe(false);
    // and their saving an account doesn't take away what an administrator gave: there is no account
    // of an administrator's they can save (below), and their own keeps its role
    await form(ua, `/auth/admin/users/${uaId}`, { name: 'Me' }, `/auth/admin/users/${uaId}`);
    expect(auth.principalById(uaId).isUserAdmin).toBe(true);
    expect(auth.store.userById(uaId).enabled).toBe(true);
  });

  test('a user administrator doesn\'t change an administrator\'s account', async () => {
    const g = auth.store.createGroup('Team');
    for (const id of [adminId]) {
      const page = `/auth/admin/users/${id}`;
      expect((await ua.get(page)).status).toBe(403);
      expect((await form(ua, page, { name: 'Taken' }, '/auth/admin/users')).status).toBe(403);
      expect((await form(ua, `${page}/roles`, { role: [box('use', '')] }, '/auth/admin/users')).status).toBe(403);
      expect((await form(ua, `${page}/groups`, { group: [String(g)] }, '/auth/admin/users')).status).toBe(403);
      expect((await form(ua, `${page}/link`, {}, '/auth/admin/users')).status).toBe(403);
      expect((await form(ua, `${page}/sessions`, {}, '/auth/admin/users')).status).toBe(403);
      const u = auth.store.userById(id);
      expect(u.enabled).toBe(true);
      expect(u.name).not.toBe('Taken');
      expect(auth.store.groupsOf(id)).toEqual([]);
    }
    // the list names them, without a link
    const list = (await ua.get('/auth/admin/users')).text;
    expect(list).not.toContain(`href="/auth/admin/users/${adminId}"`);
    expect(list).toContain(`href="/auth/admin/users/${uaId}"`);
  });

  test('a user administrator is otherwise a user like any other: in groups, and managed by another', async () => {
    const other = await makeUser('other-ua', GOOD, { roles: [[auth.SERVER, auth.USER_ADMINISTRATOR]] });
    const g = auth.store.createGroup('Team');
    auth.store.grantGroup(g, 'mod', 'use');
    const page = `/auth/admin/users/${other}`;
    expect((await ua.get(page)).status).toBe(200);
    await form(ua, `${page}/groups`, { group: [String(g)] }, page);
    await form(ua, `${page}/roles`, { role: [box('edit', '1')] }, page);
    let p = auth.principalById(other);
    expect(p.groups).toEqual([{ id: g, name: 'Team' }]);
    expect(p.has('mod', 'use')).toBe(true);
    expect(p.has('mod', 'edit', '1')).toBe(true);
    // saving their details, or their roles, leaves them a user administrator: only an administrator says who is one
    await form(ua, page, { name: 'Other', enabled: '1' }, page);
    p = auth.principalById(other);
    expect(p.isUserAdmin).toBe(true);
    expect(auth.store.userById(other).name).toBe('Other');
    await form(admin, page, { name: 'Other', enabled: '1' }, page);
    expect(auth.principalById(other).isUserAdmin).toBe(false);
  });

  test('revokeScope takes a role in a scope from the users and the groups that have it', async () => {
    const id = await makeUser('person', GOOD, { roles: [['mod', 'edit', '1'], ['mod', 'edit', '2']] });
    const g = auth.store.createGroup('Team');
    auth.store.grantGroup(g, 'mod', 'edit', '1');
    auth.store.addMember(g, id);
    expect(auth.revokeScope('mod', 'edit', '1')).toBe(2);
    const p = auth.principalById(id);
    expect(p.has('mod', 'edit', '1')).toBe(false);
    expect(p.has('mod', 'edit', '2')).toBe(true);
  });

  test('tokens, removing a password, and deleting stay the administrator\'s', async () => {
    const id = await makeUser('person', GOOD);
    const page = `/auth/admin/users/${id}`;
    const text = (await ua.get(page)).text;
    expect(text).not.toContain('API tokens');
    expect(text).not.toContain('Delete the account');
    expect(text).not.toContain('Remove the password');
    expect((await form(ua, `${page}/tokens`, { label: 'mine' }, page)).status).toBe(403);
    expect((await form(ua, `${page}/password/remove`, {}, page)).status).toBe(403);
    expect((await form(ua, `${page}/delete`, {}, page)).status).toBe(403);
    expect((await form(ua, `${page}/github/unlink`, {}, page)).status).toBe(403);
    expect(auth.store.tokensForUser(id)).toEqual([]);
    const t = auth.store.issueToken(id, { label: 'theirs' });
    expect((await form(ua, `${page}/tokens/${t.id}/revoke`, {}, page)).status).toBe(403);
    expect(auth.store.tokensForUser(id)[0].status).toBe('active');
    expect(auth.store.userById(id).hasPassword).toBe(true);
    expect((await admin.get(page)).text).toContain('Delete the account');
  });

  test('a user administrator can\'t take over an account that is in use: not its email, nor a password link', async () => {
    // (without email the link is shown to whoever made it; with it, it goes to the account\'s address)
    const id = await makeUser('person', GOOD, { email: 'person@example.org' });
    const page = `/auth/admin/users/${id}`;
    const text = (await ua.get(page)).text;
    expect(text).not.toContain(`${page}/link`);
    for (const email of ['', 'mine@example.org']) {
      const res = await form(ua, page, { name: 'person', email, enabled: '1' }, page);
      expect(res.status).toBe(403);
      expect(res.text).toContain('Only an administrator');
    }
    expect(auth.store.userById(id).email).toBe('person@example.org');
    const res = await form(ua, `${page}/link`, {}, page);
    expect(res.status).toBe(403);
    expect(res.text).not.toContain('/auth/reset/');
    expect((await ua.get(page)).text).not.toContain('/auth/reset/');
    // the rest of the account's details are still theirs to set
    expect((await form(ua, page, { name: 'Renamed', email: 'person@example.org', enabled: '1' }, page)).status).toBe(302);
    expect(auth.store.userById(id).name).toBe('Renamed');
    // each of the things that make an account one in use
    const cases = {
      token: uid => auth.store.issueToken(uid),
      provider: uid => auth.store.setIdentity('github', uid, '42', 'someone'),
      login: uid => auth.store.touchLogin(uid)
    };
    for (const [name, use] of Object.entries(cases)) {
      const uid = await makeUser(`used-${name}`);
      use(uid);
      expect((await form(ua, `/auth/admin/users/${uid}/link`, {}, '/auth/admin/users')).status).toBe(403);
      expect((await form(ua, `/auth/admin/users/${uid}`, { name: 'x', email: 'mine@example.org', enabled: '1' }, '/auth/admin/users')).status).toBe(403);
    }
    // a new account is theirs to set up; and the administrator does any
    const fresh = await makeUser('fresh');
    expect((await form(ua, `/auth/admin/users/${fresh}`, { name: 'Fresh', email: 'fresh@example.org', enabled: '1' }, '/auth/admin/users')).status).toBe(302);
    expect((await form(ua, `/auth/admin/users/${fresh}/link`, {}, '/auth/admin/users')).status).toBe(302);
    expect((await ua.get(`/auth/admin/users/${fresh}`)).text).toContain('/auth/reset/');
    expect((await form(admin, `${page}/link`, {}, page)).status).toBe(302);
    expect((await form(admin, page, { name: 'Renamed', email: 'new@example.org', enabled: '1' }, page)).status).toBe(302);
  });

  test('an administrator from the configuration is an administrator\'s account too; nor are administrators put in or out of groups', async () => {
    app = makeApp({ administrators: ['boss@example.org'] });
    const boss = auth.store.userByEmail('boss@example.org').id;
    await makeUser('useradmin', GOOD, { roles: [[auth.SERVER, auth.USER_ADMINISTRATOR]] });
    const agent = (await login(app, 'useradmin', GOOD)).agent;
    const g = auth.store.createGroup('Team');
    const page = `/auth/admin/users/${boss}`;
    expect((await agent.get(page)).status).toBe(403);
    expect((await form(agent, page, { name: 'Taken' }, '/auth/admin/users')).status).toBe(403);
    expect((await form(agent, `${page}/link`, {}, '/auth/admin/users')).status).toBe(403);
    expect((await form(agent, `/auth/admin/groups/${g}/members`, { login: 'boss' }, `/auth/admin/groups/${g}`)).status).toBe(403);
    expect(auth.store.groupMembers(g)).toEqual([]);
    auth.store.addMember(g, boss);
    expect((await form(agent, `/auth/admin/groups/${g}/members/${boss}/remove`, {}, `/auth/admin/groups/${g}`)).status).toBe(403);
    expect(auth.store.groupMembers(g).map(m => m.id)).toEqual([boss]);
  });

  test('every change to who has what role is recorded: who made it, and what it was', async () => {
    const id = await makeUser('person', GOOD);
    const page = `/auth/admin/users/${id}`;
    const made = await form(ua, '/auth/admin/groups', { name: 'Team' }, '/auth/admin/groups');
    const g = auth.store.groupByName('Team').id;
    const gpage = made.headers.location;
    await form(ua, `${gpage}/roles`, { role: [box('edit', '2')] }, gpage);
    await form(ua, `${gpage}/members`, { login: 'person' }, gpage);
    await form(ua, `${page}/roles`, { role: [box('use', ''), box('edit', '1')] }, page);
    // saving the same again records nothing; taking one away records that
    await form(ua, `${page}/roles`, { role: [box('use', ''), box('edit', '1')] }, page);
    await form(ua, `${page}/roles`, { role: [box('use', '')] }, page);
    await form(admin, page, { name: 'person', enabled: '1', useradmin: '1' }, page);
    await form(ua, gpage, { name: 'Crew' }, gpage);
    await form(ua, `${page}/groups`, {}, page);
    const seen = rows => rows.map(c => [c.by, c.kind, c.subject, c.action, c.module, c.role, c.scope, c.other]).reverse();
    expect(seen(auth.store.changesOfUser(id))).toEqual([
      ['useradmin', 'group', 'Team', 'join', null, null, null, 'person'],
      ['useradmin', 'user', 'person', 'grant', 'mod', 'use', '', null],
      ['useradmin', 'user', 'person', 'grant', 'mod', 'edit', '1', null],
      ['useradmin', 'user', 'person', 'revoke', 'mod', 'edit', '1', null],
      ['admin', 'user', 'person', 'grant', auth.SERVER, auth.USER_ADMINISTRATOR, '', null],
      ['useradmin', 'group', 'Crew', 'leave', null, null, null, 'person']
    ]);
    expect(seen(auth.store.changesOfGroup(g))).toEqual([
      ['useradmin', 'group', 'Team', 'create', null, null, null, null],
      ['useradmin', 'group', 'Team', 'grant', 'mod', 'edit', '2', null],
      ['useradmin', 'group', 'Team', 'join', null, null, null, 'person'],
      ['useradmin', 'group', 'Crew', 'rename', null, null, null, 'Team'],
      ['useradmin', 'group', 'Crew', 'disable', null, null, null, null],
      ['useradmin', 'group', 'Crew', 'leave', null, null, null, 'person']
    ]);
    // a module's own changes are recorded too, and those of revokeScope
    auth.setHolders('mod', 'edit', '2', [id], 'a-module');
    auth.revokeScope('mod', 'edit', '2', 'a-module');
    expect(seen(auth.store.changes(3))).toEqual([
      ['a-module', 'user', 'person', 'grant', 'mod', 'edit', '2', null],
      ['a-module', 'user', 'person', 'revoke', 'mod', 'edit', '2', null],
      ['a-module', 'group', 'Crew', 'revoke', 'mod', 'edit', '2', null]
    ]);
    // the pages show them
    const text = (await admin.get(page)).text;
    expect(text).toContain('<td>useradmin</td><td>given mod: Use it</td>');
    expect(text).toContain('<td>admin</td><td>given User administrator</td>');
    expect(text).toContain('<td>useradmin</td><td>removed from the group Crew</td>');
    const gtext = (await admin.get(gpage)).text;
    expect(gtext).toContain('<td>useradmin</td><td>person added</td>');
    expect(gtext).toContain('<td>useradmin</td><td>renamed (it was Team)</td>');
    expect(gtext).toContain('<td>a-module</td><td>no longer has mod: Edit things - Project two</td>');
    // and they stay when the account is deleted
    auth.store.deleteUser(id);
    expect(auth.store.changesOfUser(id).length).toBe(8);
  });

  test('what people type and name comes back escaped', async () => {
    const g = auth.store.createGroup('<b>bold</b>');
    const id = await makeUser('person', GOOD);
    auth.store.addMember(g, id);
    for (const url of ['/auth/admin/groups', `/auth/admin/groups/${g}`, `/auth/admin/users/${id}`, '/auth/admin/users', `/auth/admin/users?group=${g}`]) {
      const text = (await admin.get(url)).text;
      expect(text).toContain('&lt;b&gt;bold&lt;/b&gt;');
      expect(text).not.toContain('<b>bold</b>');
    }
    const text = (await admin.get('/auth/admin/users?q=%3Cscript%3Ex%22y')).text;
    expect(text).toContain('value="&lt;script&gt;x&quot;y"');
    expect(text).not.toContain('<script>x');
    const res = await form(admin, `/auth/admin/groups/${g}/members`, { login: '<i>who</i>' }, `/auth/admin/groups/${g}`);
    expect(res.text).not.toContain('<i>who</i>');
  });

  test('a user administrator can\'t give an account an address that auth.administrators names', async () => {
    app = makeApp({ administrators: ['boss@example.org'] });
    // the configured administrator's account has moved to another address
    const boss = auth.store.userByEmail('boss@example.org').id;
    auth.store.updateUser(boss, { email: 'elsewhere@example.org' });
    await makeUser('useradmin', GOOD, { roles: [[auth.SERVER, auth.USER_ADMINISTRATOR]] });
    // (a new account: its email is the user administrator's to set, but not to that)
    const id = await makeUser('person');
    const agent = (await login(app, 'useradmin', GOOD)).agent;
    const page = `/auth/admin/users/${id}`;
    const res = await form(agent, page, { name: 'P', email: 'Boss@Example.org', enabled: '1' }, page);
    expect(res.status).toBe(403);
    expect(res.text).toContain('Only an administrator can give an account that email address');
    expect(auth.principalById(id).isAdmin).toBe(false);
    const made = await form(agent, '/auth/admin/users', { login: 'sneaky', email: 'boss@example.org' }, '/auth/admin/users');
    expect(made.status).toBe(403);
    expect(auth.store.userByLogin('sneaky')).toBeNull();
  });

  test('groups: made, renamed, disabled; their roles and members', async () => {
    const res = await form(ua, '/auth/admin/groups', { name: 'Mappers' }, '/auth/admin/groups');
    expect(res.status).toBe(302);
    const g = auth.store.groupByName('Mappers').id;
    const page = `/auth/admin/groups/${g}`;
    expect(res.headers.location).toBe(page);
    expect((await form(ua, '/auth/admin/groups', { name: 'mappers' }, '/auth/admin/groups')).status).toBe(400);
    expect((await ua.get('/auth/admin/groups/999')).status).toBe(404);

    await form(ua, `${page}/roles`, { role: [box('edit', '2'), JSON.stringify([auth.SERVER, auth.ADMINISTRATOR, ''])] }, page);
    expect(auth.store.groupRoles(g).map(r => [r.module, r.role, r.scope])).toEqual([['mod', 'edit', '2']]);

    const id = await makeUser('person', GOOD, { email: 'p@example.org' });
    expect((await form(ua, `${page}/members`, { login: 'nobody' }, page)).status).toBe(400);
    await form(ua, `${page}/members`, { login: 'person' }, page);
    expect(auth.principalById(id).has('mod', 'edit', '2')).toBe(true);
    let text = (await ua.get(page)).text;
    expect(text).toContain('Members (1)');
    expect(text).toContain('p@example.org');
    await form(ua, `${page}/members/${id}/remove`, {}, page);
    expect(auth.principalById(id).has('mod', 'edit', '2')).toBe(false);
    // by email too
    await form(ua, `${page}/members`, { login: 'p@example.org' }, page);
    expect(auth.store.groupMembers(g).map(m => m.id)).toEqual([id]);

    // renamed: the same group; a name another group has is refused
    auth.store.createGroup('Editors');
    expect((await form(ua, page, { name: 'Editors', enabled: '1' }, page)).status).toBe(400);
    await form(ua, page, { name: 'Map people', enabled: '1' }, page);
    expect(auth.store.groupById(g)).toMatchObject({ name: 'Map people', enabled: true });
    expect(auth.principalById(id).groups).toEqual([{ id: g, name: 'Map people' }]);
    // disabled
    await form(ua, page, { name: 'Map people' }, page);
    expect(auth.store.groupById(g).enabled).toBe(false);
    expect(auth.principalById(id).has('mod', 'edit', '2')).toBe(false);
    text = (await ua.get('/auth/admin/groups')).text;
    expect(text).toContain('Map people</a> (disabled)');
    expect(text).toContain('mod: Edit things - Project two');
  });

  test('a user\'s page sets their own roles: what a group gives is said, not ticked, and saving doesn\'t make it theirs', async () => {
    const id = await makeUser('person', GOOD);
    const g = auth.store.createGroup('Team');
    auth.store.grantGroup(g, 'mod', 'use');
    auth.store.addMember(g, id);
    const page = `/auth/admin/users/${id}`;
    const text = (await admin.get(page)).text;
    expect(text).toContain('(from Team)');
    expect(text).not.toMatch(/name="role" value="[^"]*use[^"]*" checked/);
    expect(text).toMatch(new RegExp(`name="group" value="${g}" checked`));
    await form(admin, `${page}/roles`, { role: [box('edit', '1')] }, page);
    expect(auth.store.rolesOf(id).map(r => [r.module, r.role, r.scope])).toEqual([['mod', 'edit', '1']]);
    expect(auth.principalById(id).has('mod', 'use')).toBe(true);
    // their account page says where it comes from
    const mine = (await (await login(app, 'person', GOOD)).agent.get('/auth/account')).text;
    expect(mine).toContain('(from the group Team)');
    expect(mine).toContain('<b>Groups</b></td><td>Team</td>');
  });

  test('the users list: a page at a time, found by text or by group', async () => {
    const g = auth.store.createGroup('Team');
    for (let i = 0; i < 60; i++) {
      const id = auth.store.createUser({ login: `zz-user${String(i).padStart(2, '0')}` });
      if (i % 20 === 0) {
        auth.store.addMember(g, id);
      }
    }
    let text = (await admin.get('/auth/admin/users')).text;
    expect(text).toContain('1 to 50 of 62');
    expect(text).toContain('href="/auth/admin/users?page=2"');
    expect(text).toContain('zz-user47');
    expect(text).not.toContain('zz-user48');
    text = (await admin.get('/auth/admin/users?page=2')).text;
    expect(text).toContain('51 to 62 of 62');
    expect(text).toContain('zz-user48');
    expect(text).toContain('href="/auth/admin/users"');
    expect(text).not.toContain('page=3');
    text = (await admin.get('/auth/admin/users?q=user5')).text;
    expect(text).toContain('1 to 10 of 10');
    text = (await admin.get(`/auth/admin/users?group=${g}`)).text;
    expect(text).toContain('1 to 3 of 3');
    expect(text).toContain('The members of the group');
    expect((await admin.get('/auth/admin/users?q=%3Cscript%3E&page=x&group=y')).text).toContain('no users found');
  });
});
