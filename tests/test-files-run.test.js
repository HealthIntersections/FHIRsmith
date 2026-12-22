/**
 * Every test is in a file jest runs. jest runs only the files under tests/ named *.test.js or
 * *.spec.js (testMatch in jest.config.js); a file named otherwise, or outside tests/, is never
 * run, and nothing says so. Three files of tests (tests/library/*.tests.js, 104 tests) went
 * unrun for three months that way. So: a file that calls describe() or test() must be one jest
 * runs, unless it is a helper that a test file calls to define its tests (HELPERS).
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');

// files whose describe()/test() calls are made by the test files that use them
const HELPERS = [
  'tests/helpers/code-regex-filter.js',
  'tests/packages/npm-registry-checks.js',
  'tests/utils/openapi-helpers.js'
];

const RUN = /\.(test|spec)\.js$/; // as testMatch
const SOURCE = /\.(js|cjs|mjs|ts)$/;
const DEFINES_TESTS = /^\s*(describe|test|it)(\.(each|only|skip|concurrent)\b[^(]*)?\(/m;

// the repository's files: those git has, and new ones it doesn't ignore (so a test file not yet
// committed is looked at too) - not dependencies, data, or what tools write
function repositoryFiles() {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return out.split('\0').filter(f => f && SOURCE.test(f) && fs.existsSync(path.join(ROOT, f)));
}

describe('test files', () => {
  const files = repositoryFiles();

  test('a file of tests under tests/ is one jest runs (*.test.js or *.spec.js)', () => {
    const unrun = files
      .filter(f => f.startsWith('tests/') && !RUN.test(f) && !HELPERS.includes(f))
      .filter(f => DEFINES_TESTS.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
    expect(unrun).toEqual([]);
  });

  test('there is no test file outside tests/, where jest doesn\'t look', () => {
    expect(files.filter(f => !f.startsWith('tests/') && /\.(test|spec|tests)\.(js|cjs|mjs|ts)$/.test(f))).toEqual([]);
  });

  test('the helpers listed are still there, and still define tests', () => {
    for (const f of HELPERS) {
      expect(DEFINES_TESTS.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))).toBe(true);
    }
  });
});
