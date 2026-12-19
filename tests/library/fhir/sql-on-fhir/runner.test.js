//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * library/fhir/sql-on-fhir behaviour the shared SQL on FHIR suite does not exercise: reference resolution
 * relative to the resource being processed (contained, Bundle-local), the keys that go with it,
 * trickle mode, the repeat guards, asynchronous functions, and the SQLite and CSV storages.
 */

const Database = require('../../../../library/sql/better-sqlite3');
const { testStructures } = require('../../../helpers/fhir-structures');
const {
  Runner, MemoryProvider, JsonStorage, SqliteStorage, CsvStorage, ViewDefinitionError, prepareView
} = require('../../../../library/fhir/sql-on-fhir');
const { Element } = require('../../../../library/fhir/element-model');
const { TxServerTerminology } = require('../../../../library/fhir/fhirpath/tx-server-terminology');
const { sharedUcumService } = require('../../../../tx/library/ucum-service');

let structures = null;

beforeAll(async () => {
  structures = await testStructures();
}, 120000);

function view(resource, columns, extra = {}) {
  return { resourceType: 'ViewDefinition', name: 't', status: 'active', resource, select: [{ column: columns }], ...extra };
}

async function rows(provider, vd, options = {}) {
  const storage = new JsonStorage();
  await new Runner({ structures, provider, storage, ...options }).execute(vd);
  return storage.rows;
}

describe('library/fhir/sql-on-fhir reference resolution', () => {
  test('getReferenceKey() resolves a contained reference inside the resource being processed', async () => {
    const provider = new MemoryProvider().add({
      resourceType: 'Observation', id: 'o1', status: 'final', code: { text: 'x' },
      contained: [{ resourceType: 'Patient', id: 'p1' }],
      subject: { reference: '#p1' }
    });
    const result = await rows(provider, view('Observation', [
      { name: 'any', path: 'subject.getReferenceKey()' },
      { name: 'pat', path: 'subject.getReferenceKey(Patient)' },
      { name: 'grp', path: 'subject.getReferenceKey(Group)' }
    ]));
    // the key includes the container, so another resource's #p1 is a different key
    expect(result).toEqual([{ any: 'Observation/o1#p1', pat: 'Observation/o1#p1', grp: null }]);
  });

  test('a contained resource has the same key from getResourceKey() as from a reference to it', async () => {
    const provider = new MemoryProvider().add({
      resourceType: 'Observation', id: 'o1', status: 'final', code: { text: 'x' },
      contained: [{ resourceType: 'Patient', id: 'p1' }],
      subject: { reference: '#p1' }
    });
    const vd = view('Observation', [{ name: 'ref', path: 'subject.getReferenceKey()' }]);
    vd.select.push({ forEach: 'contained', column: [{ name: 'own', path: 'getResourceKey()' }] });
    const result = await rows(provider, vd);
    expect(result).toEqual([{ ref: 'Observation/o1#p1', own: 'Observation/o1#p1' }]);
  });

  test('references in a document resolve inside its Bundle (urn:uuid and RESTful fullUrls)', async () => {
    const bundle = {
      resourceType: 'Bundle', id: 'doc', type: 'document',
      entry: [
        { fullUrl: 'urn:uuid:aaa', resource: { resourceType: 'Patient', id: 'pa' } },
        { fullUrl: 'urn:uuid:bbb', resource: { resourceType: 'Condition', id: 'c1', subject: { reference: 'urn:uuid:aaa' } } },
        { fullUrl: 'http://example.org/fhir/Patient/pb', resource: { resourceType: 'Patient', id: 'pb' } },
        { fullUrl: 'http://example.org/fhir/Condition/c2', resource: { resourceType: 'Condition', id: 'c2', subject: { reference: 'Patient/pb' } } }
      ]
    };
    const provider = new MemoryProvider({ synthesizeMissing: false }).addBundle(bundle);
    const result = await rows(provider, view('Condition', [
      { name: 'id', path: 'id' },
      { name: 'patient', path: 'subject.getReferenceKey(Patient)' }
    ]));
    expect(result).toEqual([{ id: 'c1', patient: 'Patient/pa' }, { id: 'c2', patient: 'Patient/pb' }]);
  });

  test('an unresolved reference has no key when the provider does not make stubs', async () => {
    const provider = new MemoryProvider({ synthesizeMissing: false })
      .add({ resourceType: 'Condition', id: 'c1', subject: { reference: 'Patient/missing' } });
    const result = await rows(provider, view('Condition', [{ name: 'patient', path: 'subject.getReferenceKey()' }]));
    expect(result).toEqual([{ patient: null }]);
  });

  test('a provider can resolve references asynchronously', async () => {
    const patient = { resourceType: 'Patient', id: 'p9' };
    const provider = {
      fetch: () => [{ resourceType: 'Condition', id: 'c1', subject: { reference: 'Patient/p9' } }],
      resolveReference: async (root, ref) => (ref === 'Patient/p9' ? patient : null)
    };
    const result = await rows(provider, view('Condition', [{ name: 'patient', path: 'subject.getReferenceKey()' }]));
    expect(result).toEqual([{ patient: 'Patient/p9' }]);
  });

  test('storages can supply their own keys', async () => {
    const provider = new MemoryProvider().add({ resourceType: 'Patient', id: 'p1' });
    const storage = new JsonStorage({ keyFor: (res) => `key-${res.id}` });
    await new Runner({ structures, provider, storage }).execute(view('Patient', [{ name: 'k', path: 'getResourceKey()' }]));
    expect(storage.rows).toEqual([{ k: 'key-p1' }]);
  });
});

