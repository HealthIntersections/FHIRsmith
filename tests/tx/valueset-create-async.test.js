'use strict';

// ValueSet.createAsync converts a value set to R5 a piece at a time, letting other requests run
// (tx.fhir.org, 2026-12: a $validate-code with a tx-resource value set whose R4 expansion had tens
// of thousands of codes held the event loop for 3.4 s converting it), and makes what new ValueSet does

const ValueSet = require('../../tx/library/valueset');

const PROP_EXT = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.expansion.contains.property';

function r4ValueSet(n) {
  const contains = [];
  for (let i = 0; i < n; i++) {
    contains.push({
      system: 'http://example.org/cs', code: 'c' + i, display: 'Concept ' + i,
      extension: [{ url: PROP_EXT, extension: [{ url: 'code', valueCode: 'rank' }, { url: 'value', valueInteger: i }] }],
    });
  }
  return {
    resourceType: 'ValueSet', url: 'http://example.org/vs', version: '1', status: 'active',
    compose: { include: [{ system: 'http://example.org/cs' }] },
    expansion: { timestamp: '2026-12-30T00:00:00Z', total: n, contains },
  };
}

describe('ValueSet.createAsync', () => {
  test('the same value set as new ValueSet, with pauses while it converts a big R4 expansion', async () => {
    const sync = new ValueSet(r4ValueSet(60000), 'R4');
    let pauses = 0;
    const t0 = performance.now();
    const vs = await ValueSet.createAsync(r4ValueSet(60000), 'R4', async () => {
      pauses++;
      await new Promise((resolve) => setImmediate(resolve));
    });
    const ms = performance.now() - t0;
    expect(vs).toBeInstanceOf(ValueSet);
    expect(vs.jsonObj).toEqual(sync.jsonObj);
    expect(vs.jsonObj.expansion.contains[5].property).toEqual([{ code: 'rank', valueInteger: 5 }]);
    expect(vs._conceptCount).toBe(sync._conceptCount);
    expect(vs._containsCount).toBe(sync._containsCount);
    expect(vs.id).toBe(sync.id);
    // it pauses every 10 ms of converting (where it took long enough to need one)
    if (ms > 40) expect(pauses).toBeGreaterThan(0);
  });

  test('R5 needs no conversion; and a pause is optional', async () => {
    const r5 = { resourceType: 'ValueSet', url: 'http://example.org/vs', status: 'active', compose: { include: [{ system: 'http://example.org/cs', concept: [{ code: 'a' }] }] } };
    const vs = await ValueSet.createAsync(r5, 'R5');
    expect(vs.jsonObj).toBe(r5);
    expect(vs._conceptCount).toBe(1);
    const r4 = await ValueSet.createAsync(r4ValueSet(3), 'R4');
    expect(r4.jsonObj.expansion.contains[2].property).toEqual([{ code: 'rank', valueInteger: 2 }]);
  });

  test('a value set that is not valid is refused as new ValueSet refuses it', async () => {
    await expect(ValueSet.createAsync({ resourceType: 'CodeSystem' }, 'R4')).rejects.toThrow(/resourceType must be "ValueSet"/);
  });
});
