//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// library/fhir/fhirpath/fhirpath-engine.js: the FHIRPath type checking, against the fhir-test-cases
// FHIRPath suite as the Java FHIRPathTests runs it (each test is checked, on its contextType, its
// context, or its input's type, unless it says skipStaticCheck: a test marked invalid="semantic"
// must fail the check, and every other test must pass it), with the same types and errors as the
// Java engine (tests/data/fhirpath-check-java.json), and the type warnings the suite says it should
// produce (fhir-test-cases r5/fhirpath/tests-fhir-r5-warnings.xml); and the parts on their own.

const fs = require('fs');
const path = require('path');
const folders = require('../../../library/server/folder-setup');
const { PackageManager } = require('../../../library/fhir/package-manager');
const { readStructureDefinitions } = require('../../../library/fhir/fhir-model');
const { StructureDefinitionContext } = require('../../../library/fhir/structure-definition-context');
const { FHIRPathEngine, PathEngineException, FHIRPathConstantEvaluationMode } = require('../../../library/fhir/fhirpath/fhirpath-engine');
const { BaseHostServices, TERMINOLOGY_FUNCTIONS } = require('../../../library/fhir/fhirpath/base-host-services');
const { TypeDetails, ProfiledType, javaHashSetOrder, FP_String, FP_Integer, FP_Boolean } = require('../../../library/fhir/fhirpath/type-details');
const { CollectionStatus } = require('../../../library/fhir/fhirpath/expression-node');
const { readSuite, checkedCases, caseKey, inputType, readTypeWarnings } = require('../../helpers/fhirpath-check-java/suite');

const SD = 'http://hl7.org/fhir/StructureDefinition/';

// ---- the suite ----------------------------------------------------------------------------------

// what the Java engine said of each test (tests/helpers/fhirpath-check-java/FPCheck.java made it)
const JAVA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'fhirpath-check-java.json'), 'utf8'));

let ctx = null;
let unavailable = null;

async function loadContext() {
  const cache = folders.subDir('terminology-cache');
  const name = await new PackageManager(['https://packages2.fhir.org/packages', 'https://packages.fhir.org'], cache).fetch('hl7.fhir.r5.core', '5.0.0');
  const c = new StructureDefinitionContext();
  c.seeAll(readStructureDefinitions(path.isAbsolute(name) ? name : path.join(cache, name)), { id: 'hl7.fhir.r5.core', version: '5.0.0' });
  // as Java's FHIRPathTests (TestingUtilities.getSharedWorkerContext): the extensions pack too, so
  // the extensions the tests use are known
  const ext = await new PackageManager(['https://packages2.fhir.org/packages', 'https://packages.fhir.org'], cache).fetch('hl7.fhir.uv.extensions', '5.2.0');
  c.seeAll(readStructureDefinitions(path.isAbsolute(ext) ? ext : path.join(cache, ext)), { id: 'hl7.fhir.uv.extensions', version: '5.2.0' });
  return c;
}

beforeAll(async () => {
  try {
    ctx = await loadContext();
  } catch (e) {
    unavailable = e.message;
    // eslint-disable-next-line no-console -- says why the tests pass without checking
    console.log(`fhirpath check tests: hl7.fhir.r5.core#5.0.0 is not available (${unavailable}) - skipped`);
  }
}, 180000);

function makeEngine() {
  const engine = new FHIRPathEngine(ctx);
  const hs = new BaseHostServices();
  for (const f of TERMINOLOGY_FUNCTIONS) {
    hs.registerFunction(f);
  }
  engine.setHostServices(hs);
  return engine;
}