describe('library/fhir/sql-on-fhir runner', () => {
  test('trickle mode ignores resources of another type', async () => {
    const storage = new JsonStorage();
    const runner = new Runner({ structures, storage });
    const wc = runner.prepare(view('Patient', [{ name: 'id', path: 'id' }, { name: 'g', path: 'gender' }]));
    await runner.processResource(wc, { resourceType: 'Observation', id: 'o1', status: 'final', code: { text: 'x' } });
    await runner.processResource(wc, { resourceType: 'Patient', id: 'p1', gender: 'male' });
    await runner.finish(wc);
    expect(storage.rows).toEqual([{ id: 'p1', g: 'male' }]);
  });

  test('a cyclical repeat stops at the depth limit', async () => {
    const provider = new MemoryProvider().add({ resourceType: 'Questionnaire', id: 'q', status: 'active', item: [{ linkId: '1', type: 'group' }] });
    const vd = view('Questionnaire', [{ name: 'id', path: 'id' }]);
    vd.select = [{ repeat: ['$this'], column: [{ name: 'id', path: 'id' }] }];
    await expect(rows(provider, vd)).rejects.toThrow(/maximum nesting depth/);
  });

  test('a repeat stops at the node limit', async () => {
    const item = (n) => (n === 0 ? { linkId: 'leaf', type: 'display' } : { linkId: 'g' + n, type: 'group', item: [item(n - 1), item(n - 1)] });
    const provider = new MemoryProvider().add({ resourceType: 'Questionnaire', id: 'q', status: 'active', item: [item(8)] });
    const vd = view('Questionnaire', []);
    vd.select = [{ repeat: ['item'], column: [{ name: 'link', path: 'linkId' }] }];
    await expect(rows(provider, vd, { maxRepeatNodes: 50 })).rejects.toThrow(/more than 50 nodes/);
  });

  test('repeat walks nested items', async () => {
    const provider = new MemoryProvider().add({
      resourceType: 'Questionnaire', id: 'q', status: 'active',
      item: [{ linkId: '1', type: 'group', item: [{ linkId: '1.1', type: 'string' }] }, { linkId: '2', type: 'string' }]
    });
    const vd = view('Questionnaire', []);
    vd.select = [{ repeat: ['item'], column: [{ name: 'link', path: 'linkId' }] }];
    expect((await rows(provider, vd)).map(r => r.link)).toEqual(['1', '1.1', '2']);
  });

  test('a where path that is not boolean is an error', async () => {
    const provider = new MemoryProvider().add({ resourceType: 'Patient', id: 'p1', name: [{ family: 'F' }] });
    await expect(rows(provider, view('Patient', [{ name: 'id', path: 'id' }], { where: [{ path: 'name.family' }] })))
      .rejects.toThrow(/must return a boolean/);
  });

  test('extra functions can be passed in, and may be asynchronous', async () => {
    const provider = new MemoryProvider().add({ resourceType: 'Patient', id: 'p1' });
    const functions = [{
      name: 'shout',
      details: { minParameters: 0, maxParameters: 0 },
      execute: async (engine, appContext, frame, focus) => focus.map(e => Element.system('String', e.primitiveValue().toUpperCase()))
    }];
    const result = await rows(provider, view('Patient', [{ name: 'id', path: 'id.shout()' }]), { functions });
    expect(result).toEqual([{ id: 'P1' }]);
  });

  test('constants keep their FHIR type, and a decimal its precision', async () => {
    const fhirJson = require('../../../../library/fhir/fhir-json');
    const vd = fhirJson.parse(`{"resourceType": "ViewDefinition", "name": "t", "status": "active", "resource": "Patient",
      "constant": [{"name": "c", "valueCode": "x"}, {"name": "d", "valueDecimal": 1.0}],
      "select": [{"column": [{"name": "isCode", "path": "%c is code"}, {"name": "low", "path": "%d.lowBoundary()"}]}]}`);
    const result = await rows(new MemoryProvider().add({ resourceType: 'Patient', id: 'p1' }), vd);
    expect(result).toEqual([{ isCode: true, low: 0.95 }]);
  });

  test('%rowIndex numbers the rows of each iterating select', async () => {
    const provider = new MemoryProvider().add({ resourceType: 'Patient', id: 'p1', name: [{ family: 'A' }, { family: 'B' }] });
    const vd = view('Patient', []);
    vd.select = [{ forEach: 'name', column: [{ name: 'i', path: '%rowIndex' }, { name: 'f', path: 'family' }] }];
    expect(await rows(provider, vd)).toEqual([{ i: 0, f: 'A' }, { i: 1, f: 'B' }]);
  });

  test('a constant the view does not define is a problem of the view', () => {
    expect(() => prepareView(view('Patient', [{ name: 'id', path: 'id' }], { where: [{ path: 'active = %nope' }] }), { structures }))
      .toThrow(/The constant %nope is not defined/);
  });

  test('resolve() gives no stub target for a reference to a resource that isn\'t there', async () => {
    const provider = new MemoryProvider().add({ resourceType: 'Condition', id: 'c1', subject: { reference: 'Patient/p1' } });
    expect(await rows(provider, view('Condition', [{ name: 'p', path: 'subject.resolve().id' }]))).toEqual([{ p: null }]);
  });

  test('a view that cannot run lists its problems', () => {
    const runner = new Runner({ structures, storage: new JsonStorage() });
    let error = null;
    try {
      runner.prepare({ resource: 'Nonsense', select: [] });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ViewDefinitionError);
    expect(error.issues.map(i => i.message)).toContain("The resource 'Nonsense' is not a valid resource type");
  });
});

