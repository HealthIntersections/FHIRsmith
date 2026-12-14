const { convertResourceToR5, convertResourceToR5Async, convertResourceFromR5 } = require('../../tx/xversion/xv-resource');
const { EXPANSION_STEP } = require('../../tx/xversion/xv-valueset');

/**
 * Cross-version conversion tests, focused on resources that omit optional
 * properties the converters previously assumed were present:
 *   - ValueSet without `compose` (expansion-only)
 *   - Parameters without a `parameter` array (empty Parameters)
 *   - Bundle entries without a `resource` (request/response/search-only)
 * Plus "still works" cases to ensure the added guards didn't change normal
 * conversion behaviour.
 */

describe('xversion — ValueSet without compose (the reported bug)', () => {
  test('expansion-only ValueSet converts R4 -> R5 without throwing', () => {
    const vs = { resourceType: 'ValueSet', url: 'http://x', expansion: { contains: [{ system: 's', code: 'a' }] } };
    let out;
    expect(() => { out = convertResourceToR5(vs, '4.0'); }).not.toThrow();
    expect(out.resourceType).toBe('ValueSet');
    expect(out.expansion.contains).toHaveLength(1);
  });

  test('expansion-only ValueSet converts R3 -> R5 without throwing', () => {
    const vs = { resourceType: 'ValueSet', url: 'http://x', expansion: { contains: [] } };
    expect(() => convertResourceToR5(vs, '3.0')).not.toThrow();
  });

  test('ValueSet with neither compose nor expansion converts without throwing', () => {
    expect(() => convertResourceToR5({ resourceType: 'ValueSet', url: 'http://x' }, '4.0')).not.toThrow();
  });

  test('ValueSet WITH compose still converts (guard did not skip real work)', () => {
    const vs = {
      resourceType: 'ValueSet',
      compose: { include: [{ system: 's', filter: [{ property: 'p', op: 'is-a', value: 'v' }] }] }
    };
    const out = convertResourceToR5(vs, '4.0');
    expect(out.compose.include[0].filter[0].op).toBe('is-a');
  });

  test('R5-only filter operator is moved to an extension when targeting R4', () => {
    const vs = {
      resourceType: 'ValueSet',
      compose: { include: [{ system: 's', filter: [{ property: 'p', op: 'child-of', value: 'v' }] }] }
    };
    const out = convertResourceFromR5(vs, '4.0');
    const filter = out.compose.include[0].filter[0];
    expect(filter.op).toBeUndefined();
    expect(filter._op).toBeDefined();
    // _op is a FHIR primitive-element extension: { extension: [ { url, valueCode } ] }
    expect(Array.isArray(filter._op.extension)).toBe(true);
    expect(filter._op.extension[0].url).toBe('http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.compose.include.filter.op');
    expect(filter._op.extension[0].valueCode).toBe('child-of');
  });
});

