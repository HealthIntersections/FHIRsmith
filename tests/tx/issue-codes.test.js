// Every issue code the server writes literally is a FHIR IssueType code (A7: subsumes said
// 'not found', with a space, so its OperationOutcome wasn't valid FHIR). A source scan, so a
// mistake in a rarely-taken error path is found without a test that takes it.

const fs = require('fs');
const path = require('path');

// http://hl7.org/fhir/issue-type (R5; R4 has the same codes, less 'success' and 'limited-filter')
const ISSUE_TYPES = new Set([
  'invalid', 'structure', 'required', 'value', 'invariant', 'security', 'login', 'unknown',
  'expired', 'forbidden', 'suppressed', 'processing', 'not-supported', 'duplicate', 'multiple-matches', 'not-found',
  'deleted', 'too-long', 'code-invalid', 'extension', 'too-costly', 'business-rule', 'conflict', 'limited-filter',
  'transient', 'lock-error', 'no-store', 'exception', 'timeout', 'incomplete', 'throttled', 'informational',
  'success'
]);

function sources(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== 'node_modules') {
        sources(p, out);
      }
    } else if (e.name.endsWith('.js')) {
      out.push(p);
    }
  }
  return out;
}

test('every literal issue code in new Issue(...) and buildOperationOutcome(...) is an IssueType', () => {
  const root = path.join(__dirname, '../..');
  const bad = [];
  for (const file of [...sources(path.join(root, 'tx')), ...sources(path.join(root, 'library'))]) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      for (const m of line.matchAll(/new Issue\(\s*['"]\w+['"]\s*,\s*['"]([^'"]+)['"]/g)) {
        if (!ISSUE_TYPES.has(m[1])) {
          bad.push(`${path.relative(root, file)}:${i + 1}: ${m[1]}`);
        }
      }
      for (const m of line.matchAll(/buildOperationOutcome\(\s*['"]\w+['"]\s*,\s*['"]([^'"]+)['"]/g)) {
        if (!ISSUE_TYPES.has(m[1])) {
          bad.push(`${path.relative(root, file)}:${i + 1}: ${m[1]}`);
        }
      }
    });
  }
  expect(bad).toEqual([]);
});
