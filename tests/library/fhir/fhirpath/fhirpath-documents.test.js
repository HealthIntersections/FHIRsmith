//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// htmlChecks()'s reading of the narrative (library/fhir/fhirpath/fhirpath-documents.js): HTML's
// entities are read as a browser (and Java's XhtmlParser) reads them, not taken as xhtml that isn't
// well formed - whether the narrative may use them is the parser's question, not htmlChecks'

const { parseXhtml, checkHtmlNames, checkForContent } = require('../../../../library/fhir/fhirpath/fhirpath-documents');

const div = (content) => `<div xmlns="http://www.w3.org/1999/xhtml">${content}</div>`;
const text = (x) => x.children.map(c => c.type === 'text' ? c.content : text(c)).join('');

describe('htmlChecks narrative reading', () => {
  test.each([
    ['&nbsp;', ' '],
    ['CPT&reg;', 'CPT®'],
    ['&#115;&#x61;', 'sa'],
    ['a &amp; b &lt;c&gt;', 'a & b <c>'],
    ['&foo; and &', '&foo; and &'], // not a reference: as written
    ['&hellip x', '&hellip x'] // not one a browser reads without its ;
  ])('%s', (content, expected) => {
    const x = parseXhtml(div(`<p>${content}</p>`));
    expect(x).not.toBeNull();
    expect(text(x)).toBe(expected);
    expect(checkHtmlNames(x, true)).toBe(true);
  });

  test('a no-break space is content (as Java\'s trim has it)', () => {
    expect(checkForContent(parseXhtml(div('<p>&nbsp;</p>')))).toBe(true);
    expect(checkForContent(parseXhtml(div('<p> </p>')))).toBe(false);
  });

  test('a reference to < is text, not markup', () => {
    const x = parseXhtml(div('<p>&#60;script&#62;</p>'));
    expect(checkHtmlNames(x, true)).toBe(true);
    expect(text(x)).toBe('<script>');
  });

  test('still not well formed: null', () => {
    expect(parseXhtml(div('<p>unclosed'))).toBeNull();
  });

  test('elements and attributes are still checked', () => {
    expect(checkHtmlNames(parseXhtml(div('<script>x</script>')), true)).toBe(false);
    expect(checkHtmlNames(parseXhtml(div('<p onclick="x()">&nbsp;</p>')), true)).toBe(false);
  });
});
