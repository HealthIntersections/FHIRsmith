//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath test sling: runs the fhir-test-cases FHIRPath suite (R6, ./suite.js) as the Java
 * FHIRPathTests (org.hl7.fhir.standalone) does, against an evaluator that can be swapped: fhirpath.js
 * now (./fhirpathjs-evaluator.js, the baseline), the port of the Java engine when it runs
 * expressions.
 *
 * Each test, as Java:
 *  1. parse, with library/fhir/fhirpath/parser.js (the port): invalid="syntax" must fail here, and
 *     nothing else may
 *  2. type check, with the port's checker over the R6 StructureDefinitions (unless skipStaticCheck):
 *     on the contextType, the context, or the input's type. invalid="semantic" must fail here, and
 *     nothing else may; the type warnings must be those tests-fhir-r6-warnings.xml lists (not for
 *     the hacker group)
 *  3. evaluate, with the evaluator: on the input, or, when the test has a context, on the one item
 *     the context selects. invalid="execution" must fail here, and nothing else may
 *  4. compare the outputs: as many as expected, and each one's type and value (in order, unless
 *     ordered="false"); predicate="true" makes the outcome a boolean first
 *
 * Java runs each test with an input against two models (its generated classes and the element
 * model); here there is one (the JSON). CDA tests are skipped (they need the CDA packages). The
 * hacker group runs with a one second time limit and a hard timeout, and a test that stops at the
 * time limit passes (as Java). The time zone is UTC while the tests run.
 *
 * An evaluator:
 *   {
 *     name: string,
 *     prepare({ structures, model }) - the sling's context, before any test (optional)
 *     skip(test): string|null - why the evaluator can't run a test (optional)
 *     async evaluate(focus, expression, node, settings): items - focus is the input (the resource's
 *       JSON) or an item an earlier evaluation gave; node is the port's parse of the expression;
 *       settings: { resource (the input: %resource), allowPolymorphicNames, maxExecutionMillis }. Throws
 *       when the expression fails (an error with notImplemented set is something not ported yet, which
 *       fails a test that expects an error too)
 *     outcomes(items): [{ type, primitive, value, fpValue, quantity }] - each item as the tests
 *       compare it: its FHIR type (System types as Java's fhirType(): boolean, string, integer,
 *       decimal, date, dateTime, time, Quantity), its value (asStringValue / primitiveValue), its
 *       value as FHIRPath writes it (fpValue: @ before dates and times), and for a quantity
 *       { value, unit, code, system }
 *   }
 *
 * @module tests/helpers/fhirpath-sling/sling
 */

const path = require('path');
const fhirJson = require('../../../library/fhir/fhir-json');
const { fromXml } = require('../../../library/fhir/fhir-xml');
const { loadModel, readStructureDefinitions } = require('../../../library/fhir/fhir-model');
const { PackageManager } = require('../../../library/fhir/package-manager');
const { StructureDefinitionContext } = require('../../../library/fhir/structure-definition-context');
const { FHIRPathEngine } = require('../../../library/fhir/fhirpath/fhirpath-engine');
const { BaseHostServices, TERMINOLOGY_FUNCTIONS } = require('../../../library/fhir/fhirpath/base-host-services');
const { setDefaultTimeZone } = require('../../../library/fhir/fhirpath/date-time');
const { readSuite, readTypeWarnings, readInput } = require('./suite');

const PACKAGE_SERVERS = ['https://packages2.fhir.org/packages', 'https://packages.fhir.org'];
/** as the Java tests' shared context (standalone TestingUtilities): R6 core, and the extensions */
const CORE_PACKAGE = 'hl7.fhir.r6.core#6.0.0-snapshot1';
const EXTENSIONS_PACKAGE = 'hl7.fhir.uv.extensions#5.2.0';

/** the hacker group's time limit (ms), as Java's, and the hard timeout on each of its tests */
const HACKER_MAX_MILLIS = 1000;
const HACKER_TIMEOUT = 30000;

const SKIPPED_MODES = { cda: 'CDA: needs the CDA packages' };

const CALENDAR_UNITS = ['year', 'years', 'month', 'months', 'week', 'weeks', 'day', 'days', 'hour', 'hours',
  'minute', 'minutes', 'second', 'seconds', 'millisecond', 'milliseconds'];
