//
// The pages nginx shows while the server isn't answering (server.unavailablePages; nginx.md,
// "While FHIRsmith is starting")
//
// The server writes them into a folder nginx serves its 502 from: unavailable.html for people,
// unavailable.json (an OperationOutcome) for software. What they say depends on why the server
// isn't answering, which only the server knows:
//   - down: written once it is listening. Seen only if it stops without meaning to
//   - restarting: written as it shuts down
//   - upgrading: written by `node server.js --unavailable=upgrading`, which an upgrade script
//     runs once it has stopped the server, before it installs the new version. It stays until
//     the new version is listening, however long that takes, or if it doesn't start
//

const fs = require('fs');
const path = require('path');

const STATES = ['down', 'restarting', 'upgrading'];
const UNAVAILABLE = '--unavailable';

const TEXT = {
  down: {
    title: name => `${name} isn't working at the moment`,
    detail: 'It isn\'t answering. If this lasts more than a few minutes, please let the administrator know.'
  },
  restarting: {
    title: name => `${name} is restarting`,
    detail: 'It will be back in a minute or two.'
  },
  upgrading: {
    title: name => `${name} is being upgraded`,
    detail: 'It will be back soon.'
  }
};

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
}

/**
 * What the pages say
 * @param {string} state - down, restarting or upgrading
 * @param {Object} about
 * @param {string} [about.hostName] - what the server is called (config hostName)
 * @param {string} [about.administratorEmail]
 * @param {string} [about.version] - the FHIRsmith version that wrote them
 * @param {Date} [about.now]
 * @returns {{html: string, json: string}}
 */
function renderPages(state, { hostName, administratorEmail, version, now = new Date() } = {}) {
  const text = TEXT[state];
  if (!text) {
    throw new Error(`Unknown state '${state}': one of ${STATES.join(', ')}`);
  }
  const name = hostName || 'This server';
  const title = text.title(name);
  const when = now.toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
  const contact = administratorEmail ? ` The administrator is ${administratorEmail}.` : '';
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<style>
body { font: 16px/1.5 system-ui, sans-serif; color: #1a1a1a; background: #fff; margin: 0; }
main { max-width: 640px; margin: 15vh auto 0; padding: 0 20px; }
h1 { font-size: 24px; margin: 0 0 12px; }
p { margin: 0 0 12px; }
.small { color: #555; font-size: 14px; }
a { color: #0b57d0; }
@media (prefers-color-scheme: dark) { body { color: #eee; background: #161616; } .small { color: #aaa; } a { color: #8ab4f8; } }
</style>
</head>
<body>
<main>
<h1>${escapeHtml(title)}</h1>
<p>${escapeHtml(text.detail)}</p>
${administratorEmail ? `<p>The administrator is <a href="mailto:${escapeHtml(administratorEmail)}">${escapeHtml(administratorEmail)}</a>.</p>\n` : ''}<p class="small">This page reloads by itself. Since ${escapeHtml(when)}${version ? ` (FHIRsmith ${escapeHtml(version)})` : ''}.</p>
</main>
<script>setTimeout(function () { location.reload(); }, 30000);</script>
</body>
</html>
`;
  const json = JSON.stringify({
    resourceType: 'OperationOutcome',
    issue: [{
      severity: 'error',
      code: 'transient',
      details: { text: `${title}. ${text.detail}${contact}` },
      diagnostics: `Since ${when}`
    }]
  }) + '\n';
  return { html, json };
}

// written beside the file and renamed over it: nginx never serves half a page
function writeAtomic(file, content) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, content);
  fs.renameSync(tmp, file);
}

/**
 * Write the pages for a state into the folder (made if it isn't there)
 * @param {string} dir - server.unavailablePages
 * @param {string} state
 * @param {Object} about - as renderPages
 */
function writePages(dir, state, about) {
  const { html, json } = renderPages(state, about);
  fs.mkdirSync(dir, { recursive: true });
  writeAtomic(path.join(dir, 'unavailable.html'), html);
  writeAtomic(path.join(dir, 'unavailable.json'), json);
}

/** What the configuration says about the server, for the pages */
function aboutServer(config, version) {
  return { hostName: config.hostName, administratorEmail: config.server?.administratorEmail, version };
}

/**
 * For the server: write the pages for a state, if server.unavailablePages is set. Never fails:
 * a page it can't write is logged
 * @returns {boolean} whether they were written
 */
function updatePages(config, state, version, log) {
  const dir = config.server?.unavailablePages;
  if (!dir) {
    return false;
  }
  try {
    writePages(dir, state, aboutServer(config, version));
    return true;
  } catch (e) {
    log.warn(`Unable to write the '${state}' pages to ${dir} (server.unavailablePages): ${e.message}`);
    return false;
  }
}

function wantsUnavailable(args) {
  return args.some(a => a === UNAVAILABLE || a.startsWith(UNAVAILABLE + '='));
}

/**
 * node server.js --unavailable={state}: write the pages for the state, and exit. For an upgrade
 * script, once it has stopped the server: --unavailable=upgrading
 * @param {string[]} args the command line
 * @param {Object} config the whole config.json
 * @param {string} version
 * @returns {number} the exit code
 */
function runUnavailable(args, config, version) {
  const i = args.findIndex(a => a === UNAVAILABLE || a.startsWith(UNAVAILABLE + '='));
  const state = args[i].includes('=') ? args[i].substring(UNAVAILABLE.length + 1) : args[i + 1];
  if (!STATES.includes(state)) {
    console.error(`Usage: node server.js ${UNAVAILABLE}={${STATES.join('|')}}`);
    return 2;
  }
  const dir = config.server?.unavailablePages;
  if (!dir) {
    console.error('server.unavailablePages is not set in config.json: there is nowhere to write the pages');
    return 1;
  }
  try {
    writePages(dir, state, aboutServer(config, version));
  } catch (e) {
    console.error(`Unable to write the pages to ${dir}: ${e.message}`);
    return 1;
  }
  console.log(`Wrote the '${state}' pages to ${dir}`);
  return 0;
}

module.exports = { STATES, UNAVAILABLE, renderPages, writePages, updatePages, wantsUnavailable, runUnavailable };
