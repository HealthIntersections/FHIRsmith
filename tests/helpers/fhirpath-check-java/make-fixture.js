//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// node tests/helpers/fhirpath-check-java/make-fixture.js {java out.jsonl} {core commit}
//   - turns FPCheck.java's output into tests/data/fhirpath-check-java.json (see FPCheck.java), and
// node tests/helpers/fhirpath-check-java/make-fixture.js --input-types {out}
//   - writes the input-types file FPCheck.java needs

const fs = require('fs');
const path = require('path');
const { readSuite, caseKey, inputType, checkedCases } = require('./suite');

if (process.argv[2] === '--input-types') {
  const inputs = [...new Set(readSuite().filter(t => t.inputfile && t.mode !== 'cda').map(t => t.inputfile))];
  fs.writeFileSync(process.argv[3], inputs.map(i => i + '\t' + inputType(i)).join('\n') + '\n');
} else {
  const java = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const cases = checkedCases(readSuite());
  if (java.length !== cases.length) {
    throw new Error(`${java.length} results for ${cases.length} tests`);
  }
  const results = {};
  cases.forEach((t, i) => {
    const j = java[i];
    if (j.parse === undefined) {
      const e = j.ok ? { types: j.types } : { error: j.error };
      if (j.warnings && j.warnings.length) {
        e.warnings = j.warnings;
      }
      results[caseKey(t)] = e;
    }
  });
  const entries = Object.entries(results);
  const lines = ['{', `  "core" : ${JSON.stringify(process.argv[3] || '')},`, '  "results" : {',
    ...entries.map(([k, v], i) => `    ${JSON.stringify(k)} : ${JSON.stringify(v)}${i < entries.length - 1 ? ',' : ''}`), '  }', '}'];
  fs.writeFileSync(path.join(__dirname, '..', '..', 'data', 'fhirpath-check-java.json'), lines.join('\n') + '\n');
}
