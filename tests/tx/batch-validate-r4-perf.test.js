'use strict';

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { SqliteV2Provider } = require('../../tx/sqlite-v2/provider');
const { SnomedV2Provider } = require('../../tx/sqlite-v2/snomed');
const { CodeSystemProvider } = require('../../tx/cs/cs-api');
const { CodeSystem } = require('../../tx/library/codesystem');
const ValueSet = require('../../tx/library/valueset');
const { Designations } = require('../../tx/library/designations');
const { OperationOutcome } = require('../../tx/library/operation-outcome');
const { TxParameters } = require('../../tx/params');
const { Languages } = require('../../library/i18n/languages');
const { tmpDir, registerFactory } = require('../helpers/sqlite-v2-test-helpers');
const { BatchValidateWorker } = require('../../tx/workers/batch-validate');
const { ValidateWorker, ValueSetChecker } = require('../../tx/workers/validate');
const { Renderer } = require('../../tx/library/renderer');

describe('BatchValidateWorker.batchCodes display tracking', () => {
  function makeWorker() {
    return new BatchValidateWorker({ langs: null }, { error: jest.fn() }, {}, null, null);
  }

  test('tracks display presence per system without parsing language parameters', () => {
    const w = makeWorker();
    const params = {
      resourceType: 'Parameters',
      parameter: [
        {
          name: 'validation',
          resource: {
            resourceType: 'Parameters',
            parameter: [
              { name: 'coding', valueCoding: { system: 'http://loinc.org', code: '1234-5' } },
              { name: 'displayLanguage', valueString: 'en,en-US' }
            ]
          }
        },
        {
          name: 'validation',
          resource: {
            resourceType: 'Parameters',
            parameter: [
              { name: 'coding', valueCoding: { system: 'http://snomed.info/sct', code: '12345', display: 'Something' } }
            ]
          }
        }
      ]
    };
    const info = w.batchCodes(params, [], true);
    expect([...info.bySystem.get('http://loinc.org')]).toEqual(['1234-5']);
    expect([...info.bySystem.get('http://snomed.info/sct')]).toEqual(['12345']);
    expect(info.hasDisplay.has('http://loinc.org')).toBe(false);
    expect(info.hasDisplay.has('http://snomed.info/sct')).toBe(true);
    expect(info.anyUnknownDisplay).toBe(false);
  });
});

