// What VSAC's value sets are served with for the versions their includes and excludes name: not
// the release (the server may not have it), but a SNOMED CT edition is kept, and an include with
// no version gets the source's default for its code system (the library's defaultVersions)

const { VSACValueSetProvider } = require('../../tx/vs/vs-vsac');

const SCT = 'http://snomed.info/sct';
const US = `${SCT}/731000124108`;
const RXNORM = 'http://www.nlm.nih.gov/research/umls/rxnorm';

function provider(defaults) {
  const p = Object.create(VSACValueSetProvider.prototype);
  p.spaceId = 'vsac';
  p.recentValueSets = null;
  p._recentValueSets = () => ({ clear() {} });
  if (defaults) {
    p.setDefaultVersions(defaults);
  }
  return p;
}

function served(p, compose) {
  const vs = { jsonObj: { resourceType: 'ValueSet', id: 'x', url: 'http://cts.nlm.nih.gov/fhir/ValueSet/x', compose: JSON.parse(JSON.stringify(compose)) } };
  p._prepare(vs);
  const versions = (list) => (list || []).map(i => [i.system, i.version]);
  return { include: versions(vs.jsonObj.compose.include), exclude: versions(vs.jsonObj.compose.exclude) };
}

describe('VSAC: the versions of includes and excludes', () => {
  const compose = {
    include: [
      { system: RXNORM, version: '05062024' },
      { system: SCT, version: `${US}/version/20240301` },
      { system: SCT, version: `${SCT}/900000000000207008` },
      { system: SCT, version: 'http://snomed.info/xsct/31000003106/version/20250909' },
      { system: SCT },
      { system: SCT, version: 'March 2024' },
      { system: SCT, version: `${SCT}/not-a-module/version/20240301` },
      { system: 'http://loinc.org', version: `${US}/version/20240301` },
      { valueSet: ['http://cts.nlm.nih.gov/fhir/ValueSet/y'] }
    ],
    exclude: [{ system: SCT, version: `${US}/version/20240301` }, { system: RXNORM }]
  };

  test('a release is not kept, but the edition of SNOMED CT is', () => {
    expect(served(provider(), compose)).toEqual({
      include: [[RXNORM, undefined], [SCT, US], [SCT, `${SCT}/900000000000207008`], [SCT, 'http://snomed.info/xsct/31000003106'],
        [SCT, undefined], [SCT, undefined], [SCT, undefined], ['http://loinc.org', undefined], [undefined, undefined]],
      exclude: [[SCT, US], [RXNORM, undefined]]
    });
  });

  test('an include with no edition gets the default for its code system; one that names an edition keeps it', () => {
    expect(served(provider({ [SCT]: US, [RXNORM]: '11022026' }), compose)).toEqual({
      include: [[RXNORM, '11022026'], [SCT, US], [SCT, `${SCT}/900000000000207008`], [SCT, 'http://snomed.info/xsct/31000003106'],
        [SCT, US], [SCT, US], [SCT, US], ['http://loinc.org', undefined], [undefined, undefined]],
      exclude: [[SCT, US], [RXNORM, '11022026']]
    });
  });

  test('a value set with no compose, or odd entries in it, is left alone', () => {
    const p = provider({ [SCT]: US });
    const none = { jsonObj: { resourceType: 'ValueSet', id: 'x', url: 'http://example.org/x' } };
    expect(() => p._prepare(none)).not.toThrow();
    const odd = { jsonObj: { resourceType: 'ValueSet', id: 'x', url: 'http://example.org/x', compose: { include: [null, 'text', { system: 7, version: 9 }] } } };
    expect(() => p._prepare(odd)).not.toThrow();
    expect(odd.jsonObj.compose.include[2]).toEqual({ system: 7 });
  });

  test('other sources do not take default versions', () => {
    const { AbstractValueSetProvider } = require('../../tx/vs/vs-api');
    expect(() => AbstractValueSetProvider.prototype.setDefaultVersions.call({}, { [SCT]: US })).toThrow('does not take default code system versions');
  });
});
