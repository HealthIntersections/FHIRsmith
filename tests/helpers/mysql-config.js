//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The MySQL database a test suite runs against, from an environment variable holding
 * host:port/database:user (the password is in <that variable>_PASSWORD), as a FHIRsmith
 * `database` setting. null when the variable isn't set (the suite skips its MySQL tests).
 *
 * The tests connect over TCP without TLS, where mysql2 won't ask the server for its RSA key
 * unless told to (library/sql/mysql-connection.js), so a caching_sha2_password login fails
 * whenever MySQL's fast path misses (after it restarts). On the machine itself nothing can tamper
 * with the connection, so there the key is fetched; a database on another machine has to be one
 * whose logins don't need it.
 *
 * @module tests/helpers/mysql-config
 */

const LOOPBACK = ['localhost', '127.0.0.1', '::1'];

/**
 * @param {string} name - the environment variable (FHIRSMITH_TEST_MYSQL)
 * @returns {{host: string, port: number, database: string, user: string, passwordEnv: string,
 *   allowPublicKeyRetrieval?: boolean}|null}
 */
function testMysqlConfig(name) {
  const v = process.env[name];
  if (!v) {
    return null;
  }
  const m = /^([^:/]+)(?::(\d+))?\/([^:]+):(.+)$/.exec(v);
  if (!m) {
    throw new Error(`${name} is host:port/database:user`);
  }
  const cfg = { host: m[1], port: m[2] ? Number(m[2]) : 3306, database: m[3], user: m[4], passwordEnv: `${name}_PASSWORD` };
  if (LOOPBACK.includes(cfg.host)) {
    cfg.allowPublicKeyRetrieval = true;
  }
  return cfg;
}

module.exports = { testMysqlConfig };