describe('CodeSystemProvider.canUseDisplayOnly', () => {
  test('base CodeSystemProvider defaults to false', () => {
    expect(CodeSystemProvider.prototype.canUseDisplayOnly(null)).toBe(false);
    expect(CodeSystemProvider.prototype.canUseDisplayOnly(Languages.fromAcceptLanguage('en'))).toBe(false);
  });

  test('SqliteV2Provider.canUseDisplayOnly checks parsed languages, store languages, and supplements', () => {
    const makeProv = (storeLangs, supplements = []) => {
      const p = Object.create(SqliteV2Provider.prototype);
      p.store = { defaultLanguage: 'en' };
      p.f = { languages: () => storeLangs };
      p.supplements = supplements;
      p.defLang = () => 'en';
      return p;
    };

    const p = makeProv(['en', 'de', 'fr']);
    expect(p.canUseDisplayOnly(null)).toBe(true);
    expect(p.canUseDisplayOnly(Languages.fromAcceptLanguage('*'))).toBe(true);
    expect(p.canUseDisplayOnly(Languages.fromAcceptLanguage('en'))).toBe(true);
    expect(p.canUseDisplayOnly(Languages.fromAcceptLanguage('en-US'))).toBe(true);
    expect(p.canUseDisplayOnly(Languages.fromAcceptLanguage('de'))).toBe(false);
    expect(p.canUseDisplayOnly(Languages.fromAcceptLanguage('fr,en;q=0.5'))).toBe(false);
    expect(p.canUseDisplayOnly(Languages.fromAcceptLanguage('en,de;q=0.5'))).toBe(true);

    // Store with region-specific en-US designations must not skip designations for en-US
    const pWithUs = makeProv(['en', 'en-US', 'de']);
    expect(pWithUs.canUseDisplayOnly(Languages.fromAcceptLanguage('en'))).toBe(true);
    expect(pWithUs.canUseDisplayOnly(Languages.fromAcceptLanguage('en-US'))).toBe(false);
    expect(pWithUs.canUseDisplayOnly(Languages.fromAcceptLanguage('en-GB'))).toBe(true);

    // Non-global supplement disables displayOnly; unrelated global language pack keeps it
    const nonGlobal = new CodeSystem({
      resourceType: 'CodeSystem',
      url: 'http://example.org/supp-explicit',
      version: '1.0',
      status: 'active',
      content: 'supplement',
      supplements: 'http://example.org/cs',
      language: 'de'
    });
    expect(makeProv(['en'], [nonGlobal]).canUseDisplayOnly(Languages.fromAcceptLanguage('en-US'))).toBe(false);

    const globalUz = new CodeSystem({
      resourceType: 'CodeSystem',
      url: 'http://example.org/supp-global-uz',
      version: '1.0',
      status: 'active',
      content: 'supplement',
      supplements: 'http://example.org/cs',
      language: 'uz',
      extension: [
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type', valueCode: 'lang-pack' },
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global', valueBoolean: true }
      ]
    });
    expect(makeProv(['en'], [globalUz]).canUseDisplayOnly(Languages.fromAcceptLanguage('en-US'))).toBe(true);
    expect(makeProv(['en'], [globalUz]).canUseDisplayOnly(Languages.fromAcceptLanguage('uz'))).toBe(false);
  });

  test('SnomedV2Provider.canUseDisplayOnly respects edition displayDialect', () => {
    const makeSnomed = (dialect) => {
      const p = Object.create(SnomedV2Provider.prototype);
      p.store = { defaultLanguage: 'en' };
      p.f = { displayDialect: () => dialect };
      p.supplements = [];
      p.defLang = () => 'en';
      return p;
    };

    const us = makeSnomed('en-US');
    expect(us.canUseDisplayOnly(null)).toBe(true);
    expect(us.canUseDisplayOnly(Languages.fromAcceptLanguage('en'))).toBe(true);
    expect(us.canUseDisplayOnly(Languages.fromAcceptLanguage('en-US'))).toBe(true);
    expect(us.canUseDisplayOnly(Languages.fromAcceptLanguage('en-GB'))).toBe(false);
    expect(us.canUseDisplayOnly(Languages.fromAcceptLanguage('de'))).toBe(false);

    const uk = makeSnomed('en-GB');
    expect(uk.canUseDisplayOnly(Languages.fromAcceptLanguage('en'))).toBe(true);
    expect(uk.canUseDisplayOnly(Languages.fromAcceptLanguage('en-GB'))).toBe(true);
    expect(uk.canUseDisplayOnly(Languages.fromAcceptLanguage('en-US'))).toBe(false);
  });
});

