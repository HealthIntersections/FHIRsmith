const auth = require('../../library/security/auth');
const MappingsModule = require('../../mappings/mappings');
const { Proposals } = require('../../mappings/proposals');
const { Scores, POINTS, REFRESH_MS } = require('../../mappings/scores');
const pages = require('../../mappings/pages');

/** a database that keeps user_score rows (the unique key: user, action, subject) */
function fakeDb(rows = []) {
  const run = async (sql, params) => {
    if (!sql.startsWith('INSERT IGNORE INTO user_score')) {
      throw new Error('unexpected ' + sql);
    }
    const [userId, action, subject, points, at, text, proposalId, mapId, taskId] = params;
    if (rows.some(r => r.user_id === userId && r.action === action && r.subject === subject)) {
      return { changes: 0 };
    }
    rows.push({ user_id: userId, action, subject, points, at, text, proposal_id: proposalId, map_id: mapId, task_id: taskId });
    return { changes: 1 };
  };
  const all = async (sql, params) => {
    if (sql.includes('GROUP BY user_id')) {
      const totals = new Map();
      for (const r of rows) {
        totals.set(r.user_id, (totals.get(r.user_id) || 0) + r.points);
      }
      return [...totals].map(([user_id, total]) => ({ user_id, total: String(total) }));
    }
    return rows.filter(r => r.user_id === params[0]).reverse();
  };
  const get = async (sql, params) => {
    if (!sql.startsWith('SELECT SUM(points) AS total FROM user_score WHERE user_id = ?')) {
      throw new Error('unexpected ' + sql);
    }
    const mine = rows.filter(r => r.user_id === params[0]);
    return { total: mine.length ? String(mine.reduce((n, r) => n + r.points, 0)) : null };
  };
  return { rows, read: async (fn) => fn({ all, run, get }), write: async (fn) => fn({ all, run, get }) };
}

