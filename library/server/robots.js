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
 * $validate-code, etc.) and parameterized resource searches. It ends with a Sitemap line for each
 * sitemap the enabled modules serve (the terminology browser's and the XIG's).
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
  // the terminology browser (tx/view): its searches and the later pages of its lists. Its
  // sitemap (<endpoint>/browse/sitemap.xml) names the pages that are for crawlers
  'Disallow: /*/browse*?q=',
  'Disallow: /*/browse*&q=',
  'Disallow: /*/browse*?offset=',
  'Disallow: /*/browse*&offset=',
  'Disallow: /*/browse/search/results',
  'Disallow: /*/browse/cs/*/search',
  'Disallow: /*/browse/cs/*/code',
  ''
].join('\n');

/**
 * The sitemaps this server's configuration says it serves: the terminology browser's
 * (modules.tx.view, at <endpoint>/browse/sitemap.xml: tx/view/browser.js) and the XIG's
 * (/xig/sitemap.xml). Each with the public address its module is told its URLs start with, if any.
 *
 * @param {Object} config - the server's configuration
 * @returns {Array<{path: string, baseUrl: string}>}
 */
function configuredSitemaps(config) {
  const modules = (config && config.modules) || {};
  const sitemaps = [];
  const text = (v) => (typeof v === 'string' ? v : '');
  const tx = modules.tx;
  if (tx && tx.enabled && tx.view && tx.view.enabled) {
    // (the endpoint as tx/tx.js startView finds it: the one named, else the first R5 one)
    const r5 = (Array.isArray(tx.endpoints) ? tx.endpoints : []).find(e => e && String(e.fhirVersion || '').startsWith('5'));
    const endpoint = withoutTrailingSlashes(text(tx.view.endpoint) || text(r5 && r5.path));
    if (endpoint) {
      sitemaps.push({ path: `${endpoint}/browse/sitemap.xml`, baseUrl: text(tx.view.baseUrl) });
    }
  }
  if (modules.xig && modules.xig.enabled) {
    sitemaps.push({ path: '/xig/sitemap.xml', baseUrl: text(modules.xig.baseUrl) });
  }
  return sitemaps;
}

function withoutTrailingSlashes(s) {
  let end = s.length;
  while (end > 0 && s[end - 1] === '/') {
    end--;
  }
  return s.substring(0, end);
}

/** Can this go on a line of robots.txt: an address with no spaces or control characters in it */
function plain(s) {
  for (const c of s) {
    if (c <= ' ' || c === '\x7f') {
      return false;
    }
  }
  return s.length > 0 && s.length <= 300;
}

/**
 * Express route handler that serves the default robots.txt.
 *
 * @param {number} [maxAgeSeconds=3600] - Cache-Control max-age in seconds
 * @param {Array<{path: string, baseUrl?: string}>} [sitemaps] - a Sitemap line for each
 *   (configuredSitemaps). A sitemap's address is absolute: its baseUrl, or without one the address
 *   the request came to
 * @returns {import('express').RequestHandler}
 */
function defaultRobotsTxt(maxAgeSeconds = DEFAULT_MAX_AGE_SECONDS, sitemaps = []) {
  const maxAge = typeof maxAgeSeconds === 'number' && Number.isFinite(maxAgeSeconds) && maxAgeSeconds >= 0
    ? Math.floor(maxAgeSeconds) : DEFAULT_MAX_AGE_SECONDS;
  return (req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', `public, max-age=${maxAge}`);
    let text = DEFAULT_ROBOTS_TXT;
    for (const s of sitemaps) {
      const url = withoutTrailingSlashes(s.baseUrl || `${req.protocol}://${req.get('host') || ''}`) + s.path;
      if (plain(url)) {
        text += `Sitemap: ${url}\n`;
      }
    }
    res.send(text);
  };
}

module.exports = { DEFAULT_ROBOTS_TXT, defaultRobotsTxt, configuredSitemaps };
