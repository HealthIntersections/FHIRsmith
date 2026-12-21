/**
 * An exception thrown inside a sqlite3 callback
 *
 * node-sqlite3 runs callbacks from native code. Something thrown inside one
 * leaves the caller's promise unsettled, and N-API keeps the exception pending:
 * the process aborts (napi_throw FATAL, exit 134) when the statement is
 * finalized, at the latest on exit. The callbacks are wrapped (guarded() in
 * tx/library/sqlite-utilities.js) so a throw rejects the caller's promise
 * instead. Each case runs in a child process, as before the fix the abort
 * would take the jest worker down with it.
 */

const { spawnSync } = require('child_process');
const path = require('path');

const repo = path.resolve(__dirname, '../..');

// Runs `body` (an async function body) in a child node process, which also has
// an uncaughtException handler, as the server does. Prints what the awaited
// operation settled with.
function runChild(body) {
  const script = `
    const repo = ${JSON.stringify(repo)};
    const { SqliteDatabase } = require(repo + '/library/sql/node-sqlite');
    const { OperationContext } = require(repo + '/tx/operation-context');
    const { Languages } = require(repo + '/library/i18n/languages');
    process.on('uncaughtException', (e) => { console.log('uncaught: ' + e.message); });
    (async () => { ${body} })().then(
      (r) => console.log('resolved: ' + JSON.stringify(r)),
      (e) => console.log('rejected: ' + e.message));
  `;
  return spawnSync(process.execPath, ['-e', script], { encoding: 'utf8', timeout: 60000 });
}

describe('a throw inside a sqlite query handler', () => {
  test('a UNII lookup under way when the provider is closed does not abort', () => {
    const r = runChild(`
      const { UniiServices } = require(repo + '/tx/cs/cs-unii');
      const db = new SqliteDatabase(':memory:');
      db.exec(\`CREATE TABLE Unii (UniiKey INTEGER PRIMARY KEY, Code TEXT, Display TEXT);
        CREATE TABLE UniiDesc (UniiKey INTEGER, Display TEXT);
        INSERT INTO Unii VALUES (1, 'G9ZF61LE7G', 'TEST SUBSTANCE');\`);
      const provider = new UniiServices(new OperationContext(new Languages(null)), [], db, '1');
      const located = provider.locate('G9ZF61LE7G');
      provider.close(); // a client disconnect, while the lookup is in flight
      return (await located).context.display;
    `);
    expect(r.stderr).not.toMatch(/FATAL/);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/resolved|rejected/);
    expect(r.stdout).not.toMatch(/uncaught/);
  });

});

describe('guarded()', () => {
  test('a throw after resolve() is logged as a warning, not lost', () => {
    const Logger = require('../../library/server/logger');
    const warn = jest.fn();
    const child = jest.spyOn(Logger.getInstance(), 'child').mockReturnValue({ warn });
    const { guarded } = require('../../tx/library/sqlite-utilities');
    const reject = jest.fn();
    guarded(reject, () => { throw new Error('after resolve'); })();
    expect(reject).toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/sqlite callback threw: after resolve/));
    child.mockRestore();
  });
});