/** As FHIRPathTests: check the test: {parse} (the error), or {check} (the error) or {types}, and {warnings} */
function checkTest(engine, t) {
  engine.setAllowPolymorphicNames(t.mode === 'lenient/polymorphics');
  let node;
  try {
    node = engine.parse(t.expression);
  } catch (e) {
    return { parse: e };
  }
  try {
    const rt = t.inputfile ? inputType(t.inputfile) : null;
    const res = t.inputfile ? { resourceType: rt } : null;
    let types;
    if (t.contextType) {
      types = engine.checkOnTypes(res, rt, rt, t.contextType.split('|'), node, []);
    } else if (t.context) {
      types = engine.check(res, rt, rt, t.context, node);
    } else if (res == null) {
      types = engine.check(null, null, null, node);
    } else {
      types = engine.check(res, rt, rt, rt, node);
    }
    // the warnings from any form of the check (the engine is new for each test)
    return { types, warnings: engine.getTypeWarnings() };
  } catch (e) {
    return { check: e, warnings: [] };
  }
}

// where library/fhir/fhirpath/parser.js is stricter than Java's (as fhirpath-parser.test.js)
// (.div: div is an operator in the grammar, so a member called div needs backticks; Java's parser allows it)
const PARSER_STRICTER = new Set(['text.div.htmlChecks()', '@T14:34:28Z.is(Time)', '@T14:34:28+10:00.is(Time)', 'Bundle.entry.resource.where(id=\'p-inline\').text.div.htmlChecks()', 'Bundle.entry.resource.where(id=\'p-nested-p\').text.div.htmlChecks()', 'Bundle.entry.resource.where(id=\'p-table\').text.div.htmlChecks()']);

describe('the fhir-test-cases FHIRPath suite (r5/fhirpath/tests-fhir-r5.xml)', () => {
  const suite = readSuite();
  const cases = checkedCases(suite);
  const typeWarnings = readTypeWarnings();

  test('the suite is there', () => {
    expect(suite.length).toBeGreaterThan(1000);
    expect(suite.filter(t => t.invalid === 'semantic').length).toBeGreaterThan(20);
    // most have the Java engine's answer to compare with
    expect(cases.filter(t => JAVA.results[caseKey(t)]).length).toBeGreaterThan(cases.length * 0.9);
    // and the warnings the tests should produce
    expect(typeWarnings.size).toBeGreaterThan(20);
  });

  test.each(cases.map(t => [t.name, t]))('%s', (name, t) => {
    if (!ctx) {
      return;
    }
    const r = checkTest(makeEngine(), t);
    if (r && r.parse) {
      // a syntax error is for the parser's tests (fhirpath-parser.test.js), which knows where it's
      // stricter than Java's
      expect(t.invalid === 'syntax' || PARSER_STRICTER.has(t.expression)).toBe(true);
      return;
    }
    if (t.invalid === 'semantic') {
      expect(r.check ? 'failed' : 'passed').toBe('failed');
    } else if (r.check) {
      throw new Error(`Unexpected exception checking '${t.expression}': ${r.check.message}`);
    }
    // the type warnings the suite says it should produce (tests-fhir-r5-warnings.xml)
    if (!r.check) {
      expect(r.warnings.map(w => w.message)).toEqual(typeWarnings.get(t.testName) || []);
    }
    // and what the Java engine said, exactly: the types, or the error
    const java = JAVA.results[caseKey(t)];
    if (java) {
      const js = r.check ? { error: (r.check instanceof PathEngineException ? 'PathEngineException' : r.check.constructor.name) + ': ' + r.check.message } : { types: r.types.toString() };
      expect(js).toEqual(java);
    }
  });
});

// ---- the parts ----------------------------------------------------------------------------------

