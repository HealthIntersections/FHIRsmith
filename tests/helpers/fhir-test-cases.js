//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Finds files in fhir-test-cases (https://github.com/FHIR/fhir-test-cases), the shared test
 * cases org.hl7.fhir.core (and the old Pascal server) run. Looked for, in order:
 *
 *   1. $FHIR_TEST_CASES/{path} (FHIR_TEST_CASES is a fhir-test-cases clone)
 *   2. a test-cases clone beside FHIRsmith (../test-cases/{path})
 *   3. test-cache/fhir-test-cases/{path}, downloaded from GitHub (master) when not there yet
 *
 * A folder is found by its manifest (testCaseFolder, testCaseSelection), and downloaded whole,
 * or just the files a test picks from the manifest.
 *
 * A downloaded file isn't fetched again: delete test-cache/fhir-test-cases for the latest. A fetch
 * GitHub refuses for the moment (429, 5xx) is tried again, up to 5 times. For many files, a clone
 * is better (the CI build clones the folders it needs: .github/workflows/ci.yml).
 * Everything is synchronous, so the cases can be listed when jest collects the tests.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const RAW = 'https://raw.githubusercontent.com/FHIR/fhir-test-cases/master/';
const CACHE = path.join(ROOT, 'test-cache', 'fhir-test-cases');

function clones() {
  const list = [];
  if (process.env.FHIR_TEST_CASES) {
    list.push(process.env.FHIR_TEST_CASES);
  }
  list.push(path.resolve(ROOT, '..', 'test-cases'));
  return list;
}

// how many files a download fetches at once
const PARALLEL = 8;

/** Downloads files (paths in fhir-test-cases) into the cache */
function download(files) {
  // fetch is asynchronous, and jest needs the cases now: do it in a child process. The names go in
  // on stdin (there can be hundreds), and a few are fetched at once. Each file is written to a
  // temporary name and renamed, so a test running alongside never sees half of one, and a
  // download that stops part way leaves only whole files (the rest are fetched next time)
  const script = `
    const fs = require('fs'), path = require('path');
    const [raw, cache, parallel] = process.argv.slice(1);
    const files = JSON.parse(fs.readFileSync(0, 'utf8'));
    // GitHub refuses now and then (429, 5xx), or the connection drops: wait a little, and try again
    async function fetchRetrying(url, name) {
      for (let attempt = 1; ; attempt++) {
        let r = null;
        try {
          r = await fetch(url);
        } catch (e) {
          if (attempt >= 5) throw new Error(e.message + ' fetching ' + name);
        }
        if (r && (r.ok || (r.status !== 429 && r.status < 500))) return r;
        if (r && attempt >= 5) return r;
        await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** (attempt - 1)));
      }
    }
    async function fetchOne(name) {
      const r = await fetchRetrying(raw + name, name);
      if (!r.ok) throw new Error('HTTP ' + r.status + ' fetching ' + name);
      const dest = path.join(cache, name);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const tmp = dest + '.' + process.pid + '.tmp';
      fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer()));
      fs.renameSync(tmp, dest);
    }
    (async () => {
      const queue = [...files];
      await Promise.all(Array.from({ length: Math.min(Number(parallel), queue.length) }, async () => {
        while (queue.length) {
          await fetchOne(queue.shift());
        }
      }));
    })().catch(e => { process.stderr.write(e.message); process.exit(1); });`;
  try {
    execFileSync(process.execPath, ['-e', script, RAW, CACHE, String(PARALLEL)],
      { input: JSON.stringify(files), stdio: ['pipe', 'ignore', 'pipe'], timeout: 120000 + 100 * files.length });
  } catch (e) {
    const detail = e.stderr && e.stderr.length ? e.stderr.toString() : e.message;
    const what = files.length > 3 ? `${files.length} files (${files.slice(0, 3).join(', ')}...)` : files.join(', ');
    throw new Error(`Unable to find ${what} in fhir-test-cases. Set FHIR_TEST_CASES to a fhir-test-cases clone, ` +
      `put one beside FHIRsmith (../test-cases), or allow the download from GitHub (${detail})`);
  }
}

/**
 * The full path of a file in fhir-test-cases, downloading it if need be.
 * @param {string} name - its path in fhir-test-cases, e.g. 'r5/patch/fhir-patch-tests.xml'
 * @returns {string}
 */
function testCaseFile(name) {
  for (const c of clones()) {
    const f = path.join(c, name);
    if (fs.existsSync(f)) {
      return f;
    }
  }
  const f = path.join(CACHE, name);
  if (!fs.existsSync(f)) {
    download([name]);
  }
  return f;
}

/**
 * The full path of a folder in fhir-test-cases that lists its files in a manifest (a JSON list
 * of names), downloading the manifest and its files if need be.
 * @param {string} folder - e.g. 'sql-on-fhir'
 * @param {string} [manifest] - the manifest's name in the folder
 * @returns {string}
 */
function testCaseFolder(folder, manifest = 'manifest.json') {
  for (const c of clones()) {
    const f = path.join(c, folder);
    if (fs.existsSync(path.join(f, manifest))) {
      return f;
    }
  }
  const f = path.join(CACHE, folder);
  if (!fs.existsSync(path.join(f, manifest))) {
    // the files first, and the manifest last: the manifest being there says they all are
    download([path.posix.join(folder, manifest)]);
    const names = JSON.parse(fs.readFileSync(path.join(f, manifest), 'utf8'));
    const m = path.join(f, manifest);
    fs.renameSync(m, m + '.pending');
    try {
      download(names.map(n => path.posix.join(folder, n)));
    } catch (e) {
      fs.rmSync(m + '.pending', { force: true });
      throw e;
    }
    fs.renameSync(m + '.pending', m);
  }
  return f;
}

/**
 * For a folder in fhir-test-cases too big to download whole: the files of it that pick chooses,
 * by the folder's manifest. In a clone, they're the clone's; otherwise the manifest, and those
 * of the files that aren't in the cache yet, are downloaded. (As with testCaseFolder, a
 * downloaded manifest isn't fetched again: delete it from test-cache/fhir-test-cases for the
 * latest.)
 * @param {string} folder - e.g. 'conversion/roundtrip40_N'
 * @param {function(Object): string[]} pick - given the manifest (parsed), the files wanted (paths in the folder)
 * @param {string} [manifest] - the manifest's name in the folder
 * @returns {{folder: string, manifest: Object, files: string[]}} the full path of the folder, the
 *   manifest, and the files picked
 */
function testCaseSelection(folder, pick, manifest = 'manifest.json') {
  for (const c of clones()) {
    const f = path.join(c, folder);
    if (fs.existsSync(path.join(f, manifest))) {
      const m = JSON.parse(fs.readFileSync(path.join(f, manifest), 'utf8'));
      return { folder: f, manifest: m, files: pick(m) };
    }
  }
  const f = path.join(CACHE, folder);
  if (!fs.existsSync(path.join(f, manifest))) {
    download([path.posix.join(folder, manifest)]);
  }
  const m = JSON.parse(fs.readFileSync(path.join(f, manifest), 'utf8'));
  const files = pick(m);
  const missing = files.filter(n => !fs.existsSync(path.join(f, n)));
  if (missing.length > 0) {
    download(missing.map(n => path.posix.join(folder, n)));
  }
  return { folder: f, manifest: m, files };
}

/** The text of a file in fhir-test-cases */
function readTestCase(name) {
  return fs.readFileSync(testCaseFile(name), 'utf8');
}

module.exports = { testCaseFile, testCaseFolder, testCaseSelection, readTestCase, CACHE };
