/**
 * The shared VCL test cases (fhir-test-cases vcl/vcl-tests.json, also run by org.hl7.fhir.core's
 * VCLParser): each expression, and the compose it is, or that it is not valid VCL. The rules are in
 * the readme beside them. Every implicit value set URL in a compose parses too.
 */

const fs = require('fs');
const { testCaseFile } = require('../helpers/fhir-test-cases');
const { parseVCL, vclFromImplicitUrl } = require('../../vcl/vcl-parser');

const suite = JSON.parse(fs.readFileSync(testCaseFile('vcl/vcl-tests.json'), 'utf8'));

/** the implicit value set URLs in a compose */
function implicitUrls(compose) {
  const urls = [];
  for (const cs of [...(compose.include || []), ...(compose.exclude || [])]) {
    for (const vs of cs.valueSet || []) {
      urls.push(vs);
    }
    for (const f of cs.filter || []) {
      urls.push(f.value);
    }
  }
  return urls.filter(u => vclFromImplicitUrl(u) !== null);
}

describe('VCL: the shared test cases (fhir-test-cases vcl/vcl-tests.json)', () => {
  test('the cases are there', () => {
    expect(suite.cases.length).toBeGreaterThan(50);
  });

  test.each(suite.cases.map(c => [c.name, c]))('%s', (name, c) => {
    // a case's system, if it has one, is the code system of what has none of its own
    if (c.error) {
      expect(() => parseVCL(c.vcl, null, c.system || null)).toThrow();
      return;
    }
    const vs = parseVCL(c.vcl, null, c.system || null);
    expect(vs.compose).toEqual(c.compose);
    for (const url of implicitUrls(vs.compose)) {
      expect(() => parseVCL(vclFromImplicitUrl(url))).not.toThrow();
    }
  });
});

describe('VCL: reading implicit value set URLs (fhir-test-cases vcl/vcl-tests.json implicitUrls)', () => {
  test.each(suite.implicitUrls.map(c => [c.name, c]))('%s', (name, c) => {
    if (c.error) {
      expect(() => vclFromImplicitUrl(c.url)).toThrow();
    } else {
      expect(vclFromImplicitUrl(c.url)).toBe(c.vcl);
    }
  });
});