describe('mappings: scores', () => {
  test('an action scores once, and the totals follow', async () => {
    const db = fakeDb([{ user_id: 7, action: 'upload', subject: 'task:1', points: 10 }]);
    const s = new Scores(db);
    await s.load();
    expect(s.totalOf(7)).toBe(10);
    expect(s.totalOf(8)).toBe(0);
    expect(s.totalOf(null)).toBe(0);
    expect(await s.award(7, 'proposal', 'proposal:3', { text: 'A', proposalId: 3, mapId: 2 })).toBe(true);
    expect(await s.award(7, 'comment', 'event:9')).toBe(true);
    // again, for the same subject: nothing
    expect(await s.award(7, 'proposal', 'proposal:3')).toBe(false);
    expect(s.totalOf(7)).toBe(10 + POINTS.proposal + POINTS.comment);
    // nobody, or an action that doesn't score
    expect(await s.award(null, 'upload', 'task:2')).toBe(false);
    expect(await s.award(7, 'nothing', 'x')).toBe(false);
    expect(db.rows.length).toBe(3);
    // an editor removing the comment takes points away, once
    expect(await s.award(7, 'commentRemoved', 'event:9')).toBe(true);
    expect(await s.award(7, 'commentRemoved', 'event:9')).toBe(false);
    expect(s.totalOf(7)).toBe(10 + POINTS.proposal + POINTS.comment - 2);
    expect(POINTS).toEqual({ proposal: 5, comment: 1, upload: 10, accepted: 10, commentRemoved: -2 });
  });

  test('another process\'s awards: the totals are read again once they are old, and a user\'s own page reads theirs now', async () => {
    const db = fakeDb();
    const here = new Scores(db);
    const there = new Scores(db); // another process, on the same database
    await here.load();
    await there.load();
    await there.award(7, 'upload', 'task:1');
    expect(here.totalOf(7)).toBe(0);
    // not yet old: not read again
    await here.fresh();
    expect(here.totalOf(7)).toBe(0);
    // old: read again, once, however many requests ask at the same time
    const reads = jest.spyOn(db, 'read');
    here.loadedAt = Date.now() - REFRESH_MS - 1;
    await Promise.all([here.fresh(), here.fresh(), here.fresh()]);
    expect(reads).toHaveBeenCalledTimes(1);
    expect(here.totalOf(7)).toBe(POINTS.upload);
    await there.award(7, 'comment', 'event:2');
    expect(await here.currentTotal(7)).toBe(POINTS.upload + POINTS.comment);
    expect(here.totalOf(7)).toBe(POINTS.upload + POINTS.comment);
    expect(await here.currentTotal(8)).toBe(0);
  });

  test('uploads score when they load something; a package that loads nothing does not', async () => {
    const m = new MappingsModule(null);
    m.scores = new Scores(fakeDb());
    m.log = { warn: jest.fn() };
    const task = (id, kind) => ({ task_id: id, kind, user_id: 5, title: `Load ${id}` });
    expect(await m.scoreUpload(task(1, 'cs-load'), Promise.resolve({ mapId: 4 }))).toEqual({ mapId: 4 });
    await m.scoreUpload(task(2, 'cs-load-file'), Promise.resolve({}));
    await m.scoreUpload(task(3, 'pkg-load'), Promise.resolve({ loaded: 0, skipped: 3 }));
    await m.scoreUpload(task(4, 'pkg-load'), Promise.resolve({ loaded: 2 }));
    expect(m.scores.totalOf(5)).toBe(30);
    expect(m.scores.db.rows.map(r => [r.subject, r.text, r.task_id, r.map_id])).toEqual([
      ['task:1', 'Load 1', 1, 4], ['task:2', 'Load 2', 2, null], ['task:4', 'Load 4', 4, null]]);
    // a load that fails: no score
    await expect(m.scoreUpload(task(5, 'cs-load'), Promise.reject(new Error('bad')))).rejects.toThrow('bad');
    expect(m.scores.totalOf(5)).toBe(30);
    // a score that can't be written doesn't fail the load
    m.scores.award = async () => {
      throw new Error('db down');
    };
    expect(await m.scoreUpload(task(6, 'cs-load'), Promise.resolve({ ok: 1 }))).toEqual({ ok: 1 });
    expect(m.log.warn).toHaveBeenCalledWith(expect.stringContaining('db down'));
  });

  test('proposals: made, commented on, and accepted (not by the proposer)', async () => {
    const m = new MappingsModule(null);
    m.scores = new Scores(fakeDb());
    const pr = new Proposals(m);
    const p = { proposal_id: 12, user_id: 5, code: 'A', map_id: 2, status: 'proposed', category_id: null };
    pr.proposalFor = async () => ({ p, editor: true });
    let nextEvent = 40;
    pr.store = {
      comment: async () => nextEvent++,
      setStatus: async () => nextEvent++,
      setCategory: async () => nextEvent++
    };
    pr.back = () => {};
    const res = { status: () => res, json: () => res };
    const editor = { id: 9, login: 'ed' };
    await pr.comment({ params: { id: '12' }, body: { text: 'Looks right' }, user: editor }, res);
    // an editor's note with no change of status is a comment
    await pr.status({ params: { id: '12' }, body: { status: 'proposed', note: 'Thinking' }, user: editor }, res);
    await pr.status({ params: { id: '12' }, body: { status: 'approved' }, user: editor }, res);
    expect(m.scores.totalOf(9)).toBe(2);
    expect(m.scores.totalOf(5)).toBe(POINTS.accepted);
    // approved again (after being sent back): once
    await pr.status({ params: { id: '12' }, body: { status: 'approved' }, user: editor }, res);
    expect(m.scores.totalOf(5)).toBe(POINTS.accepted);
    // the proposer, accepting their own (an editor of the map too): nothing
    const own = { ...p, proposal_id: 13 };
    pr.proposalFor = async () => ({ p: own, editor: true });
    await pr.status({ params: { id: '13' }, body: { status: 'approved' }, user: { id: 5, login: 'p' } }, res);
    expect(m.scores.totalOf(5)).toBe(POINTS.accepted);
    expect(m.scores.db.rows.map(r => [r.user_id, r.action, r.subject, r.proposal_id])).toEqual([
      [9, 'comment', 'event:40', 12], [9, 'comment', 'event:41', 12], [5, 'accepted', 'proposal:12', 12]]);
  });

  test('a name with its score; the navbar; the user\'s own page', async () => {
    expect(pages.scoreBadge(0)).toBe('');
    expect(pages.scoreBadge(2160)).toBe('<span class="mappings-score" title="Score">2,160</span>');
    expect(pages.scoreBadge(15, { href: '/mappings/score', nav: true }))
      .toBe('<a class="mappings-score mappings-score-nav" href="/mappings/score" title="Your score: what you scored for">15</a>');
    expect(pages.userLabel({ userName: 'Jo <x>', userScore: 6 })).toBe('Jo &lt;x&gt; <span class="mappings-score" title="Score">6</span>');
    expect(pages.userLabel({ userName: 'Jo', userScore: 0 })).toBe('Jo');
    // the lists and pages that name users
    expect(pages.tasksPage([{ task_id: 1, kind: 'cs-load', state: 'done', title: 'T', userName: 'Jo', userScore: 6, created: new Date() }]))
      .toContain('<td>Jo <span class="mappings-score" title="Score">6</span></td>');

    const m = new MappingsModule(null);
    m.scores = new Scores(fakeDb([{ user_id: 3, action: 'upload', subject: 'task:1', points: 10, at: new Date('2026-12-20T10:00:00Z'), text: 'Load x.json', task_id: 1 },
      { user_id: 3, action: 'accepted', subject: 'proposal:4', points: 10, at: new Date('2026-12-21T10:00:00Z'), text: 'A', proposal_id: 4 }]));
    await m.scores.load();
    m.userName = (id, login) => login;
    const named = m.withUserNames([{ user_id: 3, user_login: 'jo' }, { user_id: 4, user_login: 'al' }]);
    expect(named.map(r => r.userScore)).toEqual([20, 0]);

    const link = '<a href="/auth/account" style="color: gold" title="Your account">Jo</a>';
    const current = jest.spyOn(auth, 'currentUser').mockReturnValue({ id: 3, login: 'jo' });
    const account = jest.spyOn(auth, 'accountLink').mockReturnValue(link);
    try {
      expect(m.withNavScore(`<span>${link}</span>`, {})).toBe(`<span>${link} <a class="mappings-score mappings-score-nav" href="/mappings/score" title="Your score: what you scored for">20</a></span>`);
      current.mockReturnValue({ id: 4, login: 'al' });
      expect(m.withNavScore(`<span>${link}</span>`, {})).toBe(`<span>${link}</span>`);

      // their page
      let shown = null;
      m.render = (r, title, html) => {
        shown = [title, html];
      };
      m.navFor = () => '';
      current.mockReturnValue({ id: 3, login: 'jo' });
      await m.scorePage({}, {});
      expect(shown[0]).toBe('Your Score');
      expect(shown[1]).toContain('<b>jo</b> <span class="mappings-score" title="Score">20</span>');
      expect(shown[1]).toContain('<td>A proposal accepted</td><td><a href="/mappings/proposals/4">Proposal 4</a> <code>A</code></td><td data-sort="10">+10</td>');
      expect(shown[1]).toContain('<td>Uploaded</td><td><a href="/mappings/tasks/1">Load x.json</a></td>');
      // nobody logged in
      current.mockReturnValue(null);
      const errors = [];
      m.sendError = (r, status) => errors.push(status);
      await m.scorePage({}, {});
      expect(errors).toEqual([401]);
    } finally {
      current.mockRestore();
      account.mockRestore();
    }
  });
});
