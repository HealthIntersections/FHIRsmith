// The SCIM API of the server's login system (library/security/auth/scim.js): the users, the
// groups and their roles, for the API token of an administrator or a user administrator, by
// the same rules as the pages

const express = require('express');
const request = require('supertest');
const { auth, ADMIN_PASSWORD, setupAuth, mountAuth, makeUser, tokenFor, login } = require('../../helpers/auth');
const { parseFilter, parsePath, USER, GROUP, EXT, PATCH_OP, LIST, ERROR } = require('../../../library/security/auth/scim');

const GOOD = 'a-long-enough-password';

function makeApp(config = {}) {
  setupAuth({ publicUrl: 'https://fhir.example.org', scim: true, ...config });
  const app = express();
  app.set('trust proxy', 'loopback');
  // (as server.js: the server's own JSON parser is before every module)
  app.use(express.json());
  mountAuth(app);
  app.use('/scim', auth.scimRouter());
  return app;
}

const patch = (...Operations) => ({ schemas: [PATCH_OP], Operations });
const role = (r, scope = '') => ({ module: 'mod', role: r, scope });

afterAll(() => auth.shutdown());

describe('filters and paths', () => {
  test('a filter is one comparison; a value is a JSON string, number or boolean', () => {
    expect(parseFilter('userName eq "bob"')).toEqual({ attr: 'username', op: 'eq', value: 'bob' });
    expect(parseFilter('  displayName  CO  "a \\"b\\" and c"  ')).toEqual({ attr: 'displayname', op: 'co', value: 'a "b" and c' });
    expect(parseFilter('active eq true')).toEqual({ attr: 'active', op: 'eq', value: true });
    expect(parseFilter('')).toBeNull();
    expect(parseFilter(undefined)).toBeNull();
    for (const text of ['userName', 'userName eq', 'userName eq bob', 'userName eq "a" or userName eq "b"', 'userName eq "a" and active eq true',
      'userName eq "a" junk', 'userName eq {"a":1}', 'userName eq null', 'userName eq "unterminated']) {
      expect(() => parseFilter(text)).toThrow(expect.objectContaining({ status: 400, scimType: 'invalidFilter' }));
    }
  });

  test('a path is an attribute, with the extension\'s URN or not, a filter in [] and a sub-attribute', () => {
    expect(parsePath('displayName')).toEqual({ attr: 'displayname', filter: null, sub: null });
    expect(parsePath(`${EXT}:roles`)).toEqual({ attr: 'ext.roles', filter: null, sub: null });
    expect(parsePath(`${USER}:active`)).toEqual({ attr: 'active', filter: null, sub: null });
    expect(parsePath('members[value eq "12"]')).toEqual({ attr: 'members', filter: [{ attr: 'value', op: 'eq', value: '12' }], sub: null });
    expect(parsePath('emails[type eq "work"].value')).toEqual({ attr: 'emails', filter: [{ attr: 'type', op: 'eq', value: 'work' }], sub: 'value' });
    expect(parsePath(`${EXT}:roles[module eq "m" and role eq "r" and scope eq "http://x/a]b"]`).filter).toEqual([
      { attr: 'module', op: 'eq', value: 'm' }, { attr: 'role', op: 'eq', value: 'r' }, { attr: 'scope', op: 'eq', value: 'http://x/a]b' }]);
    expect(parsePath('name.givenName')).toEqual({ attr: 'name', filter: null, sub: 'givenname' });
    for (const p of ['', '   ', 5, 'members[value eq "1"', 'members[value eq "1"]x', 'a b']) {
      expect(() => parsePath(p)).toThrow(expect.objectContaining({ status: 400 }));
    }
  });
});

