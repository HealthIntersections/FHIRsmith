/**
 * codeLink(context): the link a page gives a code from a factory-backed code system (a
 * ValueSet's include lists them). The links follow org.hl7.fhir.core's renderers
 * (SnomedUtilities.getSctLink, LoincLinker, DataRenderer.getLinkForCode); ICD-11 uses the
 * browser url the ICD-API gives each entity.
 */
const { CodeSystemFactoryProvider } = require('../../tx/cs/cs-api');
const { SnomedServicesFactory, SnomedExpressionContext } = require('../../tx/cs/cs-snomed');
const { SnomedExpressionParser } = require('../../tx/sct/expressions');
const { LoincServicesFactory, LoincProviderContext } = require('../../tx/cs/cs-loinc');
const { ICD11ServicesFactory, ICD11Concept } = require('../../tx/cs/cs-icd11');
const { SqliteV2Factory, V2Concept } = require('../../tx/sqlite-v2/provider');
const { SnomedV2Factory, NativeExprContext } = require('../../tx/sqlite-v2/snomed');

// codeLink needs nothing a factory gets from loading, so these are built without a database
function factory(cls, fields) {
  return Object.assign(Object.create(cls.prototype), fields);
}

function snomed(versionUri) {
  const f = Object.create(SnomedServicesFactory.prototype);
  f._sharedData = { versionUri };
  return f;
}

