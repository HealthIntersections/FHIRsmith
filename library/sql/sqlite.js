//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3-Clause
//

'use strict';

/**
 * node:sqlite, without the "SQLite is an experimental feature" warning Node prints the first time
 * it's loaded (node:sqlite is still flagged experimental in Node 24). Require this rather than
 * node:sqlite directly.
 *
 * Only that one warning is dropped: every other warning, experimental or not, still prints. This
 * is done in code rather than with --no-warnings / --disable-warning because the server is also
 * run from a global npm install (the fhirsmith bin), where npm script flags don't apply.
 */

const original = process.emitWarning;
process.emitWarning = function (warning, ...args) {
  const type = typeof args[0] === 'string' ? args[0] : args[0]?.type;
  const message = typeof warning === 'string' ? warning : warning?.message;
  if (type === 'ExperimentalWarning' && typeof message === 'string' && message.startsWith('SQLite is an experimental feature')) {
    return;
  }
  return original.call(this, warning, ...args);
};

try {
  module.exports = require('node:sqlite');
} finally {
  process.emitWarning = original;
}