describe('xversion — filter op _op extension is a well-formed primitive extension', () => {
  const OP_EXT_URL = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.compose.include.filter.op';

  // Assert the FHIR-correct shape: { extension: [ { url, valueCode } ] }
  function expectWellFormedOp(filter, expectedCode) {
    expect(filter.op).toBeUndefined();
    expect(filter._op).toBeDefined();
    expect(Array.isArray(filter._op.extension)).toBe(true);
    expect(filter._op.extension).toHaveLength(1);
    expect(filter._op.extension[0].url).toBe(OP_EXT_URL);
    expect(filter._op.extension[0].valueCode).toBe(expectedCode);
    // the URL must NOT be sitting directly on _op (the original bug)
    expect(typeof filter._op.extension).not.toBe('string');
  }

  test('R5 -> R4 include filter (R5-only op)', () => {
    const vs = { resourceType: 'ValueSet', compose: { include: [{ system: 's', filter: [{ property: 'p', op: 'child-of', value: 'v' }] }] } };
    const out = convertResourceFromR5(vs, '4.0');
    expectWellFormedOp(out.compose.include[0].filter[0], 'child-of');
  });

  test('R5 -> R4 exclude filter (R5-only op)', () => {
    const vs = { resourceType: 'ValueSet', compose: { exclude: [{ system: 's', filter: [{ property: 'p', op: 'child-of', value: 'v' }] }] } };
    const out = convertResourceFromR5(vs, '4.0');
    expectWellFormedOp(out.compose.exclude[0].filter[0], 'child-of');
  });

  test('R5 -> R3 include filter (op not R3-compatible)', () => {
    const vs = { resourceType: 'ValueSet', compose: { include: [{ system: 's', filter: [{ property: 'p', op: 'descendent-leaf', value: 'v' }] }] } };
    const out = convertResourceFromR5(vs, '3.0');
    expectWellFormedOp(out.compose.include[0].filter[0], 'descendent-leaf');
  });

  test('R5 -> R3 exclude filter (op not R3-compatible)', () => {
    const vs = { resourceType: 'ValueSet', compose: { exclude: [{ system: 's', filter: [{ property: 'p', op: 'descendent-leaf', value: 'v' }] }] } };
    const out = convertResourceFromR5(vs, '3.0');
    expectWellFormedOp(out.compose.exclude[0].filter[0], 'descendent-leaf');
  });

  test('R5 -> R3: generalizes is an STU3 operator, and stays as it is', () => {
    const vs = { resourceType: 'ValueSet', compose: { include: [{ system: 's', filter: [{ property: 'p', op: 'generalizes', value: 'v' }] }] } };
    const out = convertResourceFromR5(vs, '3.0');
    expect(out.compose.include[0].filter[0]).toEqual({ property: 'p', op: 'generalizes', value: 'v' });
  });
});

describe('xversion — Parameters without a parameter array', () => {
  test('empty Parameters converts R4 -> R5 without throwing', () => {
    expect(() => convertResourceToR5({ resourceType: 'Parameters' }, '4.0')).not.toThrow();
  });

  test('empty Parameters converts R5 -> R4 without throwing', () => {
    expect(() => convertResourceFromR5({ resourceType: 'Parameters' }, '4.0')).not.toThrow();
  });

  test('empty Parameters converts R5 -> R3 without throwing', () => {
    expect(() => convertResourceFromR5({ resourceType: 'Parameters' }, '3.0')).not.toThrow();
  });

  test('R5 Parameters with a match param but no parameter array does not throw', () => {
    // Exercises the R5->R5 match-fixing clone path
    expect(() => convertResourceToR5({ resourceType: 'Parameters' }, '5.0')).not.toThrow();
  });

  test('Parameters WITH parameters still converts a nested resource', () => {
    const params = {
      resourceType: 'Parameters',
      parameter: [{ name: 'tx-resource', resource: { resourceType: 'ValueSet', expansion: { contains: [] } } }]
    };
    const out = convertResourceToR5(params, '4.0');
    expect(out.parameter[0].resource.resourceType).toBe('ValueSet');
  });

  test('R5 -> R4 converts a match relationship to a legacy equivalence', () => {
    const params = {
      resourceType: 'Parameters',
      parameter: [{ name: 'match', part: [{ name: 'relationship', valueCode: 'source-is-narrower-than-target' }] }]
    };
    const out = convertResourceFromR5(params, '4.0');
    const equ = out.parameter[0].part.find(p => p.name === 'equivalence');
    expect(equ).toBeDefined();
    expect(equ.valueCode).toBe('wider');
    // relationship is removed in R4
    expect(out.parameter[0].part.find(p => p.name === 'relationship')).toBeUndefined();
  });
});