describe('library/fhir/sql-on-fhir host services', () => {
  const doc = () => ({
    resourceType: 'Bundle', id: 'doc', type: 'document',
    entry: [
      { fullUrl: 'http://example.org/fhir/Composition/c', resource: { resourceType: 'Composition', id: 'c', status: 'final', subject: { reference: 'Patient/p' } } },
      { fullUrl: 'http://example.org/fhir/Patient/p', resource: { resourceType: 'Patient', id: 'p', gender: 'female' } },
      {
        fullUrl: 'urn:uuid:5', resource: {
          resourceType: 'Observation', id: 'o', status: 'final', code: { text: 'x' },
          contained: [{ resourceType: 'Device', id: 'd1', manufacturer: 'ACME' }], device: { reference: '#d1' },
          subject: { reference: 'Patient/nowhere' }
        }
      }
    ]
  });

  test('resolve() finds resources in the Bundle, and contained ones, and gives no stubs', async () => {
    const provider = new MemoryProvider().addBundle(doc(), { includeBundle: true });
    const vd = view('Bundle', [
      { name: 'gender', path: "entry.resource.ofType(Composition).subject.resolve().gender" },
      { name: 'maker', path: "entry.resource.ofType(Observation).device.resolve().manufacturer" },
      { name: 'missing', path: "entry.resource.ofType(Observation).subject.resolve().id" }
    ]);
    expect(await rows(provider, vd)).toEqual([{ gender: 'female', maker: 'ACME', missing: null }]);
  });

  test('with UCUM, quantities in different units compare', async () => {
    const provider = new MemoryProvider().add({ resourceType: 'Patient', id: 'p1' });
    const vd = view('Patient', [{ name: 'same', path: "1 'g' = 1000 'mg'" }]);
    expect(await rows(provider, vd, { ucum: sharedUcumService() })).toEqual([{ same: true }]);
  });

  test('trace() goes to the logger', async () => {
    const lines = [];
    const logger = { log: (name, items, text) => lines.push(`${name}: ${text}`) };
    const provider = new MemoryProvider().add({ resourceType: 'Patient', id: 'p1', gender: 'male' });
    await rows(provider, view('Patient', [{ name: 'g', path: "gender.trace('g')" }]), { logger });
    expect(lines).toEqual(['g: male']);
  });

  describe('a terminology server', () => {
    // a server that says a code is in http://example.org/vs when it is 'in', and has one concept map
    const server = () => {
      const calls = [];
      const client = {
        post: async (path, body) => {
          calls.push({ path, body });
          const p = (n) => body.parameter.find(x => x.name === n);
          if (path === '/ValueSet/$validate-code') {
            if (p('url').valueUri !== 'http://example.org/vs') {
              return { status: 404, resource: { resourceType: 'OperationOutcome', issue: [{ severity: 'error', code: 'not-found', details: { text: 'Unknown value set' } }] } };
            }
            const code = p('code') ? p('code').valueCode : p('coding') ? p('coding').valueCoding.code : p('codeableConcept').valueCodeableConcept.coding[0].code;
            return { status: 200, resource: { resourceType: 'Parameters', parameter: [{ name: 'result', valueBoolean: code === 'in' }] } };
          }
          return { status: 400, resource: { resourceType: 'OperationOutcome', issue: [{ severity: 'error', code: 'not-supported' }] } };
        }
      };
      return { client, calls };
    };
    const patients = () => new MemoryProvider()
      .add({ resourceType: 'Patient', id: 'p1', maritalStatus: { coding: [{ system: 'http://example.org/cs', code: 'in' }] } })
      .add({ resourceType: 'Patient', id: 'p2', maritalStatus: { coding: [{ system: 'http://example.org/cs', code: 'out' }] } });

    test('memberOf() asks it, once for each answer', async () => {
      const { client, calls } = server();
      const terminology = new TxServerTerminology(client);
      const vd = view('Patient', [
        { name: 'id', path: 'id' },
        { name: 'm', path: "maritalStatus.memberOf('http://example.org/vs')" },
        { name: 'again', path: "maritalStatus.memberOf('http://example.org/vs')" },
        { name: 'unknown', path: "maritalStatus.memberOf('http://example.org/other')" }
      ]);
      expect(await rows(patients(), vd, { terminology })).toEqual([
        { id: 'p1', m: true, again: true, unknown: null },
        { id: 'p2', m: false, again: false, unknown: null }
      ]);
      // 2 patients x (the value set, and the unknown one, which isn't kept)
      expect(calls.length).toBe(4);
    });

    test('%terminologies.validateVS() gives the server\'s Parameters', async () => {
      const { client } = server();
      const vd = view('Patient', [{ name: 'r', path: "%terminologies.validateVS('http://example.org/vs', maritalStatus).parameter.where(name = 'result').value" }]);
      expect((await rows(patients(), vd, { terminology: new TxServerTerminology(client) })).map(r => r.r)).toEqual([true, false]);
    });

    test('without one, memberOf() is an error and %terminologies is unknown', async () => {
      await expect(rows(patients(), view('Patient', [{ name: 'm', path: "maritalStatus.memberOf('http://example.org/vs')" }])))
        .rejects.toThrow(/no terminology service/);
      expect(() => prepareView(view('Patient', [{ name: 'm', path: "%terminologies.validateVS('x', maritalStatus)" }]), { structures }))
        .toThrow(/not a known function|not defined/);
    });
  });
});

