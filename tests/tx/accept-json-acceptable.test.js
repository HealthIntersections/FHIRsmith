// jsonAcceptable (tx/library/accept.js): the JSON a client not logged in that prefers XML would
// take instead (auth.loginForExpensive)
const { jsonAcceptable } = require('../../tx/library/accept');

const req = (accept, query = {}, body = undefined) => ({ headers: accept === undefined ? {} : { accept }, query, body });

describe('jsonAcceptable', () => {
  test.each([
    ['application/fhir+xml, application/fhir+json', 'application/fhir+json'],
    ['application/fhir+xml;q=1.0, application/fhir+json;q=1.0, application/xml+fhir;q=0.9, application/json+fhir;q=0.9', 'application/fhir+json'],
    ['application/fhir+xml, application/json+fhir;q=0.8, application/fhir+json;q=0.5', 'application/json+fhir'],
    ['application/xml, application/json;q=0.5', 'application/json'],
    ['application/fhir+xml, */*;q=0.1', 'application/fhir+json'],
    ['application/fhir+xml, application/*', 'application/fhir+json'],
    ['application/fhir+json', 'application/fhir+json']
  ])('%s: %s', (accept, expected) => {
    expect(jsonAcceptable(req(accept))).toBe(expected);
  });

  test.each([
    ['application/fhir+xml'],
    ['application/fhir+xml, text/plain'],
    ['application/fhir+xml, application/fhir+json;q=0'],
    ['application/fhir+xml, application/json;q=0, application/fhir+json;q=0, application/json+fhir;q=0, */*;q=0.5'],
    [''],
    [undefined]
  ])('no JSON: %s', (accept) => {
    expect(jsonAcceptable(req(accept))).toBeNull();
  });

  test('a format the request names wins over the Accept header', () => {
    expect(jsonAcceptable(req('application/fhir+xml, application/fhir+json', { _format: 'xml' }))).toBeNull();
    expect(jsonAcceptable(req('application/fhir+xml, application/fhir+json', { format: 'application/fhir+xml' }))).toBeNull();
    expect(jsonAcceptable(req('application/fhir+xml, application/fhir+json', {}, { _format: 'xml' }))).toBeNull();
  });
});
