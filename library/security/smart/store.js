// library/security/smart/store.js
// The SMART registry's database: the known servers (registrations an administrator made), and
// each user's JWKS handle. Nothing in it is secret: a symmetric client's secret is named here
// (an environment variable, or a file), never stored.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Database = require('../../sql/better-sqlite3');

class SmartDb {
  constructor(dbPath) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new Database(dbPath);
    this.db.pragma('busy_timeout = 5000');
    if (dbPath !== ':memory:') {
      this.db.pragma('journal_mode = WAL');
    }
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS servers (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        label       TEXT NOT NULL,
        base        TEXT NOT NULL,
        client_id   TEXT NOT NULL,
        client_type TEXT NOT NULL,
        secret_env  TEXT,
        secret_file TEXT,
        scope       TEXT,
        enabled     INTEGER NOT NULL DEFAULT 1,
        notes       TEXT NOT NULL DEFAULT '',
        created     TEXT NOT NULL,
        created_by  INTEGER,
        updated     TEXT
      );
      CREATE UNIQUE INDEX IF NOT EXISTS servers_registration ON servers(base, client_id);
      CREATE TABLE IF NOT EXISTS handles (
        owner   TEXT PRIMARY KEY,
        handle  TEXT NOT NULL UNIQUE,
        created TEXT NOT NULL
      );
    `);
  }

  close() {
    this.db.close();
  }

  servers() {
    return this.db.prepare('SELECT * FROM servers ORDER BY label COLLATE NOCASE, id').all();
  }

  server(id) {
    return this.db.prepare('SELECT * FROM servers WHERE id = ?').get(id) || null;
  }

  insertServer(s, by) {
    const now = new Date().toISOString();
    const r = this.db.prepare(`INSERT INTO servers (label, base, client_id, client_type, secret_env, secret_file, scope, enabled, notes, created, created_by, updated)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(s.label, s.base, s.clientId, s.clientType, s.secretEnv || null, s.secretFile || null,
      s.scope || null, s.enabled ? 1 : 0, s.notes || '', now, by ?? null, now);
    return Number(r.lastInsertRowid);
  }

  updateServer(id, s) {
    this.db.prepare(`UPDATE servers SET label = ?, base = ?, client_id = ?, client_type = ?, secret_env = ?, secret_file = ?, scope = ?, enabled = ?, notes = ?, updated = ?
      WHERE id = ?`).run(s.label, s.base, s.clientId, s.clientType, s.secretEnv || null, s.secretFile || null, s.scope || null,
      s.enabled ? 1 : 0, s.notes || '', new Date().toISOString(), id);
  }

  deleteServer(id) {
    this.db.prepare('DELETE FROM servers WHERE id = ?').run(id);
  }

  /** The owner's JWKS handle, made the first time it's asked for */
  handleFor(owner) {
    const o = String(owner);
    const row = this.db.prepare('SELECT handle FROM handles WHERE owner = ?').get(o);
    if (row) {
      return row.handle;
    }
    const handle = crypto.randomBytes(16).toString('base64url');
    this.db.prepare('INSERT OR IGNORE INTO handles (owner, handle, created) VALUES (?, ?, ?)').run(o, handle, new Date().toISOString());
    return this.db.prepare('SELECT handle FROM handles WHERE owner = ?').get(o).handle;
  }

  ownerOfHandle(handle) {
    const row = this.db.prepare('SELECT owner FROM handles WHERE handle = ?').get(String(handle));
    return row ? row.owner : null;
  }
}

module.exports = { SmartDb };