describe('the SCIM API', () => {
  let app;
  let adminId;
  let uaId;
  let adminToken;
  let uaToken;
  const call = (method, url, token = uaToken) => {
    const r = request(app)[method](`/scim${url}`);
    return token ? r.set('Authorization', `Bearer ${token}`) : r;
  };
  const send = (method, url, body, token = uaToken) => call(method, url, token).set('Content-Type', 'application/scim+json').send(JSON.stringify(body));

  beforeEach(async () => {
    app = makeApp();
    auth.defineRoles('mod', [{ role: 'use', label: 'Use it' },
      { role: 'edit', label: 'Edit things', scope: { label: 'Project', values: () => [{ value: '1', label: 'one' }, { value: '2', label: 'two' }] } }]);
    adminId = await makeUser('admin', ADMIN_PASSWORD, { admin: true });
    adminToken = tokenFor(adminId);
    uaId = await makeUser('useradmin', GOOD, { roles: [[auth.SERVER, auth.USER_ADMINISTRATOR]] });
    uaToken = tokenFor(uaId);
  });
  afterEach(() => auth.roleDefs.delete('mod'));

  test('is off unless auth.scim is true', () => {
    expect(auth.scimEnabled()).toBe(true);
    setupAuth({});
    expect(auth.scimEnabled()).toBe(false);
    setupAuth({ scim: 'yes' });
    expect(auth.scimEnabled()).toBe(false);
  });

  test('takes the API token of an administrator or a user administrator - not a session, not anyone else\'s', async () => {
    let res = await call('get', '/Users', null);
    expect(res.status).toBe(401);
    expect(res.headers['content-type']).toMatch(/^application\/scim\+json/);
    expect(res.headers['www-authenticate']).toBe('Bearer');
    expect(res.body).toMatchObject({ schemas: [ERROR], status: '401' });
    expect((await call('get', '/Users', 'fhs_not-a-token')).status).toBe(401);
    const person = await makeUser('person', GOOD);
    res = await call('get', '/Users', tokenFor(person));
    expect(res.status).toBe(403);
    expect(res.body.detail).toContain('not an administrator');
    // an administrator's login session isn't taken: these routes have no CSRF token
    const { agent } = await login(app, 'admin', ADMIN_PASSWORD);
    res = await agent.get('/scim/Users');
    expect(res.status).toBe(403);
    expect(res.body.detail).toContain('not a login session');
    res = await agent.patch(`/scim/Users/${person}`).send(patch({ op: 'replace', path: 'active', value: false }));
    expect(res.status).toBe(403);
    expect(auth.store.userById(person).enabled).toBe(true);
    // a disabled user administrator's token is nobody's
    expect((await call('get', '/Users')).status).toBe(200);
    expect((await call('get', '/Users', adminToken)).status).toBe(200);
    auth.store.setEnabled(uaId, false);
    expect((await call('get', '/Users')).status).toBe(401);
  });

  test('says what it does: ServiceProviderConfig, ResourceTypes, Schemas', async () => {
    const config = (await call('get', '/ServiceProviderConfig')).body;
    expect(config).toMatchObject({ patch: { supported: true }, bulk: { supported: false }, filter: { supported: true, maxResults: 200 },
      changePassword: { supported: false }, sort: { supported: false }, etag: { supported: false } });
    const types = (await call('get', '/ResourceTypes')).body;
    expect(types.Resources.map(t => [t.id, t.endpoint, t.schema, t.schemaExtensions[0].schema])).toEqual([['User', '/Users', USER, EXT], ['Group', '/Groups', GROUP, EXT]]);
    expect((await call('get', '/ResourceTypes/Group')).body.id).toBe('Group');
    expect((await call('get', '/ResourceTypes/Device')).status).toBe(404);
    const all = (await call('get', '/Schemas')).body;
    expect(all.Resources.map(s => s.id)).toEqual([USER, GROUP, EXT]);
    const user = (await call('get', `/Schemas/${USER}`)).body;
    expect(user.attributes.find(a => a.name === 'userName').mutability).toBe('readOnly');
    expect((await call('get', `/Schemas/${EXT}`)).body.attributes.map(a => a.name)).toEqual(['roles', 'groupRoles', 'administrator', 'userAdministrator', 'enabled']);
    expect((await call('get', '/Schemas/urn:nothing')).status).toBe(404);
    expect((await call('get', '/Me')).status).toBe(404);
    expect((await send('post', '/Bulk', {})).status).toBe(404);
  });

  test('a user: the login, name, email, enabled, groups, and roles - their own and their groups\'', async () => {
    const id = await makeUser('person', GOOD, { email: 'p@example.org', name: 'A Person', roles: [['mod', 'use']] });
    const g = auth.store.createGroup('Team');
    auth.store.grantGroup(g, 'mod', 'edit', '2');
    auth.store.addMember(g, id);
    const res = await call('get', `/Users/${id}`);
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual({
      schemas: [USER, EXT], id: String(id), userName: 'person', displayName: 'A Person', active: true,
      emails: [{ value: 'p@example.org', primary: true }],
      groups: [{ value: String(g), display: 'Team', $ref: `https://fhir.example.org/scim/Groups/${g}`, type: 'direct' }],
      [EXT]: {
        administrator: false, userAdministrator: false, roles: [role('use')],
        groupRoles: [{ ...role('edit', '2'), group: { value: String(g), display: 'Team' } }]
      },
      meta: { resourceType: 'User', created: auth.store.userById(id).created_at, location: `https://fhir.example.org/scim/Users/${id}` }
    });
    expect((await call('get', `/Users/${adminId}`)).body[EXT]).toMatchObject({ administrator: true, userAdministrator: false });
    expect((await call('get', `/Users/${uaId}`)).body[EXT]).toMatchObject({ administrator: false, userAdministrator: true });
    for (const bad of ['0', '999', 'abc', '1e2', '12345678901234567890']) {
      expect((await call('get', `/Users/${bad}`)).status).toBe(404);
    }
  });

  test('the users, a page at a time, filtered by one comparison', async () => {
    const g = auth.store.createGroup('Team');
    for (let i = 0; i < 7; i++) {
      const id = auth.store.createUser({ login: `zz-user${i}`, name: i === 3 ? 'Odd_One' : `Person ${i}`, email: i === 4 ? 'four@example.org' : null });
      if (i > 4) {
        auth.store.addMember(g, id);
      }
    }
    let res = await call('get', '/Users?startIndex=2&count=3');
    expect(res.body).toMatchObject({ schemas: [LIST], totalResults: 9, startIndex: 2, itemsPerPage: 3 });
    expect(res.body.Resources.map(u => u.userName)).toEqual(['useradmin', 'zz-user0', 'zz-user1']);
    expect((await call('get', '/Users?count=0')).body).toMatchObject({ totalResults: 9, itemsPerPage: 0, Resources: [] });
    expect((await call('get', '/Users?count=100000')).body.itemsPerPage).toBe(9);
    const names = async (filter) => (await call('get', `/Users?filter=${encodeURIComponent(filter)}`)).body.Resources.map(u => u.userName);
    expect(await names('userName eq "ZZ-USER2"')).toEqual(['zz-user2']);
    expect(await names('userName sw "zz-user"')).toHaveLength(7);
    expect(await names('displayName co "d_o"')).toEqual(['zz-user3']);
    expect(await names('displayName co "%"')).toEqual([]);
    expect(await names('emails eq "four@example.org"')).toEqual(['zz-user4']);
    expect(await names('emails.value sw "four"')).toEqual(['zz-user4']);
    expect(await names(`groups eq "${g}"`)).toEqual(['zz-user5', 'zz-user6']);
    expect(await names('groups.value eq "999"')).toEqual([]);
    for (const filter of ['password eq "x"', 'constructor eq "x"', '__proto__ eq "x"', 'userName gt "a"', 'userName eq 5', 'groups co "1"', 'userName eq "a" or userName eq "b"', 'nonsense']) {
      res = await call('get', `/Users?filter=${encodeURIComponent(filter)}`);
      expect(res.status).toBe(400);
      expect(res.body.scimType).toBe('invalidFilter');
    }
    expect((await call('get', '/Users?count=x')).status).toBe(400);
  });

  test('PATCH a user: the name, enabled, and their roles - added, removed, replaced', async () => {
    const id = await makeUser('person', GOOD);
    const url = `/Users/${id}`;
    let res = await send('patch', url, patch(
      { op: 'replace', path: 'displayName', value: 'Renamed' },
      { op: 'add', path: `${EXT}:roles`, value: [role('use'), { module: 'mod', role: 'edit', scope: '1' }, { module: 'mod', role: 'edit', scope: '2' }] }));
    expect(res.status).toBe(200);
    expect(res.body.displayName).toBe('Renamed');
    expect(res.body[EXT].roles).toEqual([role('edit', '1'), role('edit', '2'), role('use')]);
    let p = auth.principalById(id);
    expect(p.has('mod', 'use')).toBe(true);
    expect(p.has('mod', 'edit', '2')).toBe(true);
    // removed: picked in the path, or listed in the value
    res = await send('patch', url, patch({ op: 'remove', path: `${EXT}:roles[module eq "mod" and role eq "edit" and scope eq "1"]` }));
    expect(res.body[EXT].roles).toEqual([role('edit', '2'), role('use')]);
    res = await send('patch', url, patch({ op: 'remove', path: `${EXT}:roles`, value: [role('use'), role('edit', '1')] }));
    expect(res.body[EXT].roles).toEqual([role('edit', '2')]);
    // replaced; a role with no scope given is for every scope
    res = await send('patch', url, patch({ op: 'replace', path: `${EXT}:roles`, value: [{ module: 'mod', role: 'edit' }] }));
    expect(res.body[EXT].roles).toEqual([role('edit')]);
    // with no path: the attributes of the value
    res = await send('patch', url, patch({ op: 'replace', value: { active: false, displayName: 'Again', [EXT]: { roles: [role('use')] } } }));
    expect(res.body).toMatchObject({ active: false, displayName: 'Again', [EXT]: { roles: [role('use')] } });
    expect(auth.store.userById(id).enabled).toBe(false);
    // every role of a module at once; then all of them
    res = await send('patch', url, patch({ op: 'add', path: `${EXT}:roles`, value: role('edit', '1') }, { op: 'remove', path: `${EXT}:roles[role eq "use"]` }));
    expect(res.body[EXT].roles).toEqual([role('edit', '1')]);
    res = await send('patch', url, patch({ op: 'remove', path: `${EXT}:roles` }));
    expect(res.body[EXT].roles).toEqual([]);
    p = auth.principalById(id);
    expect(p).toBeNull(); // (disabled, above)
    expect(auth.store.rolesOf(id)).toEqual([]);
  });

  test('a request that fails changes nothing; what can\'t be given, or changed, is refused', async () => {
    const id = await makeUser('person', GOOD, { roles: [['mod', 'use']] });
    const url = `/Users/${id}`;
    const failing = [
      [patch({ op: 'replace', path: 'displayName', value: 'Changed' }, { op: 'add', path: `${EXT}:roles`, value: [role('nothing')] }), 400, 'invalidValue'],
      [patch({ op: 'replace', path: 'active', value: false }, { op: 'add', path: `${EXT}:roles`, value: [role('edit', '3')] }), 400, 'invalidValue'],
      [patch({ op: 'remove', path: `${EXT}:roles` }, { op: 'add', path: `${EXT}:roles`, value: [role('use', '1')] }), 400, 'invalidValue'],
      [patch({ op: 'add', path: `${EXT}:roles`, value: [{ module: auth.SERVER, role: auth.ADMINISTRATOR }] }), 400, 'invalidValue'],
      [patch({ op: 'add', path: `${EXT}:roles`, value: ['mod/use'] }), 400, 'invalidValue'],
      [patch({ op: 'replace', path: 'userName', value: 'other' }), 400, 'mutability'],
      [patch({ op: 'replace', path: 'groups', value: [] }), 400, 'mutability'],
      [patch({ op: 'replace', path: `${EXT}:groupRoles`, value: [] }), 400, 'mutability'],
      [patch({ op: 'replace', path: 'password', value: 'a-new-password-for-them' }), 400, 'invalidPath'],
      [patch({ op: 'replace', path: 'active', value: 'no' }), 400, 'invalidValue'],
      [patch({ op: 'replace', path: 'displayName', value: 'System' }), 400, 'invalidValue'],
      [patch({ op: 'frob', path: 'active', value: true }), 400, 'invalidSyntax'],
      [patch({ op: 'remove' }), 400, 'noTarget'],
      [{ Operations: [] }, 400, 'invalidSyntax'],
      [patch(...new Array(101).fill({ op: 'replace', path: 'active', value: true })), 413, undefined]
    ];
    for (const [body, status, scimType] of failing) {
      const res = await send('patch', url, body);
      expect([res.status, res.body.scimType]).toEqual([status, scimType]);
    }
    const res = await call('patch', url).set('Content-Type', 'application/scim+json').send('{not json');
    expect([res.status, res.body.scimType]).toEqual([400, 'invalidSyntax']);
    expect(auth.store.userById(id)).toMatchObject({ name: 'person', enabled: true });
    expect(auth.store.rolesOf(id).map(r => [r.module, r.role, r.scope])).toEqual([['mod', 'use', '']]);
    expect(auth.store.userById(id).hasPassword).toBe(true);
    // nothing was recorded either
    expect(auth.store.changesOfUser(id)).toHaveLength(1);
  });

  test('a user administrator: not an administrator\'s account, not who is one, not their own enabled', async () => {
    const id = await makeUser('person', GOOD);
    const refused = async (url, body, status = 403) => {
      const res = await send('patch', url, body);
      expect(res.status).toBe(status);
    };
    await refused(`/Users/${adminId}`, patch({ op: 'replace', path: 'displayName', value: 'Taken' }));
    await refused(`/Users/${adminId}`, patch({ op: 'replace', path: 'active', value: false }));
    await refused(`/Users/${adminId}`, patch({ op: 'add', path: `${EXT}:roles`, value: [role('use')] }));
    await refused(`/Users/${id}`, patch({ op: 'replace', path: `${EXT}:administrator`, value: true }));
    await refused(`/Users/${id}`, patch({ op: 'replace', path: `${EXT}:userAdministrator`, value: true }));
    await refused(`/Users/${id}`, patch({ op: 'replace', value: { [EXT]: { administrator: true } } }));
    await refused(`/Users/${uaId}`, patch({ op: 'replace', path: `${EXT}:administrator`, value: true }));
    await refused(`/Users/${uaId}`, patch({ op: 'replace', path: 'active', value: false }), 400);
    expect(auth.store.userById(adminId)).toMatchObject({ name: 'admin', enabled: true });
    expect(auth.principalById(id)).toMatchObject({ isAdmin: false, isUserAdmin: false });
    expect(auth.principalById(uaId)).toMatchObject({ isAdmin: false, isUserAdmin: true });
    // saying what is so already is no change, and isn't refused
    expect((await send('patch', `/Users/${id}`, patch({ op: 'replace', value: { [EXT]: { administrator: false, userAdministrator: false } } }))).status).toBe(200);
    // another user administrator is a user like any other
    const other = await makeUser('other-ua', GOOD, { roles: [[auth.SERVER, auth.USER_ADMINISTRATOR]] });
    const res = await send('patch', `/Users/${other}`, patch({ op: 'add', path: `${EXT}:roles`, value: [role('use')] }));
    expect(res.status).toBe(200);
    expect(res.body[EXT]).toMatchObject({ userAdministrator: true, roles: [role('use')] });
    // the administrator says who is one - but not of their own account, nor of one the configuration names
    const made = await send('patch', `/Users/${id}`, patch({ op: 'replace', path: `${EXT}:userAdministrator`, value: true }), adminToken);
    expect(made.body[EXT].userAdministrator).toBe(true);
    expect(auth.principalById(id).isUserAdmin).toBe(true);
    await send('patch', `/Users/${id}`, patch({ op: 'replace', path: `${EXT}:administrator`, value: true }, { op: 'remove', path: `${EXT}:userAdministrator` }), adminToken);
    expect(auth.principalById(id)).toMatchObject({ isAdmin: true });
    expect(auth.store.rolesOf(id).map(r => r.role)).toEqual([auth.ADMINISTRATOR]);
    const own = await send('patch', `/Users/${adminId}`, patch({ op: 'replace', path: `${EXT}:administrator`, value: false }), adminToken);
    expect([own.status, own.body.scimType]).toEqual([400, 'mutability']);
  });

  test('an administrator by the configuration stays one', async () => {
    app = makeApp({ administrators: ['boss@example.org'] });
    const boss = auth.store.userByEmail('boss@example.org').id;
    const root = tokenFor(await makeUser('root', GOOD, { admin: true }));
    const res = await send('patch', `/Users/${boss}`, patch({ op: 'replace', path: `${EXT}:administrator`, value: false }), root);
    expect([res.status, res.body.scimType]).toEqual([400, 'mutability']);
    expect(auth.principalById(boss).isAdmin).toBe(true);
  });

  test('the email: a user administrator sets it only for an account that isn\'t in use, and never to an administrator\'s address', async () => {
    app = makeApp({ administrators: ['boss@example.org'] });
    auth.store.updateUser(auth.store.userByEmail('boss@example.org').id, { email: 'elsewhere@example.org' });
    const root = tokenFor(await makeUser('root', GOOD, { admin: true }));
    const mine = tokenFor(await makeUser('useradmin', GOOD, { roles: [[auth.SERVER, auth.USER_ADMINISTRATOR]] }));
    const used = await makeUser('person', GOOD, { email: 'person@example.org' });
    const fresh = await makeUser('fresh');
    const set = (id, value, token = mine) => send('patch', `/Users/${id}`, patch({ op: 'replace', path: 'emails', value }), token);
    for (const value of [[{ value: 'mine@example.org' }], [], null]) {
      expect((await set(used, value)).status).toBe(403);
    }
    expect((await send('patch', `/Users/${used}`, patch({ op: 'remove', path: 'emails' }), mine)).status).toBe(403);
    expect((await send('put', `/Users/${used}`, { emails: [{ value: 'mine@example.org' }] }, mine)).status).toBe(403);
    expect(auth.store.userById(used).email).toBe('person@example.org');
    // the address it has is no change
    expect((await set(used, [{ value: 'PERSON@example.org', primary: true }])).status).toBe(200);
    // a new account
    expect((await set(fresh, [{ value: 'Boss@Example.org' }])).status).toBe(403);
    expect((await set(fresh, [{ value: 'person@example.org' }])).body).toMatchObject({ status: '409', scimType: 'uniqueness' });
    expect((await set(fresh, [{ value: 'not an address' }])).status).toBe(400);
    expect((await set(fresh, [{ value: 'a@example.org' }, { value: 'b@example.org' }])).status).toBe(400);
    expect((await set(fresh, [{ value: 'fresh@example.org' }])).body.emails).toEqual([{ value: 'fresh@example.org', primary: true }]);
    expect((await send('patch', `/Users/${fresh}`, patch({ op: 'replace', path: 'emails[type eq "work"].value', value: 'f2@example.org' }), mine)).body.emails[0].value).toBe('f2@example.org');
    // the administrator, any account: and its sessions and password links end, as on the pages
    const { agent } = await login(app, 'person', GOOD);
    const epoch = auth.store.userById(used).epoch;
    expect((await set(used, [{ value: 'new@example.org' }], root)).status).toBe(200);
    expect(auth.store.userById(used)).toMatchObject({ email: 'new@example.org', epoch: epoch + 1 });
    expect((await agent.get('/auth/account')).status).toBe(302);
  });

  test('PUT a user sets what is there, and leaves what is left out - their roles above all', async () => {
    const id = await makeUser('person', GOOD, { roles: [['mod', 'use']] });
    const url = `/Users/${id}`;
    let res = await send('put', url, { schemas: [USER], userName: 'person', displayName: 'By PUT', active: true });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ displayName: 'By PUT', [EXT]: { roles: [role('use')] } });
    // what GET gave can be put back, read only attributes and all; with roles, they are the roles
    const got = (await call('get', url)).body;
    got[EXT].roles = [role('edit', '2')];
    res = await send('put', url, got);
    expect(res.status).toBe(200);
    expect(res.body[EXT].roles).toEqual([role('edit', '2')]);
    // a role of a module that isn't running is kept when it is put back, though it couldn't be given now
    auth.store.grant(id, 'gone', 'thing');
    res = await send('put', url, (await call('get', url)).body);
    expect(res.body[EXT].roles).toEqual([{ module: 'gone', role: 'thing', scope: '' }, role('edit', '2')]);
    res = await send('put', url, { userName: 'someone-else' });
    expect([res.status, res.body.scimType]).toEqual([400, 'mutability']);
    expect((await send('put', url, [1])).status).toBe(400);
    // names every object has are not attributes
    res = await call('put', url).set('Content-Type', 'application/scim+json').send('{"constructor": 1, "__proto__": {"active": false}, "toString": "x", "displayName": "Still here"}');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ displayName: 'Still here', active: true });
  });

  test('accounts are not made or deleted here', async () => {
    const id = await makeUser('person', GOOD);
    expect((await send('post', '/Users', { userName: 'newbie' })).status).toBe(405);
    expect(auth.store.userByLogin('newbie')).toBeNull();
    expect((await call('delete', `/Users/${id}`, adminToken)).status).toBe(405);
    expect(auth.store.userById(id)).not.toBeNull();
  });

  test('groups: made, with their members and roles; listed without their members', async () => {
    const a = await makeUser('aa');
    const b = await makeUser('bb');
    let res = await send('post', '/Groups', { schemas: [GROUP, EXT], displayName: 'Mappers', members: [{ value: String(a) }, { value: b }], [EXT]: { roles: [role('edit', '2')] } });
    expect(res.status).toBe(201);
    const g = Number(res.body.id);
    expect(res.headers.location).toBe(`https://fhir.example.org/scim/Groups/${g}`);
    expect(res.body).toEqual({
      schemas: [GROUP, EXT], id: String(g), displayName: 'Mappers',
      members: [{ value: String(a), display: 'aa', $ref: `https://fhir.example.org/scim/Users/${a}`, type: 'User' },
        { value: String(b), display: 'bb', $ref: `https://fhir.example.org/scim/Users/${b}`, type: 'User' }],
      [EXT]: { enabled: true, roles: [role('edit', '2')] },
      meta: { resourceType: 'Group', created: auth.store.groupById(g).created_at, location: `https://fhir.example.org/scim/Groups/${g}` }
    });
    expect(auth.principalById(a).has('mod', 'edit', '2')).toBe(true);
    expect((await call('get', `/Groups/${g}`)).body).toEqual(res.body);
    // a name that is taken, no name, a member who isn't a user, a role that can't be given: nothing is made
    res = await send('post', '/Groups', { displayName: 'mappers' });
    expect([res.status, res.body.scimType]).toEqual([409, 'uniqueness']);
    expect((await send('post', '/Groups', {})).status).toBe(400);
    expect((await send('post', '/Groups', { displayName: 'Ghosts', members: [{ value: '999' }] })).status).toBe(400);
    expect((await send('post', '/Groups', { displayName: 'Bosses', [EXT]: { roles: [{ module: auth.SERVER, role: auth.ADMINISTRATOR }] } })).status).toBe(400);
    expect((await send('post', '/Groups', { displayName: 'Trick‮y' })).status).toBe(400);
    expect(auth.store.groups().map(x => x.name)).toEqual(['Mappers']);
    await send('post', '/Groups', { displayName: 'Editors' });
    res = await call('get', '/Groups');
    expect(res.body).toMatchObject({ totalResults: 2, startIndex: 1, itemsPerPage: 2 });
    expect(res.body.Resources.map(x => [x.displayName, x.members])).toEqual([['Editors', undefined], ['Mappers', undefined]]);
    expect((await call('get', '/Groups?filter=' + encodeURIComponent('displayName sw "MAP"'))).body.Resources.map(x => x.displayName)).toEqual(['Mappers']);
    expect((await call('get', '/Groups?startIndex=2&count=5')).body.Resources.map(x => x.displayName)).toEqual(['Mappers']);
    expect((await call('get', '/Groups?filter=' + encodeURIComponent('members eq "1"'))).status).toBe(400);
    expect((await call('get', '/Groups/999')).status).toBe(404);
    expect((await call('delete', `/Groups/${g}`, adminToken)).status).toBe(405);
    expect(auth.store.groupById(g)).not.toBeNull();
  });

  test('PATCH and PUT a group: its name, enabled, members and roles', async () => {
    const a = await makeUser('aa');
    const b = await makeUser('bb');
    const c = await makeUser('cc');
    const g = auth.store.createGroup('Team');
    const url = `/Groups/${g}`;
    const members = res => res.body.members.map(m => m.display);
    let res = await send('patch', url, patch({ op: 'add', path: 'members', value: [{ value: String(a) }, { value: String(b) }] }, { op: 'add', path: `${EXT}:roles`, value: [role('use')] }));
    expect(members(res)).toEqual(['aa', 'bb']);
    expect(auth.principalById(b).has('mod', 'use')).toBe(true);
    res = await send('patch', url, patch({ op: 'remove', path: `members[value eq "${a}"]` }, { op: 'add', path: 'members', value: [{ value: String(c) }] }));
    expect(members(res)).toEqual(['bb', 'cc']);
    res = await send('patch', url, patch({ op: 'remove', path: 'members', value: [{ value: String(c) }, { value: String(a) }] }));
    expect(members(res)).toEqual(['bb']);
    res = await send('patch', url, patch({ op: 'replace', path: 'members', value: [{ value: String(a) }, { value: String(c) }] }));
    expect(members(res)).toEqual(['aa', 'cc']);
    expect(auth.principalById(b).has('mod', 'use')).toBe(false);
    // renamed - the same group - and disabled: its members have nothing from it
    res = await send('patch', url, patch({ op: 'replace', value: { displayName: 'Crew', [EXT]: { enabled: false } } }));
    expect(res.body).toMatchObject({ id: String(g), displayName: 'Crew', [EXT]: { enabled: false, roles: [role('use')] } });
    expect(auth.principalById(a).has('mod', 'use')).toBe(false);
    auth.store.createGroup('Other');
    res = await send('patch', url, patch({ op: 'replace', path: 'displayName', value: 'other' }));
    expect([res.status, res.body.scimType]).toEqual([409, 'uniqueness']);
    // PUT: the name is needed; the members and roles only if they are there
    expect((await send('put', url, { [EXT]: { enabled: true } })).status).toBe(400);
    res = await send('put', url, { displayName: 'Crew', [EXT]: { enabled: true } });
    expect(members(res)).toEqual(['aa', 'cc']);
    expect(res.body[EXT]).toEqual({ enabled: true, roles: [role('use')] });
    res = await send('put', url, { displayName: 'Crew', members: [{ value: String(b) }], [EXT]: { roles: [role('edit')] } });
    expect(members(res)).toEqual(['bb']);
    expect(res.body[EXT].roles).toEqual([role('edit')]);
    res = await send('patch', url, patch({ op: 'remove', path: 'members' }, { op: 'remove', path: `${EXT}:roles` }));
    expect(res.body).toMatchObject({ members: [], [EXT]: { roles: [] } });
    // refused, and nothing changed
    const failing = [
      [patch({ op: 'add', path: 'members', value: [{ value: String(a) }, { value: '999' }] }), 400],
      [patch({ op: 'add', path: 'members', value: [{ display: 'aa' }] }), 400],
      [patch({ op: 'remove', path: 'members[display eq "aa"]' }), 400],
      [patch({ op: 'add', path: 'members', value: [{ value: String(a) }] }, { op: 'add', path: `${EXT}:roles`, value: [role('nothing')] }), 400],
      [patch({ op: 'add', path: `${EXT}:roles`, value: [{ module: auth.SERVER, role: auth.USER_ADMINISTRATOR }] }), 400],
      [patch({ op: 'remove', path: 'displayName' }), 400],
      [patch({ op: 'replace', path: `${EXT}:enabled`, value: 'no' }), 400],
      [patch({ op: 'replace', path: `${EXT}:administrator`, value: true }), 400]
    ];
    for (const [body, status] of failing) {
      expect((await send('patch', url, body)).status).toBe(status);
    }
    expect(auth.store.groupMembers(g)).toEqual([]);
    expect(auth.store.groupRoles(g)).toEqual([]);
  });

  test('a user administrator doesn\'t put an administrator in or out of a group', async () => {
    const g = auth.store.createGroup('Team');
    const url = `/Groups/${g}`;
    expect((await send('patch', url, patch({ op: 'add', path: 'members', value: [{ value: String(adminId) }] }))).status).toBe(403);
    expect((await send('post', '/Groups', { displayName: 'Mine', members: [{ value: String(adminId) }] })).status).toBe(403);
    expect(auth.store.groupByName('Mine')).toBeNull();
    auth.store.addMember(g, adminId);
    expect((await send('patch', url, patch({ op: 'remove', path: `members[value eq "${adminId}"]` }))).status).toBe(403);
    expect((await send('patch', url, patch({ op: 'remove', path: 'members' }))).status).toBe(403);
    expect((await send('put', url, { displayName: 'Team', members: [] })).status).toBe(403);
    expect(auth.store.groupMembers(g).map(m => m.id)).toEqual([adminId]);
    // a PUT that leaves them where they are is fine; and the administrator does either
    expect((await send('put', url, { displayName: 'Team', members: [{ value: String(adminId) }, { value: String(uaId) }] })).status).toBe(200);
    expect((await send('patch', url, patch({ op: 'remove', path: 'members' }), adminToken)).body.members).toEqual([]);
  });

  test('what is changed here is recorded, by whose token it was', async () => {
    const id = await makeUser('person', GOOD);
    const made = await send('post', '/Groups', { displayName: 'Team', members: [{ value: String(id) }], [EXT]: { roles: [role('use')] } });
    await send('patch', `/Users/${id}`, patch({ op: 'add', path: `${EXT}:roles`, value: [role('edit', '1')] }));
    await send('patch', `/Users/${id}`, patch({ op: 'replace', path: `${EXT}:userAdministrator`, value: true }), adminToken);
    await send('patch', `/Groups/${made.body.id}`, patch({ op: 'replace', path: `${EXT}:enabled`, value: false }));
    const seen = rows => rows.map(c => [c.by, c.kind, c.subject, c.action, c.module, c.role, c.scope, c.other]).reverse();
    expect(seen(auth.store.changesOfUser(id))).toEqual([
      ['useradmin', 'group', 'Team', 'join', null, null, null, 'person'],
      ['useradmin', 'user', 'person', 'grant', 'mod', 'edit', '1', null],
      ['admin', 'user', 'person', 'grant', auth.SERVER, auth.USER_ADMINISTRATOR, '', null]
    ]);
    expect(seen(auth.store.changesOfGroup(Number(made.body.id)))).toEqual([
      ['useradmin', 'group', 'Team', 'create', null, null, null, null],
      ['useradmin', 'group', 'Team', 'join', null, null, null, 'person'],
      ['useradmin', 'group', 'Team', 'grant', 'mod', 'use', '', null],
      ['useradmin', 'group', 'Team', 'disable', null, null, null, null]
    ]);
  });
});
