//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// Duplicate properties in a JSON body as OperationOutcome issues, like the Java validator's (with the message for refusing them)

const { duplicateIssues, duplicatesOutcome, duplicateIssuesAsync, duplicatesOutcomeAsync, MESSAGE_ID } = require('../../../library/fhir/json-duplicates');
const fhirJson = require('../../../library/fhir/fhir-json');

const PATIENT = `{
  "resourceType" : "Patient",
  "id" : "pat-good",
  "active" : false,
  "active" : true
}`;

describe('json-duplicates', () => {
  test('none', () => {
    expect(duplicateIssues('{"a":{"b":1},"c":{"b":2}}')).toEqual([]);
    expect(duplicatesOutcome('{"a":1}')).toBeNull();
  });

  test('the message, with where it is', () => {
    const [issue] = duplicateIssues(PATIENT, { resourceType: 'Patient' });
    expect(issue.severity).toBe('error');
    expect(issue.code).toBe('invalid');
    expect(MESSAGE_ID).toBe('DUPLICATE_JSON_PROPERTY_REJECTED');
    expect(issue.details.text).toBe("The JSON property 'active' is a duplicate, so the content can't be accepted");
    expect(issue.expression).toEqual(['Patient']);
    const ext = Object.fromEntries(issue.extension.map(e => [e.url.split('/').pop(), e.valueInteger ?? e.valueString]));
    expect(ext).toEqual({ 'operationoutcome-issue-line': 5, 'operationoutcome-issue-col': 3, 'operationoutcome-message-id': MESSAGE_ID });
  });

  test('nested, and without a resourceType', () => {
    const text = '{"entry":[{},{"resource":{"a":1,"b":{"x":1,"x":2},"a":3}}]}';
    const issues = duplicateIssues(text, { resourceType: 'Bundle' });
    expect(issues.map(i => i.expression[0])).toEqual(['Bundle.entry[1].resource.b', 'Bundle.entry[1].resource']);
    expect(duplicateIssues('{"a":1,"a":2}')[0].expression).toEqual(['$this']);
  });

  test('in the request\'s language, English when there is no translation', () => {
    const text = (lang) => duplicateIssues(PATIENT, { acceptLanguage: lang })[0].details.text;
    expect(text('de')).toBe("Die JSON-Eigenschaft 'active' ist ein Duplikat, daher kann der Inhalt nicht akzeptiert werden");
    expect(text('nl-BE, en;q=0.5')).toBe("De JSON property 'active' is een duplicaat, dus de inhoud kan niet worden geaccepteerd");
    expect(text('fr')).toBe("The JSON property 'active' is a duplicate, so the content can't be accepted");
    expect(text('%%%')).toBe("The JSON property 'active' is a duplicate, so the content can't be accepted");
  });

  // tx.fhir.org, 2026-11: a 12-40 MB body took a second or more to scan, with nothing else running
  describe('a piece at a time', () => {
    const chunk = fhirJson.DUPLICATE_SCAN_CHUNK;
    afterEach(() => {
      fhirJson.DUPLICATE_SCAN_CHUNK = chunk;
    });

    const texts = [
      PATIENT,
      '{"a":{"b":1},"c":{"b":2}}',
      '{"entry":[{},{"resource":{"a":1,"b":{"x":1,"x":2},"a":3}}]}',
      '{"a\\"b":1, "a\\"b" : 2, "s":"x,{[\\"]}y", "s":"}"}',
      '{"a":1,"a":2}'
    ];

    test('finds what the scan all at once finds, wherever the pieces end', async () => {
      for (const size of [1, 2, 3, 7, 1000]) {
        fhirJson.DUPLICATE_SCAN_CHUNK = size;
        for (const text of texts) {
          expect(await fhirJson.findDuplicatesAsync(text)).toEqual(fhirJson.findDuplicates(text));
          expect(await duplicateIssuesAsync(text, { resourceType: 'Bundle' })).toEqual(duplicateIssues(text, { resourceType: 'Bundle' }));
        }
      }
      expect(await duplicatesOutcomeAsync('{"a":1}')).toBeNull();
      expect(await duplicatesOutcomeAsync(PATIENT)).toEqual(duplicatesOutcome(PATIENT));
      expect(await fhirJson.findDuplicatesAsync(Buffer.from(PATIENT))).toEqual(fhirJson.findDuplicates(PATIENT));
      expect(await fhirJson.findDuplicatesAsync({ a: 1 })).toEqual([]);
    });

    test('other work runs between the pieces', async () => {
      const items = [];
      for (let i = 0; i < 1000; i++) {
        items.push(`{"code":"c${i}","display":"d${i}"}`);
      }
      const text = `{"concept":[${items.join(',')}],"concept":[]}`;
      fhirJson.DUPLICATE_SCAN_CHUNK = 1000;
      let pauses = 0;
      const found = await fhirJson.findDuplicatesAsync(text, async () => {
        pauses++;
      });
      expect(found.map(d => d.name)).toEqual(['concept']);
      expect(pauses).toBe(Math.ceil(text.length / 1000) - 1);

      let ran = false;
      setImmediate(() => {
        ran = true;
      });
      await fhirJson.findDuplicatesAsync(text);
      expect(ran).toBe(true);
    });

    test('a string longer than a piece is scanned a piece at a time too', async () => {
      // a CodeSystem's narrative can be one string of many megabytes (tx.fhir.org, 2026-12),
      // with escapes, and what looks like JSON
      const div = '<div>' + '<tr><td class=\\"c\\">{\\"x\\":1,\\"x\\":2}</td></tr>'.repeat(500) + '</div>';
      const text = `{"resourceType":"CodeSystem","text":{"div":"${div}"},"url":"u","text":{}}`;
      fhirJson.DUPLICATE_SCAN_CHUNK = 100;
      const offsets = [];
      const found = await fhirJson.findDuplicatesAsync(text, async (offset) => {
        offsets.push(offset);
      });
      expect(found).toEqual(fhirJson.findDuplicates(text));
      expect(found.map(d => d.name)).toEqual(['text']);
      // each pause about a piece further on (an escape can take it one past)
      offsets.forEach((offset, k) => expect(offset - (k + 1) * 100).toBeGreaterThanOrEqual(0));
      offsets.forEach((offset, k) => expect(offset - (k + 1) * 100).toBeLessThanOrEqual(1));
      expect(JSON.parse(text).text).toEqual({});
    });
  });
});
