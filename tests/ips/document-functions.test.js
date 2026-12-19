//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath engine's document functions (Java's DocumentFunctions:
 * library/fhir/fhirpath/fhirpath-documents.js) on IPS documents, as the clinical profiles' rules
 * use them (ips/pipeline.js evaluateRule, on the R4 definitions): section(), entry(),
 * resources(), entryIn(), resourcesIn(), isKnown(), hasData() and sameSubject().
 */

const { testStructures } = require('../helpers/fhir-structures');
const { evaluateRule } = require('../../ips/pipeline');
const { inBundle } = require('../../ips/structure');

const L = 'http://loinc.org';
const S = 'http://snomed.info/sct';
const cc = (system, code) => ({ coding: [{ system, code }] });

let structures = null;

beforeAll(async () => {
  structures = await testStructures('r4');
}, 120000);

/** The result as plain values: System values as JS values, FHIR primitives as their JSON values, the rest as their JSON */
function plain(items) {
  return items.map(e => {
    if (e.isSystem()) {
      return ['Boolean', 'Integer'].includes(e.systemType()) ? e.value : e.primitiveValue();
    }
    return e.isPrimitive() ? e.value : e.json;
  });
}

const evaluate = async (resource, expression, options) => plain(await evaluateRule(structures, resource, expression, options));

// problems (two, one nested under medications too), medications, immunizations, and a
// results section whose entries are referenced in each of the ways a Bundle allows
function doc() {
  return {
    resourceType: 'Bundle', type: 'document',
    entry: [
      { fullUrl: 'urn:uuid:comp', resource: { resourceType: 'Composition', id: 'comp',
        contained: [{ resourceType: 'Observation', id: 'inner', code: cc(L, '2345-7') }],
        section: [
          { code: cc(L, '11450-4'), entry: [{ reference: 'urn:uuid:p1' }, { reference: 'urn:uuid:p2' }] },
          { code: cc(L, '10160-0'), entry: [{ reference: 'urn:uuid:m1' }, { reference: 'urn:uuid:m2' }],
            section: [{ code: cc(L, '11450-4'), entry: [{ reference: 'urn:uuid:p1' }] }] },
          { code: cc(L, '11369-6'), entry: [{ reference: 'urn:uuid:i1' }] },
          { code: cc(L, '30954-2'), entry: [{ reference: '#inner' }, { reference: 'urn:uuid:missing' }, { reference: 'Observation/elsewhere' }] }
        ] } },
      { fullUrl: 'urn:uuid:p1', resource: { resourceType: 'Condition', code: cc(S, '38341003') } },
      { fullUrl: 'urn:uuid:p2', resource: { resourceType: 'Condition', code: cc(S, '44054006') } },
      { fullUrl: 'urn:uuid:m1', resource: { resourceType: 'MedicationStatement', medicationCodeableConcept: cc(S, '774421004') } },
      { fullUrl: 'urn:uuid:m2', resource: { resourceType: 'MedicationStatement', medicationReference: { reference: 'urn:uuid:med' } } },
      { fullUrl: 'urn:uuid:med', resource: { resourceType: 'Medication', code: cc(S, '774421004') } },
      { fullUrl: 'urn:uuid:i1', resource: { resourceType: 'Immunization', vaccineCode: cc(S, '836377006') } }
    ]
  };
}
const ev = (expr, res = doc(), options) => evaluate(res, expr, options);

