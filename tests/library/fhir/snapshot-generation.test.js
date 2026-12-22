//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The R6 snapshot generation tests in fhir-test-cases (r6/snapshot-generation/manifest.xml), as
 * core's org.hl7.fhir.standalone SnapShotGenerationTests runs them, against the port of the
 * generator (library/fhir/snapshot):
 *
 *  - the context is the R6 core package, the extensions package (5.4.1) and SDC (4.0.0, R4,
 *    converted to R6), as the Java tests' shared context has, generating snapshots on demand
 *  - the tests run in the manifest's order, sharing that context: a test's output is added to it
 *    for the tests after it (and a base is looked for among the tests' expected outputs first)
 *  - gen tests generate the snapshot of the input and compare the output with the expected one
 *    (without the narrative); sort tests sort the differential and compare that
 *  - fail tests must fail (with a message matching the regex, if there is one)
 *
 * Not done (by decision): the manifest's FHIRPath rules (the expected output is compared whole),
 * rendering the output, and writing the preprocessed inputs to the temp folder. Cross-version
 * extensions: the package based manager is used (the Java tests use the old one).
 *
 * Tests known not to pass yet are listed in tests/data/snapshot-generation/known-failures.json
 * (id: reason); they run as test.failing, so one that starts passing is reported.
 */

const fs = require('fs');
const path = require('path');
const { XMLParser } = require('fast-xml-parser');
const fhirJson = require('../../../library/fhir/fhir-json');
const { fromXml } = require('../../../library/fhir/fhir-xml');
const { readStructureDefinitions } = require('../../../library/fhir/fhir-model');
const { PackageManager } = require('../../../library/fhir/package-manager');
const folders = require('../../../library/server/folder-setup');
const { StructureDefinitionContext } = require('../../../library/fhir/structure-definition-context');
const { VersionConvertor_40_N } = require('../../../library/fhir/convertors/conv40_N/VersionConvertor_40_N');
const { ProfileUtilities, SnapshotWorkerContext, snapshotGenerator } = require('../../../library/fhir/snapshot');
const { BindingResolution, ProfileKnowledgeProvider } = require('../../../library/fhir/snapshot/profile-classes');
const XV = require('../../../library/fhir/snapshot/xver-extension-manager');
const M = require('../../../library/fhir/snapshot/model-utils');
const { findTestCaseFile, readTestCase } = require('../../helpers/fhir-test-cases');
const { conversionModels } = require('./convertors/convertor-test-support');

const FOLDER = 'r6/snapshot-generation/';
const PACKAGES = [
  { id: 'hl7.fhir.r6.core', version: '6.0.0-snapshot1', fhirVersion: '6.0.0-snapshot1' },
  { id: 'hl7.fhir.uv.extensions', version: '5.4.1', fhirVersion: '5.0.0' },
  // Java's runner loads SDC with no loader (loadFromPackage(npm, null)): its R4 resources are read
  // as R6, skipping what R6 doesn't have, and not converted
  { id: 'hl7.fhir.uv.sdc', version: '4.0.0', fhirVersion: '4.0.1', readAsR6: true },
  // cross-version extensions: there are no r6 xver packages yet, so the manager uses the r5 ones
  { id: 'hl7.fhir.uv.xver-r3.r5', version: '0.1.0', fhirVersion: '5.0.0' },
  { id: 'hl7.fhir.uv.xver-r4.r5', version: '0.1.0', fhirVersion: '5.0.0' }
];
const THO_VERSION = '7.5.0';
const KNOWN_FAILURES_FILE = path.join(__dirname, '../../data/snapshot-generation/known-failures.json');
const KNOWN_FAILURES = fs.existsSync(KNOWN_FAILURES_FILE) ? JSON.parse(fs.readFileSync(KNOWN_FAILURES_FILE, 'utf8')) : {};

// ---- the manifest ------------------------------------------------------------------------------

function readManifest() {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '', isArray: (name) => name === 'test' || name === 'rule' });
  const doc = parser.parse(readTestCase(FOLDER + 'manifest.xml'));
  return doc['snapshot-generation-tests'].test.map(t => ({
    id: t.id,
    description: t.description,
    gen: t.gen === 'true',
    sort: t.sort === 'true',
    fail: t.fail === 'true',
    newSliceProcessing: t['new-slice-processing'] !== 'false',
    debug: t.debug === 'true',
    forPublication: t['for-publication'] === 'true',
    include: t.include || null,
    register: t.register || null,
    regex: t.regex || null,
    allow: !t.allow ? 'ALL_TYPES' : (t.allow === 'no-extensions' ? 'NON_EXTENSIONS' : (t.allow === 'none' ? 'NONE' : 'ALL_TYPES')),
    source: null,
    expected: null,
    included: [],
    output: null
  }));
}

