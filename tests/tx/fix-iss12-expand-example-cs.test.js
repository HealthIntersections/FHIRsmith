/**
 * Regression test for ISS-12: expand.js doubled cs.system() and non-standard "example" parameter name.
 */

const { ExpandWorker, ValueSetExpander } = require('../../tx/workers/expand');
const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');
const { CodeSystem } = require('../../tx/library/codesystem');
const ValueSet = require('../../tx/library/valueset');
const { TxParameters } = require('../../tx/params');
const { OperationContext } = require('../../tx/operation-context');
const { SearchFilterText } = require('../../tx/library/designations');
const { TestUtilities } = require('../test-utilities');

describe('ISS-12: $expand on content=example CodeSystem emits single-URL used-codesystem', () => {
  test('does not double cs.system() or emit non-standard "example" parameter name', async () => {
    const langDefs = await TestUtilities.loadLanguageDefinitions();
    const i18n = await TestUtilities.loadTranslations(langDefs);
    const opContext = new OperationContext('en', i18n);
    const exampleCs = new CodeSystem({
      resourceType: 'CodeSystem',
      url: 'http://example.org/cs-example-iss12',
      version: '4.0.1',
      status: 'active',
      content: 'example',
      concept: [{ code: 'ex1', display: 'Example 1' }]
    });
    const csProvider = new FhirCodeSystemProvider(opContext, exampleCs, []);
    const mockLog = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} };
    const mockProvider = {
      getFhirVersion: () => '5.0.0',
      getCodeSystemProvider: async () => csProvider,
      loadSupplements: () => [],
      findValueSet: async () => null
    };
    const worker = new ExpandWorker(opContext, mockLog, mockProvider, langDefs, i18n);
    const params = new TxParameters(langDefs, i18n);
    const expander = new ValueSetExpander(worker, params);
    const vs = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs-example-iss12',
      status: 'active',
      compose: { include: [{ system: exampleCs.url, version: '4.0.1' }] }
    });
    const expanded = await expander.expand(vs, new SearchFilterText(''), true);
    const expParams = expanded.expansion.parameter || [];
    expect(expParams.find(p => p.name === 'example')).toBeUndefined();
    expect(expParams.find(p => p.name === 'used-codesystem')).toEqual({
      name: 'used-codesystem',
      valueUri: 'http://example.org/cs-example-iss12|4.0.1'
    });
  });
});
