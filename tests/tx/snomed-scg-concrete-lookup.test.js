/**
 * Regression test for SNOMED CT SCG concrete refinement values in $lookup
 * (first fixed in the classic SnomedProvider._addRefinementProperty; now the sqlite-v2 provider).
 *
 * Concrete values (#500.0, #1, "text") have NO_REFERENCE (0xFFFFFFFF) instead
 * of a concept reference, so calling this.code(value) emitted
 * `{ name: 'value', valueCode: '4294967295' }` instead of typed
 * valueDecimal / valueInteger / valueString properties.
 */

const fs = require('fs');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

describe('SNOMED SCG concrete refinement values in extendLookup', () => {
  let dir;
  let factory;
  let provider;

  beforeAll(async () => {
    const langDefs = await TestUtilities.loadLanguageDefinitions();
    const i18n = await TestUtilities.loadTranslations(langDefs);
    const opContext = new OperationContext('en', i18n);
    dir = tmpDir('scg-concrete-lookup-');
    factory = new SnomedV2Factory(i18n, await importSnomedTestEdition(dir));
    await factory.load();
    provider = await factory.build(opContext, []);
  }, 120000);

  afterAll(() => {
    if (factory) factory.store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  async function lookupProperties(code) {
    const loc = await provider.locate(code);
    expect(loc.context).toBeTruthy();
    const params = [];
    await provider.extendLookup(loc.context, [], params);
    return params.filter(p => p.name === 'property');
  }

  function propertyPart(props, code) {
    const match = props.find(p => p.part.some(part => part.name === 'code' && part.valueCode === code));
    expect(match).toBeDefined();
    return match.part;
  }

  test('decimal concrete refinement emits valueDecimal instead of 4294967295 sentinel', async () => {
    // 763158003 |Medicinal product| : 1142135004 |Has presentation strength numerator value| = #500.0
    const props = await lookupProperties('763158003 : 1142135004 = #500.0');
    const part = propertyPart(props, '1142135004');
    const val = part.find(p => p.name === 'value');
    expect(val).toEqual({ name: 'value', valueDecimal: 500 });
    expect(JSON.stringify(props)).not.toContain('4294967295');
  });

  test('integer concrete refinement emits valueInteger instead of 4294967295 sentinel', async () => {
    // 763158003 |Medicinal product| : 1142139005 |Count of base of active ingredient| = #1
    const props = await lookupProperties('763158003 : 1142139005 = #1');
    const part = propertyPart(props, '1142139005');
    const val = part.find(p => p.name === 'value');
    expect(val).toEqual({ name: 'value', valueInteger: 1 });
    expect(JSON.stringify(props)).not.toContain('4294967295');
  });

  test('grouped concrete decimal refinement emits valueDecimal', async () => {
    const props = await lookupProperties('763158003 : { 1142135004 = #250.5 }');
    const part = propertyPart(props, '1142135004');
    const val = part.find(p => p.name === 'value');
    expect(val).toEqual({ name: 'value', valueDecimal: 250.5 });
  });

  test('concept-valued refinement still emits valueCode', async () => {
    const props = await lookupProperties('763158003 : 411116001 = 420692007');
    const part = propertyPart(props, '411116001');
    const val = part.find(p => p.name === 'value');
    expect(val).toEqual({ name: 'value', valueCode: '420692007' });
  });
});