const TESTS = readManifest();

// ---- the resources ---------------------------------------------------------------------------

let models = null;

/** a file in the test folder, if it's there (in a clone, or downloaded) */
function findFile(name) {
  return findTestCaseFile(FOLDER + name);
}

/**
 * Java's parsers skip content the model doesn't have (R4 and R5 elements such as
 * constraint.xpath in the test files): this does that for JSON (fromXml does it for XML)
 */
function dropUnknown(o, key) {
  const t = models.r6.type(key);
  if (!t || o === null || typeof o !== 'object') {
    return;
  }
  for (const k of Object.keys(o)) {
    if (k === 'resourceType' || k === 'fhir_comments') {
      continue;
    }
    const m = t.byJson.get(k.startsWith('_') ? k.substring(1) : k);
    if (!m) {
      delete o[k];
      continue;
    }
    if (k.startsWith('_')) {
      continue;
    }
    const kind = models.r6.kindOf(m.el, m.type);
    if (kind.kind === 'resource') {
      for (const r of Array.isArray(o[k]) ? o[k] : [o[k]]) {
        if (r && r.resourceType) {
          dropUnknown(r, r.resourceType);
        }
      }
    } else if (kind.kind !== 'primitive' && kind.kind !== 'xhtml') {
      for (const v of Array.isArray(o[k]) ? o[k] : [o[k]]) {
        dropUnknown(v, kind.key);
      }
    }
  }
}

function loadResource(name) {
  const json = findFile(name + '.json');
  if (json) {
    const r = fhirJson.parse(fs.readFileSync(json, 'utf8'));
    dropUnknown(r, r.resourceType);
    return r;
  }
  const xml = findFile(name + '.xml');
  if (!xml) {
    throw new Error(`No ${name}.json or ${name}.xml in ${FOLDER}`);
  }
  return fromXml(fs.readFileSync(xml, 'utf8'), models.r6, { allowUnknownContent: true });
}

// Java's TestDetails.load
function load(t) {
  t.source = loadResource(t.id + '-input');
  if (!t.fail) {
    t.expected = loadResource(t.id + '-expected');
  }
  if (t.include) {
    t.included.push(loadResource(t.include));
  }
  if (t.register) {
    for (const s of t.register.split(',')) {
      t.included.push(loadResource(s));
    }
  }
}

// ---- the context -----------------------------------------------------------------------------

let structures = null;
let worker = null;

/** The ValueSets in a package folder, by url */
function readValueSets(folder) {
  const dir = fs.existsSync(path.join(folder, 'package')) ? path.join(folder, 'package') : folder;
  const result = new Map();
  for (const f of fs.readdirSync(dir)) {
    if (f.startsWith('ValueSet-') && f.endsWith('.json')) {
      const vs = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (vs.resourceType === 'ValueSet' && vs.url) {
        result.set(vs.url, vs);
      }
    }
  }
  return result;
}

// Setup timing: set SNAPSHOT_TEST_TIMING=1 to see how long each step of the setup takes (on stderr)
const TIMING = !!process.env.SNAPSHOT_TEST_TIMING;
let timingStart = 0;
let timingLast = 0;

function timing(step) {
  if (!TIMING) {
    return;
  }
  const now = performance.now();
  process.stderr.write(`[snapshot setup] ${step}: ${Math.round(now - timingLast)}ms (total ${Math.round(now - timingStart)}ms)\n`);
  timingLast = now;
}

