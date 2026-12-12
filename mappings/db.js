//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The mappings module's MySQL database (through mysql2, with a connection pool). MySQL only:
 * the module's checks join across millions of closure rows, and its data is live, edited by
 * people, so it lives in a server with proper backups.
 *
 *   await db.read(async (q) => { ... })    a connection for reading
 *   await db.write(async (q) => { ... })   a transaction: committed if the function returns,
 *                                          rolled back if it throws, and run again on a
 *                                          deadlock or a lock wait timeout
 *   q.all(sql, params) / q.get(sql, params) / q.run(sql, params) -> { changes, lastId }
 *   q.insertMany(table, columns, rows)     multi-row INSERTs, in chunks
 *
 * Transactions run at READ COMMITTED, to avoid the gap locks REPEATABLE READ takes on index
 * ranges, which make concurrent writers deadlock.
 *
 * @module mappings/db
 */

const fs = require('fs');
const mysql = require('mysql2/promise');

const WRITE_RETRIES = 4;
const ER_LOCK_DEADLOCK = 1213;
const ER_LOCK_WAIT_TIMEOUT = 1205;
const ER_DUP_ENTRY = 1062;
// placeholders in one statement: MySQL allows 65,535
const MAX_PARAMS = 60000;

function wrapError(err, sql) {
  if (err && err.errno === ER_DUP_ENTRY) {
    err.unique = true;
  }
  if (err && (err.errno === ER_LOCK_DEADLOCK || err.errno === ER_LOCK_WAIT_TIMEOUT)) {
    err.busy = true;
  }
  if (err && sql && !err.sql) {
    err.sql = sql;
  }
  return err;
}

class Query {
  constructor(conn) {
    this.conn = conn;
  }

  async all(sql, params = []) {
    try {
      const [rows] = await this.conn.query(sql, params);
      return rows;
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  async get(sql, params = []) {
    const rows = await this.all(sql, params);
    return rows[0];
  }

  async run(sql, params = []) {
    try {
      const [res] = await this.conn.query(sql, params);
      return { changes: res.affectedRows, lastId: res.insertId };
    } catch (err) {
      throw wrapError(err, sql);
    }
  }

  /**
   * INSERT the rows, as few statements as the placeholder limit allows
   * @param {string} table
   * @param {string[]} columns
   * @param {Array<Array<*>>} rows
   * @param {string} [verb] - 'INSERT' or 'INSERT IGNORE'
   */
  async insertMany(table, columns, rows, verb = 'INSERT') {
    if (!rows.length) {
      return;
    }
    const per = Math.max(1, Math.floor(MAX_PARAMS / columns.length));
    const tuple = '(' + columns.map(() => '?').join(', ') + ')';
    for (let i = 0; i < rows.length; i += per) {
      const chunk = rows.slice(i, i + per);
      const sql = `${verb} INTO ${table} (${columns.join(', ')}) VALUES ` + chunk.map(() => tuple).join(', ');
      await this.run(sql, chunk.flat());
    }
  }
}

/**
 * The password: from the environment variable passwordEnv names, or the file passwordFile
 * names. Never from config.json itself.
 * @param {Object} cfg - the module's database configuration
 */
function databasePassword(cfg) {
  if (cfg.passwordEnv) {
    const v = process.env[cfg.passwordEnv];
    if (v === undefined) {
      throw new Error(`The database password environment variable ${cfg.passwordEnv} is not set`);
    }
    return v;
  }
  if (cfg.passwordFile) {
    return fs.readFileSync(cfg.passwordFile, 'utf8').replace(/\r?\n$/, '');
  }
  if (cfg.password !== undefined) {
    throw new Error('Database passwords don\'t go in config.json: use passwordEnv or passwordFile');
  }
  return undefined;
}

class MappingsDatabase {
  /**
   * @param {Object} cfg - host, port | socketPath, database, user, passwordEnv | passwordFile,
   *   serverPublicKeyFile, allowPublicKeyRetrieval, connections
   */
  constructor(cfg) {
    this.cfg = cfg || {};
    this.pool = null;
  }

  async open() {
    if (this.cfg.type !== undefined && this.cfg.type !== 'mysql') {
      throw new Error(`modules.mappings.database.type is '${this.cfg.type}': the mappings module uses MySQL only`);
    }
    if (!this.cfg.database || !this.cfg.user) {
      throw new Error('modules.mappings.database needs at least database and user');
    }
    // how the client gets past caching_sha2_password's full authentication: a Unix socket
    // counts as a secure channel, or pin the server's key, or explicitly accept fetching it
    const conn = {};
    if (this.cfg.socketPath) {
      conn.socketPath = this.cfg.socketPath;
    } else {
      conn.host = this.cfg.host || 'localhost';
      conn.port = this.cfg.port || 3306;
    }
    if (this.cfg.serverPublicKeyFile) {
      conn.serverPublicKey = fs.readFileSync(this.cfg.serverPublicKeyFile, 'utf8');
    }
    if (this.cfg.allowPublicKeyRetrieval) {
      conn.allowPublicKeyRetrieval = true;
    }
    this.pool = mysql.createPool({
      ...conn,
      user: this.cfg.user,
      password: databasePassword(this.cfg),
      database: this.cfg.database,
      connectionLimit: this.cfg.connections || 10,
      charset: 'utf8mb4',
      supportBigNumbers: true,
      bigNumberStrings: false,
      multipleStatements: false,
      timezone: 'Z'
    });
    // fail now, not on the first request, if the server can't be reached
    const c = await this.pool.getConnection();
    c.release();
  }

  async read(fn) {
    const conn = await this.pool.getConnection();
    try {
      return await fn(new Query(conn));
    } finally {
      conn.release();
    }
  }

  async write(fn) {
    let attempt = 0;
    for (;;) {
      attempt++;
      const conn = await this.pool.getConnection();
      try {
        await conn.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
        await conn.beginTransaction();
        const result = await fn(new Query(conn));
        await conn.commit();
        return result;
      } catch (err) {
        try {
          await conn.rollback();
        } catch (ignore) {
          // the connection may be gone
        }
        const e = wrapError(err);
        if (e.busy && attempt < WRITE_RETRIES) {
          await new Promise(resolve => setTimeout(resolve, attempt * 50 + Math.floor(Math.random() * 50)));
          continue;
        }
        throw e;
      } finally {
        conn.release();
      }
    }
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }
}

module.exports = { MappingsDatabase, Query, databasePassword };