describe('TypeDetails', () => {
  test('Java\'s HashSet order', () => {
    // as java.util.HashSet (checked against Java)
    expect(javaHashSetOrder(['http://hl7.org/fhirpath/System.String', 'http://hl7.org/fhirpath/System.Integer', SD + 'Patient']))
      .toEqual(['http://hl7.org/fhirpath/System.Integer', 'http://hl7.org/fhirpath/System.String', SD + 'Patient']);
    const many = ['http://hl7.org/fhirpath/System.String', 'http://hl7.org/fhirpath/System.Integer', SD + 'Patient', ...'abcdefghijklmnopqrstuvwxyz'.split('')];
    expect(javaHashSetOrder(many)).toEqual(['http://hl7.org/fhirpath/System.String', 'http://hl7.org/fhirpath/System.Integer',
      ...'abcdefghijklmnopqrstuvwxyz'.split(''), SD + 'Patient']);
  });

  test('names become urls; adding the same type merges its profiles', () => {
    const td = new TypeDetails(CollectionStatus.SINGLETON, 'Patient');
    expect(td.getType()).toBe(SD + 'Patient');
    td.addType('Patient', 'http://example.org/p1');
    td.addType(new ProfiledType('Patient'));
    expect(td.getProfiledTypes()).toHaveLength(1);
    expect(td.getProfiles('Patient')).toEqual(['http://example.org/p1']);
    expect(td.hasType('Patient')).toBe(true);
    expect(td.toString()).toBe('SINGLETON[' + SD + 'Patient]');
    expect(td.describeMin()).toBe('FHIR.Patient');
  });

  test('collection status: update, union, addType with a status', () => {
    const a = new TypeDetails(CollectionStatus.SINGLETON, FP_String);
    a.update(new TypeDetails(CollectionStatus.ORDERED, FP_Integer));
    expect(a.getCollectionStatus()).toBe(CollectionStatus.ORDERED);
    expect(a.union(new TypeDetails(CollectionStatus.UNORDERED, FP_Boolean)).getCollectionStatus()).toBe(CollectionStatus.UNORDERED);
    const b = new TypeDetails(CollectionStatus.SINGLETON);
    b.addType(CollectionStatus.ORDERED, new ProfiledType('string'));
    expect(b.getCollectionStatus()).toBe(CollectionStatus.ORDERED);
    expect(b.isList()).toBe(true);
  });

  test('with the context: a primitive matches its System type, a type its ancestors', () => {
    if (!ctx) {
      return;
    }
    expect(new TypeDetails(CollectionStatus.SINGLETON, FP_String).hasType(ctx, 'string')).toBe(true);
    expect(new TypeDetails(CollectionStatus.SINGLETON, SD + 'DomainResource').hasType(ctx, 'Patient')).toBe(true);
    expect(new TypeDetails(CollectionStatus.SINGLETON, SD + 'Observation').hasType(ctx, 'Patient')).toBe(false);
  });
});