describe('xversion — Bundle entries without a resource', () => {
  test('request-only entry converts R4 -> R5 without throwing', () => {
    const bundle = { resourceType: 'Bundle', type: 'batch', entry: [{ request: { method: 'GET', url: 'ValueSet' } }] };
    expect(() => convertResourceToR5(bundle, '4.0')).not.toThrow();
  });

  test('request-only entry converts R5 -> R4 and is preserved', () => {
    const bundle = { resourceType: 'Bundle', type: 'batch', entry: [{ request: { method: 'GET', url: 'ValueSet' } }] };
    const out = convertResourceFromR5(bundle, '4.0');
    expect(out.entry).toHaveLength(1);
    expect(out.entry[0].request.url).toBe('ValueSet');
    expect(out.entry[0].resource).toBeUndefined();
  });

  test('Bundle without an entry array converts without throwing', () => {
    expect(() => convertResourceToR5({ resourceType: 'Bundle', type: 'searchset' }, '4.0')).not.toThrow();
  });

  test('entry WITH a resource still has that resource converted', () => {
    const bundle = {
      resourceType: 'Bundle', type: 'collection',
      entry: [{ resource: { resourceType: 'ValueSet', compose: { include: [{ system: 's' }] } } }]
    };
    const out = convertResourceFromR5(bundle, '4.0');
    expect(out.entry[0].resource.resourceType).toBe('ValueSet');
    expect(out.entry[0].resource.compose.include[0].system).toBe('s');
  });
});

describe('xversion — dispatcher passthrough', () => {
  test('an undefined resource passes through both directions without throwing', () => {
    expect(() => convertResourceToR5(undefined, '4.0')).not.toThrow();
    expect(() => convertResourceFromR5(undefined, '4.0')).not.toThrow();
    expect(convertResourceToR5(undefined, '4.0')).toBeUndefined();
  });

  test('a resource with no resourceType is returned unchanged', () => {
    const obj = { foo: 'bar' };
    expect(convertResourceToR5(obj, '4.0')).toBe(obj);
  });

  test('R5 source/target is a no-op passthrough', () => {
    const vs = { resourceType: 'ValueSet', url: 'http://x' };
    expect(convertResourceToR5(vs, '5.0')).toBe(vs);
    expect(convertResourceFromR5(vs, '5.0')).toBe(vs);
  });
});

describe('xversion — CodeSystem filter operator down-conversion (issue #251 part 1)', () => {
  function cs(operators) {
    return { resourceType: 'CodeSystem', url: 'http://x', status: 'active',
      content: 'complete', filter: [{ code: 'concept', description: 'd', operator: operators, value: 'v' }] };
  }

  test('R5 -> R4 keeps generalizes (valid R4) and strips child-of / descendent-leaf (R5-only)', () => {
    const out = convertResourceFromR5(cs(['is-a', 'generalizes', 'child-of', 'descendent-leaf']), '4.0');
    expect(out.filter[0].operator).toEqual(['is-a', 'generalizes']);
  });

  test('R5 -> R4 leaves an all-valid-R4 filter untouched', () => {
    const out = convertResourceFromR5(cs(['=', 'is-a', 'descendent-of', 'is-not-a', 'regex', 'in', 'not-in', 'generalizes', 'exists']), '4.0');
    expect(out.filter[0].operator).toEqual(['=', 'is-a', 'descendent-of', 'is-not-a', 'regex', 'in', 'not-in', 'generalizes', 'exists']);
  });

  test('R5 -> R4 drops a filter whose operators are all R5-only', () => {
    const out = convertResourceFromR5(cs(['child-of', 'descendent-leaf']), '4.0');
    expect(out.filter || []).toHaveLength(0);
  });

  // STU3's filter-operator has the same nine operators as R4's, generalizes included
  // (https://hl7.org/fhir/STU3/codesystem-filter-operator.html): only R5's are dropped
  test('R5 -> R3 keeps only R3-compatible operators (generalizes is one; child-of is R5, so dropped)', () => {
    const out = convertResourceFromR5(cs(['is-a', 'regex', 'generalizes', 'child-of']), '3.0');
    expect(out.filter[0].operator).toEqual(['is-a', 'regex', 'generalizes']);
  });
});

