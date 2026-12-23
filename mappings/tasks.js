//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Background tasks: work too long for a request (loading a code system version, and later
 * imports, version-impact runs and releases), queued in the database and run here.
 *
 * A task is a row in `task`: queued -> running -> done | failed. A process claims a queued
 * task (SELECT ... FOR UPDATE SKIP LOCKED, so several processes can share one queue) for the
 * kinds it has handlers for, and keeps its heartbeat fresh while it runs it. A running task
 * whose heartbeat is older than staleMs belonged to a process that stopped (a restart, a
 * crash): it is failed, and its kind's `abandoned` hook cleans up after it.
 *
 * Handlers: { run(task, ctx), abandoned?(task) }. ctx.progress(text) records how far it has got
 * (shown on the tasks page); ctx.setUri(uri) records the code system the task is about, when it
 * only finds out as it runs; what run returns is kept as the task's result (JSON).
 *
 * @module mappings/tasks
 */

const os = require('os');
const crypto = require('crypto');

const STATES = Object.freeze({ QUEUED: 'queued', RUNNING: 'running', DONE: 'done', FAILED: 'failed' });

class TaskManager {
  /**
   * @param {import('./db').MappingsDatabase} db
   * @param {Object} log
   * @param {Object} [options]
   * @param {number} [options.pollMs] - how often to look for queued tasks
   * @param {number} [options.concurrency] - tasks this process runs at once
   * @param {number} [options.staleMs] - a running task with an older heartbeat was abandoned
   */
  constructor(db, log, options = {}) {
    this.db = db;
    this.log = log;
    this.pollMs = options.pollMs || 2000;
    this.concurrency = options.concurrency || 1;
    this.staleMs = options.staleMs || 120000;
    this.heartbeatMs = Math.max(1000, Math.floor(this.staleMs / 4));
    this.owner = `${os.hostname()}:${process.pid}:${crypto.randomBytes(4).toString('hex')}`;
    this.handlers = new Map();
    this.running = new Map(); // task_id -> promise
    this.timers = [];
    this.stopped = true;
    this.polling = false;
  }

  /**
   * @param {string} kind
   * @param {{run: function(Object, Object): Promise<*>, abandoned?: function(Object): Promise<void>}} handler
   */
  register(kind, handler) {
    this.handlers.set(kind, handler);
  }

  /**
   * Queue a task
   * @param {string} kind
   * @param {string} title - what it is, for people
   * @param {Object} params
   * @param {{id: number, login: string}|null} user - who asked for it
   * @param {string|null} [uri] - the code system it is about, if known (or the map, with subject 'map')
   * @param {string|null} [subject] - null: uri is a code system's; 'map': a map's
   * @returns {Promise<number>} the task id
   */
  async submit(kind, title, params, user, uri = null, subject = null) {
    const r = await this.db.write(q => q.run(
      'INSERT INTO task (kind, state, title, uri, subject, params, user_id, user_login, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(3))',
      [kind, STATES.QUEUED, String(title).slice(0, 512), uri, subject, JSON.stringify(params || {}), user ? user.id : null, user ? user.login : null]));
    this.poke();
    return r.lastId;
  }

  async get(taskId) {
    return this.db.read(q => q.get('SELECT * FROM task WHERE task_id = ?', [taskId]));
  }

  /**
   * The tasks of a kind that are queued or running, oldest first
   * @param {string} kind
   * @returns {Promise<Object[]>}
   */
  async active(kind) {
    return this.db.read(q => q.all('SELECT * FROM task WHERE state IN (?, ?) AND kind = ? ORDER BY task_id', [STATES.QUEUED, STATES.RUNNING, kind]));
  }

  async list(limit = 100) {
    return this.db.read(q => q.all('SELECT * FROM task ORDER BY task_id DESC LIMIT ?', [limit]));
  }

  start() {
    this.stopped = false;
    this.timers.push(setInterval(() => this.poke(), this.pollMs));
    this.timers.push(setInterval(() => void this.heartbeat().catch(e => this.log.error(`mappings tasks: heartbeat: ${e.message}`)), this.heartbeatMs));
    this.timers.push(setInterval(() => void this.recover().catch(e => this.log.error(`mappings tasks: recovery: ${e.message}`)), this.staleMs));
    for (const t of this.timers) {
      t.unref();
    }
    void this.recover().catch(e => this.log.error(`mappings tasks: recovery: ${e.message}`)).then(() => this.poke());
  }

  /** Stop taking tasks. Tasks still running are left: if the process stops, they are recovered as abandoned */
  stop() {
    this.stopped = true;
    for (const t of this.timers.splice(0)) {
      clearInterval(t);
    }
  }

