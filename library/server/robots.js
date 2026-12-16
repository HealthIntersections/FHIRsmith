//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Default /robots.txt handler.
 *
 * Mounted after staticFiles so an operator who places a robots.txt in server.webBase
 * overrides this automatically. Leaves landing pages (/, /r4, /r5, docs, OpenAPI),
 * resource pages (CodeSystem/:id, ValueSet/:id, ConceptMap/:id), and static assets
 * crawlable while disallowing combinatorial terminology operations ($lookup, $expand,
 * $validate-code, etc.) and parameterized resource searches.
 *
 * @module library/server/robots
 */

const { DEFAULT_MAX_AGE_SECONDS } = require('./static-files');

const DEFAULT_ROBOTS_TXT = [
  'User-agent: *',
  'Disallow: /*/$lookup',
  'Disallow: /*/$expand',
  'Disallow: /*/$validate-code',
  'Disallow: /*/$subsumes',
  'Disallow: /*/$closure',
  'Disallow: /*/$translate',
  'Disallow: /*/$batch-validate-code',
  'Disallow: /*/$compare',
  'Disallow: /*/CodeSystem?',
  'Disallow: /*/ValueSet?',
  'Disallow: /*/ConceptMap?',
  ''
].join('\n');

/**
 * Express route handler that serves the default robots.txt.
 *
 * @param {number} [maxAgeSeconds=3600] - Cache-Control max-age in seconds
 * @returns {import('express').RequestHandler}
 */
function defaultRobotsTxt(maxAgeSeconds = DEFAULT_MAX_AGE_SECONDS) {
  const maxAge = typeof maxAgeSeconds === 'number' && Number.isFinite(maxAgeSeconds) && maxAgeSeconds >= 0
    ? Math.floor(maxAgeSeconds) : DEFAULT_MAX_AGE_SECONDS;
  return (req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', `public, max-age=${maxAge}`);
    res.send(DEFAULT_ROBOTS_TXT);
  };
}

module.exports = { DEFAULT_ROBOTS_TXT, defaultRobotsTxt };
