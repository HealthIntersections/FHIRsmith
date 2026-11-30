// Checks a module makes of a request before its body is read: server.js installs the middleware
// before the body parsers, which run for every module, so a module that wants to refuse a body
// by its headers (its size, say) does it here, before the server reads and parses it. Modules
// add their checks when they start (after the middleware is installed, which is why it is a list)

const checks = [];

/**
 * Add a check: (req, res) => true if it has answered the request (refused it), false to go on
 * @param {function(import('express').Request, import('express').Response): boolean} check
 */
function addPreBodyCheck(check) {
  checks.push(check);
}

/** The middleware that runs the checks (server.js, before the body parsers) */
function preBodyMiddleware() {
  return (req, res, next) => {
    try {
      for (const check of checks) {
        if (check(req, res)) {
          return;
        }
      }
    } catch (e) {
      return next(e);
    }
    next();
  };
}

/** For tests: no checks */
function clearPreBodyChecks() {
  checks.length = 0;
}

module.exports = { addPreBodyCheck, preBodyMiddleware, clearPreBodyChecks };
