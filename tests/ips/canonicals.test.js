const { canonicalsIn, canonicalsInAll, linkCanonicals } = require('../../ips/canonicals');

describe('canonicals in text', () => {
  test('a canonical with a version that is a URL, in quotes', () => {
    const s = "No ConceptMap is available to translate from 'http://snomed.info/sct|http://snomed.info/sct/32506021000036107' to 'http://healthintersections.com.au/fhirsmith/ValueSet/ips-allergy-manifestation'";
    expect(canonicalsIn(s).map(c => [c.url, c.version])).toEqual([
      ['http://snomed.info/sct', 'http://snomed.info/sct/32506021000036107'],
      ['http://healthintersections.com.au/fhirsmith/ValueSet/ips-allergy-manifestation', null]
    ]);
  });

  test('the end of a sentence, brackets, and what is not one', () => {
    expect(canonicalsIn('Profile https://example.org/sd/x|1.0.0. Then (http://example.org/vs), and http://loinc.org#81338-6').map(c => c.raw))
      .toEqual(['https://example.org/sd/x|1.0.0', 'http://example.org/vs']);
    expect(canonicalsIn('nothttp://example.org/x, http://, http://example.org/x|, httpx')).toEqual([]);
    expect(canonicalsIn(null)).toEqual([]);
    expect(canonicalsInAll(['http://a.org/x and http://a.org/y', 'http://a.org/x'])).toEqual(['http://a.org/x', 'http://a.org/y']);
    expect(canonicalsInAll(['http://a.org/x http://a.org/y'], 1)).toEqual(['http://a.org/x']);
  });

  test('the ones found become links, with their titles; the rest stay as they were, escaped', () => {
    const found = new Map([
      ['http://snomed.info/sct|http://snomed.info/sct/32506021000036107', { title: 'SNOMED CT (AU)', href: 'https://browser.ihtsdotools.org/', hover: 'Australian Edition' }],
      ['http://example.org/vs', { title: 'A <b> set', href: null }]
    ]);
    expect(linkCanonicals("From 'http://snomed.info/sct|http://snomed.info/sct/32506021000036107' to 'http://example.org/vs' & 'http://example.org/other'", found)).toBe(
      'From &#39;<a href="https://browser.ihtsdotools.org/" title="Australian Edition (http://snomed.info/sct|http://snomed.info/sct/32506021000036107)">SNOMED CT (AU)</a>&#39; ' +
      'to &#39;<span title="http://example.org/vs">A &lt;b&gt; set</span>&#39; &amp; &#39;http://example.org/other&#39;');
    expect(linkCanonicals('a <b> http://example.org/vs', null)).toBe('a &lt;b&gt; http://example.org/vs');
  });
});
