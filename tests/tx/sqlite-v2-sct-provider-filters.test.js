'use strict';

// SNOMED CT on sqlite-v2 over the test edition (the RF2 in tx/data/snomed): the provider's
// `expressions` filter (ISS-24), text search over digits (ISS-25), a supplement that gives a text
// filter codes (usedSupplements), and expression displays from the edition's display reference set
// (ISS-36).

const fs = require('fs');
const path = require('path');
const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { SnomedServicesRenderOption } = require('../../tx/sct/expressions');
const { CodeSystem } = require('../../tx/library/codesystem');
const { SearchFilterText } = require('../../tx/library/designations');
const { OperationContext } = require('../../tx/operation-context');
const { Languages } = require('../../library/i18n/languages');
const { TestUtilities } = require('../test-utilities');
const { tmpDir, importSnomedTestEdition, mergeSnapshot } = require('../helpers/sqlite-v2-test-helpers');

let dir, factory, provider, i18n, op;

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-sct-provider-filters-');
  op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
  i18n = op.i18n;
  factory = new SnomedV2Factory(i18n, await importSnomedTestEdition(dir));
  await factory.load();
  provider = await factory.build(op, []);
}, 180000);

afterAll(() => {
  if (factory) factory.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

/** the codes of a filter set, in order */
async function codesOf(cs, prep, set) {
  const codes = [];
  while (await cs.filterMore(prep, set)) codes.push(await cs.code(await cs.filterConcept(prep, set)));
  return codes;
}

describe('ISS-24: SNOMED sole expressions = true|false filter iterates all concepts', () => {
  test.each([
    ['false', false],
    ['true', true],
  ])('sole expressions = %s iterates all concepts and sets filtersNotClosed = %s', async (value, expectedNotClosed) => {
    const prep = await provider.getPrepContext(true);
    await provider.filter(prep, true, 'expressions', '=', value);
    const [set] = await provider.executeFilters(prep);

    expect(await provider.filtersNotClosed(prep)).toBe(expectedNotClosed);
    const total = factory.store.conceptCount;
    expect(total).toBeGreaterThan(0);
    expect(await provider.filterSize(prep, set)).toBe(total);

    const sample = [];
    while (await provider.filterMore(prep, set) && sample.length < 5) {
      const c = await provider.filterConcept(prep, set);
      sample.push(await provider.code(c));
    }
    expect(sample.length).toBe(5);
    expect(new Set(sample).size).toBe(5);
  });

  test('sole expressions = false accepts precoordinated concepts and rejects complex SCGs in filterLocate', async () => {
    const prep = await provider.getPrepContext(false);
    await provider.filter(prep, false, 'expressions', '=', 'false');
    const [set] = await provider.executeFilters(prep);

    const simple = await provider.filterLocate(prep, set, '64572001');
    expect(simple).not.toBeNull();
    expect(typeof simple).toBe('object');

    const complex = await provider.filterLocate(prep, set, '40468003:{363698007=181268008}');
    expect(complex).toBeNull();
  });

  test('sole expressions = true accepts both precoordinated concepts and complex SCGs in filterLocate', async () => {
    const prep = await provider.getPrepContext(false);
    await provider.filter(prep, false, 'expressions', '=', 'true');
    const [set] = await provider.executeFilters(prep);

    const simple = await provider.filterLocate(prep, set, '64572001');
    expect(simple).not.toBeNull();
    expect(typeof simple).toBe('object');

    const complex = await provider.filterLocate(prep, set, '40468003:{363698007=181268008}');
    expect(complex).not.toBeNull();
    expect(typeof complex).toBe('object');
  });

  test('non-boolean expressions filter value throws 422 VALUESET_BAD_FILTER_VALUE_BOOLEAN', async () => {
    const prep = await provider.getPrepContext(true);
    await expect(provider.filter(prep, true, 'expressions', '=', 'maybe'))
      .rejects.toMatchObject({ cause: 'invalid', msgId: 'VALUESET_BAD_FILTER_VALUE_BOOLEAN', statusCode: 422 });
  });
});

describe('ISS-25: SNOMED text search on digits returns each concept once', () => {
  test.each(['0', '00', '000', '64572001', '2229'])('searchFilter("%s") returns unique concepts without inflation', async (term) => {
    const prep = await provider.getPrepContext(true);
    await provider.searchFilter(prep, new SearchFilterText(term), false);
    const [set] = await provider.executeFilters(prep);
    const size = await provider.filterSize(prep, set);
    const codes = await codesOf(provider, prep, set);

    const unique = new Set(codes);
    expect(codes.length).toBe(unique.size);
    expect(size).toBe(unique.size);
    expect(codes.length).toBeLessThanOrEqual(factory.store.conceptCount);
  });

  test('exact code match still ranks first', async () => {
    const prep = await provider.getPrepContext(true);
    await provider.searchFilter(prep, new SearchFilterText('64572001'), false);
    const [set] = await provider.executeFilters(prep);
    const codes = await codesOf(provider, prep, set);
    expect(codes.length).toBeGreaterThan(0);
    expect(codes[0]).toBe('64572001');
  });
});

/**
 * A supplement in use that gives a text filter some of its codes is noted on the filter context
 * (usedSupplements), for the expansion to report as used (used-supplement): it decided what the
 * expansion has, whatever language the displays are shown in. Here a global language pack with
 * English designations, as the Uzbek LOINC pack has.
 */
describe('a supplement that gives a text filter codes is noted as used', () => {
  const CONCEPT = '11687002'; // in the test edition, found by a search for "diabetes"

  function pack(designation) {
    return new CodeSystem({
      resourceType: 'CodeSystem', url: 'http://example.org/fhir/CodeSystem/sct-pack-uz', version: '1.0.0', status: 'active',
      content: 'supplement', supplements: 'http://snomed.info/sct', language: 'uz',
      extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type', valueCode: 'lang-pack' },
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global', valueBoolean: true }],
      concept: [{ code: CONCEPT, display: 'Qandli diabet', designation: [{ language: 'en', value: designation }] }]
    });
  }

  async function search(text, supplement) {
    const cs = await factory.build(new OperationContext(new Languages(), i18n), [supplement]);
    const prep = await cs.getPrepContext(true, null);
    await cs.searchFilter(prep, new SearchFilterText(text), true);
    const [set] = await cs.executeFilters(prep);
    return { prep, codes: await codesOf(cs, prep, set) };
  }

  test('a code only the supplement matches: the supplement is noted', async () => {
    const { prep, codes } = await search('zzyzx widget', pack('Zzyzx widget condition'));
    expect(codes).toContain(CONCEPT);
    expect([...(prep.usedSupplements || [])]).toEqual(['http://example.org/fhir/CodeSystem/sct-pack-uz|1.0.0']);
  });

  test('nothing the edition does not match itself: not noted', async () => {
    const { prep, codes } = await search('diabetes', pack('Diabetes'));
    expect(codes).toContain(CONCEPT);
    expect([...(prep.usedSupplements || [])]).toEqual([]);
  });

  test('no match at all: not noted', async () => {
    const { prep } = await search('qwertyuiop', pack('Zzyzx widget condition'));
    expect([...(prep.usedSupplements || [])]).toEqual([]);
  });
});

/**
 * ISS-36: expression displays use the edition's display reference set. 262797004 has two preferred
 * synonyms in the test edition: "Subcapsular liver haematoma" (GB English refset 900000000000508004,
 * stored first) and "Subcapsular liver hematoma" (US English refset 900000000000509007, stored
 * second); the test edition displays from US English.
 */
describe('ISS-36: expression displays follow the display reference set', () => {
  const HEMATOMA_CODE = '262797004';

  test('expression services\' getDisplayName picks US English over GB English even when GB is stored first', async () => {
    const singleDisplay = await provider.display(HEMATOMA_CODE);
    const exprDisplay = provider._native().getDisplayName(HEMATOMA_CODE);

    expect(singleDisplay).toBe('Subcapsular liver hematoma');
    expect(exprDisplay).toBe('Subcapsular liver hematoma');
    expect(exprDisplay).not.toContain('haematoma');
  });

  test('post-coordinated SCG display and rendered expression use US English preferred term', async () => {
    const located = await provider.locate(`64572001+${HEMATOMA_CODE}`);
    expect(located.context).toBeTruthy();

    const display = await provider.display(located.context);
    expect(display).toContain('Subcapsular liver hematoma');
    expect(display).not.toContain('haematoma');

    const rendered = provider._native().renderExpression(located.context.expression, SnomedServicesRenderOption.FillMissing);
    expect(rendered).toContain('Subcapsular liver hematoma');
    expect(rendered).not.toContain('haematoma');
  });

  test('listDisplayNames marks only the US English synonym as isPreferred when both US and GB exist', () => {
    const svc = provider._native();
    const names = svc.listDisplayNames(svc.conceptIndexOf(HEMATOMA_CODE));
    const preferred = names.filter(d => d.isPreferred).map(d => d.term);
    expect(preferred).toEqual(['Subcapsular liver hematoma']);
  });

  // An edition that displays from GB English (UK, 83821000000107): the expression's display uses
  // GB spelling, as the concept's own display does
  test('on an edition that displays from GB English, expression displays use GB English too', async () => {
    const ukDir = path.join(dir, 'uk');
    mergeSnapshot(path.resolve(__dirname, '../../tx/data/snomed'), path.join(ukDir, 'Snapshot'));
    await importSnomedV2({ source: path.join(ukDir, 'Snapshot'), dest: path.join(ukDir, 'uk.db'), edition: '83821000000107',
      version: '20250909', overwrite: true, log: () => {} });
    const uk = new SnomedV2Factory(i18n, path.join(ukDir, 'uk.db'));
    await uk.load();
    try {
      const p = await uk.build(op, []);
      const svc = p._native();
      expect(await p.display(HEMATOMA_CODE)).toBe('Subcapsular liver haematoma');
      expect(svc.getDisplayName(HEMATOMA_CODE)).toBe('Subcapsular liver haematoma');
      const names = svc.listDisplayNames(svc.conceptIndexOf(HEMATOMA_CODE));
      expect(names.filter(d => d.isPreferred).map(d => d.term)).toEqual(['Subcapsular liver haematoma']);
      const located = await p.locate(`64572001+${HEMATOMA_CODE}`);
      const rendered = svc.renderExpression(located.context.expression, SnomedServicesRenderOption.FillMissing);
      expect(rendered).toContain('Subcapsular liver haematoma');
    } finally {
      uk.store.close();
    }
  }, 120000);
});