describe('xversion — TerminologyCapabilities codeSystem.content (issue #251 part 2)', () => {
  const CONTENT_EXT = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-TerminologyCapabilities.codeSystem.content';

  test('R5 -> R4 moves content into the content extension', () => {
    const r5 = { resourceType: 'TerminologyCapabilities', status: 'active', codeSystem: [{ uri: 'http://x', content: 'complete' }] };
    const out = convertResourceFromR5(r5, '4.0');
    const c0 = out.codeSystem[0];
    expect(c0.content).toBeUndefined();
    expect(c0.extension.find(e => e.url === CONTENT_EXT).valueCode).toBe('complete');
  });

  test('R4 -> R5 lifts content from the extension and removes that extension', () => {
    const r4 = { resourceType: 'TerminologyCapabilities', status: 'active',
      codeSystem: [{ uri: 'http://x', extension: [{ url: CONTENT_EXT, valueCode: 'complete' }] }] };
    const out = convertResourceToR5(r4, '4.0');
    const c0 = out.codeSystem[0];
    expect(c0.content).toBe('complete');
    // the redundant content extension must be gone (the delete previously no-op'd)
    expect((c0.extension || []).some(e => e.url === CONTENT_EXT)).toBe(false);
  });

  test('R4 -> R5 preserves unrelated extensions while removing only the content one', () => {
    const r4 = { resourceType: 'TerminologyCapabilities', status: 'active',
      codeSystem: [{ uri: 'http://x', extension: [
        { url: 'http://other/ext', valueString: 'keep-me' },
        { url: CONTENT_EXT, valueCode: 'fragment' }
      ] }] };
    const out = convertResourceToR5(r4, '4.0');
    const c0 = out.codeSystem[0];
    expect(c0.content).toBe('fragment');
    expect(c0.extension).toEqual([{ url: 'http://other/ext', valueString: 'keep-me' }]);
  });

  test('round-trip R5 -> R4 -> R5 preserves codeSystem.content', () => {
    const r5 = { resourceType: 'TerminologyCapabilities', status: 'active', codeSystem: [{ uri: 'http://x', content: 'complete' }] };
    const r4 = convertResourceFromR5(JSON.parse(JSON.stringify(r5)), '4.0');
    const back = convertResourceToR5(r4, '4.0');
    expect(back.codeSystem[0].content).toBe('complete');
    expect((back.codeSystem[0].extension || []).some(e => e.url === CONTENT_EXT)).toBe(false);
  });
});

describe('xversion — ValueSet compose.property', () => {
  const COMPOSE_PROPERTY_EXT = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.compose.property';

  test('R5 -> R4 moves compose.property into the extension', () => {
    const r5 = { resourceType: 'ValueSet', status: 'active',
      compose: { property: ['status', 'definition'], include: [{ system: 'http://x' }] } };
    const out = convertResourceFromR5(r5, '4.0');
    expect(out.compose.property).toBeUndefined();
    expect(out.compose.extension.filter(e => e.url === COMPOSE_PROPERTY_EXT).map(e => e.valueString))
      .toEqual(['status', 'definition']);
  });

  test('R4 -> R5 lifts compose.property out of the extension and removes it', () => {
    const r4 = { resourceType: 'ValueSet', status: 'active',
      compose: { extension: [{ url: COMPOSE_PROPERTY_EXT, valueString: 'status' }], include: [{ system: 'http://x' }] } };
    const out = convertResourceToR5(r4, '4.0');
    expect(out.compose.property).toEqual(['status']);
    expect((out.compose.extension || []).some(e => e.url === COMPOSE_PROPERTY_EXT)).toBe(false);
  });

  test('R4 -> R5 preserves unrelated extensions while removing only the property ones', () => {
    const r4 = { resourceType: 'ValueSet', status: 'active',
      compose: { extension: [
        { url: 'http://other/ext', valueString: 'keep-me' },
        { url: COMPOSE_PROPERTY_EXT, valueString: 'definition' }
      ], include: [{ system: 'http://x' }] } };
    const out = convertResourceToR5(r4, '4.0');
    expect(out.compose.property).toEqual(['definition']);
    expect(out.compose.extension).toEqual([{ url: 'http://other/ext', valueString: 'keep-me' }]);
  });

  test('round-trip R5 -> R4 -> R5 preserves compose.property, in order', () => {
    const r5 = { resourceType: 'ValueSet', status: 'active',
      compose: { property: ['status', 'definition', '*'], include: [{ system: 'http://x' }] } };
    const r4 = convertResourceFromR5(JSON.parse(JSON.stringify(r5)), '4.0');
    const back = convertResourceToR5(r4, '4.0');
    expect(back.compose.property).toEqual(['status', 'definition', '*']);
    expect((back.compose.extension || []).some(e => e.url === COMPOSE_PROPERTY_EXT)).toBe(false);
  });

  test('a compose with no property is left alone in both directions', () => {
    const r5 = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: 'http://x' }] } };
    const r4 = convertResourceFromR5(JSON.parse(JSON.stringify(r5)), '4.0');
    expect(r4.compose.extension).toBeUndefined();
    expect(convertResourceToR5(r4, '4.0').compose).toEqual({ include: [{ system: 'http://x' }] });
  });
});

