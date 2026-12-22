//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Brings a folder up to date with the archive of a fhir-test-cases branch. Run as a child process
 * by fhir-test-cases.js (fetch is asynchronous, and jest needs the test cases when it collects
 * the tests):
 *
 *   node fhir-test-cases-fetch.js {archive url} {folder} {marker file name} [{etag of what the folder has}]
 *
 * It prints one line of JSON: { status: 'unchanged' } (the etag still matches), { status: 'missing' }
 * (no such branch), or { status: 'updated' } (the folder now has the archive's content). The marker
 * file is written last, inside the folder, and removed first: a folder without it isn't complete.
 * Nothing is tried twice: a server that answers with an error isn't asked again.
 */

const fs = require('fs');
const path = require('path');
const tar = require('tar');

const [url, dir, markerName, etag] = process.argv.slice(2);

async function main() {
  const r = await fetch(url, { headers: etag ? { 'If-None-Match': etag } : {} });
  if (r.status === 304) {
    return 'unchanged';
  }
  if (r.status === 404) {
    return 'missing';
  }
  if (!r.ok) {
    throw new Error(`HTTP ${r.status} fetching ${url}`);
  }
  fs.rmSync(path.join(dir, markerName), { force: true });
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  // the archive has one folder at the top ({repository}-{branch}): its content goes in dir
  await tar.extract({ input: r.body, cwd: dir, strip: 1 });
  fs.writeFileSync(path.join(dir, markerName), JSON.stringify({ url, etag: r.headers.get('etag'), fetched: new Date().toISOString() }));
  return 'updated';
}

main().then(
  (status) => { process.stdout.write(JSON.stringify({ status })); },
  (e) => { process.stderr.write(e.message + (e.cause ? ` (${e.cause.message})` : '')); process.exit(1); }
);
