// The requests told to log in were counted in the auth database, a row for every address every
// day (315,000 a day on npm.fhir.org): nothing used the counts, so they aren't kept, and the
// table that held them is dropped

const os = require('os');
const path = require('path');
const fs = require('fs');
const Database = require('../../../library/sql/better-sqlite3');
const { AuthStore } = require('../../../library/security/auth/store');

test('the table of requests told to log in is dropped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-refusals-'));
  try {
    const db = new Database(path.join(dir, 'auth.db'));
    db.exec('CREATE TABLE refusals (day TEXT NOT NULL, kind TEXT NOT NULL, address TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, kind, address))');
    db.prepare('INSERT INTO refusals VALUES (?, ?, ?, ?)').run('2026-11-30', 'xml', 'abc', 1);
    db.close();
    const store = new AuthStore(path.join(dir, 'auth.db'));
    try {
      expect(store.db.prepare("SELECT name FROM sqlite_master WHERE name = 'refusals'").get()).toBeUndefined();
      expect(store.noteRefusal).toBeUndefined();
    } finally {
      store.close();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