describe('xversion — ValueSet expansion from R4 (a stored expansion a client sends)', () => {
  const X = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.';
  // as the Java convertors (and valueSetFromR5) write it
  const r4 = () => ({ resourceType: 'ValueSet', status: 'active', expansion: {
    timestamp: '2026-12-01T00:00:00Z',
    extension: [
      { url: 'http://other/ext', valueString: 'keep-me' },
      { url: X + 'expansion.property', extension: [
        { url: 'code', valueCode: 'inactive' }, { url: 'uri', valueUri: 'http://hl7.org/fhir/concept-properties#inactive' }] },
      { url: X + 'expansion.property', extension: [{ url: 'code', valueCode: 'local' }] },
      { url: X + 'expansion.next', valueUri: 'http://x/next' }
    ],
    contains: [{ system: 'http://x', code: 'a',
      extension: [{ url: X + 'expansion.contains.property', extension: [{ url: 'code', valueCode: 'inactive' }, { url: 'value', valueBoolean: true }] }],
      designation: [{ value: 'A', extension: [{ url: X + 'compose.include.concept.designation.additionalUse', valueCoding: { system: 'http://snomed.info/sct', code: '900000000000013009' } }] }],
      contains: [{ system: 'http://x', code: 'a1',
        extension: [{ url: X + 'expansion.contains.property', extension: [{ url: 'code', valueCode: 'local' }, { url: 'value', valueCoding: { system: 'http://y', code: 'z' } }] }] }]
    }]
  } });

  test('R4 -> R5 lifts expansion.property, next, contains.property and additionalUse out of the extensions', () => {
    const out = convertResourceToR5(r4(), '4.0');
    expect(out.expansion.property).toEqual([
      { code: 'inactive', uri: 'http://hl7.org/fhir/concept-properties#inactive' }, { code: 'local' }]);
    expect(out.expansion.next).toBe('http://x/next');
    expect(out.expansion.extension).toEqual([{ url: 'http://other/ext', valueString: 'keep-me' }]);
    const a = out.expansion.contains[0];
    expect(a.property).toEqual([{ code: 'inactive', valueBoolean: true }]);
    expect(a.extension).toBeUndefined();
    expect(a.designation[0]).toEqual({ value: 'A', additionalUse: [{ system: 'http://snomed.info/sct', code: '900000000000013009' }] });
    expect(a.contains[0].property).toEqual([{ code: 'local', valueCoding: { system: 'http://y', code: 'z' } }]);
  });

  test('round trip R5 -> R4 -> R5', () => {
    const r5 = convertResourceToR5(r4(), '4.0');
    const back = convertResourceToR5(JSON.parse(JSON.stringify(convertResourceFromR5(r5, '4.0'))), '4.0');
    expect(back.expansion.property).toEqual(r5.expansion.property);
    expect(back.expansion.contains[0].property).toEqual(r5.expansion.contains[0].property);
    expect(back.expansion.contains[0].contains[0].property).toEqual(r5.expansion.contains[0].contains[0].property);
    expect(back.expansion.next).toBe('http://x/next');
  });

  test('an R3 expansion too', () => {
    expect(convertResourceToR5(r4(), '3.0').expansion.property.map(p => p.code)).toEqual(['inactive', 'local']);
  });
});