describe('section()', () => {
  test('finds the sections with the code, nested ones too', async () => {
    expect(await ev(`section('${L}', '11450-4', 0, '*').count()`)).toEqual([2]);
    // without bounds, one such section (as the Java DocumentFunctions): there are two, so none
    expect(await ev(`section('${L}', '11450-4')`)).toEqual([]);
    expect(await ev(`section('${L}', '10160-0').entry.reference`)).toEqual(['urn:uuid:m1', 'urn:uuid:m2']);
    expect(await ev(`section('${L}', '99999-9')`)).toEqual([]);
    expect(await ev(`section('http://other', '11450-4')`)).toEqual([]);
  });

  test('all or nothing for each input, by min..max', async () => {
    expect(await ev(`section('${L}', '11450-4', 1, 1)`)).toEqual([]);
    expect(await ev(`section('${L}', '11450-4', 1, 2).count()`)).toEqual([2]);
    expect(await ev(`section('${L}', '11450-4', 3, '*')`)).toEqual([]);
    expect(await ev(`section('${L}', '10160-0', 1, 1).exists()`)).toEqual([true]);
  });

  test('takes Compositions; anything else is passed over', async () => {
    expect(await ev(`entry.resource.ofType(Composition).section('${L}', '10160-0').count()`)).toEqual([1]);
    expect(await evaluate(doc().entry[0].resource, `section('${L}', '11450-4', 0, '*').count()`)).toEqual([2]);
    expect(await evaluate({ resourceType: 'Patient' }, `section('${L}', '11450-4')`)).toEqual([]);
    expect(await evaluate({ resourceType: 'Bundle', type: 'collection' }, `section('${L}', '11450-4')`)).toEqual([]);
  });

  test('bad bounds are errors', async () => {
    await expect(ev(`section('${L}', '11450-4', 2, 1)`)).rejects.toThrow(/needs a min that is a non-negative integer/);
    await expect(ev(`section('${L}', '11450-4', 1, 'x')`)).rejects.toThrow(/needs a min that is a non-negative integer/);
    await expect(ev(`section('${L}', '11450-4', 'a', 1)`)).rejects.toThrow();
  });
});

describe('entry()', () => {
  test('resolves the entries and matches their code, medicationCodeableConcept or vaccineCode', async () => {
    expect(await ev(`section('${L}', '11450-4', 0, '*').entry('${S}', '38341003').type().name`)).toEqual(['Condition', 'Condition']);
    expect(await ev(`section('${L}', '10160-0').entry('${S}', '774421004').type().name`)).toEqual(['MedicationStatement']);
    expect(await ev(`section('${L}', '11369-6').entry('${S}', '836377006').type().name`)).toEqual(['Immunization']);
    // what comes back can be navigated (a choice element by its FHIRPath name, as in Java)
    expect(await ev(`section('${L}', '10160-0').entry('${S}', '774421004').medication.coding.code`)).toEqual(['774421004']);
    expect(await ev(`section('${L}', '10160-0').entry('${S}', '774421004').medicationCodeableConcept`)).toEqual([]);
  });

  test('does not follow medicationReference', async () => {
    expect(await ev(`section('${L}', '10160-0').entry('${S}', '774421004', 2, 2)`)).toEqual([]);
  });

  test('all or nothing for each section, by min..max', async () => {
    // in the top problems section once, and in the nested one once
    expect(await ev(`section('${L}', '11450-4', 0, '*').entry('${S}', '38341003', 1, 1).count()`)).toEqual([2]);
    expect(await ev(`section('${L}', '11450-4', 0, '*').entry('${S}', '44054006', 1, 1).count()`)).toEqual([1]);
    expect(await ev(`section('${L}', '11450-4').entry('${S}', '44054006', 0, 0)`)).toEqual([]);
    expect(await ev(`section('${L}', '11450-4').entry('${S}', '38341003', 2, '*')`)).toEqual([]);
  });

  test('works on any section, not just section()\'s', async () => {
    expect(await ev(`entry.resource.ofType(Composition).section.entry('${S}', '836377006').type().name`)).toEqual(['Immunization']);
    expect(await ev(`entry.resource.ofType(Composition).section.section.entry('${S}', '38341003').count()`)).toEqual([1]);
    // a Composition on its own: its contained resources only
    const comp = doc().entry[0].resource;
    expect(plain(await evaluateRule(structures, comp, `section('${L}', '30954-2').entry('${L}', '2345-7').id`))).toEqual(['inner']);
    expect(await evaluate(comp, `section('${L}', '11450-4', 0, '*').entry('${S}', '38341003')`)).toEqual([]);
  });

  test('contained, missing and unresolvable references', async () => {
    expect(await ev(`section('${L}', '30954-2').entry('${L}', '2345-7').id`)).toEqual(['inner']);
  });

  test('relative references, against the Composition\'s base or by type and id', async () => {
    const rest = {
      resourceType: 'Bundle', type: 'document',
      entry: [
        { fullUrl: 'http://ex.org/fhir/Composition/c', resource: { resourceType: 'Composition', id: 'c', section: [{ code: cc(L, '11450-4'), entry: [{ reference: 'Condition/1' }, { reference: 'Condition/2/_history/3' }] }] } },
        { fullUrl: 'http://other.org/fhir/Condition/1', resource: { resourceType: 'Condition', id: '1', code: cc(S, 'x') } },
        { fullUrl: 'http://ex.org/fhir/Condition/1', resource: { resourceType: 'Condition', id: '1', code: cc(S, 'a') } },
        { fullUrl: 'http://ex.org/fhir/Condition/2', resource: { resourceType: 'Condition', id: '2', meta: { versionId: '3' }, code: cc(S, 'a') } }
      ]
    };
    expect(await ev(`section('${L}', '11450-4').entry('${S}', 'a').count()`, rest)).toEqual([2]);
    expect(await ev(`section('${L}', '11450-4').entry('${S}', 'x')`, rest)).toEqual([]);
    // no fullUrls (which a document must have): as in Java, nothing resolves
    const bare = structuredClone(rest);
    bare.entry.forEach(e => delete e.fullUrl);
    bare.entry.splice(1, 1);
    expect(await ev(`section('${L}', '11450-4').entry('${S}', 'a').count()`, bare)).toEqual([0]);
    // the structure view resolves them by type and id
    expect(inBundle(rest, 'Condition/1', 'http://ex.org/fhir/Composition/c').index).toBe(2);
    expect(inBundle(bare, 'Condition/1').index).toBe(1);
    expect(inBundle(bare, 'Condition/9')).toBeNull();
    expect(inBundle(bare, 'not a reference')).toBeNull();
  });
});

