/**
 * Tests for global-supplement deferDetails handling in ValueSetExpander.#defers
 * and displayOnly propagation for unpaged/imported sqlite-v2 processSelection.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');
const { pageSettings } = require('../../tx/library/expansion-pages');
const { ValueSetExpander } = require('../../tx/workers/expand');
const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');
const { CodeSystemProvider } = require('../../tx/cs/cs-api');
const { CodeSystem } = require('../../tx/library/codesystem');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
const { OperationContext } = require('../../tx/operation-context');
const { TxParameters } = require('../../tx/params');
const { Designations } = require('../../tx/library/designations');
const { Languages } = require('../../library/i18n/languages');
const { TestUtilities } = require('../test-utilities');

const CS_URL = 'http://example.org/fhir/CodeSystem/global-supp-defer';
const N = 120;
const codes = Array.from({ length: N }, (_, i) => 'g' + String(i).padStart(3, '0'));
const CS = {
  resourceType: 'CodeSystem',
  url: CS_URL,
  version: '1.0.0',
  status: 'active',
  language: 'en',
  content: 'complete',
  concept: codes.map(code => ({
    code,
    display: 'Display ' + code,
    designation: [{ language: 'de', value: 'Anzeige ' + code }]
  }))
};

const CHILD_VS = {
  resourceType: 'ValueSet',
  url: 'http://example.org/fhir/ValueSet/global-supp-defer-child',
  version: '1.0.0',
  status: 'active',
  compose: { include: [{ system: CS_URL }] }
};

const UZ_GLOBAL_PACK = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/fhir/CodeSystem/global-supp-defer-uz',
  version: '1.0.0',
  status: 'active',
  content: 'supplement',
  supplements: CS_URL,
  language: 'uz',
  extension: [
    { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type', valueCode: 'lang-pack' },
    { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global', valueBoolean: true }
  ],
  concept: codes.slice(20, 100).map(code => ({
    code,
    designation: [{ language: 'uz', value: 'Uzbek ' + code }]
  }))
};

const UNTAGGED_GLOBAL_PACK = {
  resourceType: 'CodeSystem',
  url: 'http://example.org/fhir/CodeSystem/global-supp-defer-untagged',
  version: '1.0.0',
  status: 'active',
  content: 'supplement',
  supplements: CS_URL,
  extension: [
    { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type', valueCode: 'lang-pack' },
    { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global', valueBoolean: true }
  ],
  concept: codes.slice(30, 50).map(code => ({
    code,
    display: 'Untagged ' + code
  }))
};

let vsSeq = 0;
function outerVs() {
  vsSeq++;
  return {
    resourceType: 'ValueSet',
    url: 'http://example.org/fhir/ValueSet/global-supp-defer-outer-' + vsSeq,
    version: '1.0.0',
    status: 'active',
    compose: { include: [{ valueSet: [CHILD_VS.url] }] }
  };
}

function expand(app, { offset, count, extra = [], resources = [UZ_GLOBAL_PACK], headers = {} } = {}) {
  const parameter = [
    { name: 'tx-resource', resource: CS },
    { name: 'tx-resource', resource: CHILD_VS },
    ...resources.map(resource => ({ name: 'tx-resource', resource })),
    { name: 'valueSet', resource: outerVs() },
    ...extra
  ];
  if (offset !== undefined) parameter.push({ name: 'offset', valueInteger: offset });
  if (count !== undefined) parameter.push({ name: 'count', valueInteger: count });
  let req = request(app).post('/tx/r5/ValueSet/$expand').set('Content-Type', 'application/json');
  for (const [k, v] of Object.entries(headers)) req = req.set(k, v);
  return req.send({ resourceType: 'Parameters', parameter });
}

const usedSupplements = (res) => (res.body.expansion?.parameter || [])
  .filter(p => p.name === 'used-supplement')
  .map(p => p.valueUri);

function normalizeExpansion(body) {
  const copy = JSON.parse(JSON.stringify(body));
  delete copy.url;
  if (copy.expansion) {
    delete copy.expansion.identifier;
    delete copy.expansion.timestamp;
  }
  return copy;
}

async function expandWithDeferOff(runExpand) {
  const orig = ValueSetExpander.prototype.expandValueSet;
  const spy = jest.spyOn(ValueSetExpander.prototype, 'expandValueSet').mockImplementation(
    function (uri, version, vs, filter, notClosed, _deferDetails, ...rest) {
      return orig.call(this, uri, version, vs, filter, notClosed, false, ...rest);
    }
  );
  try {
    const res = await runExpand();
    expect(spy).toHaveBeenCalled();
    return res;
  } finally {
    spy.mockRestore();
  }
}

describe('global supplement deferDetails behavior', () => {
  let app;

  beforeAll(async () => {
    pageSettings.enabled = false;
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    pageSettings.enabled = true;
    await shutdownTestApp();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('unrelated language global pack (uz) with default English & !includeDesignations stays fully deferred', async () => {
    const opts = { offset: 0, count: 10, headers: { 'Accept-Language': 'en-US' } };
    const spy = jest.spyOn(FhirCodeSystemProvider.prototype, 'designations');
    const res = await expand(app, opts);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains).toHaveLength(10);
    expect(usedSupplements(res)).toEqual([]);
    // Only the 10 page codes have designations read (none of the 80 uz-supplemented off-page codes)
    expect(spy.mock.calls.length).toBe(10);
    spy.mockRestore();

    const refRes = await expandWithDeferOff(() => expand(app, opts));
    expect(refRes.status).toBe(200);
    expect(normalizeExpansion(res.body)).toEqual(normalizeExpansion(refRes.body));
  });

  test('matching displayLanguage=uz reports used-supplement and probes at most one off-page supplement code', async () => {
    const opts = {
      offset: 0,
      count: 10,
      extra: [{ name: 'displayLanguage', valueCode: 'uz' }]
    };
    const spy = jest.spyOn(FhirCodeSystemProvider.prototype, 'designations');
    const res = await expand(app, opts);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains).toHaveLength(10);
    expect(usedSupplements(res)).toEqual([UZ_GLOBAL_PACK.url + '|1.0.0']);
    // 1 probe code in the child to detect used-supplement + 10 page codes materialized = 11 (not 80+10!)
    expect(spy.mock.calls.length).toBeLessThanOrEqual(11);
    spy.mockRestore();

    const refRes = await expandWithDeferOff(() => expand(app, opts));
    expect(refRes.status).toBe(200);
    expect(normalizeExpansion(res.body)).toEqual(normalizeExpansion(refRes.body));
  });

  test('includeDesignations=true reports used-supplement and probes at most one off-page supplement code', async () => {
    const opts = {
      offset: 0,
      count: 10,
      extra: [{ name: 'includeDesignations', valueBoolean: true }],
      headers: { 'Accept-Language': 'en-US' }
    };
    const spy = jest.spyOn(FhirCodeSystemProvider.prototype, 'designations');
    const res = await expand(app, opts);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains).toHaveLength(10);
    expect(usedSupplements(res)).toEqual([UZ_GLOBAL_PACK.url + '|1.0.0']);
    expect(spy.mock.calls.length).toBeLessThanOrEqual(11);
    spy.mockRestore();

    const refRes = await expandWithDeferOff(() => expand(app, opts));
    expect(refRes.status).toBe(200);
    expect(normalizeExpansion(res.body)).toEqual(normalizeExpansion(refRes.body));
  });

  test('includeDesignations=true with designation=de skips uz-only global pack without probing off-page codes', async () => {
    const opts = {
      offset: 0,
      count: 10,
      extra: [
        { name: 'includeDesignations', valueBoolean: true },
        { name: 'designation', valueString: 'de' }
      ],
      headers: { 'Accept-Language': 'en-US' }
    };
    const spy = jest.spyOn(FhirCodeSystemProvider.prototype, 'designations');
    const res = await expand(app, opts);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains).toHaveLength(10);
    expect(usedSupplements(res)).toEqual([]);
    expect(spy.mock.calls.length).toBe(10);
    spy.mockRestore();

    const refRes = await expandWithDeferOff(() => expand(app, opts));
    expect(refRes.status).toBe(200);
    expect(normalizeExpansion(res.body)).toEqual(normalizeExpansion(refRes.body));
  });

  test('global supplement with untagged display still falls back conservatively when needed', async () => {
    const opts = {
      offset: 0,
      count: 10,
      extra: [{ name: 'includeDesignations', valueBoolean: true }],
      resources: [UNTAGGED_GLOBAL_PACK],
      headers: { 'Accept-Language': 'en-US' }
    };
    const res = await expand(app, opts);
    expect(res.status).toBe(200);
    expect(usedSupplements(res)).toEqual([UNTAGGED_GLOBAL_PACK.url + '|1.0.0']);

    const refRes = await expandWithDeferOff(() => expand(app, opts));
    expect(refRes.status).toBe(200);
    expect(normalizeExpansion(res.body)).toEqual(normalizeExpansion(refRes.body));
  });

  test('concept with no base display still falls back to global pack and reports used-supplement', async () => {
    const csNoDisp = {
      ...CS,
      url: CS_URL + '-nodisp',
      concept: codes.map((code, i) => ({
        code,
        ...(i === 50 ? {} : { display: 'Display ' + code })
      }))
    };
    const childNoDisp = {
      resourceType: 'ValueSet',
      url: CHILD_VS.url + '-nodisp',
      version: '1.0.0',
      status: 'active',
      compose: { include: [{ system: csNoDisp.url }] }
    };
    const packNoDisp = {
      ...UZ_GLOBAL_PACK,
      url: UZ_GLOBAL_PACK.url + '-nodisp',
      supplements: csNoDisp.url
    };
    const runNoDisp = () => {
      vsSeq++;
      const outerNoDisp = {
        resourceType: 'ValueSet',
        url: 'http://example.org/fhir/ValueSet/global-supp-defer-outer-nodisp-' + vsSeq,
        version: '1.0.0',
        status: 'active',
        compose: { include: [{ valueSet: [childNoDisp.url] }] }
      };
      return request(app).post('/tx/r5/ValueSet/$expand').set('Content-Type', 'application/json')
        .set('Accept-Language', 'en-US')
        .send({
          resourceType: 'Parameters',
          parameter: [
            { name: 'tx-resource', resource: csNoDisp },
            { name: 'tx-resource', resource: childNoDisp },
            { name: 'tx-resource', resource: packNoDisp },
            { name: 'valueSet', resource: outerNoDisp },
            { name: 'offset', valueInteger: 0 },
            { name: 'count', valueInteger: 10 }
          ]
        });
    };
    const res = await runNoDisp();
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains).toHaveLength(10);
    expect(usedSupplements(res)).toEqual([packNoDisp.url + '|1.0.0']);

    const refRes = await expandWithDeferOff(runNoDisp);
    expect(refRes.status).toBe(200);
    expect(normalizeExpansion(res.body)).toEqual(normalizeExpansion(refRes.body));
  });
});

describe('sqlite-v2 processSelection displayOnly propagation when count < 0', () => {
  let dir;
  let factory;
  let langDefs;
  let i18n;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sqlite-v2-display-only-'));
    const dbPath = path.join(dir, 'test.db');
    const b = new TerminologyBuilder(dbPath, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/v2-display-only', version: '1.0' });
    b.reading({
      filters: [{ code: 'grp', operators: ['='], reads: 'grp' }]
    });
    const grp = b.property({ code: 'grp', shape: 'literal', fhirType: 'code' });
    for (let i = 0; i < 40; i++) {
      const cid = b.concept('c' + i, { active: true, display: 'Display c' + i });
      b.literal(cid, grp, 'A');
      b.item(cid, { language: 'de', text: 'Anzeige c' + i, active: true });
    }
    b.finish();

    langDefs = await TestUtilities.loadLanguageDefinitions();
    i18n = await TestUtilities.loadTranslations(langDefs);

    factory = new SqliteV2Factory(i18n, dbPath);
    await factory.load();
  });

  afterAll(async () => {
    if (factory && factory.store) factory.store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  test('count=-1 with English display-only request skips SQLite designationRows completely', async () => {
    const op = new OperationContext(Languages.fromAcceptLanguage('en-US', langDefs, false), i18n);
    const provider = await factory.build(op, []);
    const params = new TxParameters(langDefs, i18n, false);
    const desigSpy = jest.spyOn(provider.store, 'designationRows');
    try {
      const sel = await provider.processSelection(params, [{ system: 'http://example.org/v2-display-only', filter: [{ property: 'grp', op: '=', value: 'A' }] }], [], false, -1, -1);
      expect(sel.total).toBe(40);
      const displays = new Designations(langDefs);
      let count = 0;
      while (await provider.filterMore(null, sel.sets[0])) {
        const c = await provider.filterConcept(null, sel.sets[0]);
        displays.clear();
        await provider.designations(c, displays, true);
        expect(displays.designations.map(d => d.value)).toEqual(['Display ' + c.code]);
        count++;
      }
      expect(count).toBe(40);
      expect(desigSpy).not.toHaveBeenCalled();
    } finally {
      desigSpy.mockRestore();
      await provider.close();
    }
  });

  test('count=-1 with includeDesignations=true still reads SQLite designationRows', async () => {
    const op = new OperationContext(Languages.fromAcceptLanguage('en-US', langDefs, false), i18n);
    const provider = await factory.build(op, []);
    const params = new TxParameters(langDefs, i18n, false);
    params.includeDesignations = true;
    const desigSpy = jest.spyOn(provider.store, 'designationRows');
    try {
      const sel = await provider.processSelection(params, [{ system: 'http://example.org/v2-display-only', filter: [{ property: 'grp', op: '=', value: 'A' }] }], [], false, -1, -1);
      expect(sel.total).toBe(40);
      const displays = new Designations(langDefs);
      while (await provider.filterMore(null, sel.sets[0])) {
        const c = await provider.filterConcept(null, sel.sets[0]);
        displays.clear();
        await provider.designations(c, displays, true);
        expect(displays.designations.map(d => d.value)).toEqual(expect.arrayContaining(['Display ' + c.code, 'Anzeige ' + c.code]));
      }
      expect(desigSpy).toHaveBeenCalledTimes(1);
    } finally {
      desigSpy.mockRestore();
      await provider.close();
    }
  });

  test('CodeSystemProvider.hasBaseDisplay answers through cs-api across base, FHIR, and sqlite-v2 providers', async () => {
    const op = new OperationContext(Languages.fromAcceptLanguage('en-US', langDefs, false), i18n);
    const base = new CodeSystemProvider(op, []);
    expect(base.hasBaseDisplay({ row: { display: 'x' }, concept: { display: 'x' } })).toBe(false);

    const fhirCs = new CodeSystem({
      resourceType: 'CodeSystem',
      url: 'http://example.org/cs-hbd',
      version: '1.0.0',
      status: 'active',
      content: 'complete',
      concept: [
        { code: 'with-disp', display: 'Has display' },
        { code: 'blank-disp', display: '   ' },
        { code: 'no-disp' }
      ]
    }, 'R5');
    const fhirProv = new FhirCodeSystemProvider(op, fhirCs, []);
    expect(fhirProv.hasBaseDisplay((await fhirProv.locate('with-disp')).context)).toBe(true);
    expect(fhirProv.hasBaseDisplay((await fhirProv.locate('blank-disp')).context)).toBe(false);
    expect(fhirProv.hasBaseDisplay((await fhirProv.locate('no-disp')).context)).toBe(false);
    expect(fhirProv.hasBaseDisplay(null)).toBe(false);

    const v2Prov = await factory.build(op, []);
    try {
      const loc = await v2Prov.locate('c0');
      expect(v2Prov.hasBaseDisplay(loc.context)).toBe(true);
      expect(v2Prov.hasBaseDisplay(null)).toBe(false);
    } finally {
      await v2Prov.close();
    }
  });
});
