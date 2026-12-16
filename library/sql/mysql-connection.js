//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Where and how a mysql2 pool connects, from a FHIRsmith `database` setting: the rest module's
 * MySQL databases and the mappings module's database both use it (see mysql.md).
 *
 * MySQL 8's caching_sha2_password needs a secure channel or the server's RSA key whenever its
 * fast path misses (e.g. the first login after MySQL restarts), and mysql2 no longer fetches the
 * key over plain TCP unless told to. So one of these:
 * - socketPath: a Unix socket counts as a secure channel
 * - ssl: TLS (the server's certificate is checked against caFile, or the system's CAs)
 * - serverPublicKeyFile: the server's key, pinned
 * - allowPublicKeyRetrieval: fetch the key over the connection (only where it can't be tampered with)
 *
 * @module library/sql/mysql-connection
 */

const fs = require('fs');

/**
 * @param {Object} cfg - socketPath | host, port; ssl (true, or { caFile, certFile, keyFile,
 *   verifyHostname }); serverPublicKeyFile; allowPublicKeyRetrieval
 * @param {function(string): string} [readFile] - reads a file named in cfg (for tests)
 * @returns {Object} mysql2 options: socketPath or host/port, ssl, serverPublicKey, allowPublicKeyRetrieval
 */
function mysqlConnectionOptions(cfg, readFile = f => fs.readFileSync(f, 'utf8')) {
  const opts = {};
  if (cfg.socketPath) {
    if (cfg.ssl) {
      throw new Error('MySQL database settings: ssl is for TCP connections (host and port); a socketPath is already a secure channel');
    }
    opts.socketPath = cfg.socketPath;
  } else {
    opts.host = cfg.host || 'localhost';
    opts.port = cfg.port || 3306;
  }
  if (cfg.ssl) {
    opts.ssl = sslOptions(cfg.ssl, readFile);
  }
  if (cfg.serverPublicKeyFile) {
    opts.serverPublicKey = readFile(cfg.serverPublicKeyFile);
  }
  if (cfg.allowPublicKeyRetrieval) {
    opts.allowPublicKeyRetrieval = true;
  }
  return opts;
}

/**
 * The server's certificate is always checked: there's no setting that turns that off, only the
 * check that it was issued for the host (verifyHostname: false), for MySQL's auto-generated
 * certificates, which name no host. Those are checked against their own CA (ca.pem) instead.
 */
function sslOptions(ssl, readFile) {
  const s = ssl === true ? {} : ssl;
  if (typeof s !== 'object') {
    throw new Error('MySQL database settings: ssl is true, or { "caFile", "certFile", "keyFile", "verifyHostname" }');
  }
  if (!!s.certFile !== !!s.keyFile) {
    throw new Error('MySQL database settings: ssl needs both certFile and keyFile, or neither');
  }
  const opts = {
    rejectUnauthorized: true,
    verifyIdentity: s.verifyHostname !== false
  };
  if (s.caFile) {
    opts.ca = readFile(s.caFile);
  }
  if (s.certFile) {
    opts.cert = readFile(s.certFile);
    opts.key = readFile(s.keyFile);
  }
  return opts;
}

module.exports = { mysqlConnectionOptions };