  /** Look for work now */
  poke() {
    if (this.stopped || this.polling) {
      return;
    }
    this.polling = true;
    void this.claimAndRun().catch(e => this.log.error(`mappings tasks: ${e.message}`)).finally(() => {
      this.polling = false;
    });
  }

  async claimAndRun() {
    while (!this.stopped && this.running.size < this.concurrency && this.handlers.size) {
      const kinds = [...this.handlers.keys()];
      const task = await this.db.write(async (q) => {
        const row = await q.get(`SELECT * FROM task WHERE state = ? AND kind IN (${kinds.map(() => '?').join(', ')})
          ORDER BY task_id LIMIT 1 FOR UPDATE SKIP LOCKED`, [STATES.QUEUED, ...kinds]);
        if (!row) {
          return null;
        }
        await q.run('UPDATE task SET state = ?, owner = ?, started = NOW(3), heartbeat = NOW(3) WHERE task_id = ?',
          [STATES.RUNNING, this.owner, row.task_id]);
        return row;
      });
      if (!task) {
        return;
      }
      const p = this.runTask(task).finally(() => {
        this.running.delete(task.task_id);
        this.poke();
      });
      this.running.set(task.task_id, p);
    }
  }

  async runTask(task) {
    const handler = this.handlers.get(task.kind);
    const ctx = {
      progress: async (text) => {
        await this.db.write(q => q.run('UPDATE task SET progress = ?, heartbeat = NOW(3) WHERE task_id = ? AND owner = ?',
          [String(text).slice(0, 512), task.task_id, this.owner]));
      },
      // subject: null, uri is a code system's; 'map', a map's
      setUri: async (uri, subject = null) => {
        await this.db.write(q => q.run('UPDATE task SET uri = ?, subject = ? WHERE task_id = ? AND owner = ?',
          [uri === null || uri === undefined ? null : String(uri).slice(0, 512), uri == null ? null : subject, task.task_id, this.owner]));
      },
      params: JSON.parse(task.params || '{}')
    };
    this.log.info(`mappings tasks: starting #${task.task_id} (${task.kind}): ${task.title}`);
    try {
      const result = await handler.run(task, ctx);
      await this.finish(task.task_id, STATES.DONE, null, result);
      this.log.info(`mappings tasks: #${task.task_id} done`);
    } catch (e) {
      this.log.warn(`mappings tasks: #${task.task_id} failed: ${e.message}`);
      await this.finish(task.task_id, STATES.FAILED, e.message, null);
    }
  }

  async finish(taskId, state, message, result) {
    await this.db.write(q => q.run('UPDATE task SET state = ?, message = ?, result = ?, finished = NOW(3) WHERE task_id = ? AND owner = ?',
      [state, message, result === null || result === undefined ? null : JSON.stringify(result), taskId, this.owner]));
  }

  async heartbeat() {
    const ids = [...this.running.keys()];
    if (ids.length) {
      await this.db.write(q => q.run(`UPDATE task SET heartbeat = NOW(3) WHERE owner = ? AND task_id IN (${ids.map(() => '?').join(', ')})`,
        [this.owner, ...ids]));
    }
  }

  /** Fail the running tasks nobody is running any more, and let their kinds clean up */
  async recover() {
    const stale = await this.db.write(async (q) => {
      const rows = await q.all(`SELECT * FROM task WHERE state = ? AND (heartbeat IS NULL OR heartbeat < NOW(3) - INTERVAL ? SECOND)
        FOR UPDATE SKIP LOCKED`, [STATES.RUNNING, Math.ceil(this.staleMs / 1000)]);
      for (const r of rows) {
        await q.run('UPDATE task SET state = ?, message = ?, finished = NOW(3) WHERE task_id = ?',
          [STATES.FAILED, `Abandoned: the process running it (${r.owner}) stopped`, r.task_id]);
      }
      return rows;
    });
    for (const t of stale) {
      const h = this.handlers.get(t.kind);
      if (h && h.abandoned) {
        try {
          await h.abandoned(t);
        } catch (e) {
          this.log.error(`mappings tasks: cleaning up after #${t.task_id}: ${e.message}`);
        }
      }
    }
  }
}

/** the kinds of task the mappings module runs (scores.js backfillScores names the uploads among them) */
const TASK_KINDS = Object.freeze({
  load: 'cs-load', delete: 'cs-delete', loadFile: 'cs-load-file', mapDelete: 'cm-delete', loadPackage: 'pkg-load', loadFileMaps: 'cm-load-file-maps'
});

module.exports = { TaskManager, STATES, TASK_KINDS };