describe('resources()', () => {
  test('finds the resources in the document with the code, of a type when given', async () => {
    expect(await ev(`resources('${S}', '38341003').type().name`)).toEqual(['Condition']);
    expect(await ev(`resources('${S}', '774421004').type().name`)).toEqual(['MedicationStatement', 'Medication']);
    expect(await ev(`resources('${S}', '774421004', 'Medication').count()`)).toEqual([1]);
    expect(await ev(`resources('${S}', '836377006', 'Immunization').exists()`)).toEqual([true]);
    expect(await ev(`resources('${S}', '38341003', 'Observation')`)).toEqual([]);
    // what comes back can be navigated; the leading type name works as usual
    expect(await ev(`Bundle.resources('${S}', '38341003').code.coding.code`)).toEqual(['38341003']);
    expect(await ev(`Bundle.resources('${S}', '44054006').where(code.coding.exists()).count() = 1`)).toEqual([true]);
  });

  test('from inside the document, and once per document', async () => {
    expect(await ev(`entry.resource.ofType(Composition).resources('${S}', '38341003').count()`)).toEqual([1]);
    expect(await ev(`(entry.resource.ofType(Composition) | entry.resource.ofType(Condition)).resources('${S}', '38341003').count()`)).toEqual([1]);
    // a Composition on its own is in no document
    expect(await evaluate(doc().entry[0].resource, `resources('${S}', '38341003')`)).toEqual([]);
    await expect(ev(`resources('${S}', '38341003', 'not a type')`)).rejects.toThrow(/must be a resource type name/);
  });
});