describe('SqliteV2Provider displayOnly differential parity in $batch-validate-code', () => {
  const CS_URI = 'http://example.org/fhir/CodeSystem/batch-display-only-diff';
  const SUPP_URI = 'http://example.org/fhir/CodeSystem/batch-display-only-supp';
  const DISPLAY_USE = { system: 'http://terminology.hl7.org/CodeSystem/designation-usage', code: 'display' };
  const SYN_USE = { system: 'http://terminology.hl7.org/CodeSystem/designation-usage', code: '900000000000013009' };

  const SUPPLEMENT = {
    resourceType: 'CodeSystem',
    url: SUPP_URI,
    version: '1.0.0',
    status: 'active',
    content: 'supplement',
    supplements: CS_URI + '|1.0.0',
    concept: [
      {
        code: 'ACT1',
        designation: [
          { language: 'en', use: DISPLAY_USE, value: 'Supplemented Active One' },
          { language: 'de', use: DISPLAY_USE, value: 'Ergaenzung Aktiv Eins' }
        ]
      }
    ]
  };

  const VS_WITH_SUPP = {
    resourceType: 'ValueSet',
    url: 'http://example.org/fhir/ValueSet/batch-display-only-supp-vs',
    version: '1.0.0',
    status: 'active',
    extension: [{
      url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement',
      valueCanonical: SUPP_URI + '|1.0.0'
    }],
    compose: {
      include: [{ system: CS_URI, version: '1.0.0' }]
    }
  };

  let app;
  let tx;
  let dir;
  let factory;

  beforeAll(async () => {
    dir = tmpDir('batch-display-only-diff-');
    app = await getTestApp();
    tx = getTxModule();

    const file = path.join(dir, 'diff.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: CS_URI, version: '1.0.0', name: 'BatchDisplayOnlyDiff' });
    const cAct1 = b.concept('ACT1', { active: true, display: 'Active One' });
    const cAct2 = b.concept('ACT2', { active: true, display: 'Active Two' });
    const cInact = b.concept('INACT1', { active: false, display: 'Retired Concept' });
    const cEmpty = b.concept('EMPTY1', { active: true, display: '' });

    b.item(cAct1, { language: 'en', use: DISPLAY_USE, text: 'Active One', preferred: true });
    b.item(cAct1, { language: 'en', use: SYN_USE, text: 'First Active Synonym' });
    b.item(cAct1, { language: 'de', use: DISPLAY_USE, text: 'Aktiv Eins' });
    b.item(cAct1, { language: 'fr', use: DISPLAY_USE, text: 'Actif Un' });

    b.item(cAct2, { language: 'en', use: SYN_USE, text: 'Second Active Synonym' });
    b.item(cAct2, { language: 'de', use: DISPLAY_USE, text: 'Aktiv Zwei' });

    b.item(cInact, { language: 'en', use: SYN_USE, text: 'Old Retired Term' });
    b.item(cInact, { language: 'de', use: DISPLAY_USE, text: 'Veraltet' });

    b.item(cEmpty, { language: 'en', use: DISPLAY_USE, text: 'Fallback Display' });
    b.finish();

    factory = await loadSqliteV2Factory(tx.i18n, file);
    registerFactory(tx, CS_URI, factory, { version: '1.0.0' });
  }, 60000);

  afterAll(async () => {
    if (factory) factory.store.close();
    await shutdownTestApp();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function runDifferential(opPath, body, headers = {}) {
    const origPrefetch = SqliteV2Provider.prototype.prefetchCodes;
    const seenHintsOn = [];
    const spyOn = jest.spyOn(SqliteV2Provider.prototype, 'prefetchCodes').mockImplementation(function (codes, withDesigs, hints) {
      if (this.system() === CS_URI) {
        seenHintsOn.push(hints || {});
      }
      return origPrefetch.call(this, codes, withDesigs, hints);
    });

    let reqOn = request(app).post(opPath).set('Content-Type', 'application/json');
    for (const [k, v] of Object.entries(headers)) reqOn = reqOn.set(k, v);
    const resOn = await reqOn.send(body);
    spyOn.mockRestore();

    const spyOff = jest.spyOn(SqliteV2Provider.prototype, 'prefetchCodes').mockImplementation(function (codes, withDesigs, hints) {
      const stripped = hints ? { ...hints, displayOnly: false } : {};
      return origPrefetch.call(this, codes, withDesigs, stripped);
    });

    let reqOff = request(app).post(opPath).set('Content-Type', 'application/json');
    for (const [k, v] of Object.entries(headers)) reqOff = reqOff.set(k, v);
    const resOff = await reqOff.send(body);
    spyOff.mockRestore();

    expect(resOn.status).toBe(200);
    expect(resOff.status).toBe(200);
    expect(resOn.body).toEqual(resOff.body);
    return { body: resOn.body, seenHintsOn };
  }

  function makeEntry(parameter) {
    return { name: 'validation', resource: { resourceType: 'Parameters', parameter } };
  }

  test('active, inactive, empty-display, and unknown codes without display use displayOnly and match OFF identically', async () => {
    const payload = {
      resourceType: 'Parameters',
      parameter: [
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'ACT1' } }]),
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'ACT2' } }]),
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'INACT1' } }]),
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'EMPTY1' } }]),
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'UNKNOWN_CODE' } }])
      ]
    };

    const { body, seenHintsOn } = await runDifferential('/tx/r5/CodeSystem/$batch-validate-code', payload);
    expect(seenHintsOn.length).toBeGreaterThan(0);
    expect(seenHintsOn.every(h => h.displayOnly === true)).toBe(true);
    expect(body.parameter).toHaveLength(5);
  });

  test('batch with supplied displays (exact, synonym, wrong) disables displayOnly and matches OFF identically', async () => {
    const payload = {
      resourceType: 'Parameters',
      parameter: [
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'ACT1', display: 'Active One' } }]),
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'ACT1', display: 'First Active Synonym' } }]),
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'ACT2', display: 'Wrong Display' } }]),
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'INACT1', display: 'Old Retired Term' } }])
      ]
    };

    const { seenHintsOn } = await runDifferential('/tx/r5/CodeSystem/$batch-validate-code', payload);
    expect(seenHintsOn.length).toBeGreaterThan(0);
    expect(seenHintsOn.every(h => !h.displayOnly)).toBe(true);
  });

  test('batch requesting foreign languages disables displayOnly and matches OFF identically', async () => {
    const payloadDe = {
      resourceType: 'Parameters',
      parameter: [
        makeEntry([
          { name: 'displayLanguage', valueCode: 'de' },
          { name: 'coding', valueCoding: { system: CS_URI, code: 'ACT1' } }
        ]),
        makeEntry([
          { name: 'displayLanguage', valueCode: 'de' },
          { name: 'coding', valueCoding: { system: CS_URI, code: 'INACT1' } }
        ])
      ]
    };
    const resDe = await runDifferential('/tx/r5/CodeSystem/$batch-validate-code', payloadDe);
    expect(resDe.seenHintsOn.length).toBeGreaterThan(0);
    expect(resDe.seenHintsOn.every(h => !h.displayOnly)).toBe(true);

    const payloadFr = {
      resourceType: 'Parameters',
      parameter: [
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'ACT1' } }])
      ]
    };
    const resFr = await runDifferential('/tx/r5/CodeSystem/$batch-validate-code', payloadFr, { 'Accept-Language': 'fr' });
    expect(resFr.seenHintsOn.length).toBeGreaterThan(0);
    expect(resFr.seenHintsOn.every(h => !h.displayOnly)).toBe(true);
  });

  test('mixed-language batch (default English entry followed by per-entry displayLanguage=de) matches OFF identically', async () => {
    const payload = {
      resourceType: 'Parameters',
      parameter: [
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'ACT1' } }]),
        makeEntry([
          { name: 'displayLanguage', valueCode: 'de' },
          { name: 'coding', valueCoding: { system: CS_URI, code: 'ACT1' } }
        ]),
        makeEntry([{ name: 'coding', valueCoding: { system: CS_URI, code: 'ACT2' } }])
      ]
    };

    const { body } = await runDifferential('/tx/r5/CodeSystem/$batch-validate-code', payload);
    const displayOf = (idx) => body.parameter[idx].resource.parameter.find(p => p.name === 'display')?.valueString;
    expect(displayOf(0)).toBe('Active One');
    expect(displayOf(1)).toBe('Aktiv Eins');
    expect(displayOf(2)).toBe('Active Two');
  });

  test('batch with a CodeSystem supplement attached disables displayOnly and matches OFF identically', async () => {
    const payload = {
      resourceType: 'Parameters',
      parameter: [
        { name: 'tx-resource', resource: SUPPLEMENT },
        makeEntry([
          { name: 'valueSet', resource: VS_WITH_SUPP },
          { name: 'coding', valueCoding: { system: CS_URI, code: 'ACT1' } }
        ]),
        makeEntry([
          { name: 'valueSet', resource: VS_WITH_SUPP },
          { name: 'coding', valueCoding: { system: CS_URI, code: 'ACT2' } }
        ]),
        makeEntry([
          { name: 'valueSet', resource: VS_WITH_SUPP },
          { name: 'coding', valueCoding: { system: CS_URI, code: 'INACT1' } }
        ])
      ]
    };

    const { seenHintsOn } = await runDifferential('/tx/r5/ValueSet/$batch-validate-code', payload);
    expect(seenHintsOn.length).toBeGreaterThan(0);
    expect(seenHintsOn.every(h => !h.displayOnly)).toBe(true);
  });

  test('SqliteV2Provider._designations ignores displayOnly for non-global supplements or concept.display, but keeps it for designation-only global language packs', async () => {
    const runWith = async (supplements) => {
      let needDesigsCalled = 0;
      let displayOnlyCalled = 0;
      const provider = Object.create(SqliteV2Provider.prototype);
      provider.supplements = supplements;
      provider.isCaseSensitive = () => true;
      provider._ensure = async (c) => c;
      provider._displayOnly = () => { displayOnlyCalled++; };
      provider._needDesigs = (c) => { needDesigsCalled++; c.desigs = []; };
      provider._displayLanguageOf = () => 'en';
      provider._ordered = (d) => d;
      provider._listSupplementDesignations = () => {};
      provider.store = { compatibility: {} };

      const displays = { addDesignation: jest.fn() };
      await provider._designations({ code: 'ACT1', row: { display: 'Active One', active: 1 }, displayOnly: true }, displays);
      return { displayOnlyCalled, needDesigsCalled };
    };

    // Non-global supplement -> bypasses displayOnly
    expect(await runWith([new CodeSystem(SUPPLEMENT)])).toEqual({ displayOnlyCalled: 0, needDesigsCalled: 1 });

    // Global supplement with concept.display on ACT1 -> bypasses displayOnly
    const globalWithDisplay = new CodeSystem({
      resourceType: 'CodeSystem',
      url: 'http://example.org/supp-global-disp',
      version: '1.0.0',
      status: 'active',
      content: 'supplement',
      supplements: CS_URI + '|1.0.0',
      language: 'uz',
      extension: [
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type', valueCode: 'lang-pack' },
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global', valueBoolean: true }
      ],
      concept: [{ code: 'ACT1', display: 'UZ Active One' }]
    });
    expect(await runWith([globalWithDisplay])).toEqual({ displayOnlyCalled: 0, needDesigsCalled: 1 });

    // Global supplement with only designations (no concept.display) -> keeps displayOnly
    const globalDesigOnly = new CodeSystem({
      resourceType: 'CodeSystem',
      url: 'http://example.org/supp-global-uz',
      version: '1.0.0',
      status: 'active',
      content: 'supplement',
      supplements: CS_URI + '|1.0.0',
      language: 'uz',
      extension: [
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type', valueCode: 'lang-pack' },
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global', valueBoolean: true }
      ],
      concept: [{ code: 'ACT1', designation: [{ language: 'uz', value: 'UZ Aktiv Bir' }] }]
    });
    expect(await runWith([globalDesigOnly])).toEqual({ displayOnlyCalled: 1, needDesigsCalled: 0 });
  });

  test('single-include ValueSetChecker.check leaves caller displays empty when code is rejected as inactive', async () => {
    const provider = tx.endpoints[0].provider;
    const i18n = tx.i18n;
    const langDefs = i18n.languageDefinitions;
    const { OperationContext } = require('../../tx/operation-context');
    const opContext = new OperationContext(Languages.fromAcceptLanguage('en-US', langDefs, false), i18n);
    const worker = new ValidateWorker(opContext, { error: () => {}, debug: () => {}, info: () => {}, warn: () => {} }, provider, langDefs, i18n);
    const params = new TxParameters(langDefs, i18n, true);
    params.activeOnly = true;
    params.HTTPLanguages = opContext.langs;

    const vs = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/fhir/ValueSet/single-include-inactive-check',
      version: '1.0.0',
      status: 'active',
      compose: { include: [{ system: CS_URI, version: '1.0.0' }] }
    }, 'R5');

    const checker = new ValueSetChecker(worker, vs, params);
    await checker.prepare(vs, params, null);

    const displays = new Designations(langDefs);
    const op = new OperationOutcome();
    try {
      const matched = await checker.check(
        '', CS_URI, '1.0.0', 'INACT1', displays,
        new Set(), { value: '' }, { value: false }, { value: '' }, { value: '' },
        { value: 'null' }, op, null, null, { value: null }, { value: '' }, [], [], { value: null }, null
      );
      expect(matched).toBe(false);
      expect(displays.designations).toHaveLength(0);
      expect(displays.source).toBeNull();
    } finally {
      await opContext.closeProviders();
    }
  });

  test('lazy addNote skips diagnostic string formatting when diagnostics=false and records full steps when diagnostics=true', async () => {
    const spyInclude = jest.spyOn(Renderer.prototype, 'displayValueSetInclude');

    const resOff = await request(app)
      .post('/tx/r5/CodeSystem/$validate-code')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'url', valueUri: CS_URI },
          { name: 'code', valueCode: 'ACT1' }
        ]
      });
    expect(resOff.status).toBe(200);
    expect(resOff.body.parameter.find(p => p.name === 'result')?.valueBoolean).toBe(true);
    expect(spyInclude).not.toHaveBeenCalled();

    const resOn = await request(app)
      .post('/tx/r5/CodeSystem/$validate-code')
      .set('Content-Type', 'application/json')
      .send({
        resourceType: 'Parameters',
        parameter: [
          { name: 'url', valueUri: CS_URI },
          { name: 'code', valueCode: 'ACT1' },
          { name: 'diagnostics', valueBoolean: true }
        ]
      });
    expect(resOn.status).toBe(200);
    expect(spyInclude).toHaveBeenCalled();
    const diag = resOn.body.parameter.find(p => p.name === 'diagnostics')?.valueString || '';
    expect(diag).toContain('check code in');
    expect(diag).toContain('Code "ACT1" found in');
  });
});
