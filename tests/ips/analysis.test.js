const { analyseDocument, earliest } = require('../../ips/analysis');
const { structureTree } = require('../../ips/structure');
const { testStructures } = require('../helpers/fhir-structures');

const NOW = Date.UTC(2026, 10, 1, 0, 0, 0);

// the R4 StructureDefinitions, which say which elements are dates
let structures = null;
beforeAll(async () => {
  structures = await testStructures('r4');
}, 120000);

const doc = (comp, ...rest) => ({ resourceType: 'Bundle', type: 'document', entry: [
  { fullUrl: 'urn:uuid:comp', resource: { resourceType: 'Composition', id: 'comp', status: 'final', title: 'IPS', subject: { reference: 'urn:uuid:p' },
    author: [{ reference: 'urn:uuid:dr' }], text: { status: 'generated', div: '<div>x</div>' }, ...comp } },
  { fullUrl: 'urn:uuid:p', resource: { resourceType: 'Patient', id: 'p', text: { status: 'generated', div: '<div>p</div>' } } },
  { fullUrl: 'urn:uuid:dr', resource: { resourceType: 'Practitioner', id: 'dr' } },
  ...rest] });
const entry = (resource) => ({ fullUrl: `urn:uuid:${resource.id}`, resource });
const section = (refs, more = {}) => ({ section: [{ title: 'S', entry: refs.map(r => ({ reference: `urn:uuid:${r}` })), ...more }] });
const texts = (fs) => fs.map(f => f.text || `${f.kind}:${f.url}@${f.path}:${f.found}`);
const kinds = (fs) => fs.map(f => f.kind);

