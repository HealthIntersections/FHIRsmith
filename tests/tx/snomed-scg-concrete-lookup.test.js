/**
 * Regression test for SNOMED CT SCG concrete refinement values in $lookup
 * (SnomedProvider._addRefinementProperty).
 *
 * Concrete values (#500.0, #1, "text") have NO_REFERENCE (0xFFFFFFFF) instead
 * of a concept reference, so calling this.code(value) emitted
 * `{ name: 'value', valueCode: '4294967295' }` instead of typed
 * valueDecimal / valueInteger / valueString properties.
 */

const fs = require('fs');
const path = require('path');
const { SnomedFileReader } = require('../../tx/sct/structures');
const { SnomedServices, SnomedProvider } = require('../../tx/cs/cs-snomed');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');

const committedCachePath = path.resolve(__dirname, '../../tx/data/snomed-testing.cache');

describe('SNOMED SCG concrete refinement values in extendLookup', () => {
  if (!fs.existsSync(committedCachePath)) {
    test.skip('needs the SNOMED CT test cache', () => {});
    return;
  }
  let provider;

  beforeAll(async () => {
    const langDefs = await TestUtilities.loadLanguageDefinitions();
    const i18n = await TestUtilities.loadTranslations(langDefs);
    const opContext = new OperationContext('en', i18n);
    const data = await new SnomedFileReader(committedCachePath).loadSnomedData();
    const sct = new SnomedServices(data);
    provider = new SnomedProvider(opContext, [], sct);
  }, 120000);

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