async function setUp() {
  timingStart = timingLast = performance.now();
  models = await conversionModels();
  timing('conversion models');
  const packageManager = new PackageManager(['https://packages2.fhir.org/packages', 'https://packages.fhir.org'], folders.subDir('terminology-cache'));
  structures = new StructureDefinitionContext({ convertor: new VersionConvertor_40_N(models), snapshotGenerator: snapshotGenerator() });
  for (const p of PACKAGES) {
    const pid = `${p.id}#${p.version}`;
    const name = await packageManager.fetch(p.id, p.version);
    const folder = path.isAbsolute(name) ? name : path.join(packageManager.cacheFolder, name);
    timing(`${pid} fetch`);
    const sds = readStructureDefinitions(folder);
    timing(`${pid} read ${sds.length} StructureDefinitions`);
    if (p.readAsR6) {
      const convertor = structures.convertor;
      structures.convertor = null;
      for (const sd of sds) {
        dropUnknown(sd, 'StructureDefinition');
      }
      structures.seeAll(sds, p);
      structures.convertor = convertor;
    } else {
      structures.seeAll(sds, p);
    }
    timing(`${pid} register`);
  }
  // Java's shared test context has the value sets from hl7.terminology.r5 (the latest)
  const tho = await packageManager.fetch('hl7.terminology.r5', THO_VERSION);
  timing(`hl7.terminology.r5#${THO_VERSION} fetch`);
  const valueSets = readValueSets(path.isAbsolute(tho) ? tho : path.join(packageManager.cacheFolder, tho));
  worker = new SnapshotWorkerContext(structures, {
    valueSets: (url, version) => {
      const vs = valueSets.get(url);
      return vs && (!version || vs.version === version) ? vs : null;
    }
  });
  timing(`hl7.terminology.r5#${THO_VERSION} read ${valueSets.size} ValueSets`);
  for (const t of TESTS) {
    load(t);
  }
  timing(`load ${TESTS.length} test cases`);
}

/** Java's TestPKP */
class TestPKP extends ProfileKnowledgeProvider {
  isDatatype(name) {
    const sd = worker.fetchTypeDefinition(name);
    return !!sd && sd.derivation === 'specialization' && (sd.kind === 'primitive-type' || sd.kind === 'complex-type');
  }

  isPrimitiveType(name) {
    const sd = worker.fetchTypeDefinition(name);
    return !!sd && sd.derivation === 'specialization' && sd.kind === 'primitive-type';
  }

  isResource(name) {
    const sd = worker.fetchTypeDefinition(name);
    return !!sd && sd.derivation === 'specialization' && sd.kind === 'resource';
  }

  hasLinkFor(name) {
    return this.isDatatype(name);
  }

  getLinkFor(corePath, name) {
    return corePath.replace(/\/$/, '') + '/datatypes.html#' + name;
  }

  resolveBinding(def, binding, p) {
    return new BindingResolution('something', p + '/something.html');
  }

  getLinkForProfile(profile, url) {
    const sd = worker.fetchResource('StructureDefinition', url);
    return sd ? sd.id + '.html|' + (sd.title || sd.name) : url + '|' + url;
  }
}

// Java's SnapShotGenerationTestsContext.getByUrl: the tests' expected outputs (and what they include) first
function getByUrl(url) {
  if (!url) {
    return null;
  }
  for (const t of TESTS) {
    if (t.expected && t.expected.url === url) {
      return t.expected;
    }
    for (const sd of t.included) {
      if (sd.url === url) {
        return sd;
      }
    }
  }
  return null;
}

// Java's getSD
function getSD(url) {
  let sd = getByUrl(url);
  if (!sd) {
    sd = worker.fetchResource('StructureDefinition', url);
  }
  if (!sd) {
    throw new M.DefinitionException(`Unable to find profile ${url.split('|')[0]}`);
  }
  if (!M.has(sd, 'snapshot')) {
    const base = getSD(sd.baseDefinition);
    const pu = new ProfileUtilities(worker, [], new TestPKP());
    pu.setNewSlicingProcessing(true);
    const errors = [];
    pu.sortDifferential(base, sd, url, errors, false);
    if (errors.length) {
      throw new M.FHIRException(errors[0]);
    }
    pu.setIds(sd, false);
    pu.generateSnapshot(base, sd, sd.url, 'http://test.org/profile', sd.name);
  }
  return sd;
}