describe('the structure tree', () => {
  test('an empty section says why, when its emptyReason does', () => {
    const top = structureTree(doc({ section: [
      { title: 'A', emptyReason: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/list-empty-reason', code: 'nilknown', display: 'Nil Known' }], text: 'none' } },
      { title: 'B', emptyReason: { text: 'Not recorded' } },
      { title: 'C', emptyReason: { coding: [{ code: 'notasked' }] } },
      { title: 'D' },
      { title: 'E', emptyReason: { coding: [{ code: 'nilknown', display: 'Nil Known' }] }, entry: [{ reference: 'urn:uuid:p' }] }
    ] }));
    const notes = top.children.filter(n => n.kind === 'section').map(n => n.note);
    expect(notes).toEqual(['empty because Nil Known', 'empty because Not recorded', 'empty because notasked', 'empty', '']);
  });
});

describe('the analysis', () => {
  test('a document with no Composition', async () => {
    expect(await analyseDocument({ resourceType: 'Bundle', entry: [] })).toBeNull();
  });

  test('nothing to say is All OK, with the narrative noted', async () => {
    const out = await analyseDocument(doc(), { structures, now: NOW });
    expect(out.items.e0).toEqual([{ kind: 'ok', text: 'All OK' }, { kind: 'negation', text: 'Negation: none observed' }, { kind: 'narrative', text: 'Has narrative (generated)' }]);
    expect(out.items.e1).toEqual([{ kind: 'ok', text: 'All OK' }, { kind: 'narrative', text: 'Has narrative (generated)' }]);
    expect(out.items.e2).toEqual([{ kind: 'ok', text: 'All OK' }, { kind: 'narrative', text: 'No narrative' }]);
    expect(out.counts).toEqual({ nodes: 3, ok: 3, extensions: 0, notFound: 0 });
  });

  test('extensions and modifier extensions, at any depth, looked up once each', async () => {
    const asked = [];
    const lookupExtension = async (url) => {
      asked.push(url);
      return url === 'http://x.org/known' ? { title: 'Known', description: 'A known extension' } : null;
    };
    const out = await analyseDocument(doc({}, entry({ resourceType: 'Patient', id: 'q' })), { structures, now: NOW, lookupExtension });
    expect(out.items.e1.length).toBe(2);
    const d = doc({ subject: { reference: 'urn:uuid:p' } });
    d.entry[1].resource = {
      ...d.entry[1].resource,
      extension: [{ url: 'http://x.org/known' }, { url: 'http://x.org/complex', extension: [{ url: 'part', valueString: 'a' }] }],
      modifierExtension: [{ url: 'http://x.org/mod' }],
      _birthDate: { extension: [{ url: 'http://x.org/known' }] },
      name: [{ family: 'X', extension: [{ url: 'http://x.org/other' }] }],
      text: { status: 'generated', div: '<div>p</div>', extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/textLink' }] }
    };
    const out2 = await analyseDocument(d, { structures, now: NOW, lookupExtension });
    expect(out2.items.e1.filter(f => f.url).map(f => [f.kind, f.url, f.path, f.found])).toEqual([
      ['extension', 'http://x.org/known', 'Patient', true],
      ['extension', 'http://x.org/complex', 'Patient', false],
      ['modifier', 'http://x.org/mod', 'Patient', false],
      ['extension', 'http://x.org/known', 'Patient.birthDate', true],
      ['extension', 'http://x.org/other', 'Patient.name[0]', false]
    ]);
    expect(out2.items.e1[0]).toMatchObject({ title: 'Known', description: 'A known extension' });
    expect(asked.filter(u => u === 'http://x.org/known').length).toBe(1);
    expect(out2.counts).toMatchObject({ extensions: 5, notFound: 3 });
  });

  test('a primitive with an extension instead of a value', async () => {
    const DAR = 'http://hl7.org/fhir/StructureDefinition/data-absent-reason';
    const d = doc(section(['o']), entry({ resourceType: 'Observation', id: 'o', status: 'final', subject: { reference: 'urn:uuid:p' },
      _effectiveDateTime: { extension: [{ url: DAR, valueCode: 'unknown' }] },
      // a value and an extension: fine
      issued: '2026-01-01T00:00:00Z', _issued: { extension: [{ url: 'http://x.org/e' }] },
      // only an id: not an extension
      _status: { id: 's1' } }));
    d.entry[1].resource.name = [{ given: ['Jo', null], _given: [null, { extension: [{ url: DAR, valueCode: 'masked' }] }] }];
    const out = await analyseDocument(d, { structures, now: NOW });
    const missing = (fs) => fs.filter(f => /^There is no value/.test(f.text || '')).map(f => f.text);
    expect(missing(out.items.e1)).toEqual([`There is no value at "Patient.name[0].given[1]" - instead, the extension ${DAR} is found. Check that this is truly necessary - such values are often misinterpreted`]);
    expect(missing(out.items.e3)).toEqual([`There is no value at "Observation.effectiveDateTime" - instead, the extension ${DAR} is found. Check that this is truly necessary - such values are often misinterpreted`]);
    expect(out.items.e3.find(f => /^There is no value/.test(f.text || '')).kind).toBe('attention');
  });

  test('implicitRules, inactive, entered in error, unknown and missing status', async () => {
    const out = await analyseDocument(doc(section(['a', 'b', 'c', 'd', 'e']),
      entry({ resourceType: 'Observation', id: 'a', implicitRules: 'http://x.org/rules', status: 'final', subject: { reference: 'urn:uuid:p' } }),
      entry({ resourceType: 'Condition', id: 'b', verificationStatus: { coding: [{ code: 'entered-in-error' }] }, subject: { reference: 'urn:uuid:p' } }),
      entry({ resourceType: 'Immunization', id: 'c', status: 'entered-in-error', patient: { reference: 'urn:uuid:p' } }),
      entry({ resourceType: 'Procedure', id: 'd', status: 'unknown', subject: { reference: 'urn:uuid:p' } }),
      entry({ resourceType: 'MedicationStatement', id: 'e', subject: { reference: 'urn:uuid:p' } })), { structures, now: NOW });
    expect(texts(out.items.e3)).toEqual(['implicitRules: http://x.org/rules', 'No narrative']);
    expect(kinds(out.items.e3)).toEqual(['modifier', 'narrative']);
    expect(texts(out.items.e4)).toEqual(['Entered in error (verificationStatus = entered-in-error)', 'No narrative']);
    expect(texts(out.items.e5)).toEqual(['Entered in error (status = entered-in-error)', 'No narrative']);
    expect(texts(out.items.e6)).toEqual(['Status unknown (status = unknown)', 'No narrative']);
    expect(texts(out.items.e7)).toEqual(['No status (a MedicationStatement should have one)', 'No narrative']);
    expect(kinds(out.items.e7)).toEqual(['status', 'narrative']);
    const inactive = await analyseDocument(doc({}), { structures, now: NOW });
    expect(inactive.items.e1[0].kind).toBe('ok');
    const d = doc();
    d.entry[2].resource.active = false;
    expect(texts((await analyseDocument(d, { structures, now: NOW })).items.e2)).toEqual(['Not active (active = false)', 'No narrative']);
  });

  test('a subject other than the document\'s, and a focus', async () => {
    const out = await analyseDocument(doc(section(['a', 'b', 'c', 'd']),
      // the same patient, by another form of reference: same
      entry({ resourceType: 'Condition', id: 'a', subject: { reference: 'Patient/p' } }),
      entry({ resourceType: 'Condition', id: 'b', subject: { reference: 'urn:uuid:other' } }),
      entry({ resourceType: 'AllergyIntolerance', id: 'c', patient: { reference: 'urn:uuid:p' } }),
      entry({ resourceType: 'Observation', id: 'd', status: 'final', subject: { reference: 'urn:uuid:p' }, focus: [{ reference: 'urn:uuid:other', display: 'Mum' }] })), { structures, now: NOW });
    expect(kinds(out.items.e3)).toEqual(['ok', 'narrative']);
    expect(texts(out.items.e4)).toEqual(['The subject (urn:uuid:other) is not the document\'s subject (urn:uuid:p)', 'No narrative']);
    expect(kinds(out.items.e4)).toEqual(['subject', 'narrative']);
    expect(kinds(out.items.e5)).toEqual(['ok', 'narrative']);
    expect(texts(out.items.e6)).toEqual(['Has a focus: urn:uuid:other "Mum"', 'No narrative']);
  });

  test('dates in the future, except in an Appointment', async () => {
    const out = await analyseDocument(doc(section(['a', 'b', 'c']),
      entry({ resourceType: 'Condition', id: 'a', subject: { reference: 'urn:uuid:p' }, onsetDateTime: '2027-01', recordedDate: '2026-10-31', note: [{ text: '2030-01-01' }] }),
      entry({ resourceType: 'Appointment', id: 'b', start: '2027-02-01T10:00:00Z' }),
      entry({ resourceType: 'Immunization', id: 'c', status: 'completed', patient: { reference: 'urn:uuid:p' }, occurrenceDateTime: '2026-11-01T09:00:00+10:00', protocolApplied: [{ doseNumberString: '2028' }] })), { structures, now: NOW });
    // a note's text is not a date, whatever it looks like
    expect(texts(out.items.e3)).toEqual(['A date in the future: Condition.onsetDateTime = 2027-01',
      'Condition.onsetDateTime (2027-01) is after the date it was recorded (Condition.recordedDate = 2026-10-31)', 'No narrative']);
    expect(kinds(out.items.e3)[0]).toBe('attention');
    expect(kinds(out.items.e4)).toEqual(['ok', 'narrative']);
    // 9am in Brisbane is 23:00 UTC the day before: not the future; a dose number of 2028 is not a date
    expect(kinds(out.items.e5)).toEqual(['ok', 'narrative']);
  });

  test('clinical dates after the date it was recorded', async () => {
    const out = await analyseDocument(doc(section(['a', 'b', 'c', 'd', 'e', 'f', 'g']),
      // an onset after it was recorded; a reaction too
      entry({ resourceType: 'AllergyIntolerance', id: 'a', patient: { reference: 'urn:uuid:p' }, onsetDateTime: '2026-05-02', recordedDate: '2026-05-01',
        reaction: [{ onset: '2026-04-01' }, { onset: '2026-06-01' }] }),
      // an observation issued before it was made
      entry({ resourceType: 'Observation', id: 'b', status: 'final', subject: { reference: 'urn:uuid:p' }, effectiveDateTime: '2026-03-01T10:00:00Z', issued: '2026-03-01T09:00:00Z' }),
      // the same day, partial dates, and no time zone: the benefit of the doubt
      entry({ resourceType: 'Condition', id: 'c', subject: { reference: 'urn:uuid:p' }, onsetDateTime: '2026-05-01T23:00:00', recordedDate: '2026-05-01' }),
      entry({ resourceType: 'Condition', id: 'd', subject: { reference: 'urn:uuid:p' }, onsetDateTime: '2026-05', recordedDate: '2026-05-01' }),
      // a period's end can be after; a statement of what's intended may be
      entry({ resourceType: 'MedicationStatement', id: 'e', status: 'active', subject: { reference: 'urn:uuid:p' }, effectivePeriod: { start: '2026-01-01', end: '2026-12-01' }, dateAsserted: '2026-02-01' }),
      entry({ resourceType: 'MedicationStatement', id: 'f', status: 'intended', subject: { reference: 'urn:uuid:p' }, effectivePeriod: { start: '2026-03-01' }, dateAsserted: '2026-02-01' }),
      // no record date: nothing to compare
      entry({ resourceType: 'Condition', id: 'g', subject: { reference: 'urn:uuid:p' }, onsetDateTime: '2026-05-02' })), { structures, now: NOW });
    const after = (k) => out.items[k].filter(f => f.kind === 'attention').map(f => f.text);
    expect(after('e3')).toEqual(['AllergyIntolerance.onsetDateTime (2026-05-02) is after the date it was recorded (AllergyIntolerance.recordedDate = 2026-05-01)',
      'AllergyIntolerance.reaction[1].onset (2026-06-01) is after the date it was recorded (AllergyIntolerance.recordedDate = 2026-05-01)']);
    expect(after('e4')).toEqual(['Observation.effectiveDateTime (2026-03-01T10:00:00Z) is after the date it was recorded (Observation.issued = 2026-03-01T09:00:00Z)']);
    for (const k of ['e5', 'e6', 'e7', 'e8', 'e9']) {
      expect(after(k)).toEqual([]);
    }
  });

  test('a section\'s entry recorded after the document\'s date, as the structure view has it', async () => {
    const { relativeAgeMarker } = require('../../ips/age');
    const entries = [
      // recorded the day after the document; and later the same day, with a time
      entry({ resourceType: 'Condition', id: 'a', subject: { reference: 'urn:uuid:p' }, recordedDate: '2026-06-02' }),
      entry({ resourceType: 'Observation', id: 'b', status: 'final', subject: { reference: 'urn:uuid:p' }, issued: '2026-06-01T12:00:00Z' }),
      // the same day (no time: no time zone can make it after), before, and no record date
      entry({ resourceType: 'Condition', id: 'c', subject: { reference: 'urn:uuid:p' }, recordedDate: '2026-06-01' }),
      entry({ resourceType: 'Condition', id: 'd', subject: { reference: 'urn:uuid:p' }, recordedDate: '2026-05-31' }),
      entry({ resourceType: 'Condition', id: 'e', subject: { reference: 'urn:uuid:p' }, onsetDateTime: '2026-01-01' }),
      // only meta.lastUpdated says when: it counts; and a request, whose dates may be in the future, was still written after the document
      entry({ resourceType: 'Immunization', id: 'f', status: 'completed', patient: { reference: 'urn:uuid:p' }, meta: { lastUpdated: '2026-07-01T00:00:00Z' } }),
      entry({ resourceType: 'MedicationRequest', id: 'g', status: 'active', intent: 'order', subject: { reference: 'urn:uuid:p' }, authoredOn: '2026-06-03' })
    ];
    const bundle = doc({ date: '2026-06-01T09:00:00Z', ...section(['a', 'b', 'c', 'd', 'e', 'f', 'g']) }, ...entries);
    const out = await analyseDocument(bundle, { structures, now: NOW });
    const after = (k) => out.items[k].filter(f => f.kind === 'attention').map(f => f.text);
    expect(after('e3')).toEqual(['Recorded after the document: Condition.recordedDate (2026-06-02) is after the document\'s date (Composition.date = 2026-06-01T09:00:00Z)']);
    expect(after('e4')).toEqual(['Recorded after the document: Observation.issued (2026-06-01T12:00:00Z) is after the document\'s date (Composition.date = 2026-06-01T09:00:00Z)']);
    expect(after('e5')).toEqual([]);
    expect(after('e6')).toEqual([]);
    expect(after('e7')).toEqual([]);
    expect(after('e8')).toEqual(['Recorded after the document: Immunization.meta.lastUpdated (2026-07-01T00:00:00Z) is after the document\'s date (Composition.date = 2026-06-01T09:00:00Z)']);
    expect(after('e9')).toEqual(['Recorded after the document: MedicationRequest.authoredOn (2026-06-03) is after the document\'s date (Composition.date = 2026-06-01T09:00:00Z)']);
    // it says so exactly when the structure view marks the entry "after document"
    entries.forEach((e, i) => {
      const { recordedOf } = require('../../ips/structure');
      const marked = relativeAgeMarker([recordedOf(e.resource)?.value || ''], '2026-06-01T09:00:00Z', 'entry').includes('after document');
      expect(after(`e${i + 3}`).length > 0).toBe(marked);
    });
    // the Patient and the author are not section entries; with no Composition.date, the Bundle's timestamp
    expect(after('e1')).toEqual([]);
    const stamped = await analyseDocument({ ...doc(section(['a']), entries[0]), timestamp: '2026-06-01T09:00:00Z' }, { structures, now: NOW });
    expect(stamped.items.e3.filter(f => f.kind === 'attention').map(f => f.text)).toEqual(
      ['Recorded after the document: Condition.recordedDate (2026-06-02) is after the document\'s date (Bundle.timestamp = 2026-06-01T09:00:00Z)']);
    // no document date: nothing to compare with
    const undated = await analyseDocument(doc(section(['a']), entries[0]), { structures, now: NOW });
    expect(undated.items.e3.filter(f => f.kind === 'attention')).toEqual([]);
  });

  test('dates about the future by their nature: period ends, expiry and due dates, schedules; and only real dates', async () => {
    const d = doc(section(['a', 'b', 'c']),
      entry({ resourceType: 'Immunization', id: 'a', status: 'completed', patient: { reference: 'urn:uuid:p' }, occurrenceDateTime: '2026-10-01',
        expirationDate: '2027-06-30', identifier: [{ value: '2030-05', period: { start: '2026-01-01', end: '2031-01-01' } }],
        extension: [{ url: 'http://x.org/next', valueDateTime: '2027-01-01' }] }),
      entry({ resourceType: 'MedicationStatement', id: 'b', status: 'active', subject: { reference: 'urn:uuid:p' },
        effectivePeriod: { start: '2026-01-01', end: '2027-12-31' }, dosage: [{ timing: { event: ['2027-01-01'], repeat: { boundsPeriod: { start: '2027-01-01' } } } }] }),
      entry({ resourceType: 'Goal', id: 'c', lifecycleStatus: 'completed', subject: { reference: 'urn:uuid:p' }, startDate: '2027-02-01', target: [{ dueDate: '2027-03-01' }] }));
    d.entry[1].resource.name = [{ family: 'X', period: { end: '2030-01-01' } }];
    const out = await analyseDocument(d, { structures, now: NOW });
    expect(kinds(out.items.e1)[0]).toBe('ok');
    expect(kinds(out.items.e3)).toEqual(['extension', 'narrative']);
    expect(kinds(out.items.e4)).toEqual(['ok', 'narrative']);
    // a completed goal that starts in the future; its due date is a due date
    expect(texts(out.items.e5)).toEqual(['A date in the future: Goal.startDate = 2027-02-01', 'No narrative']);
  });

  test('requests, plans and events still to come may be in the future; once over, they may not', async () => {
    const out = await analyseDocument(doc(section(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']),
      entry({ resourceType: 'ServiceRequest', id: 'a', status: 'active', subject: { reference: 'urn:uuid:p' }, occurrenceDateTime: '2027-01-01' }),
      entry({ resourceType: 'ServiceRequest', id: 'b', status: 'completed', subject: { reference: 'urn:uuid:p' }, occurrenceDateTime: '2027-01-01' }),
      entry({ resourceType: 'Procedure', id: 'c', status: 'preparation', subject: { reference: 'urn:uuid:p' }, performedDateTime: '2027-01-01' }),
      entry({ resourceType: 'Procedure', id: 'd', status: 'completed', subject: { reference: 'urn:uuid:p' }, performedDateTime: '2027-01-01' }),
      entry({ resourceType: 'CarePlan', id: 'e', status: 'active', subject: { reference: 'urn:uuid:p' }, period: { start: '2027-01-01' } }),
      entry({ resourceType: 'Goal', id: 'f', lifecycleStatus: 'active', subject: { reference: 'urn:uuid:p' }, startDate: '2027-01-01' }),
      entry({ resourceType: 'ImmunizationRecommendation', id: 'g', patient: { reference: 'urn:uuid:p' }, date: '2027-01-01' }),
      entry({ resourceType: 'Encounter', id: 'h', status: 'planned', subject: { reference: 'urn:uuid:p' }, period: { start: '2027-01-01' } }),
      entry({ resourceType: 'MedicationStatement', id: 'i', status: 'intended', subject: { reference: 'urn:uuid:p' }, effectiveDateTime: '2027-01-01' })), { structures, now: NOW });
    const future = (k) => out.items[k].filter(f => f.kind === 'attention').map(f => f.text);
    expect(future('e3')).toEqual([]);
    expect(future('e4')).toEqual(['A date in the future: ServiceRequest.occurrenceDateTime = 2027-01-01']);
    expect(future('e5')).toEqual([]);
    expect(future('e6')).toEqual(['A date in the future: Procedure.performedDateTime = 2027-01-01']);
    for (const k of ['e7', 'e8', 'e9', 'e10', 'e11']) {
      expect(future(k)).toEqual([]);
    }
  });

  test('a date with no time zone is in the future only if it is everywhere', () => {
    expect(earliest('2026-11-01')).toBe(Date.UTC(2026, 10, 1) - 14 * 3600000);
    expect(earliest('2026-11-01T10:00:00Z')).toBe(Date.UTC(2026, 10, 1, 10));
    expect(earliest('not a date')).toBeNull();
  });

  test('a Patient\'s links, and a Composition that is not final', async () => {
    const d = doc({ status: 'preliminary' }, entry({ resourceType: 'Patient', id: 'q' }));
    d.entry[1].resource.link = [{ other: { reference: 'urn:uuid:q' }, type: 'replaced-by' }, { other: { reference: 'Patient/zz' }, type: 'seealso' }];
    const out = await analyseDocument(d, { structures, now: NOW });
    expect(texts(out.items.e0)).toEqual(['The Composition\'s status is preliminary, not final', 'Negation: none observed', 'Has narrative (generated)']);
    expect(kinds(out.items.e0)[0]).toBe('attention');
    expect(texts(out.items.e1)).toEqual(['Linked (replaced-by) to urn:uuid:q', 'Linked (seealso) to Patient/zz - not in the document', 'Has narrative (generated)']);
  });

  test('sections: emptyReason, an author other than the container\'s, and the same checks otherwise', async () => {
    const d = doc({ section: [
      { title: 'A', emptyReason: { coding: [{ code: 'nilknown', display: 'Nil Known' }], text: 'none' }, extension: [{ url: 'http://x.org/s' }] },
      { title: 'B', author: [{ reference: 'urn:uuid:dr' }], text: { status: 'additional', div: '<div>b</div>' },
        section: [{ title: 'B1', author: [{ reference: 'urn:uuid:other' }], focus: { reference: 'urn:uuid:p' } }] },
      { title: 'C', author: [{ reference: 'urn:uuid:other' }] }
    ] });
    const out = await analyseDocument(d, { structures, now: NOW });
    const s = (p) => out.items[`s:Composition.${p}`];
    // the display for the code, before the text
    expect(texts(s('section[0]'))).toEqual(['Empty: Nil Known', 'extension:http://x.org/s@section:false', 'No narrative']);
    expect(kinds(s('section[1]'))).toEqual(['ok', 'narrative']);
    expect(texts(s('section[1]'))[1]).toBe('Has narrative (additional)');
    expect(texts(s('section[1].section[0]'))).toEqual(['The author (urn:uuid:other) is not the containing section\'s (urn:uuid:dr)', 'Has a focus: urn:uuid:p', 'No narrative']);
    expect(texts(s('section[2]'))).toEqual(['The author (urn:uuid:other) is not the Composition\'s (urn:uuid:dr)', 'No narrative']);
    // the Composition's own analysis leaves its sections out (but notes the emptyReason as how it does negation)
    expect(texts(out.items.e0)).toEqual(['All OK', 'Negation: section emptyReason (A: Nil Known)', 'Has narrative (generated)']);
  });

  test('each resource is analysed once, where it is first met; contained resources too', async () => {
    const out = await analyseDocument(doc(section(['m', 'p']),
      entry({ resourceType: 'MedicationStatement', id: 'm', status: 'active', subject: { reference: 'urn:uuid:p' }, medicationReference: { reference: '#med' },
        contained: [{ resourceType: 'Medication', id: 'med', implicitRules: 'http://x.org/r' }] })), { structures, now: NOW });
    expect(Object.keys(out.items).sort()).toEqual(['e0', 'e1', 'e2', 'e3', 'e3#med', 's:Composition.section[0]']);
    expect(texts(out.items['e3#med'])).toEqual(['implicitRules: http://x.org/r', 'No narrative']);
  });

  describe('SNOMED CT codes with no edition, when the nationality is unknown', () => {
    const SCT = 'http://snomed.info/sct';
    const condition = (id, coding) => entry({ resourceType: 'Condition', id, subject: { reference: 'urn:uuid:p' }, code: { coding: [coding] },
      text: { status: 'generated', div: '<div>c</div>' } });
    const d = () => doc(section(['c1', 'c2', 'c3']),
      condition('c1', { system: SCT, code: '38341003', display: 'Hypertension' }),
      condition('c2', { system: SCT, version: 'http://snomed.info/sct/32506021000036107', code: '44054006' }),
      condition('c3', { system: SCT, version: '20250131', code: '73211009', display: 'Diabetes mellitus' }));

    test('an error on the Composition, with the International Edition assumed', async () => {
      const out = await analyseDocument(d(), { structures, now: NOW, jurisdiction: null });
      expect(kinds(out.items.e0)).toEqual(['error', 'negation', 'narrative']);
      // a version that isn't an edition (a date) doesn't say which edition
      expect(texts(out.items.e0)[0]).toBe('2 SNOMED CT codes do not say which edition they are from (38341003 Hypertension, 73211009 Diabetes mellitus), ' +
        'and the jurisdiction of the document is unknown, so the edition cannot be worked out. The International Edition of SNOMED CT is assumed');
      expect(out.counts.ok).toBe(Object.values(out.items).filter(fs => fs[0].kind === 'ok').length);
    });

    test('not when the nationality is known, or not given, or every code names its edition', async () => {
      expect(kinds((await analyseDocument(d(), { structures, now: NOW, jurisdiction: 'AU' })).items.e0)).toEqual(['ok', 'negation', 'narrative']);
      expect(kinds((await analyseDocument(d(), { structures, now: NOW })).items.e0)).toEqual(['ok', 'negation', 'narrative']);
      const versioned = doc(section(['c1']), condition('c1', { system: SCT, version: 'http://snomed.info/sct/900000000000207008/version/20250201', code: '38341003' }));
      expect(kinds((await analyseDocument(versioned, { structures, now: NOW, jurisdiction: null })).items.e0)).toEqual(['ok', 'negation', 'narrative']);
    });

    test('named up to three, then counted', async () => {
      const codes = ['1', '2', '3', '4', '5'].map(n => condition(`c${n}`, { system: SCT, code: `10000${n}` }));
      const out = await analyseDocument(doc(section(codes.map(c => c.resource.id)), ...codes), { structures, now: NOW, jurisdiction: null });
      expect(texts(out.items.e0)[0]).toMatch(/^5 SNOMED CT codes do not say which edition they are from \(100001, 100002, 100003, and 2 more\)/);
    });
  });

  describe('negation: how the document says there is nothing to report', () => {
    const SCT = 'http://snomed.info/sct';
    const IPS = 'http://hl7.org/fhir/uv/ips/CodeSystem/absent-unknown-uv-ips';
    const nilKnown = { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/list-empty-reason', code: 'nilknown', display: 'Nil Known' }] };
    const allergy = (id, system, code, display) => entry({ resourceType: 'AllergyIntolerance', id, patient: { reference: 'urn:uuid:p' },
      code: { coding: [{ system, code, display }] }, text: { status: 'generated', div: '<div>a</div>' } });

    test('more than one approach: an emptyReason in one section, and a negation code in another', async () => {
      const out = await analyseDocument(doc({ section: [
        { title: 'Allergies', entry: [{ reference: 'urn:uuid:a' }] },
        { title: 'Problems', emptyReason: nilKnown }
      ] }, allergy('a', SCT, '716186003', 'No known allergy')), { structures, now: NOW });
      // a warning, not a problem: the Composition is still All OK
      expect(kinds(out.items.e0)).toEqual(['ok', 'negation', 'narrative']);
      expect(out.items.e0[1]).toEqual({ kind: 'negation', warning: true, text: 'Negation: more than one approach - section emptyReason (Problems: Nil Known), and codes in entries (Allergies: No known allergy). Consumers of this document need to pay attention to both' });
      expect(out.counts.ok).toBe(Object.values(out.items).filter(fs => fs[0].kind === 'ok').length);
    });

    test('the IPS absent-unknown codes - negations, and no information - and a medication by reference', async () => {
      const out = await analyseDocument(doc({ section: [
        { title: 'Allergies', entry: [{ reference: 'urn:uuid:a' }] },
        { title: 'Medications', entry: [{ reference: 'urn:uuid:m' }] },
        { title: 'Problems', emptyReason: { coding: [{ code: 'notasked', display: 'Not Asked' }] } },
        { title: 'Procedures', emptyReason: { coding: [{ code: 'withheld', display: 'Information Withheld' }] } }
      ] }, allergy('a', IPS, 'no-known-allergies', 'No known allergies'),
      entry({ resourceType: 'MedicationStatement', id: 'm', status: 'active', subject: { reference: 'urn:uuid:p' }, medicationReference: { reference: 'urn:uuid:med' } }),
      entry({ resourceType: 'Medication', id: 'med', code: { coding: [{ system: IPS, code: 'no-medication-info' }] } })), { structures, now: NOW });
      expect(texts(out.items.e0)[1]).toBe('Negation: more than one approach - section emptyReason (Problems: Not Asked), and codes in entries (Allergies: No known allergies; Medications: no-medication-info). Consumers of this document need to pay attention to both');
    });

    test('one approach is noted, and is All OK; so is none', async () => {
      const codes = await analyseDocument(doc({ section: [
        { title: 'Allergies', entry: [{ reference: 'urn:uuid:a' }] },
        { title: 'Problems', emptyReason: { coding: [{ code: 'withheld' }] } }
      ] }, allergy('a', SCT, '409137002', 'No known drug allergy')), { structures, now: NOW });
      expect(codes.items.e0).toEqual([{ kind: 'ok', text: 'All OK' }, { kind: 'negation', text: 'Negation: codes in entries (Allergies: No known drug allergy)' }, { kind: 'narrative', text: 'Has narrative (generated)' }]);
      const reasons = await analyseDocument(doc({ section: [
        { title: 'Allergies', entry: [{ reference: 'urn:uuid:a' }] },
        { title: 'Problems', emptyReason: nilKnown }
      ] }, allergy('a', SCT, '91936005', 'Allergy to penicillin')), { structures, now: NOW });
      expect(texts(reasons.items.e0)).toEqual(['All OK', 'Negation: section emptyReason (Problems: Nil Known)', 'Has narrative (generated)']);
      const none = await analyseDocument(doc(section(['a']), allergy('a', SCT, '91936005', 'Allergy to penicillin')), { structures, now: NOW });
      expect(texts(none.items.e0)).toEqual(['All OK', 'Negation: none observed', 'Has narrative (generated)']);
    });
  });

  describe('entries nothing in the document refers to', () => {
    const LOINC = 'http://loinc.org';
    const weight = (id, category) => entry({ resourceType: 'Observation', id, status: 'final', subject: { reference: 'urn:uuid:p' },
      ...(category ? { category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: category }] }] } : {}),
      code: { coding: [{ system: LOINC, code: '29463-7', display: 'Body weight' }] }, effectiveDateTime: '2023-03-14',
      valueQuantity: { value: 7.9, unit: 'kg' }, text: { status: 'generated', div: '<div>w</div>' } });
    const vitals = (more = {}) => ({ title: 'Vital Signs', code: { coding: [{ system: LOINC, code: '8716-3' }] }, ...more });
    const nilKnown = { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/list-empty-reason', code: 'nilknown', display: 'Nil Known' }] };

    test('are said on the Composition, and on an empty section they would belong in', async () => {
      const out = await analyseDocument(doc({ section: [vitals({ emptyReason: nilKnown })] },
        weight('w1', 'vital-signs'), weight('w2'), entry({ resourceType: 'Provenance', id: 'prov', target: [{ reference: 'urn:uuid:w1' }] })), { structures, now: NOW });
      const w1 = 'entry[3] Observation/w1 - Body weight: 7.9 kg (14-Mar 23)';
      const w2 = 'entry[4] Observation/w2 - Body weight: 7.9 kg (14-Mar 23)';
      // not the Provenance; and the Composition is not All OK
      expect(kinds(out.items.e0)).toEqual(['attention', 'attention', 'negation', 'narrative']);
      expect(texts(out.items.e0).slice(0, 2)).toEqual([`Not referenced from the Composition, or from anything it refers to: ${w1}`,
        `Not referenced from the Composition, or from anything it refers to: ${w2}`]);
      // a vital sign by its category, or by its code
      const s = out.items['s:Composition.section[0]'];
      expect(kinds(s)).toEqual(['empty', 'attention', 'narrative']);
      expect(s[1].text).toBe(`The emptyReason says Nil Known, but the document has 2 entries that would belong in this section, and are not referenced from it (or from anything else in the document): ${w1}; ${w2}`);
    });

    test('a section of another kind, or one with entries, is not told', async () => {
      const allergies = { title: 'Allergies', code: { coding: [{ system: LOINC, code: '48765-2' }] }, emptyReason: nilKnown };
      const out = await analyseDocument(doc({ section: [allergies, vitals({ entry: [{ reference: 'urn:uuid:w2' }] })] },
        weight('w1', 'vital-signs'), weight('w2', 'vital-signs')), { structures, now: NOW });
      expect(kinds(out.items['s:Composition.section[0]'])).toEqual(['empty', 'narrative']);
      expect(out.items['s:Composition.section[1]'][0].kind).toBe('ok');
      expect(texts(out.items.e0)[0]).toBe('Not referenced from the Composition, or from anything it refers to: entry[3] Observation/w1 - Body weight: 7.9 kg (14-Mar 23)');
    });

    test('an entry reached through something the Composition refers to is referenced', async () => {
      const out = await analyseDocument(doc({ section: [vitals({ entry: [{ reference: 'urn:uuid:panel' }] })] },
        entry({ resourceType: 'Observation', id: 'panel', status: 'final', subject: { reference: 'urn:uuid:p' }, code: { text: 'Panel' }, hasMember: [{ reference: 'urn:uuid:w1' }] }),
        weight('w1', 'vital-signs')), { structures, now: NOW });
      expect(kinds(out.items.e0)).not.toContain('attention');
    });
  });
});

describe('contact details that may be real', () => {
  const { checkPhone, reservedEmail, contactPoints } = require('../../ips/contact-check');

  test('email: only the domains reserved for examples are made up', () => {
    for (const e of ['pat@example.org', 'pat@mail.example.com', 'mailto:pat@EXAMPLE.NET', 'pat@clinic.test', 'pat@x.example', 'pat@nowhere.invalid', 'pat@host.localhost']) {
      expect([e, reservedEmail(e)]).toEqual([e, true]);
    }
    for (const e of ['pat@clinic.com.au', 'pat@example.org.au', 'pat@exampleorg.com', 'pat@test.com']) {
      expect([e, reservedEmail(e)]).toEqual([e, false]);
    }
    expect(reservedEmail('not an address')).toBeNull();
  });

  test('phones: the number\'s own country, else the one given; national and international forms', () => {
    // Australia: ACMA's numbers, a geographic block and specific mobiles
    expect(checkPhone('0491 570 156', 'AU')).toEqual({ country: 'AU', fictional: true });
    expect(checkPhone('+61 491 570 156', null)).toEqual({ country: 'AU', fictional: true });
    expect(checkPhone('+61 (0)491 570 156', null)).toEqual({ country: 'AU', fictional: true });
    expect(checkPhone('(02) 7010 1234', 'AU')).toEqual({ country: 'AU', fictional: true });
    expect(checkPhone('tel:1800-975-709', 'AU')).toEqual({ country: 'AU', fictional: true });
    expect(checkPhone('0491 570 155', 'AU')).toEqual({ country: 'AU', fictional: false });
    expect(checkPhone('0400 000 000', 'AU')).toEqual({ country: 'AU', fictional: false });
    // North America: 555-0100 to 555-0199 in any area code
    expect(checkPhone('(312) 555-0142', 'NANP')).toEqual({ country: 'NANP', fictional: true });
    expect(checkPhone('+1 312 555 0142', null)).toEqual({ country: 'NANP', fictional: true });
    expect(checkPhone('1-312-555-0200', 'NANP')).toEqual({ country: 'NANP', fictional: false });
    // (without the area code: still the fiction range)
    expect(checkPhone('555-0123', 'NANP')).toEqual({ country: 'NANP', fictional: true });
    expect(checkPhone('555-0200', 'NANP')).toEqual({ country: 'NANP', fictional: false });
    // the UK, Ireland (+353, not +33), Sweden (a range)
    expect(checkPhone('020 7946 0123', 'GB')).toEqual({ country: 'GB', fictional: true });
    expect(checkPhone('+44 7700 900123', null)).toEqual({ country: 'GB', fictional: true });
    expect(checkPhone('+353 89 011 0123', null)).toEqual({ country: 'IE', fictional: true });
    expect(checkPhone('0033 6 39 98 12 34', null)).toEqual({ country: 'FR', fictional: true });
    expect(checkPhone('070-174 06 50', 'SE')).toEqual({ country: 'SE', fictional: true });
    expect(checkPhone('070-174 07 00', 'SE')).toEqual({ country: 'SE', fictional: false });
    // an extension isn't part of the number
    expect(checkPhone('+61 2 5550 1234 ext 12', null)).toEqual({ country: 'AU', fictional: true });
    // can't be checked: no country, a country with no numbers reserved, or not a number
    expect(checkPhone('0400 000 000', null)).toBeNull();
    expect(checkPhone('+64 21 123 4567', null)).toBeNull();
    expect(checkPhone('ask at the desk', 'AU')).toBeNull();
  });

  test('where the country comes from: the nearest address, its country or the end of its text', () => {
    const cps = contactPoints({ resourceType: 'Patient', address: [{ text: '14 Some Street, Belmont, 3216, AU' }],
      telecom: [{ system: 'phone', value: '1' }, { system: 'url', value: 'http://x' }],
      contact: [{ address: { country: 'United Kingdom' }, telecom: [{ system: 'email', value: 'a@b' }] }] }, 'Patient');
    expect(cps).toEqual([
      { path: 'Patient.telecom[0]', system: 'phone', value: '1', country: 'AU' },
      { path: 'Patient.contact[0].telecom[0]', system: 'email', value: 'a@b', country: 'GB' }
    ]);
  });

  test('the analysis says so, on the resource; the document\'s jurisdiction when nothing else says', async () => {
    const d = doc();
    d.entry[1].resource.telecom = [{ system: 'email', value: 'pat@clinic.com.au' }, { system: 'email', value: 'pat@example.org' },
      { system: 'phone', value: '0400 000 000' }, { system: 'phone', value: '0491 570 156' }];
    const mention = (out) => texts(out.items.e1).filter(t => t.includes('may be real'));
    const au = await analyseDocument(d, { structures, now: NOW, jurisdiction: 'AU' });
    expect(mention(au)).toEqual([
      'An email address that may be real: Patient.telecom[0] = pat@clinic.com.au. Test data should use a domain reserved for examples (example.org, example.com, example.net, or .example, .test, .invalid)',
      'A phone number that may be real: Patient.telecom[2] = 0400 000 000 is not one of the numbers ACMA reserves for fiction in Australia. Test data should use one of those'
    ]);
    expect(au.items.e1.find(f => f.text.startsWith('A phone')).kind).toBe('attention');
    // jurisdiction unknown, and no address: the numbers can't be checked; the email can
    const unknown = await analyseDocument(d, { structures, now: NOW, jurisdiction: null });
    expect(mention(unknown).map(t => t.substring(0, 15))).toEqual(['An email addres']);
  });
});