describe('entryIn() and resourcesIn()', () => {
  const PROBLEMS = 'http://example.org/ValueSet/problems';
  const MEDS = 'http://example.org/ValueSet/meds';
  // what is in which value set
  const members = { [PROBLEMS]: ['38341003', '44054006'], [MEDS]: ['774421004'] };
  /** A terminology service that knows those value sets, and notes what it was asked */
  const terminology = (asked = []) => ({
    resolveValueSet: (engine, appContext, frame, url) => ({ resourceType: 'ValueSet', url }),
    validateCode: async (engine, appContext, frame, coded, vs) => {
      const codes = coded.json.coding.map(c => c.code);
      asked.push(`${vs.url}:${codes.join(',')}`);
      return { ok: (members[vs.url.split('|')[0]] || []).some(c => codes.includes(c)) };
    }
  });

  test('match by value set, asking only for what the rule reaches', async () => {
    const options = { terminology: terminology() };
    expect(await ev(`section('${L}', '11450-4', 0, '*').entryIn('${PROBLEMS}').count()`, doc(), options)).toEqual([3]);
    expect(await ev(`section('${L}', '11450-4', 0, '*').entryIn('${PROBLEMS}', 2, 2).count()`, doc(), options)).toEqual([2]);
    expect(await ev(`section('${L}', '11450-4').entryIn('${MEDS}')`, doc(), options)).toEqual([]);
    expect(await ev(`resourcesIn('${MEDS}').type().name`, doc(), options)).toEqual(['MedicationStatement', 'Medication']);
    expect(await ev(`resourcesIn('${MEDS}', 'Medication').count()`, doc(), options)).toEqual([1]);
    expect(await ev(`resourcesIn('${PROBLEMS}|2.0').count()`, doc(), options)).toEqual([2]);
    const asked = [];
    expect(await ev(`section('${L}', '10160-0').entryIn('${MEDS}', 1, 1).exists()`, doc(), { terminology: terminology(asked) })).toEqual([true]);
    // the medications section's two entries: one coded, one by reference (no code to ask about)
    expect(asked).toEqual([`${MEDS}:774421004`]);
  });

  test('what can\'t be answered, or used, is an error', async () => {
    // no terminology service: the value set can't be found
    await expect(ev(`resourcesIn('${MEDS}')`)).rejects.toThrow(/could not be found/);
    // one that can't answer
    const cannot = { ...terminology(), validateCode: async () => ({ ok: false, errorClass: 'NOSERVICE', message: 'the server is down' }) };
    await expect(ev(`resourcesIn('${MEDS}')`, doc(), { terminology: cannot })).rejects.toThrow(/could not determine whether a code is in the value set .*: the server is down/);
    await expect(ev("resourcesIn('not a canonical')", doc(), { terminology: terminology() })).rejects.toThrow(/must be a canonical URL/);
    await expect(ev(`section('${L}', '11450-4').entryIn('${MEDS}', 2, 1)`, doc(), { terminology: terminology() })).rejects.toThrow(/needs a min/);
  });
});