/** the StructureDefinition, as it compares: no narrative, no empty elements */
function comparable(sd) {
  const c = M.prune(M.copy(sd, false));
  delete c.text;
  return JSON.parse(fhirJson.stringify(c));
}

// ---- the tests -------------------------------------------------------------------------------

// Java's testSort
function testSort(t) {
  const base = getSD(t.source.baseDefinition);
  t.output = M.copy(t.source);
  const pu = new ProfileUtilities(worker, null, null);
  pu.setIds(t.source, false);
  const errors = [];
  pu.sortDifferential(base, t.output, t.output.url, errors, false);
  if (errors.length) {
    throw new M.FHIRException(errors[0]);
  }
  expect(comparable(t.output)).toEqual(comparable(t.expected));
}

function errorsIn(messages) {
  return messages.filter(m => m.level === 'error');
}

const summary = (m) => `${m.path}: ${m.message}`;

// Java's testGen
function testGen(fail, t) {
  if (t.register) {
    const messages = [];
    const pu = new ProfileUtilities(worker, messages, null);
    pu.setNewSlicingProcessing(true);
    pu.setAllowUnknownProfile(t.allow);
    for (const sd of t.included) {
      pu.setIds(sd, false);
    }
    for (const sd of t.included) {
      if (!structures.hasStructureDefinition(sd.url, sd.version || null)) {
        worker.cacheResource(sd);
      }
    }
    const base = worker.fetchResource('StructureDefinition', t.included[0].baseDefinition);
    if (base) {
      pu.generateSnapshot(base, t.included[0], t.included[0].url, 'http://test.org/profile', t.included[0].name);
    }
    const errors = errorsIn(messages);
    if (errors.length) {
      throw new M.FHIRException('register gen failed: ' + errors.map(summary).join('; '));
    }
  }
  const base = getSD(t.source.baseDefinition);
  if (base.url !== t.source.baseDefinition && M.versionedUrl(base) !== t.source.baseDefinition) {
    throw new Error('URL mismatch on base: ' + base.url + ' wanting ' + t.source.baseDefinition);
  }
  const messages = [];
  const output = M.copy(t.source);
  const pu = new ProfileUtilities(worker, messages, new TestPKP());
  pu.setNewSlicingProcessing(t.newSliceProcessing);
  pu.setThrowException(false);
  pu.setDebug(t.debug);
  pu.setForPublication(t.forPublication);
  pu.setIds(t.source, false);
  pu.setAllowUnknownProfile(t.allow);
  pu.setXver(XV.createExtensionManager(worker));
  if (t.sort) {
    const errors = [];
    pu.sortDifferential(base, output, t.source.name, errors, false);
    if (errors.length) {
      throw new M.FHIRException('Sort failed: ' + errors.join(', '));
    }
  }
  pu.generateSnapshot(base, output, t.source.url, 'http://test.org/profile', t.source.name);
  const ml = errorsIn(messages);
  if (!fail) {
    t.output = output;
    worker.cacheResource(output);
    expect(comparable(output)).toEqual(comparable(t.expected));
  }
  if (ml.length) {
    throw new M.FHIRException('Snapshot Generation failed for ' + t.source.url + ': ' + ml.map(summary).join('; '));
  }
}

function run(t) {
  if (t.fail) {
    let failed = true;
    try {
      if (t.gen) {
        testGen(true, t);
      } else {
        testSort(t);
      }
      failed = false;
    } catch (e) {
      if (t.regex) {
        // Java's String.matches: the whole message
        expect(new RegExp('^(?:' + t.regex + ')$').test(e.message)).toBe(true);
      }
    }
    expect(failed).toBe(true);
  } else if (t.gen) {
    testGen(false, t);
  } else {
    testSort(t);
  }
}

describe('R6 snapshot generation (fhir-test-cases r6/snapshot-generation)', () => {
  beforeAll(setUp, 600000);

  for (const t of TESTS) {
    const name = `${t.id}: ${t.description || ''}`;
    if (KNOWN_FAILURES[t.id]) {
      test.failing(name, () => run(t));
    } else {
      test(name, () => run(t));
    }
  }
});
