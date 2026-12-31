//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// The engine's settings and evaluation frame (library/fhir/fhirpath/fhirpath-settings.js): every
// use of the engine is given a frame, which has the settings, the location, the type warnings and
// the trace log, so uses that run at the same time (evaluation is async) don't see each other's

const { testStructures } = require('../../../helpers/fhir-structures');
const { FHIRPathEngine, FHIRPathEngineSettings, FHIRPathEvaluationFrame, FHIRPathConstantEvaluationMode } = require('../../../../library/fhir/fhirpath/fhirpath-engine');
const { BaseHostServices, TERMINOLOGY_FUNCTIONS } = require('../../../../library/fhir/fhirpath/base-host-services');
const { TxServerTerminology } = require('../../../../library/fhir/fhirpath/tx-server-terminology');
const { TypeDetails, FP_Integer } = require('../../../../library/fhir/fhirpath/type-details');
const { CollectionStatus } = require('../../../../library/fhir/fhirpath/expression-node');
const { Element } = require('../../../../library/fhir/element-model');

let structures;

beforeAll(async () => {
  structures = await testStructures();
}, 120000);

const values = (list) => list.map(e => e.primitiveValue());
const patient = () => Element.fromResource({ resourceType: 'Patient', id: 'p1', active: true, name: [{ given: ['a', 'b'] }] }, structures);
const observation = () => Element.fromResource({ resourceType: 'Observation', status: 'final', code: { text: 'x' }, valueString: 'v' }, structures);

describe('FHIRPathEngineSettings', () => {
  test('the defaults, and forVersion', () => {
    const s = new FHIRPathEngineSettings();
    expect(s.allowPolymorphicNames).toBe(false);
    expect(s.doNotEnforceAsSingletonRule).toBe(false);
    expect(s.maxExecutionMillis).toBe(60000);
    expect(s.terminologyServiceOptions).toEqual({});
    // before R5, 'as' doesn't need a singleton
    expect(FHIRPathEngineSettings.forVersion('4.0.1').doNotEnforceAsSingletonRule).toBe(true);
    expect(FHIRPathEngineSettings.forVersion('5.0.0').doNotEnforceAsSingletonRule).toBe(false);
    expect(new FHIRPathEngine(structures, { version: '4.0.1' }).getSettings().doNotEnforceAsSingletonRule).toBe(true);
  });

  test('a copy is independent, except the terminology service options, which are shared', () => {
    const s = new FHIRPathEngineSettings();
    s.terminologyServiceOptions = { displayLanguage: 'de' };
    const c = s.copy();
    s.allowPolymorphicNames = true;
    expect(c.allowPolymorphicNames).toBe(false);
    expect(c.terminologyServiceOptions).toBe(s.terminologyServiceOptions);
  });

  test('the engine\'s constructor options set its default settings', () => {
    expect(new FHIRPathEngine(structures, { maxExecutionMillis: 1234 }).getSettings().maxExecutionMillis).toBe(1234);
  });
});

