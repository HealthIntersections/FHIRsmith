//
// The server's static files (static/, and server.webBase's folder, which comes first)
//

const fs = require('fs');
const express = require('express');
const { resolveWithin } = require('../security/path-safety');

// How long a browser may use a static file without asking again (server.staticMaxAge)
const DEFAULT_MAX_AGE_SECONDS = 3600;

/**
 * Express's max-age=0 had browsers ask for every CSS, script and image again on every page: on
 * tx.fhir.org (2026-12), static files were 15% of the requests and half the bytes sent, and,
 * served by node, each waited behind any event-loop block in its process. A browser keeps them
 * maxAgeSeconds now (the files' URLs carry no version, so a changed file takes up to that long to
 * reach a browser that has the old one). Behind nginx, nginx can serve them itself (nginx.md).
 *
 * @param {string} staticDir - the server's own static files
 * @param {string|null} overrideDir - server.webBase: a file here is served in place of the server's
 * @param {number} maxAgeSeconds - 0: browsers ask each time (whether the file has changed)
 * @returns {express.Router}
 */
function staticFiles(staticDir, overrideDir, maxAgeSeconds = DEFAULT_MAX_AGE_SECONDS) {
  const maxAge = maxAgeSeconds * 1000;
  const router = express.Router();
  if (overrideDir) {
    // Anything under overrideDir may be served; nothing outside it may - see
    // library/security/path-safety.js for why path.join is not enough on its own.
    router.use((req, res, next) => {
      const filePath = resolveWithin(overrideDir, req.path);
      if (filePath === null) {
        return next();
      }
      // stat rather than access: a directory passes an existence check and then makes
      // sendFile fail with EISDIR, where falling through to express.static serves its
      // index.html instead.
      fs.stat(filePath, (err, stat) => {
        if (!err && stat.isFile()) {
          res.sendFile(filePath, { maxAge });
        } else {
          next();
        }
      });
    });
  }
  router.use(express.static(staticDir, { maxAge }));
  return router;
}

/**
 * server.staticMaxAge, in seconds: left out, or not a number of 0 or more, is the default
 * @param {Object} serverConfig
 * @returns {number}
 */
function staticMaxAge(serverConfig) {
  const v = serverConfig?.staticMaxAge;
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : DEFAULT_MAX_AGE_SECONDS;
}

module.exports = { staticFiles, staticMaxAge, DEFAULT_MAX_AGE_SECONDS };