describe('library/fhir/sql-on-fhir storages', () => {
  const patients = () => new MemoryProvider()
    .add({ resourceType: 'Patient', id: 'p1', active: true, birthDate: '1970-01-02', name: [{ given: ['A', 'B'], family: 'F, "G"' }] })
    .add({ resourceType: 'Patient', id: 'p2', active: false });
  const columns = [
    { name: 'id', path: 'id', type: 'id' },
    { name: 'active', path: 'active', type: 'boolean' },
    { name: 'born', path: 'birthDate', type: 'date' },
    { name: 'given', path: 'name.given', type: 'string', collection: true },
    { name: 'family', path: 'name.family', type: 'string' },
    { name: 'name', path: 'name.first()' }
  ];

  // An empty collection is [] in JSON, but NULL in SQLite and an empty field in CSV
  test('SQLite gets a table named after the view, with typed columns', async () => {
    const db = new Database(':memory:');
    try {
      await new Runner({ structures, provider: patients(), storage: new SqliteStorage(db) }).execute(view('Patient', columns, { name: 'patients' }));
      const cols = db.prepare('PRAGMA table_info(patients)').all().map(c => `${c.name}:${c.type}`);
      expect(cols).toEqual(['ViewRowKey:INTEGER', 'id:TEXT', 'active:INTEGER', 'born:TEXT', 'given:TEXT', 'family:TEXT', 'name:']);
      expect(db.prepare('SELECT * FROM patients ORDER BY ViewRowKey').all()).toEqual([
        { ViewRowKey: 1, id: 'p1', active: 1, born: '1970-01-02', given: '["A","B"]', family: 'F, "G"', name: '{"given":["A","B"],"family":"F, \\"G\\""}' },
        { ViewRowKey: 2, id: 'p2', active: 0, born: null, given: null, family: null, name: null }
      ]);
    } finally {
      db.close();
    }
  });

  test('SQLite needs the view to have a name', () => {
    const db = new Database(':memory:');
    try {
      const vd = view('Patient', columns);
      delete vd.name;
      expect(() => new Runner({ structures, storage: new SqliteStorage(db) }).prepare(vd)).toThrow(/No name provided/);
    } finally {
      db.close();
    }
  });

  test('SQLite rolls the rows back when the run fails', async () => {
    const db = new Database(':memory:');
    try {
      const provider = new MemoryProvider()
        .add({ resourceType: 'Patient', id: 'p1', name: [{ family: 'A' }] })
        .add({ resourceType: 'Patient', id: 'p2', name: [{ family: 'B' }, { family: 'C' }] });
      const vd = view('Patient', [{ name: 'family', path: 'name.family' }], { name: 'fails' });
      await expect(new Runner({ structures, provider, storage: new SqliteStorage(db) }).execute(vd)).rejects.toThrow(/not allowed multiple values/);
      expect(db.prepare('SELECT count(*) n FROM fails').get().n).toBe(0);
    } finally {
      db.close();
    }
  });

  test('SQLite can add rows to an existing table, with fixed columns set per run', async () => {
    const db = new Database(':memory:');
    try {
      const vd = view('Patient', [{ name: 'id', path: 'id', type: 'id' }], { name: 'pats' });
      const fixedColumns = [{ name: '_doc', type: 'INTEGER' }];
      db.exec(SqliteStorage.createTableSql('pats', prepareView(vd, { structures }).columns, fixedColumns));
      for (const [doc, id] of [[1, 'a'], [2, 'b']]) {
        const storage = new SqliteStorage(db, { create: false, fixedColumns });
        storage.fixedValues._doc = doc;
        await new Runner({ structures, provider: new MemoryProvider().add({ resourceType: 'Patient', id }), storage }).execute(vd);
      }
      expect(db.prepare('SELECT * FROM pats ORDER BY ViewRowKey').all()).toEqual([
        { ViewRowKey: 1, _doc: 1, id: 'a' }, { ViewRowKey: 2, _doc: 2, id: 'b' }
      ]);
    } finally {
      db.close();
    }
  });

  test('CSV quotes what needs quoting', async () => {
    const storage = new CsvStorage({ eol: '\n' });
    await new Runner({ structures, provider: patients(), storage }).execute(view('Patient', columns));
    expect(storage.text).toBe('id,active,born,given,family,name\n' +
      'p1,true,1970-01-02,"[""A"",""B""]","F, ""G""","{""given"":[""A"",""B""],""family"":""F, \\""G\\""""}"\n' +
      'p2,false,,,,\n');
  });
});