describe('FHIRPathEvaluationFrame', () => {
  test('a frame has a frozen copy of the settings: changing the engine\'s afterwards doesn\'t change it', () => {
    const engine = new FHIRPathEngine(structures);
    const frame = engine.newFrame();
    engine.getSettings().allowPolymorphicNames = true;
    expect(frame.settings.allowPolymorphicNames).toBe(false);
    expect(engine.newFrame().settings.allowPolymorphicNames).toBe(true);
    expect(Object.isFrozen(frame.settings)).toBe(true);
    expect(() => new FHIRPathEvaluationFrame({})).toThrow(TypeError);
  });

  test('every use of the engine needs one: a call without it is a TypeError, not a shifted argument', async () => {
    const engine = new FHIRPathEngine(structures);
    await expect(engine.evaluate(patient(), 'name.given')).rejects.toThrow(TypeError);
    expect(() => engine.parse('name.given')).toThrow(TypeError);
    expect(() => engine.check(null, 'Patient', 'Patient', 'Patient', 'name.given')).toThrow(/needs a FHIRPathEvaluationFrame/);
    expect(() => engine.checkOnTypes(null, 'Patient', 'Patient', ['Patient'], 'name.given', [])).toThrow(TypeError);
  });

  test('the location goes in the error messages of the uses with that frame only', async () => {
    const engine = new FHIRPathEngine(structures);
    const here = engine.newFrame();
    here.setLocation('Patient.inv-1');
    expect(() => engine.check(null, here, 'Patient', 'Patient', 'Patient', 'nam.given')).toThrow(/\(at Patient\.inv-1\)/);
    expect(() => engine.check(null, engine.newFrame(), 'Patient', 'Patient', 'Patient', 'nam.given')).not.toThrow(/\(at /);
    await expect(engine.evaluate(here, patient(), 'name.given.single()')).rejects.toThrow(/\(at Patient\.inv-1\)/);
  });

  test('type warnings are the frame\'s, and each check starts with none', () => {
    const engine = new FHIRPathEngine(structures);
    const one = engine.newFrame();
    const two = engine.newFrame();
    engine.check(null, one, 'Patient', 'Patient', 'Patient', 'name.given = \'x\'');
    expect(one.getTypeWarnings().map(w => w.id)).toEqual(['FHIRPATH_COLLECTION_STATUS_OPERATION_LEFT']);
    expect(two.getTypeWarnings()).toEqual([]);
    engine.check(null, one, 'Patient', 'Patient', 'Patient', 'active = true');
    expect(one.getTypeWarnings()).toEqual([]);
    // and checkOnTypes also adds them to the array it's given
    const warnings = [];
    engine.checkOnTypes(null, two, 'Patient', 'Patient', ['Patient'], engine.parse(two, 'name.given = \'x\''), warnings);
    expect(warnings.map(w => w.id)).toEqual(['FHIRPATH_COLLECTION_STATUS_OPERATION_LEFT']);
    expect(two.getTypeWarnings().map(w => w.id)).toEqual(['FHIRPATH_COLLECTION_STATUS_OPERATION_LEFT']);
  });

  test('the trace log is the frame\'s: evaluations at the same time on one engine keep their own', async () => {
    const engine = new FHIRPathEngine(structures);
    const one = engine.newFrame();
    const two = engine.newFrame();
    await Promise.all([
      engine.evaluate(one, patient(), 'name.given.trace(\'one\')'),
      engine.evaluate(two, patient(), 'active.trace(\'two\')')
    ]);
    expect(one.getTraceLog()).toBe('one: a,b');
    expect(two.getTraceLog()).toBe('two: true');
    // the engine never clears it: the application does
    await engine.evaluate(one, patient(), 'id.trace(\'id\')');
    expect(one.getTraceLog()).toBe('one: a,b; id: p1');
    one.clearTraceLog();
    expect(one.getTraceLog()).toBe('');
  });

  test('the settings come from the frame: two frames on one engine, two answers', async () => {
    const engine = new FHIRPathEngine(structures);
    const strict = engine.newFrame();
    const settings = engine.getSettings().copy();
    settings.allowPolymorphicNames = true;
    const lenient = new FHIRPathEvaluationFrame(settings);
    const obs = observation();
    const [s, l] = await Promise.all([engine.evaluate(strict, obs, 'Observation.valueString'), engine.evaluate(lenient, obs, 'Observation.valueString')]);
    expect(values(s)).toEqual([]);
    expect(values(l)).toEqual(['v']);
    // and the type check
    expect(() => engine.check(null, strict, 'Observation', 'Observation', 'Observation', 'valueString')).toThrow(/valueString/);
    expect(engine.check(null, lenient, 'Observation', 'Observation', 'Observation', 'valueString').toString()).toContain('string');
  });

  test('parse settings come from the frame: double quotes, unknown functions', () => {
    const engine = new FHIRPathEngine(structures);
    const settings = engine.getSettings().copy();
    settings.allowDoubleQuotes = true;
    settings.allowUnknownFunctions = true;
    const lenient = new FHIRPathEvaluationFrame(settings);
    expect(() => engine.parse(engine.newFrame(), 'name.given = "a"')).toThrow();
    expect(() => engine.parse(lenient, 'name.given = "a"')).not.toThrow();
    expect(() => engine.parse(engine.newFrame(), 'name.unknownFn()')).toThrow();
    expect(() => engine.parse(lenient, 'name.unknownFn()')).not.toThrow();
  });

  test('as on a collection: the frame\'s doNotEnforceAsSingletonRule', async () => {
    const engine = new FHIRPathEngine(structures);
    await expect(engine.evaluate(engine.newFrame(), patient(), 'name.given as string')).rejects.toThrow(/Attempt to use 'as\(\)' on more than one item/);
    const settings = engine.getSettings().copy();
    settings.doNotEnforceAsSingletonRule = true;
    expect(values(await engine.evaluate(new FHIRPathEvaluationFrame(settings), patient(), 'name.given as string'))).toEqual(['a', 'b']);
  });
});

describe('the host services are given the frame, after the app context', () => {
  test('constants, functions, references and profiles', async () => {
    const engine = new FHIRPathEngine(structures);
    const seen = [];
    const note = (what, frame) => seen.push([what, frame]);
    engine.setHostServices({
      resolveConstantType: (e, app, frame, name, mode) => {
        note('resolveConstantType', frame);
        return name === 'answer' && mode === FHIRPathConstantEvaluationMode.EXPLICIT ? new TypeDetails(CollectionStatus.SINGLETON, FP_Integer) : null;
      },
      resolveConstant: async (e, app, frame, name) => {
        note('resolveConstant', frame);
        return name === 'answer' ? [Element.system('Integer', 42)] : [];
      },
      resolveFunction: (e, name) => (name === 'twice' ? { minParameters: 0, maxParameters: 0 } : null),
      checkFunction: (e, app, frame) => {
        note('checkFunction', frame);
        return new TypeDetails(CollectionStatus.SINGLETON, FP_Integer);
      },
      executeFunction: async (e, app, frame, focus) => {
        note('executeFunction', frame);
        return focus.map(f => Element.system('Integer', f.value * 2));
      },
      paramIsType: () => false,
      resolveReference: async (e, app, frame) => {
        note('resolveReference', frame);
        return null;
      },
      conformsToProfile: async (e, app, frame) => {
        note('conformsToProfile', frame);
        return true;
      }
    });
    const frame = engine.newFrame();
    engine.check({}, frame, 'Patient', 'Patient', 'Patient', engine.parse(frame, '%answer.twice()'));
    expect(values(await engine.evaluate(frame, patient(), '%answer.twice()', { appContext: {} }))).toEqual(['84']);
    await engine.evaluate(frame, patient(), '\'Patient/1\'.resolve()');
    await engine.evaluate(frame, patient(), 'conformsTo(\'http://example.org/p\')');
    expect([...new Set(seen.map(s => s[0]))]).toEqual(['resolveConstantType', 'checkFunction', 'resolveConstant', 'executeFunction', 'resolveReference', 'conformsToProfile']);
    expect(seen.every(s => s[1] === frame)).toBe(true);
  });

  test('memberOf() and the %terminologies functions: the frame, and its terminology service options', async () => {
    const engine = new FHIRPathEngine(structures);
    const hs = new BaseHostServices();
    for (const f of TERMINOLOGY_FUNCTIONS) {
      hs.registerFunction(f);
    }
    engine.setHostServices(hs);
    const asked = [];
    engine.services.terminology = {
      resolveValueSet: (e, app, frame, url) => {
        asked.push(['resolveValueSet', frame]);
        return { resourceType: 'ValueSet', url };
      },
      validateCode: async (e, app, frame, coded, vs, options) => {
        asked.push(['validateCode', frame, options]);
        return { ok: true };
      },
      expand: async (e, app, frame, vs, options) => {
        asked.push(['expand', frame, options]);
        return { ok: true, valueSet: { resourceType: 'ValueSet', url: vs.url } };
      }
    };
    const settings = engine.getSettings().copy();
    settings.terminologyServiceOptions = Object.freeze({ displayLanguage: 'de', membershipOnly: true });
    const frame = new FHIRPathEvaluationFrame(settings);
    expect(values(await engine.evaluate(frame, null, '\'male\'.memberOf(\'http://hl7.org/fhir/ValueSet/administrative-gender\')'))).toEqual(['true']);
    await engine.evaluate(frame, null, '%terminologies.expand(\'http://hl7.org/fhir/ValueSet/administrative-gender\')');
    expect(asked.every(a => a[1] === frame)).toBe(true);
    const validate = asked.find(a => a[0] === 'validateCode');
    // memberOf() adds guessSystem for a plain code, as Java's withGuessSystem(), and lenient display validation
    // (a display that isn't right doesn't make the answer false), as Java's setDisplayWarningMode(true), to a copy
    expect(validate[2]).toEqual({ displayLanguage: 'de', membershipOnly: true, guessSystem: true, lenientDisplayValidation: true });
    expect(settings.terminologyServiceOptions).toEqual({ displayLanguage: 'de', membershipOnly: true });
    expect(asked.find(a => a[0] === 'expand')[2]).toEqual({ displayLanguage: 'de', membershipOnly: true });
  });

  test('TxServerTerminology sends the options as the operations\' parameters', async () => {
    const posted = [];
    const tx = new TxServerTerminology({
      post: async (p, body) => {
        posted.push([p, body.parameter]);
        return { status: 200, resource: p.includes('expand') ? { resourceType: 'ValueSet' } : { resourceType: 'Parameters', parameter: [{ name: 'result', valueBoolean: true }] } };
      }
    });
    const engine = new FHIRPathEngine(structures);
    const frame = engine.newFrame();
    const vs = tx.resolveValueSet(engine, null, frame, 'http://example.org/vs');
    const options = { displayLanguage: 'de', activeOnly: true, membershipOnly: true, versionFlexible: false, lenientDisplayValidation: true, unknown: 1 };
    await tx.validateCode(engine, null, frame, Element.system('String', 'x'), vs, { ...options, guessSystem: true });
    await tx.expand(engine, null, frame, vs, options);
    const names = (i) => posted[i][1].map(p => p.name);
    // (a boolean only when it's true, as Java: versionFlexible is false, so no default-to-latest-version)
    expect(names(0)).toEqual(['url', 'code', 'inferSystem', 'displayLanguage', 'activeOnly', 'valueset-membership-only', 'lenient-display-validation']);
    expect(posted[0][1].filter(p => 'valueBoolean' in p && p.name !== 'inferSystem').every(p => p.valueBoolean === true)).toBe(true);
    expect(names(1)).toEqual(['url', 'displayLanguage', 'activeOnly']);
  });
});
