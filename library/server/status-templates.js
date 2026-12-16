// library/server/status-templates.js
// The templates of the status section at the top of / and /dashboard (tx/html), read and parsed
// once, when the server starts. They were read from disk for every request, so a page asked for
// while `npm install -g` was replacing the package folder failed with ENOENT (the server in
// memory is the old one until it restarts; the folder is briefly empty). Read at startup, a
// request never goes to the disk for them, and a server whose install has lost one doesn't start.

const path = require('path');
const { Liquid } = require('liquidjs');

const ROOT = path.join(__dirname, '..', '..', 'tx', 'html');

// what server.js renders (statusContent)
const TEMPLATES = ['status-line', 'status-tasks', 'status-panel', 'external-metrics', 'cluster-home-metrics', 'cluster-dash-metrics'];
// what those render ({% render %}): liquidjs caches a partial apart from a template
const PARTIALS = ['cluster-metrics-script'];

/**
 * A Liquid engine with every status template already parsed and cached (no limit that would
 * evict one), so renderFile() of any of them doesn't touch the disk.
 * Throws if one is missing or doesn't parse.
 */
function loadStatusTemplates(root = ROOT) {
  const cache = new Map();
  const liquid = new Liquid({
    root,
    extname: '.liquid',
    cache: {
      read: (key) => cache.get(key),
      write: (key, value) => { cache.set(key, value); },
      remove: (key) => { cache.delete(key); }
    }
  });
  for (const name of TEMPLATES) {
    liquid.parseFileSync(name);
  }
  for (const name of PARTIALS) {
    liquid.parseFileSync(name, 'partials');
  }
  return liquid;
}

module.exports = { loadStatusTemplates, TEMPLATES, PARTIALS };
