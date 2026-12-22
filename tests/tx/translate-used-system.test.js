const TranslateWorker = require('../../tx/workers/translate');

/**
 * #546: a $translate that consults more than one of a code system's implicit maps (OMOP's maps-to
 * and maps-to-value, say) calls translateUsingCodeSystem once for each: the code system is still
 * reported once (used-system), and so is each map that gave a translation (used-conceptmap).
 *
 * Called through the prototype, with a code system that gives a translation from each map.
 */

const OMOP = 'https://fhir-terminology.ohdsi.org';
const CM = 'https://fhir-terminology.ohdsi.org/ConceptMap/';

function worker() {
  const w = Object.create(TranslateWorker.prototype);
  w.opContext = { registerProvider() {} };
  w.provider = { getFhirVersion: () => '5.0.0' };
  return w;
}

/** an implicit map of the code system: each gives one translation, with the map named */
function implicitMap(name, target, map = `${CM}${name}|20260829`) {
  const prov = {
    system: () => OMOP,
    version: () => '20260829',
    getTranslations: async () => [{ map, system: OMOP, code: target, relationship: 'equivalent' }],
  };
  return { url: `${CM}${name}`, vurl: `${CM}${name}|20260829`, jsonObj: { internalSource: { build: async () => prov } } };
}

describe('$translate over a code system\'s implicit maps (#546)', () => {
  test('two maps of one code system: used-system once, each map once', async () => {
    const w = worker();
    const output = [];
    const coding = { system: OMOP, code: '4077225' };
    expect(await w.translateUsingCodeSystem(implicitMap('maps-to', '4148407'), coding, OMOP, {}, output, false)).toBe(true);
    expect(await w.translateUsingCodeSystem(implicitMap('maps-to-value', '4265600'), coding, OMOP, {}, output, false)).toBe(true);
    expect(output.filter(o => o.name === 'used-system')).toEqual([{ name: 'used-system', valueUri: `${OMOP}|20260829` }]);
    expect(output.filter(o => o.name === 'used-conceptmap').map(o => o.valueUri)).toEqual([`${CM}maps-to|20260829`, `${CM}maps-to-value|20260829`]);
    expect(output.filter(o => o.name === 'match').map(o => o.part.find(p => p.name === 'concept').valueCoding.code)).toEqual(['4148407', '4265600']);
  });

  test('the same map named by two calls (or already reported): once', async () => {
    const w = worker();
    const output = [{ name: 'used-conceptmap', valueUri: `${CM}maps-to|20260829` }];
    const coding = { system: OMOP, code: '4077225' };
    await w.translateUsingCodeSystem(implicitMap('maps-to', '4148407'), coding, OMOP, {}, output, false);
    await w.translateUsingCodeSystem(implicitMap('maps-to', '4148407'), coding, OMOP, {}, output, false);
    expect(output.filter(o => o.name === 'used-conceptmap')).toHaveLength(1);
    expect(output.filter(o => o.name === 'used-system')).toHaveLength(1);
  });
});
