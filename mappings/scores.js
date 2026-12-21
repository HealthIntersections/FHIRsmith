/**
 * Users' scores in the mappings module: points for what they do (making a proposal, commenting on
 * one, uploading a code system or concept map, a proposal of theirs accepted), kept as a ledger
 * (user_score: one row per action that scored, so a user can see what they scored for), and the
 * totals, held in memory so a page shows a name's score without asking the database. Several
 * processes share the database, and each awards points on its own, so the totals are read again
 * when they are older than REFRESH_MS (fresh(), before each request): another process's awards
 * show within that time.
 *
 * An action scores once: the row is keyed by what it was about (user, action, subject), so an
 * award made again (a proposal approved, sent back, and approved again) is ignored.
 *
 * @module mappings/scores
 */

/** the points each action scores */
const POINTS = Object.freeze({
  proposal: 5,
  comment: 1,
  upload: 10,
  accepted: 10,
  // an editor removed the user's comment (subject 'event:<the comment's event id>', as the comment
  // scored). Comments can't be removed yet: the removal awards this to the comment's author
  commentRemoved: -2
});

/** what each action is called on the user's page */
const ACTION_LABELS = Object.freeze({
  proposal: 'Made a proposal',
  comment: 'Commented on a proposal',
  upload: 'Uploaded',
  accepted: 'A proposal accepted',
  commentRemoved: 'A comment removed by an editor'
});

/** how old the totals may be before a request reads them again */
const REFRESH_MS = 15 * 1000;

/** the statuses that mean a proposal was accepted (approved by an editor, or applied) */
const ACCEPTED_STATUSES = Object.freeze(['approved', 'applied']);

class Scores {
  /** @param {import('./db').MappingsDatabase} db */
  constructor(db) {
    this.db = db;
    /** user_id -> total */
    this.totals = new Map();
    this.loadedAt = 0;
    this.loading = null;
  }

  /** Read every user's total (at start up, and when they are old: fresh) */
  async load() {
    const started = Date.now();
    const rows = await this.db.read(q => q.all('SELECT user_id, SUM(points) AS total FROM user_score GROUP BY user_id'));
    this.totals = new Map(rows.map(r => [Number(r.user_id), Number(r.total)]));
    this.loadedAt = started;
  }

  /**
   * Read the totals again if they are older than maxAgeMs (one read at a time: requests that
   * arrive while it runs wait for it)
   */
  async fresh(maxAgeMs = REFRESH_MS) {
    if (Date.now() - this.loadedAt < maxAgeMs) {
      return;
    }
    if (!this.loading) {
      this.loading = this.load().finally(() => {
        this.loading = null;
      });
    }
    await this.loading;
  }

  /** A user's score as the database has it now (their own score page) */
  async currentTotal(userId) {
    const row = await this.db.read(q => q.get('SELECT SUM(points) AS total FROM user_score WHERE user_id = ?', [userId]));
    const total = row && row.total != null ? Number(row.total) : 0;
    this.totals.set(Number(userId), total);
    return total;
  }

  /** A user's score (0: none) */
  totalOf(userId) {
    return (userId && this.totals.get(Number(userId))) || 0;
  }

  /**
   * Score an action, once
   * @param {number|null} userId - nobody (a task with no user): nothing
   * @param {string} action - a key of POINTS
   * @param {string} subject - what it was about ('proposal:12', 'event:40', 'task:7'): an action
   *   scores once for its subject
   * @param {{text?: string|null, proposalId?: number|null, mapId?: number|null, taskId?: number|null}} [about]
   * @returns {Promise<boolean>} whether it scored (not before)
   */
  async award(userId, action, subject, about = {}) {
    const points = POINTS[action];
    if (!userId || !points) {
      return false;
    }
    const r = await this.db.write(q => q.run(`INSERT IGNORE INTO user_score (user_id, action, subject, points, at, text, proposal_id, map_id, task_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [userId, action, String(subject).slice(0, 64), points, new Date(),
      about.text ? String(about.text).slice(0, 1024) : null, about.proposalId || null, about.mapId || null, about.taskId || null]));
    if (!r.changes) {
      return false;
    }
    this.totals.set(Number(userId), this.totalOf(userId) + points);
    return true;
  }

  /**
   * What a user scored for, most recent first
   * @returns {Promise<Array<{action: string, subject: string, points: number, at: Date, text: string|null, proposal_id: number|null, map_id: number|null, task_id: number|null}>>}
   */
  async history(userId, limit = 500) {
    const n = Math.min(Math.max(Number(limit) || 500, 1), 5000);
    return this.db.read(q => q.all(`SELECT action, subject, points, at, text, proposal_id, map_id, task_id FROM user_score
      WHERE user_id = ? ORDER BY at DESC, score_id DESC LIMIT ${n}`, [userId]));
  }
}

/**
 * The ledger's rows for what happened before scores were kept (the schema step that makes the
 * table): proposals made, comments, proposals accepted, and the load tasks that finished
 * @param {Object} q - a query (schema.js)
 * @param {Object<string, string>} tasks - the task kinds that are uploads: {load, loadFile, loadPackage}
 */
async function backfillScores(q, tasks) {
  await q.run(`INSERT IGNORE INTO user_score (user_id, action, subject, points, at, text, proposal_id, map_id)
    SELECT p.user_id, 'proposal', CONCAT('proposal:', p.proposal_id), ?, p.created, p.code, p.proposal_id, p.map_id
    FROM cm_proposal p`, [POINTS.proposal]);
  await q.run(`INSERT IGNORE INTO user_score (user_id, action, subject, points, at, text, proposal_id, map_id)
    SELECT e.user_id, 'comment', CONCAT('event:', e.event_id), ?, e.at, p.code, p.proposal_id, p.map_id
    FROM cm_proposal_event e JOIN cm_proposal p ON p.proposal_id = e.proposal_id WHERE e.kind = 'comment'`, [POINTS.comment]);
  // (the proposer's, when it was first accepted: not by the proposer, an editor of the map)
  await q.run(`INSERT IGNORE INTO user_score (user_id, action, subject, points, at, text, proposal_id, map_id)
    SELECT p.user_id, 'accepted', CONCAT('proposal:', p.proposal_id), ?, MIN(e.at), p.code, p.proposal_id, p.map_id
    FROM cm_proposal_event e JOIN cm_proposal p ON p.proposal_id = e.proposal_id
    WHERE e.to_value IN (${ACCEPTED_STATUSES.map(() => '?').join(',')}) AND e.user_id <> p.user_id GROUP BY p.proposal_id, p.user_id, p.code, p.map_id`, [POINTS.accepted, ...ACCEPTED_STATUSES]);
  await q.run(`INSERT IGNORE INTO user_score (user_id, action, subject, points, at, text, task_id)
    SELECT t.user_id, 'upload', CONCAT('task:', t.task_id), ?, COALESCE(t.finished, t.created), t.title, t.task_id
    FROM task t WHERE t.state = 'done' AND t.user_id IS NOT NULL
      AND (t.kind IN (?, ?) OR (t.kind = ? AND COALESCE(JSON_EXTRACT(t.result, '$.loaded'), 0) > 0))`,
  [POINTS.upload, tasks.load, tasks.loadFile, tasks.loadPackage]);
}

module.exports = { Scores, POINTS, ACTION_LABELS, ACCEPTED_STATUSES, REFRESH_MS, backfillScores };