describe('the check', () => {
  const check = (context, expr, host = true) => {
    const engine = host ? makeEngine() : new FHIRPathEngine(ctx);
    return engine.check(null, 'Patient', 'Patient', context, expr);
  };

  test('the types of paths', () => {
    if (!ctx) {
      return;
    }
    expect(check('Patient', 'name.given').toString()).toBe('ORDERED[' + SD + 'string]');
    expect(check('Patient', 'birthDate').toString()).toBe('SINGLETON[' + SD + 'date]');
    expect(check('Patient', 'name').getType()).toBe(SD + 'HumanName');
    expect(check('Patient', 'contact.name').getType()).toBe(SD + 'HumanName');
    expect(check('Patient', 'name.given.first() + \'x\'').toString()).toBe('SINGLETON[http://hl7.org/fhirpath/System.String]');
    expect(check('Patient', 'name.count() > 1').toString()).toBe('SINGLETON[http://hl7.org/fhirpath/System.Boolean]');
    expect(check('Patient', 'Patient.deceased').getTypes()).toEqual(new Set([SD + 'boolean', SD + 'dateTime']));
    expect(check('Patient', 'deceased.ofType(boolean)').toString()).toBe('SINGLETON[' + SD + 'boolean]');
    expect(check('Patient', 'managingOrganization.resolve()').getType()).toBe(SD + 'Resource');
    expect(check('Patient.name', 'given').toString()).toBe('ORDERED[' + SD + 'string]');
  });

  test('a specialised primitive is its System type', () => {
    if (!ctx) {
      return;
    }
    // positiveInt specialises integer, so it is a System.Integer: a legal parameter to substring()
    expect(makeEngine().check(null, 'Appointment', 'Appointment', 'Appointment', '\'abcdef\'.substring(Appointment.minutesDuration)').toString())
      .toBe('SINGLETON[http://hl7.org/fhirpath/System.String]');
  });

  test('extension() with a url that isn\'t a constant, or isn\'t known: a list of extensions', () => {
    if (!ctx) {
      return;
    }
    const url = '\'http://hl7.org/fhir/StructureDefinition/\' + \'patient-birthTime\'';
    expect(check('Patient', `Patient.birthDate.extension(${url})`).toString()).toBe('ORDERED[' + SD + 'Extension]');
    expect(check('Patient', `Patient.birthDate.extension(${url}).value.toString()`).toString()).toBe('SINGLETON[http://hl7.org/fhirpath/System.String]');
    expect(check('Patient', 'Patient.birthDate.extension(\'http://example.org/unknown\')').toString()).toBe('ORDERED[' + SD + 'Extension]');
  });

  test('where(resolve() is X) on a Reference with no target profiles: X is its target', () => {
    if (!ctx) {
      return;
    }
    const td = makeEngine().check(null, 'Parameters', 'Parameters', 'Parameters', 'Parameters.parameter.value.ofType(Reference).where(resolve() is Patient)');
    expect(td.toString()).toBe('SINGLETON[' + SD + 'Reference]');
    expect([...td.getTargets()]).toEqual(['Patient']);
  });

  test('errors: an unknown name, a function on the wrong type, a wrong parameter type', () => {
    if (!ctx) {
      return;
    }
    expect(() => check('Patient', 'nam.given')).toThrow(PathEngineException);
    expect(() => check('Patient', 'nam.given')).toThrow('Error evaluating FHIRPath expression: The name \'nam\' is not valid for any of the possible types: [' + SD + 'Patient] (@char 1)');
    expect(() => check('Patient', 'name.upper()')).toThrow(/The function upper can only be used on string, uri, url, code, id/);
    expect(() => check('Patient', 'name.given.substring(\'a\')')).toThrow(/The parameter type .*System.String is not legal for substring parameter 1/);
    try {
      check('Patient', 'name.length()');
      throw new Error('no error');
    } catch (e) {
      expect(e.id).toBe('FHIRPATH_PRIMITIVE_ONLY');
      expect(e.message).toMatch(/^Error evaluating FHIRPath expression: The function length can only be used on primitives, but this type is \[/);
    }
  });

  test('constants and the host', () => {
    if (!ctx) {
      return;
    }
    expect(check('Patient', '%resource.id').getTypes().size).toBe(1);
    expect(() => check('Patient', '%unknown')).toThrow(/Invalid FHIRPath Constant/);
    expect(() => check(null, 'name', false)).toThrow(/No host services are provided/);
    const engine = new FHIRPathEngine(ctx);
    engine.setHostServices({
      resolveConstantType: (e, app, name, mode) => (name === 'answer' && mode === FHIRPathConstantEvaluationMode.EXPLICIT ? new TypeDetails(CollectionStatus.SINGLETON, FP_Integer) : null)
    });
    expect(engine.check(null, 'Patient', 'Patient', 'Patient', '%answer + 1').toString()).toBe('SINGLETON[http://hl7.org/fhirpath/System.Integer]');
  });

  test('warnings', () => {
    if (!ctx) {
      return;
    }
    const engine = makeEngine();
    const warnings = [];
    engine.checkOnTypes(null, 'Patient', 'Patient', ['Patient'], engine.parse('name.given = \'x\''), warnings);
    expect(warnings.map(w => w.id)).toEqual(['FHIRPATH_COLLECTION_STATUS_OPERATION_LEFT']);
    expect(warnings[0].message).toBe('The left side is inherently a collection, and so the expression \'name.given = \'x\'\' may fail or return false if there is more than one item in the content being evaluated');
  });

  test('the elements a check used', () => {
    if (!ctx) {
      return;
    }
    const deps = new Set();
    makeEngine().check(null, 'Patient', 'Patient', 'Patient', makeEngine().parse('name.given'), deps);
    expect([...deps].map(ed => ed.path)).toEqual(['Patient.name', 'HumanName.given']);
  });
});
