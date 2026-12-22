//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Finds files in fhir-test-cases (https://github.com/FHIR/fhir-test-cases), the shared test
 * cases org.hl7.fhir.core (and the old Pascal server) run. All of them come from one place, the
 * first of:
 *
 *   1. $FHIR_TEST_CASES (a fhir-test-cases clone)
 *   2. fhirTestCasesPath in ~/.fhir/fhir-settings.json (a clone: the setting core's tests use)
 *   3. the archive of the fhir-test-cases branch with the same name as the branch being tested
 *      (in a GitHub build, the pull request's branch), if there is one
 *   4. the archive of fhir-test-cases master
 *
 * An archive is downloaded from GitHub and unpacked into test-cache/fhir-test-cases/archive-{branch},
 * and used from there after that. It is checked against GitHub (by its ETag: one request, with
 * no content when nothing changed) the first time it's wanted in a jest run (once for the run, not
 * for each test file: tests/global-setup.js names the run), and fetched again when the branch has
 * changed. When GitHub can't be reached, what was downloaded before is used.
 *
 * A file that isn't in that place isn't looked for anywhere else.
 * Everything is synchronous, so the cases can be listed when jest collects the tests.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const ARCHIVE = 'https://github.com/FHIR/fhir-test-cases/archive/refs/heads/';
const CACHE = path.join(ROOT, 'test-cache', 'fhir-test-cases');
const SETTINGS = path.join(os.homedir(), '.fhir', 'fhir-settings.json');
// in an unpacked archive: written when it is all there (with its ETag), so its presence says it is complete
const MARKER = '.fhirsmith-complete.json';
// in an unpacked archive: the jest run (FHIRSMITH_TEST_RUN) that last checked it against GitHub
const CHECKED = '.fhirsmith-checked';

/** a clone named by where (an environment variable, a setting): it has to be there */
function clone(folder, where) {
  if (!fs.existsSync(folder)) {
    throw new Error(`The fhir-test-cases folder ${folder} (${where}) doesn't exist`);
  }
  return folder;
}

function settingsPath() {
  if (!fs.existsSync(SETTINGS)) {
    return null;
  }
  let settings;
  try {
    settings = JSON.parse(fs.readFileSync(SETTINGS, 'utf8'));
  } catch (e) {
    throw new Error(`Unable to read ${SETTINGS}: ${e.message}`);
  }
  return settings.fhirTestCasesPath || null;
}

/** The branch being tested: in a GitHub build, the pull request's branch, or the branch built */
function currentBranch() {
  if (process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME) {
    return process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME;
  }
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch (e) {
    return null;
  }
}

function readMarker(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, MARKER), 'utf8'));
  } catch (e) {
    return null;
  }
}

/** whether this jest run has checked it already (outside jest there's no run: it is checked each time) */
function checkedThisRun(dir) {
  const run = process.env.FHIRSMITH_TEST_RUN;
  try {
    return !!run && fs.readFileSync(path.join(dir, CHECKED), 'utf8') === run;
  } catch (e) {
    return false;
  }
}

/**
 * The folder with the unpacked archive of a fhir-test-cases branch, up to date, or null if there
 * is no such branch.
 */
function archive(branch) {
  const dir = path.join(CACHE, 'archive-' + encodeURIComponent(branch));
  const marker = readMarker(dir);
  if (marker && checkedThisRun(dir)) {
    return dir;
  }
  const url = ARCHIVE + branch.split('/').map(encodeURIComponent).join('/') + '.tar.gz';
  let status;
  try {
    const args = [path.join(__dirname, 'fhir-test-cases-fetch.js'), url, dir, MARKER];
    if (marker && marker.etag) {
      args.push(marker.etag);
    }
    status = JSON.parse(execFileSync(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'], timeout: 900000 }).toString()).status;
  } catch (e) {
    if (readMarker(dir)) {
      // GitHub can't be reached, or refused: what was downloaded before will do
      return dir;
    }
    const detail = e.stderr && e.stderr.length ? e.stderr.toString() : e.message;
    throw new Error(`Unable to download fhir-test-cases (${url}): ${detail}. Set FHIR_TEST_CASES to a fhir-test-cases clone, ` +
      `or fhirTestCasesPath in ${SETTINGS}`);
  }
  if (status === 'missing') {
    // no such branch (any more): drop what was downloaded from it
    fs.rmSync(path.join(dir, MARKER), { force: true });
    fs.rmSync(dir, { recursive: true, force: true });
    return null;
  }
  fs.writeFileSync(path.join(dir, CHECKED), process.env.FHIRSMITH_TEST_RUN || '');
  return dir;
}

let root = null;

/** Where the fhir-test-cases files are (see above) */
function testCaseRoot() {
  if (!root) {
    const configured = process.env.FHIR_TEST_CASES ? null : settingsPath();
    if (process.env.FHIR_TEST_CASES) {
      root = clone(process.env.FHIR_TEST_CASES, 'FHIR_TEST_CASES');
    } else if (configured) {
      root = clone(configured, `fhirTestCasesPath in ${SETTINGS}`);
    } else {
      const branch = currentBranch();
      // FHIRsmith's main is fhir-test-cases' master; HEAD is a detached checkout
      const own = branch && !['main', 'master', 'HEAD'].includes(branch) ? archive(branch) : null;
      root = own || archive('master');
      if (!root) {
        throw new Error(`Unable to download fhir-test-cases: ${ARCHIVE}master.tar.gz not found`);
      }
    }
  }
  return root;
}

/**
 * The full path of a file in fhir-test-cases that might not exist (e.g. a test case that is either
 * JSON or XML), or null.
 * @param {string} name - its path in fhir-test-cases
 * @returns {string|null}
 */
function findTestCaseFile(name) {
  const f = path.join(testCaseRoot(), name);
  return fs.existsSync(f) ? f : null;
}

/**
 * The full path of a file in fhir-test-cases.
 * @param {string} name - its path in fhir-test-cases, e.g. 'r5/patch/fhir-patch-tests.xml'
 * @returns {string}
 */
function testCaseFile(name) {
  const f = findTestCaseFile(name);
  if (!f) {
    throw new Error(`${name} is not in fhir-test-cases (${testCaseRoot()})`);
  }
  return f;
}

/**
 * The full path of a folder in fhir-test-cases that lists its files in a manifest.
 * @param {string} folder - e.g. 'sql-on-fhir'
 * @param {string} [manifest] - the manifest's name in the folder
 * @returns {string}
 */
function testCaseFolder(folder, manifest = 'manifest.json') {
  return path.dirname(testCaseFile(path.posix.join(folder, manifest)));
}

/**
 * The files of a folder in fhir-test-cases that pick chooses, by the folder's manifest.
 * @param {string} folder - e.g. 'conversion/roundtrip40_N'
 * @param {function(Object): string[]} pick - given the manifest (parsed), the files wanted (paths in the folder)
 * @param {string} [manifest] - the manifest's name in the folder
 * @returns {{folder: string, manifest: Object, files: string[]}} the full path of the folder, the
 *   manifest, and the files picked
 */
function testCaseSelection(folder, pick, manifest = 'manifest.json') {
  const f = testCaseFolder(folder, manifest);
  const m = JSON.parse(fs.readFileSync(path.join(f, manifest), 'utf8'));
  return { folder: f, manifest: m, files: pick(m) };
}

/** The text of a file in fhir-test-cases */
function readTestCase(name) {
  return fs.readFileSync(testCaseFile(name), 'utf8');
}

module.exports = { testCaseRoot, testCaseFile, findTestCaseFile, testCaseFolder, testCaseSelection, readTestCase, CACHE };