const CALENDAR_UCUM = {
  year: 'a', years: 'a', month: 'mo', months: 'mo', week: 'wk', weeks: 'wk', day: 'd', days: 'd', hour: 'h',
  hours: 'h', minute: 'min', minutes: 'min', second: 's', seconds: 's', millisecond: 'ms', milliseconds: 'ms'
};

/**
 * The R6 StructureDefinitions and type model the sling needs (fetched into the cache folder if
 * need be)
 * @param {string} cacheFolder
 * @returns {Promise<{structures: StructureDefinitionContext, model: Object}>}
 */
async function loadContext(cacheFolder) {
  const pm = new PackageManager(PACKAGE_SERVERS, cacheFolder);
  const structures = new StructureDefinitionContext();
  for (const p of [CORE_PACKAGE, EXTENSIONS_PACKAGE]) {
    const [id, version] = p.split('#');
    const name = await pm.fetch(id, version);
    structures.seeAll(readStructureDefinitions(path.isAbsolute(name) ? name : path.join(cacheFolder, name)), { id, version });
  }
  const model = await loadModel({ corePackage: CORE_PACKAGE, packageManager: pm, cacheFolder });
  return { structures, model };
}

/** As Java's FHIRPathTestEvaluationServices, for parsing and checking: the terminology functions */
function makeCheckEngine(structures) {
  const engine = new FHIRPathEngine(structures);
  const hs = new BaseHostServices();
  for (const f of TERMINOLOGY_FUNCTIONS) {
    hs.registerFunction(f);
  }
  engine.setHostServices(hs);
  return engine;
}

/** A test's result */
const pass = (t) => ({ name: t.name, testing: t.testing, status: 'pass' });
const fail = (t, stage, reason) => ({ name: t.name, testing: t.testing, status: 'fail', stage, reason });
const skip = (t, reason) => ({ name: t.name, testing: t.testing, status: 'skip', reason });

/** As Java's parseQuantityString: an expected Quantity output ("1.5 'mg'", "3 days", "4") */
function parseQuantityString(s) {
  s = s.trim();
  const sp = s.indexOf(' ');
  if (sp === -1) {
    return /^[+-]?[0-9]+(\.[0-9]+)?$/.test(s) ? { value: s, code: '1' } : null;
  }
  const v = s.substring(0, sp).trim();
  const u = s.substring(sp).trim();
  if (!/^[+-]?[0-9]+(\.[0-9]+)?$/.test(v)) {
    return null;
  }
  if (u.startsWith('\'') && u.endsWith('\'')) {
    return { value: v, code: u.substring(1, u.length - 1) };
  }
  return CALENDAR_UCUM[u] ? { value: v, code: CALENDAR_UCUM[u] } : null;
}

/** As Java's convertToString of a Quantity (an unordered output) */
function quantityToString(q) {
  if (q.unit && CALENDAR_UNITS.includes(q.unit) && (!q.system || q.system === 'http://unitsofmeasure.org')) {
    return `${q.value ?? ''} ${q.unit}`;
  }
  return `${q.value ?? ''} '${q.code ?? q.unit}'`;
}

/** As Java's convertToBoolean, for predicate="true" */
function convertToBoolean(items) {
  if (items.length === 1 && items[0].type === 'boolean') {
    return items[0].value === 'true';
  }
  return items.length > 0;
}

/** What's wrong with the outputs (Java's assertions), or null */
function compareOutputs(t, items) {
  const expected = t.outputs;
  if (expected.length !== items.length) {
    return `Expected ${expected.length} objects but found ${items.length}`;
  }
  if (t.unordered) {
    for (let i = 0; i < items.length; i++) {
      const s = items[i].quantity ? quantityToString(items[i].quantity) : items[i].value;
      if (!expected.some(e => (!e.type || e.type === items[i].type) && (!e.value || e.value === s))) {
        return `Outcome ${i}: Value ${s} of type ${items[i].type} not expected`;
      }
    }
    return null;
  }
  for (let i = 0; i < items.length; i++) {
    const e = expected[i];
    if (e.type && e.type !== items[i].type) {
      return `Outcome ${i}: Type should be ${e.type} but was ${items[i].type}`;
    }
    if (e.value) {
      if (items[i].quantity) {
        const q = parseQuantityString(e.value);
        const got = items[i].quantity;
        if (!q || q.value !== String(got.value) || q.code !== (got.code ?? CALENDAR_UCUM[got.unit] ?? got.unit)) {
          return `Outcome ${i}: Value should be ${e.value} but was ${quantityToString(got)}`;
        }
      } else if (!items[i].primitive) {
        return `Outcome ${i}: Value should be a primitive type but was ${items[i].type}`;
      } else if (e.value !== items[i].fpValue) {
        return `Outcome ${i}: Value should be ${e.value} but was ${items[i].fpValue}`;
      }
    }
  }
  return null;
}