describe('codeLink', () => {
  test('the default gives no link', () => {
    expect(CodeSystemFactoryProvider.prototype.codeLink({ code: 'x' })).toBeUndefined();
  });

  describe('SNOMED CT', () => {
    const concept = SnomedExpressionContext.fromCode('22298006', 0);

    test('a concept in an edition snomed.info knows links in that edition', () => {
      expect(snomed('http://snomed.info/sct/731000124108/version/20250901').codeLink(concept))
        .toBe('http://snomed.info/sct/731000124108/id/22298006');
      expect(snomed('http://snomed.info/sct/900000000000207008/version/20250201').codeLink(concept))
        .toBe('http://snomed.info/sct/900000000000207008/id/22298006');
    });

    test('a concept in any other edition links without one', () => {
      expect(snomed('http://snomed.info/sct/11000203105/version/20250909').codeLink(concept))
        .toBe('http://snomed.info/id/22298006');
      expect(snomed('http://snomed.info/xsct/900000000000207008/version/20250814').codeLink(concept))
        .toBe('http://snomed.info/id/22298006');
    });

    test('an expression links to the browser', () => {
      const source = '22298006:363698007=76752008';
      const expression = SnomedExpressionContext.fromExpression(source, new SnomedExpressionParser().parse(source));
      expect(snomed('http://snomed.info/sct/731000124108/version/20250901').codeLink(expression))
        .toBe('https://browser.ihtsdotools.org/');
    });

    test('no context, no link', () => {
      expect(snomed('http://snomed.info/sct/731000124108/version/20250901').codeLink(null)).toBeUndefined();
    });
  });

  test('LOINC: codes, parts and answers link to loinc.org', () => {
    const f = Object.create(LoincServicesFactory.prototype);
    expect(f.codeLink(new LoincProviderContext(1, 0, '2345-7', 'Glucose', 'ACTIVE'))).toBe('https://loinc.org/2345-7/');
    expect(f.codeLink(new LoincProviderContext(2, 0, 'LP14355-9', 'Glucose', 'ACTIVE'))).toBe('https://loinc.org/LP14355-9/');
    expect(f.codeLink(new LoincProviderContext(3, 0, 'LA6576-8', 'Positive', 'ACTIVE'))).toBe('https://loinc.org/LA6576-8/');
    expect(f.codeLink(null)).toBeUndefined();
  });

  describe('ICD-11', () => {
    const f = factory(ICD11ServicesFactory, { systemCode: 'mms' });
    const row = { id: 1, entity_id: '257068234', uri: 'http://id.who.int/icd/entity/257068234', code: '1A00',
      browser_url: 'https://icd.who.int/browse/2026-01/mms/en#257068234' };

    test('a concept links to its page in the WHO browser', () => {
      expect(f.codeLink(new ICD11Concept(row, true))).toBe('https://icd.who.int/browse/2026-01/mms/en#257068234');
    });

    test('a postcoordinated expression links to its stem', () => {
      const expression = { tokens: [{ concept: new ICD11Concept(row, true) }, { concept: new ICD11Concept({ ...row, browser_url: 'other' }, true) }] };
      expect(f.codeLink(expression)).toBe('https://icd.who.int/browse/2026-01/mms/en#257068234');
    });

    test('no browser url, no link', () => {
      expect(f.codeLink(new ICD11Concept({ ...row, browser_url: null }, true))).toBeUndefined();
      expect(f.codeLink(null)).toBeUndefined();
    });
  });

  describe('sqlite-v2 files: the links main\'s providers give', () => {
    // a factory with only what codeLink reads: the file's system, version and meta codeLink (the
    // template the importer writes; the `snomed` grammar has its own links)
    const v2 = (cls, system, version = '1', codeLink = null) => factory(cls, { store: { system, version, cs: {}, codeLink } });
    const { LOINC_READING } = require('../../tx/importers/import-loinc-v2.module');
    const { RXNORM_READING } = require('../../tx/importers/import-rxnorm-v2.module');

    test('LOINC: codes, parts and answers link to loinc.org', () => {
      const f = v2(SqliteV2Factory, 'http://loinc.org', '2.83', LOINC_READING.meta.codeLink);
      expect(f.codeLink(new V2Concept(1, '2345-7'))).toBe('https://loinc.org/2345-7/');
      expect(f.codeLink(new V2Concept(2, 'LP14355-9'))).toBe('https://loinc.org/LP14355-9/');
      expect(f.codeLink(new V2Concept(3, 'LA6576-8'))).toBe('https://loinc.org/LA6576-8/');
      expect(f.codeLink(null)).toBeUndefined();
    });

    test('RxNorm links to RxNav', () => {
      const f = v2(SqliteV2Factory, 'http://www.nlm.nih.gov/research/umls/rxnorm', '11022026', RXNORM_READING.meta.codeLink);
      expect(f.codeLink(new V2Concept(1, '161'))).toBe('https://mor.nlm.nih.gov/RxNav/search?searchBy=RXCUI&searchTerm=161');
      expect(f.codeLink(new V2Concept(1, null))).toBeUndefined();
      expect(f.codeLink(null)).toBeUndefined();
    });

    test('any other system in a sqlite-v2 file: no link', () => {
      expect(v2(SqliteV2Factory, 'http://example.org/cs').codeLink(new V2Concept(1, 'x'))).toBeUndefined();
      // the link is the file's, not the system's: a LOINC file without meta codeLink has none
      expect(v2(SqliteV2Factory, 'http://loinc.org', '2.83').codeLink(new V2Concept(1, '2345-7'))).toBeUndefined();
      expect(v2(SqliteV2Factory, 'http://example.org/cs', '1', 'https://example.org/c/{code}').codeLink(new V2Concept(1, 'a b/c')))
        .toBe('https://example.org/c/a%20b%2Fc');
    });

    describe('SNOMED CT: as cs-snomed.js', () => {
      const SCT = 'http://snomed.info/sct';
      const parse = (source) => new NativeExprContext(source, new SnomedExpressionParser().parse(source));
      const main = (versionUri, source) => snomed(versionUri).codeLink(
        SnomedExpressionContext.fromExpression(source, new SnomedExpressionParser().parse(source)));

      test.each([
        ['http://snomed.info/sct/731000124108/version/20250901', 'http://snomed.info/sct/731000124108/id/22298006'], // US: snomed.info knows it
        ['http://snomed.info/sct/900000000000207008/version/20250201', 'http://snomed.info/sct/900000000000207008/id/22298006'],
        ['http://snomed.info/sct/11000203105/version/20250909', 'http://snomed.info/id/22298006'], // not one snomed.info knows
        ['http://snomed.info/xsct/900000000000207008/version/20250814', 'http://snomed.info/id/22298006'] // a test edition
      ])('a concept in %s', (versionUri, link) => {
        const f = v2(SnomedV2Factory, SCT, versionUri);
        expect(f.codeLink(new V2Concept(1, '22298006'))).toBe(link);
        expect(f.codeLink(parse('22298006'))).toBe(link); // an expression that is one concept
        expect(link).toBe(main(versionUri, '22298006'));
      });

      test('an expression links to the browser', () => {
        const versionUri = 'http://snomed.info/sct/731000124108/version/20250901';
        const source = '22298006:363698007=76752008';
        expect(v2(SnomedV2Factory, SCT, versionUri).codeLink(parse(source))).toBe('https://browser.ihtsdotools.org/');
        expect(main(versionUri, source)).toBe('https://browser.ihtsdotools.org/');
      });

      test('no context, no link', () => {
        expect(v2(SnomedV2Factory, SCT, 'http://snomed.info/sct/731000124108/version/20250901').codeLink(null)).toBeUndefined();
      });
    });
  });
});
