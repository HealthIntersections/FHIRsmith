const { ValueSetExpander, ExpandWorker } = require('../../tx/workers/expand');
const ValueSet = require('../../tx/library/valueset');
const { CodeSystem } = require('../../tx/library/codesystem');
const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');
const { SearchFilterText } = require('../../tx/library/designations');
const { OperationContext } = require('../../tx/operation-context');
const { TxParameters } = require('../../tx/params');
const { Languages } = require('../../library/i18n/languages');
const { TestUtilities } = require('../test-utilities');

describe('ValueSetExpander.importValueSet property declarations on early paged exit', () => {
  test('declares expansion.property for imported codes even when paged import exits early via setFinished()', async () => {
    const langDefs = await TestUtilities.loadLanguageDefinitions();
    const i18n = await TestUtilities.loadTranslations(langDefs);

    const CS_URL = 'http://example.org/cs/prop-early-exit';
    const cs = new CodeSystem({
      resourceType: 'CodeSystem',
      url: CS_URL,
      version: '1.0.0',
      status: 'active',
      language: 'en',
      content: 'complete',
      property: [
        { code: 'status', uri: 'http://hl7.org/fhir/concept-properties#status', type: 'code' }
      ],
      concept: Array.from({ length: 80 }, (_, i) => ({
        code: 'c' + String(i).padStart(3, '0'),
        display: 'Code ' + i,
        property: i < 5 ? [{ code: 'status', valueCode: 'deprecated' }] : undefined
      }))
    }, 'R5');

    const childVs = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/prop-early-exit-child',
      version: '1.0.0',
      status: 'active',
      compose: { include: [{ system: CS_URL }] }
    }, 'R5');

    const outerWithExclude = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/prop-early-exit-exclude',
      version: '1.0.0',
      status: 'active',
      compose: {
        include: [{ valueSet: [childVs.url] }],
        exclude: [{ system: CS_URL, concept: [{ code: 'c079' }] }]
      }
    }, 'R5');

    const outerUnion = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/prop-early-exit-union',
      version: '1.0.0',
      status: 'active',
      compose: {
        include: [{ valueSet: [childVs.url] }]
      }
    }, 'R5');

    const vsByUrl = new Map([[childVs.url, childVs]]);
    const fakeProvider = {
      getFhirVersion: () => '5.0.0',
      createCodeSystemProvider: async (opContext, resource, supplements) =>
        new FhirCodeSystemProvider(opContext, resource, supplements || []),
      getCodeSystemProvider: async (opContext, url, _version, supplements) =>
        (url === CS_URL ? new FhirCodeSystemProvider(opContext, cs, supplements || []) : null),
      findValueSet: async (_opContext, url) => vsByUrl.get(url) || null,
      listCodeSystemVersions: async () => ['1.0.0'],
      loadSupplements: () => []
    };
    const fakeLog = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} };

    const expandPaged = async (vs) => {
      const langs = Languages.fromAcceptLanguage('en-US', langDefs, true);
      const op = new OperationContext(langs, i18n);
      const worker = new ExpandWorker(op, fakeLog, fakeProvider, langDefs, i18n, 1000, 20);
      worker.additionalResources = [cs, childVs];
      const params = new TxParameters(langDefs, i18n, false);
      params.HTTPLanguages = langs;
      params.offset = 0;
      params.count = 10;
      params.properties = ['status'];
      worker.params = params;
      const expander = new ValueSetExpander(worker, params);
      try {
        return await expander.expand(vs, new SearchFilterText(''));
      } finally {
        await op.closeProviders();
      }
    };

    for (const vs of [outerWithExclude, outerUnion]) {
      const res = await expandPaged(vs);
      expect(res.expansion.contains).toHaveLength(10);
      expect(res.expansion.total).toBeUndefined();
      // Codes 0..4 carry the status property
      expect(res.expansion.contains[0].property).toEqual([{ code: 'status', valueCode: 'deprecated' }]);
      // expansion.property MUST declare status even when paged import exits early
      expect(res.expansion.property).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: 'status', uri: 'http://hl7.org/fhir/concept-properties#status' })
        ])
      );
    }
  });
});