describe('xversion — a request body converted a piece at a time (convertResourceToR5Async)', () => {
  const X = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.';
  // an inline value set with a big expansion, as tx-resource in an R4 $validate-code
  const body = (n) => ({ resourceType: 'Parameters', parameter: [
    { name: 'coding', valueCoding: { system: 'http://x', code: 'c1' } },
    { name: 'valueSet', resource: { resourceType: 'ValueSet', url: 'http://x/vs', expansion: {
      extension: [{ url: X + 'expansion.property', extension: [{ url: 'code', valueCode: 'inactive' }] }],
      contains: Array.from({ length: n }, (_, i) => ({ system: 'http://x', code: 'c' + i,
        extension: [{ url: X + 'expansion.contains.property', extension: [{ url: 'code', valueCode: 'inactive' }, { url: 'value', valueBoolean: i % 2 === 0 }] }],
        contains: i % 100 === 0 ? [{ system: 'http://x', code: 'n' + i, designation: [{ value: 'N',
          extension: [{ url: X + 'compose.include.concept.designation.additionalUse', valueCoding: { system: 'http://snomed.info/sct', code: '900000000000013009' } }] }] }] : undefined }))
    } } }
  ] });

  test('the same result as convertResourceToR5', async () => {
    for (const v of ['4.0', '3.0']) {
      const sync = convertResourceToR5(body(2500), v);
      const async = await convertResourceToR5Async(body(2500), v, { yieldMs: 0, pause: async () => {} });
      expect(JSON.parse(JSON.stringify(async))).toEqual(JSON.parse(JSON.stringify(sync)));
    }
    const vs = convertResourceToR5(body(3), '4.0').parameter[1].resource;
    expect(vs.expansion.property).toEqual([{ code: 'inactive' }]);
    expect(vs.expansion.contains[0].property).toEqual([{ code: 'inactive', valueBoolean: true }]);
    expect(vs.expansion.contains[0].contains[0].designation[0].additionalUse).toEqual([{ system: 'http://snomed.info/sct', code: '900000000000013009' }]);
  });

  test('it gives other work a turn through a big expansion, in a Parameters and a Bundle', async () => {
    const items = 3 * EXPANSION_STEP + 50; // and the nested items (one per hundred)
    let pauses = 0;
    await convertResourceToR5Async(body(items), '4.0', { yieldMs: 0, pause: async () => { pauses++; } });
    expect(pauses).toBe(Math.floor((items + Math.ceil(items / 100)) / EXPANSION_STEP));

    pauses = 0;
    const bundle = { resourceType: 'Bundle', entry: [{ resource: body(items).parameter[1].resource }] };
    const out = await convertResourceToR5Async(bundle, '4.0', { yieldMs: 0, pause: async () => { pauses++; } });
    expect(pauses).toBe(3);
    expect(out.entry[0].resource.expansion.contains[7].property).toEqual([{ code: 'inactive', valueBoolean: false }]);
  });

  test('only when it has run for yieldMs', async () => {
    let pauses = 0;
    await convertResourceToR5Async(body(3 * EXPANSION_STEP), '4.0', { yieldMs: 60000, pause: async () => { pauses++; } });
    expect(pauses).toBe(0);
  });

  test('by default with a setImmediate, so a timer queued before it runs in the middle', async () => {
    const order = [];
    setImmediate(() => order.push('other'));
    const run = convertResourceToR5Async(body(20 * EXPANSION_STEP), '4.0', { yieldMs: 0 }).then(() => order.push('converted'));
    await run;
    expect(order).toEqual(['other', 'converted']);
  });

  test('R5, no resource, and other resources pass as convertResourceToR5 does', async () => {
    const r5 = body(10);
    expect(await convertResourceToR5Async(r5, '5.0')).toBe(r5);
    expect(await convertResourceToR5Async(null, '4.0')).toBeNull();
    const form = { code: 'x' };
    expect(await convertResourceToR5Async(form, '4.0')).toBe(form);
    const cs = { resourceType: 'CodeSystem', identifier: { system: 'http://x', value: '1' } };
    expect((await convertResourceToR5Async(cs, '3.0')).identifier).toEqual([{ system: 'http://x', value: '1' }]);
  });
});