/** Waits for a promise, at most ms: { timedOut: true } if it didn't finish */
async function within(promise, ms) {
  let timer;
  const timeout = new Promise(resolve => {
    timer = setTimeout(() => resolve({ timedOut: true }), ms);
  });
  try {
    return await Promise.race([promise.then(value => ({ value })), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

class FhirPathSling {
  /**
   * @param {Object} options
   * @param {StructureDefinitionContext} options.structures - the R6 StructureDefinitions
   * @param {Object} options.model - the R6 type model (to read XML inputs)
   * @param {Object} options.evaluator - what runs the expressions (see above)
   */
  constructor(options) {
    this.structures = options.structures;
    this.model = options.model;
    this.evaluator = options.evaluator;
    if (this.evaluator.prepare) {
      this.evaluator.prepare({ structures: this.structures, model: this.model });
    }
    this.inputs = new Map();
    this.typeWarnings = readTypeWarnings();
  }

  /** The tests (./suite.js readSuite) */
  static readSuite() {
    return readSuite();
  }

  /** An input file, as JSON (read once) */
  input(file) {
    if (!this.inputs.has(file)) {
      const text = readInput(file);
      this.inputs.set(file, file.endsWith('.json') ? fhirJson.parse(text) : fromXml(text, this.model));
    }
    return this.inputs.get(file);
  }

  /**
   * Run the tests (all of the suite, by default)
   * @param {Object[]} [tests]
   * @returns {Promise<Object[]>} a result for each test: { name, testing, status: pass | fail | skip, stage, reason }
   */
  async run(tests = readSuite()) {
    // the time zone is fixed, so the results are the same wherever they're run. (Java's
    // FHIRPathTests sets "UTC+1100", which Java doesn't know, so it runs in GMT.) The port's dates
    // take the default time zone from setDefaultTimeZone; process.env.TZ is for fhirpath.js, and
    // only works outside jest (in jest, process.env is a copy, and doesn't reach the clock)
    const tz = process.env.TZ;
    process.env.TZ = 'UTC';
    const zone = setDefaultTimeZone('UTC');
    try {
      const results = [];
      for (const t of tests) {
        results.push(await this.runTest(t));
      }
      return results;
    } finally {
      setDefaultTimeZone(zone);
      if (tz === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = tz;
      }
    }
  }

  async runTest(t) {
    if (SKIPPED_MODES[t.mode]) {
      return skip(t, SKIPPED_MODES[t.mode]);
    }
    const why = this.evaluator.skip ? this.evaluator.skip(t) : null;
    if (why) {
      return skip(t, why);
    }
    const engine = makeCheckEngine(this.structures);
    const allowPolymorphicNames = t.mode === 'lenient/polymorphics';
    engine.setAllowPolymorphicNames(allowPolymorphicNames);

    // 1. parse
    let node;
    try {
      node = engine.parse(t.expression);
    } catch (e) {
      return t.invalid === 'syntax' ? pass(t) : fail(t, 'parse', `Unexpected exception parsing: ${e.message}`);
    }
    if (t.invalid === 'syntax') {
      return fail(t, 'parse', 'Expected exception didn\'t occur parsing');
    }

    let input = null;
    if (t.inputfile) {
      try {
        input = this.input(t.inputfile);
      } catch (e) {
        return fail(t, 'input', `The input ${t.inputfile} can't be read: ${e.message}`);
      }
    }

    // 2. check
    if (!t.skipStaticCheck) {
      try {
        const rt = input ? input.resourceType : null;
        if (t.contextType) {
          engine.checkOnTypes(input, rt, rt, t.contextType.split('|'), node, []);
        } else if (t.context) {
          engine.check(input, rt, rt, t.context, node);
        } else if (input == null) {
          engine.check(null, null, null, node);
        } else {
          engine.check(input, rt, rt, rt, node);
        }
      } catch (e) {
        return t.invalid === 'semantic' ? pass(t) : fail(t, 'check', `Unexpected exception checking: ${e.message}`);
      }
      if (t.invalid === 'semantic') {
        return fail(t, 'check', 'Expected exception didn\'t occur checking');
      }
      if (!t.hacker) {
        const expected = this.typeWarnings.get(t.testName) || [];
        const got = engine.getTypeWarnings().map(w => w.message);
        if (JSON.stringify(expected) !== JSON.stringify(got)) {
          return fail(t, 'check', `The type warnings should be ${JSON.stringify(expected)} but were ${JSON.stringify(got)}`);
        }
      }
    }

    // 3. evaluate
    const settings = { resource: input, allowPolymorphicNames, maxExecutionMillis: t.hacker ? HACKER_MAX_MILLIS : undefined };
    let items;
    try {
      const run = this.evaluateInContext(input, t, node, settings);
      if (t.hacker) {
        const r = await within(run, HACKER_TIMEOUT);
        if (r.timedOut) {
          return fail(t, 'evaluate', `Didn't finish within ${HACKER_TIMEOUT / 1000} seconds`);
        }
        items = r.value;
      } else {
        items = await run;
      }
    } catch (e) {
      if (e && e.notImplemented) {
        // not ported yet: not the error an invalid="execution" test expects
        return fail(t, 'evaluate', e.message);
      }
      if (t.invalid === 'execution') {
        return pass(t);
      }
      if (t.hacker && /time|too long|too costly/i.test(e.message)) {
        return pass(t); // stopped at its time limit: as Java, that passes
      }
      return fail(t, 'evaluate', `Unexpected exception executing: ${e.message}`);
    }
    if (t.invalid === 'execution') {
      return fail(t, 'evaluate', 'Expected exception didn\'t occur executing');
    }

    // 4. compare
    // (not describe(): a method of that name looks like a jest describe() to tests/test-files-run.test.js)
    let described;
    try {
      described = this.evaluator.outcomes(items);
    } catch (e) {
      return fail(t, 'outputs', `The outcome can't be described: ${e.message}`);
    }
    if (t.predicate) {
      const b = String(convertToBoolean(described));
      described = [{ type: 'boolean', primitive: true, value: b, fpValue: b }];
    }
    const problem = compareOutputs(t, described);
    return problem ? fail(t, 'outputs', problem) : pass(t);
  }

  /** As Java's evaluateInContext: the context first, which must select one item, then the expression on it */
  async evaluateInContext(input, t, node, settings) {
    if (!t.context) {
      return this.evaluator.evaluate(input, t.expression, node, settings);
    }
    const focus = await this.evaluator.evaluate(input, t.context, makeCheckEngine(this.structures).parse(t.context), settings);
    if (focus.length !== 1) {
      throw new Error(`Context '${t.context}' selected ${focus.length} items, but must select exactly one`);
    }
    return this.evaluator.evaluate(focus[0], t.expression, node, settings);
  }
}

/**
 * A summary of results: the counts, and by testing group
 * @param {Object[]} results
 * @returns {{total: number, pass: number, fail: number, skip: number, byTesting: Object, byStage: Object}}
 */
function summarise(results) {
  // (no prototype: a testing group can be called toString)
  const s = { total: results.length, pass: 0, fail: 0, skip: 0, byTesting: Object.create(null), byStage: Object.create(null) };
  for (const r of results) {
    s[r.status]++;
    const g = r.testing || '(none)';
    s.byTesting[g] = s.byTesting[g] || { pass: 0, fail: 0, skip: 0 };
    s.byTesting[g][r.status]++;
    if (r.status === 'fail') {
      s.byStage[r.stage] = (s.byStage[r.stage] || 0) + 1;
    }
  }
  return s;
}

module.exports = {
  FhirPathSling, loadContext, summarise, compareOutputs, parseQuantityString, convertToBoolean,
  CORE_PACKAGE, EXTENSIONS_PACKAGE
};