describe('the section checks: isKnown(), hasData(), sameSubject() - as the Java DocumentFunctionsSectionTests', () => {
  const ER = 'http://terminology.hl7.org/CodeSystem/list-empty-reason';
  const sec = (code, rest) => ({ code: { coding: [{ system: 'http://loinc.org', code }] }, ...rest });
  const reason = (code) => ({ emptyReason: { coding: [{ system: ER, code }] } });
  const doc = {
    resourceType: 'Bundle', type: 'document', entry: [
      {
        fullUrl: 'urn:uuid:c',
        resource: {
          resourceType: 'Composition', status: 'final', subject: { reference: 'urn:uuid:p' }, title: 'x',
          section: [
            sec('11450-4', { entry: [{ reference: 'urn:uuid:c1' }] }),
            sec('48765-2', reason('nilknown')),
            sec('10160-0', reason('notasked')),
            sec('46264-8', { text: { status: 'generated', div: '<div xmlns="http://www.w3.org/1999/xhtml">x</div>' } }),
            sec('11369-6', { emptyReason: { text: 'we didn\'t look' } }),
            sec('42348-3', { focus: { reference: 'urn:uuid:p' }, ...reason('nilknown') }),
            sec('18776-5', { focus: { reference: 'urn:uuid:other' }, ...reason('nilknown') }),
            sec('47519-4', { entry: [{ reference: 'urn:uuid:c1' }], section: [sec('30954-2', reason('withheld'))] })
          ]
        }
      },
      { fullUrl: 'urn:uuid:p', resource: { resourceType: 'Patient', name: [{ family: 'x' }] } },
      { fullUrl: 'urn:uuid:c1', resource: { resourceType: 'Condition', id: 'c1', code: { coding: [{ system: 'http://snomed.info/sct', code: '38341003' }] }, subject: { reference: 'urn:uuid:p' } } }
    ]
  };
  const s = (code) => `Bundle.section('http://loinc.org', '${code}')`;
  const cases = [
    [`${s('11450-4')}.isKnown()`, [true]], [`${s('48765-2')}.isKnown()`, [true]], [`${s('10160-0')}.isKnown()`, [false]],
    [`${s('46264-8')}.isKnown()`, [true]], [`${s('11369-6')}.isKnown()`, [false]], [`${s('30954-2')}.isKnown()`, [false]],
    [`${s('11450-4')}.hasData()`, [true]], [`${s('48765-2')}.hasData()`, [true]], [`${s('10160-0')}.hasData()`, [true]], [`${s('46264-8')}.hasData()`, [false]],
    [`${s('11450-4')}.sameSubject()`, [true]], [`${s('42348-3')}.sameSubject()`, [true]], [`${s('18776-5')}.sameSubject()`, [false]],
    ['Bundle.entry.resource.ofType(Condition).sameSubject()', [true]],
    [`${s('99999-9')}.isKnown()`, []], [`${s('99999-9')}.hasData()`, []],
    ['Bundle.entry.resource.ofType(Condition).isKnown()', [false]], ['Bundle.entry.resource.ofType(Condition).hasData()', [false]],
    [`${s('11450-4')}.where(isKnown() and hasData() and sameSubject()).exists()`, [true]],
    [`${s('46264-8')}.where(isKnown() and hasData()).exists()`, [false]],
    [`${s('18776-5')}.where(isKnown() and sameSubject()).exists()`, [false]],
    [`${s('11450-4')}.where(hasData()).entry('http://snomed.info/sct', '38341003').exists()`, [true]],
    // sections reached by ordinary navigation are sections too
    ["Bundle.entry.resource.ofType(Composition).section.where(code.coding.code = '10160-0').isKnown()", [false]]
  ];
  test.each(cases)('%s', async (expression, expected) => {
    expect(await evaluate(doc, expression)).toEqual(expected);
  });

  test('sameSubject(other): the subject of other; and on resources, a subject compared by reference, else identifier', async () => {
    expect(await evaluate(doc, `${s('18776-5')}.sameSubject(%resource.entry.resource.ofType(Condition))`)).toEqual([false]);
    expect(await evaluate(doc, `${s('42348-3')}.sameSubject(%resource.entry.resource.ofType(Condition))`)).toEqual([true]);
    // other given, but empty: empty
    expect(await evaluate(doc, `${s('42348-3')}.sameSubject({})`)).toEqual([]);
    const ids = (a, b) => ({
      resourceType: 'Bundle', type: 'document', entry: [
        { resource: { resourceType: 'Composition', subject: a, section: [] } },
        { resource: { resourceType: 'Observation', id: 'o', ...(b === undefined ? {} : { subject: b }) } }
      ]
    });
    const id = (value, system = 'http://x') => ({ identifier: { system, value } });
    const obs = 'Bundle.entry.resource.ofType(Observation).sameSubject()';
    expect(await evaluate(ids(id('1'), id('1')), obs)).toEqual([true]);
    expect(await evaluate(ids(id('1'), id('1', 'http://y')), obs)).toEqual([false]);
    expect(await evaluate(ids(id('1'), { display: 'x' }), obs)).toEqual([false]);
    expect(await evaluate(ids(id('1'), undefined), obs)).toEqual([]);
    // not a document: no Composition to compare with
    const notDoc = { ...ids(id('1'), id('1')), type: 'collection' };
    expect(await evaluate(notDoc, obs)).toEqual([]);
  });
});
