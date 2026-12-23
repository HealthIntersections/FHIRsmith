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

  test('the code systems page counts the maps from and to each code system that the user may see', async () => {
    const hm = new MappingsModule(null);
    const asked = [];
    hm.store = { lines: async () => [
      { line_id: 1, uri: 'http://example.org/a', title: 'A', visibility: 'public', version_count: 1 },
      { line_id: 2, uri: 'http://example.org/b', title: 'B', visibility: 'public', version_count: 1 },
      { line_id: 3, uri: 'http://example.org/c', title: 'C', visibility: 'public', version_count: 1 }] };
    hm.maps = {
      maps: async () => [{ map_id: 10, visibility: 'public' }, { map_id: 11, visibility: 'public' }, { map_id: 12, visibility: 'login' }, { map_id: 13, visibility: 'managers' }],
      // 13's owner: user 7 (asked for once, for the maps whose owners matter)
      ownerIdsOf: async (ids) => {
        asked.push(ids);
        return new Map(ids.map(id => [id, id === 13 ? [{ user_id: 7 }] : []]));
      },
      // 10: A -> B (two groups); 11: B -> A; 12 (logged in users): A -> C; 13 (owners and mappers): C -> A
      mapLines: async () => [{ map_id: 10, line_id: 1, side: 'source' }, { map_id: 10, line_id: 2, side: 'target' },
        { map_id: 10, line_id: 1, side: 'target' }, { map_id: 11, line_id: 2, side: 'source' }, { map_id: 11, line_id: 1, side: 'target' },
        { map_id: 12, line_id: 1, side: 'source' }, { map_id: 12, line_id: 3, side: 'target' }, { map_id: 13, line_id: 3, side: 'source' }, { map_id: 13, line_id: 1, side: 'target' }]
    };
    let shown = null;
    hm.render = (r, title, html) => {
      shown = html;
    };
    hm.navFor = () => '';
    const row = (title) => shown.substring(shown.indexOf(`>${title}</a>`), shown.indexOf('</tr>', shown.indexOf(`>${title}</a>`)));
    await hm.home({}, {});
    // each count links to the concept maps list, filtered
    expect(row('A')).toContain('<td data-sort="2" title="Concept maps with this code system as a source (from) or target (to)"><a href="/mappings/maps?cs=1">2</a> ' +
      '<span class="mappings-hint"><a href="/mappings/maps?cs=1&amp;side=source">1 from</a>, <a href="/mappings/maps?cs=1&amp;side=target">2 to</a></span></td>');
    expect(row('B')).toContain('>2</a> <span class="mappings-hint"><a href="/mappings/maps?cs=2&amp;side=source">1 from</a>, <a href="/mappings/maps?cs=2&amp;side=target">1 to</a></span>');
    expect(row('C')).toContain('<td data-sort="0"></td>');
    // a mapper sees them all
    const current = jest.spyOn(auth, 'currentUser').mockReturnValue(user(5, [{ module: 'mappings', role: 'mapper', scope: '' }]));
    try {
      await hm.home({}, {});
    } finally {
      current.mockRestore();
    }
    expect(row('A')).toContain('>4</a> <span class="mappings-hint"><a href="/mappings/maps?cs=1&amp;side=source">2 from</a>, <a href="/mappings/maps?cs=1&amp;side=target">3 to</a></span>');
    expect(row('C')).toContain('>2</a> <span class="mappings-hint"><a href="/mappings/maps?cs=3&amp;side=source">1 from</a>, <a href="/mappings/maps?cs=3&amp;side=target">1 to</a></span>');
    // so does the owner of the private map (13: C -> A), and someone else logged in doesn't
    const owner = jest.spyOn(auth, 'currentUser').mockReturnValue(user(7));
    try {
      await hm.home({}, {});
    } finally {
      owner.mockRestore();
    }
    expect(row('C')).toContain('>2</a> <span class="mappings-hint"><a href="/mappings/maps?cs=3&amp;side=source">1 from</a>, <a href="/mappings/maps?cs=3&amp;side=target">1 to</a></span>');
    const other = jest.spyOn(auth, 'currentUser').mockReturnValue(user(8));
    try {
      await hm.home({}, {});
    } finally {
      other.mockRestore();
    }
    expect(row('C')).toContain('>1</a> <span class="mappings-hint"><a href="/mappings/maps?cs=3&amp;side=target">1 to</a></span>');
    // the owners were asked for only the private map, and not for someone not logged in
    expect(asked).toEqual([[13], [13], [13]]);

    // the list they link to
    hm.maps.maps = async () => [{ map_id: 10, url: 'http://x/10', visibility: 'public' }, { map_id: 11, url: 'http://x/11', visibility: 'public' },
      { map_id: 12, url: 'http://x/12', visibility: 'login' }, { map_id: 13, url: 'http://x/13', visibility: 'managers' }];
    hm.store.line = async (id) => (await hm.store.lines()).find(l => l.line_id === id) || null;
    const listed = async (query) => {
      shown = null;
      await hm.mapsList({ query }, {});
      return ['10', '11', '12', '13'].filter(id => shown.includes(`href="/mappings/maps/${id}"`));
    };
    // the code systems each map's groups name; 10 also names one that isn't held here
    hm.maps.mapSystems = async () => [{ map_id: 10, source_uri: 'http://example.org/a', target_uri: 'http://example.org/b' },
      { map_id: 10, source_uri: 'http://example.org/a', target_uri: 'http://example.org/a' }, { map_id: 10, source_uri: null, target_uri: 'http://elsewhere.org/z' },
      { map_id: 11, source_uri: 'http://example.org/b', target_uri: 'http://example.org/a' },
      { map_id: 12, source_uri: 'http://example.org/a', target_uri: 'http://example.org/c' }, { map_id: 99, source_uri: 'http://example.org/a', target_uri: null }];
    expect(await listed({ cs: '1' })).toEqual(['10', '11']);
    const cell = (line, uri, title) => `<a href="/mappings/cs/${line}" title="${uri}">${title}</a>`;
    // 10: from A; to A, B and (not held here) its URL, in the URLs' order
    expect(shown).toContain(`<td>${cell(1, 'http://example.org/a', 'A')}</td><td><code>http://elsewhere.org/z</code><br>` +
      `${cell(1, 'http://example.org/a', 'A')}<br>${cell(2, 'http://example.org/b', 'B')}</td>`);
    expect(shown).toContain(`<td>${cell(2, 'http://example.org/b', 'B')}</td><td>${cell(1, 'http://example.org/a', 'A')}</td>`);
    // a code system the user may not see: its URL only
    hm.canView = (u, l) => l.line_id !== 2;
    await listed({ cs: '1' });
    expect(shown).toContain(`<td><code>http://example.org/b</code></td><td>${cell(1, 'http://example.org/a', 'A')}</td>`);
    delete hm.canView;
    expect(await listed({ cs: '1', side: 'source' })).toEqual(['10']);
    expect(await listed({ cs: '1', side: 'target' })).toEqual(['10', '11']);
    expect(shown).toContain('The concept maps to <a href="/mappings/cs/1">A</a>');
    expect(await listed({ cs: '3', side: 'source' })).toEqual([]);
    expect(shown).toContain('<i>None.</i>');
    // a mapper's: all of them
    const mapper = jest.spyOn(auth, 'currentUser').mockReturnValue(user(5, [{ module: 'mappings', role: 'mapper', scope: '' }]));
    try {
      expect(await listed({ cs: '1' })).toEqual(['10', '11', '12', '13']);
    } finally {
      mapper.mockRestore();
    }
    expect(await listed({})).toEqual(['10', '11']);
    // no such code system
    const errors = [];
    hm.sendError = (r, status) => errors.push(status);
    await hm.mapsList({ query: { cs: '99' } }, {});
    await hm.mapsList({ query: { cs: 'x' } }, {});
    expect(errors).toEqual([404, 404]);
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

  test('a map a terminology file defines is visible as its code system is, not as other maps are', async () => {
    const mapper = user(5, [{ module: 'mappings', role: 'mapper', scope: '' }]);
    const sctManager = user(6, [manager('http://snomed.info/sct')]);
    const otherManager = user(7, [manager('http://loinc.org')]);
    const fileMap = (visibility, uri = 'http://snomed.info/sct') => ({ map_id: 1, visibility, defined_by: 4, defined_by_uri: uri });
    // managers only: the code system's managers (and administrators), not mappers, who see every other managers-only map
    expect(m.canViewMap(mapper, fileMap('managers'), [])).toBe(false);
    expect(m.canViewMap(mapper, { map_id: 2, visibility: 'managers' }, [])).toBe(true);
    expect(m.canViewMap(sctManager, fileMap('managers'), [])).toBe(true);
    expect(m.canViewMap(otherManager, fileMap('managers'), [])).toBe(false);
    expect(m.canViewMap(user(9, [], true), fileMap('managers'), [])).toBe(true);
    expect(m.canViewMap(null, fileMap('login'), [])).toBe(false);
    expect(m.canViewMap(otherManager, fileMap('login'), [])).toBe(true);
    expect(m.canViewMap(null, fileMap('public'), [])).toBe(true);
    // without the code system's uri, a managers-only file map is no one's (not every manager's)
    expect(m.canViewMap(sctManager, { map_id: 1, visibility: 'managers', defined_by: 4 }, [])).toBe(false);
    // the proposal panel's check goes the same way
    const pm = new MappingsModule(null);
    pm.maps = { owners: async () => [] };
    const group = { map_id: 1, map_visibility: 'managers', defined_by: 4, defined_by_uri: 'http://snomed.info/sct' };
    expect(await new Proposals(pm).canSeeGroup(mapper, group)).toBe(false);
    expect(await new Proposals(pm).canSeeGroup(sctManager, group)).toBe(true);
  });

  test('a map a terminology file defined is read-only: no deleting it or changing its owners, even for an administrator', async () => {
    const fm = new MappingsModule(null);
    fm.maps = { map: async () => ({ map_id: 5, url: 'http://loinc.org/cm/sct', visibility: 'public', state: 'ready', defined_by: 12 }), owners: async () => [] };
    const errors = [];
    fm.sendError = (res, status, message) => errors.push([status, message]);
    const submitted = [];
    fm.tasks = { submit: async (...args) => submitted.push(args) };
    const req = { params: { map: '5', group: '3' }, body: { group: '3' }, user: user(9, [], true) };
    const res = { redirect: () => submitted.push('redirect') };
    await fm.deleteMap(req, res);
    await fm.addOwnerGroup(req, res);
    await fm.removeOwnerGroup(req, res);
    expect(errors.map(e => e[0])).toEqual([403, 403, 403]);
    expect(errors[0][1]).toMatch(/defined by a code system's terminology file/);
    expect(submitted).toEqual([]);
  });

  test('loading the concept maps of a version loaded from a terminology file before they came with it', async () => {
    const fs = require('fs');
    const os = require('os');
    const path = require('path');
    const { makeV2File } = require('./v2-file');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mappings-backfill-'));
    try {
      const file = path.join(dir, 'ex-v2.db');
      makeV2File(file, { maps: true });
      const fm = new MappingsModule(null);
      const line = { line_id: 3, uri: 'http://example.org/v2', edition: '', visibility: 'public' };
      const versions = { 7: { version_id: 7, line_id: 3, version: '1.0', source: 'ex-v2.db' }, 8: { version_id: 8, line_id: 3, version: '2.0', source: 'ex-v2.db' },
        9: { version_id: 9, line_id: 3, version: '1.0', source: null } };
      fm.store = { line: async () => line, version: async (id) => versions[id] || null };
      const errors = [];
      fm.sendError = (res, status, message) => errors.push([status, message]);
      const submitted = [];
      fm.tasks = { submit: async (...args) => { submitted.push(args); return 42; }, active: async () => [] };
      const res = { redirect: (status, to) => submitted.push(to) };
      const managerOf = user(2, [manager('http://example.org/v2')]);

      // the route: a manager of the code system, a version from a file
      await fm.loadVersionFileMaps({ params: { line: '3', version: '9' }, user: managerOf }, res);
      expect(errors).toEqual([[409, 'Version 1.0 wasn\'t loaded from a terminology file']]);
      await fm.loadVersionFileMaps({ params: { line: '3', version: '7' }, user: user(5, [manager('http://example.org/b')]) }, res);
      expect(errors[1][0]).toBe(403);
      await fm.loadVersionFileMaps({ params: { line: '3', version: '7' }, user: managerOf }, res);
      expect(submitted).toEqual([['cm-load-file-maps', 'Load the concept maps of ex-v2.db (http://example.org/v2|1.0)', { versionId: 7, name: 'ex-v2.db' },
        { id: 2, login: 'u2' }, 'http://example.org/v2'], '/mappings/tasks/42']);

      // the files page: each file's version, also one downloaded to load it and removed after (by its name)
      fm.serverFiles = { list: async () => [
        { name: 'ex-v2.db', present: true, uri: 'http://example.org/v2', header: { url: 'http://example.org/v2', edition: '', version: '1.0', title: 'Ex', conceptCount: 4 } },
        { name: 'gone-v2.db', present: false, uri: 'http://example.org/v2', header: null },
        { name: 'new-v2.db', present: true, uri: 'http://example.org/v2', header: { url: 'http://example.org/v2', edition: '', version: '3.0', title: 'Ex', conceptCount: 4 } }], librarySource: 'x' };
      fm.serverFiles.find = async (name) => (await fm.serverFiles.list()).find(f => f.name === name) || null;
      fm.store.allVersions = async () => [{ uri: 'http://example.org/v2', edition: '', line_id: 3, version_id: 7, version: '1.0', state: 'ready', source: 'ex-v2.db', file_map_count: 0 },
        { uri: 'http://example.org/v2', edition: '', line_id: 3, version_id: 8, version: '2.0', state: 'ready', source: 'gone-v2.db', file_map_count: 2 }];
      let shown = null;
      fm.render = (r, title, html) => {
        shown = html;
      };
      fm.navFor = () => '';
      await fm.filesPage({ user: managerOf }, { locals: { _csrf: 'c' } });
      expect(shown).toContain('action="/mappings/cs/3/versions/7/file-maps"');
      // (gone-v2.db isn't here: how many it defines isn't known)
      expect(shown).toContain('2 loaded <form method="post" action="/mappings/cs/3/versions/8/file-maps"');
      // a file with no load asked for has the button; once asked for, it says so from then on
      // (before the load starts), and asking again goes to that task instead of queuing another
      expect(shown).toContain('<input type="hidden" name="name" value="new-v2.db">');
      const kinds = [];
      fm.tasks.active = async (kind) => {
        kinds.push(kind);
        return [{ task_id: 55, state: 'queued', params: JSON.stringify({ name: 'new-v2.db' }) }, { task_id: 56, state: 'queued', params: 'not json' }];
      };
      await fm.filesPage({ user: managerOf }, { locals: { _csrf: 'c' } });
      expect(kinds).toEqual(['cs-load-file', 'cm-load-file-maps']);
      expect(shown).toContain('<a href="/mappings/tasks/55">Queued</a>');
      expect(shown).not.toContain('value="new-v2.db"');
      const before = submitted.length;
      const went = [];
      await fm.loadFile({ body: { name: 'new-v2.db' }, user: managerOf }, { redirect: (status, to) => went.push([status, to]) });
      expect(went).toEqual([[303, '/mappings/tasks/55']]);
      expect(submitted.length).toBe(before);
      // the same for a version's concept maps: by the version, whichever page asked
      fm.tasks.active = async (kind) => kind === 'cm-load-file-maps' ? [{ task_id: 57, state: 'running', progress: 'Map 1', params: JSON.stringify({ versionId: 7, name: 'ex-v2.db' }) }] : [];
      await fm.filesPage({ user: managerOf }, { locals: { _csrf: 'c' } });
      expect(shown).toContain('<a href="/mappings/tasks/57">Loading</a><div class="mappings-hint">Map 1</div>');
      expect(shown).not.toContain('/versions/7/file-maps');
      expect(shown).toContain('/versions/8/file-maps');
      went.length = 0;
      await fm.loadVersionFileMaps({ params: { line: '3', version: '7' }, user: managerOf }, { redirect: (status, to) => went.push([status, to]) });
      expect(went).toEqual([[303, '/mappings/tasks/57']]);
      expect(submitted.length).toBe(before);
      fm.tasks.active = async () => [];

      // the task: the file must still be that version
      fm.serverFiles = { find: async (name) => ({ name, present: true }), pathOf: () => file };
      fm.isManager = () => true;
      const loaded = [];
      fm.loadFileMaps = async (task, ctx, source, result) => {
        loaded.push([source.header.version, result.versionId]);
        const out = [];
        for await (const mc of source.maps()) {
          out.push({ url: mc.header.url, loaded: true });
        }
        return out;
      };
      const ctx = (versionId) => ({ progress: async () => {}, params: { versionId, name: 'ex-v2.db' } });
      // (no user id: auth.principalById needs the auth store; isManager stands in for it)
      const task = { task_id: 1, user_id: null, user_login: 'u2' };
      await expect(fm.runLoadFileMaps(task, ctx(8))).rejects.toThrow(/is now http:\/\/example.org\/v2\|1.0, not http:\/\/example.org\/v2\|2.0/);
      await expect(fm.runLoadFileMaps(task, ctx(99))).rejects.toThrow(/no longer loaded/);
      const r = await fm.runLoadFileMaps(task, ctx(7));
      expect(r).toEqual({ fileMaps: true, lineId: 3, versionId: 7, version: '1.0', conceptMaps: [
        { url: 'http://example.org/cm/other', loaded: true }, { url: 'http://example.org/v2?fhir_cm=A', loaded: true }] });
      expect(loaded).toEqual([['1.0', 7]]);
      // not someone who manages it (any more)
      fm.isManager = () => false;
      await expect(fm.runLoadFileMaps(task, ctx(7))).rejects.toThrow(/does not manage http:\/\/example.org\/v2/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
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

describe('mappings: the database size in the footer', () => {
  test('shown once it is known, where the template has its marker', async () => {
    const fs = require('fs');
    const path = require('path');
    const MappingsModule = require('../../mappings/mappings');
    const { MappingsDatabase } = require('../../mappings/db');
    const template = fs.readFileSync(path.join(__dirname, '../../mappings/mappings-template.html'), 'utf8');
    const marker = '<span id="mappings-db">[%mappings-db%]</span>';
    expect(template.split(marker).length).toBe(2);
    const m = new MappingsModule(null);
    // not known yet: nothing (and the marker is gone)
    const page = `<p>[%mappings-db%]</p><footer>(3 ms)${marker}</footer>`;
    expect(m.withDbSize(page)).toBe('<p>[%mappings-db%]</p><footer>(3 ms)</footer>');
    m.dbSize = 14.2e9;
    expect(m.withDbSize(page)).toBe('<p>[%mappings-db%]</p><footer>(3 ms) &nbsp;|&nbsp; Database: 14.2 GB</footer>');
    m.dbSize = 3e6;
    expect(m.withDbSize(page)).toContain('Database: 3 MB');

    // reading it: the catalogue's sum (a DECIMAL, so a string); an empty database has no sum
    const db = Object.create(MappingsDatabase.prototype);
    let answer = { bytes: '15032385536' };
    db.read = async (fn) => fn({ get: async () => answer });
    expect(await db.size()).toBe(15032385536);
    answer = { bytes: null };
    expect(await db.size()).toBeNull();

    // the module: a failure keeps what it had
    const warned = [];
    m.log = { warn: (text) => warned.push(text) };
    m.db = { size: async () => 5e9 };
    m.refreshDbSize();
    await new Promise(resolve => setImmediate(resolve));
    expect(m.dbSize).toBe(5e9);
    m.db = { size: async () => { throw new Error('gone away'); } };
    m.refreshDbSize();
    await new Promise(resolve => setImmediate(resolve));
    expect(m.dbSize).toBe(5e9);
    expect(warned).toEqual(['mappings: reading the database\'s size: gone away']);
  });
});

describe('mappings: titles for the file maps loaded before they had them', () => {
  test('from the file each came from, while the server has it as that version', async () => {
    const fs = require('fs');
    const os = require('os');
    const path = require('path');
    const { makeV2File } = require('./v2-file');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mappings-titles-'));
    try {
      makeV2File(path.join(dir, 'ex-v2.db'), { url: 'http://example.org/v2', version: '1.0', maps: true });
      const m = new MappingsModule(null);
      const header = { url: 'http://example.org/v2', version: '1.0' };
      m.serverFiles = { list: async () => [{ name: 'ex-v2.db', header }, { name: 'old-v2.db', header: { url: 'http://example.org/v2', version: '3.0' } }],
        pathOf: (name) => path.join(dir, name) };
      const from = (source, cs_version) => ({ source, uri: 'http://example.org/v2', cs_version });
      const untitled = [
        { map_id: 1, url: 'http://example.org/cm/other', version: '1.0', ...from('ex-v2.db', '1.0') },
        // a map the file doesn't define (any more): left
        { map_id: 2, url: 'http://example.org/cm/gone', version: '1.0', ...from('ex-v2.db', '1.0') },
        // the file is another version now, and a file the server doesn't have: left
        { map_id: 3, url: 'http://example.org/cm/other', version: '2.0', ...from('old-v2.db', '2.0') },
        { map_id: 4, url: 'http://example.org/cm/other', version: '0.9', ...from('removed-v2.db', '0.9') }];
      const set = [];
      m.maps = { untitledFileMaps: async () => untitled, setTitle: async (id, title) => set.push([id, title]) };
      let refreshed = 0;
      m.refreshMapList = async () => {
        refreshed++;
      };
      expect(await m.titleFileMaps()).toBe(1);
      expect(set).toEqual([[1, 'Ex to http://other.org']]);
      expect(refreshed).toBe(1);
      // nothing untitled: the files aren't read
      m.maps.untitledFileMaps = async () => [];
      m.serverFiles.list = async () => {
        throw new Error('not read');
      };
      expect(await m.titleFileMaps()).toBe(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
