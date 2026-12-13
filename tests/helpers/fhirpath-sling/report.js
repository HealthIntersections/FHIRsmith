//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Runs the FHIRPath test sling (./sling.js) from the command line, and reports:
 *
 *   node tests/helpers/fhirpath-sling/report.js [--failures]
 *
 *  - the counts, the failures by stage, and the results by the suite's testing groups
 *  - --failures: each failure, and why
 *  - the full results go to test-cache/fhirpath-sling.json
 */

const fs = require('fs');
const path = require('path');
const folders = require('../../../library/server/folder-setup');
const { FhirPathSling, loadContext, summarise } = require('./sling');

const ROOT = path.resolve(__dirname, '../../..');

async function main() {
  const args = process.argv.slice(2);
  const context = await loadContext(folders.subDir('terminology-cache'));
  const sling = new FhirPathSling(context);
  const results = await sling.run();
  const s = summarise(results);

  /* eslint-disable no-console -- a command line report */
  console.log(`FHIRPath suite (R6): ${s.pass} pass, ${s.fail} fail, ${s.skip} skipped, of ${s.total}`);
  console.log('Failures by stage: ' + Object.entries(s.byStage).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('\nBy testing group (pass / fail / skip):');
  const groups = Object.entries(s.byTesting).sort((a, b) => b[1].fail - a[1].fail || a[0].localeCompare(b[0]));
  for (const [g, c] of groups) {
    console.log(`  ${g.padEnd(40)} ${String(c.pass).padStart(4)} ${String(c.fail).padStart(4)} ${String(c.skip).padStart(4)}`);
  }
  if (args.includes('--failures')) {
    console.log('\nFailures:');
    for (const r of results.filter(x => x.status === 'fail')) {
      console.log(`  ${r.name} [${r.stage}]: ${r.reason}`);
    }
  }

  const reportFile = path.join(ROOT, 'test-cache', 'fhirpath-sling.json');
  fs.mkdirSync(path.dirname(reportFile), { recursive: true });
  fs.writeFileSync(reportFile, JSON.stringify({ summary: s, results }, null, 2));
  console.log(`\nResults: ${path.relative(ROOT, reportFile)}`);
  /* eslint-enable no-console */
}

main().catch(e => {
  console.error(e); // eslint-disable-line no-console
  process.exit(1);
});
