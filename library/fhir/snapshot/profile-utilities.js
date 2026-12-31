//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A port of org.hl7.fhir.services.conformance.profile.ProfileUtilities (core commit 225518545f),
 * lines 1-2408: the class header (fields, constructor, settings), the inner classes, and the
 * methods snapshot generation uses from that part of the file. The rest of the class is in
 * profile-utilities-2.js, which adds its methods to ProfileUtilities.prototype. See README.md for
 * how the Java is carried across.
 *
 * Not ported: rendering, tables, schematrons, debug output (log.debug / System.out).
 *
 * @module library/fhir/snapshot/profile-utilities
 */

const M = require('./model-utils');
const { I18nConstants } = require('./i18n-constants');
const PC = require('./profile-classes');
const VU = require('../version-utilities');

// the other snapshot files require this one: they're required when they're used (README: Requires)
const ppp = () => require('./profile-path-processor');
const sgpp = () => require('./snapshot-generation-preprocessor');
const ma = () => require('./mapping-assistant');
const xv = () => require('./xver-extension-manager');

// ---- Java utilities the code here uses -------------------------------------------------------

/** Java Integer.parseInt: a NumberFormatException for what isn't an integer */
function javaParseInt(s) {
  if (typeof s === 'number' && Number.isInteger(s)) {
    return s;
  }
  const digits = typeof s === 'string' && (s.startsWith('-') || s.startsWith('+')) ? s.substring(1) : s;
  if (typeof s !== 'string' || digits.length === 0 || [...digits].some(c => c < '0' || c > '9')) {
    throw new Error('NumberFormatException: For input string: "' + s + '"');
  }
  return parseInt(s, 10);
}

/** Utilities.charCount */
function charCount(s, c) {
  let res = 0;
  for (const ch of s) {
    if (ch === c) {
      res++;
    }
  }
  return res;
}

/** Utilities.extractBaseUrl */
function extractBaseUrl(url) {
  if (url === null || url === undefined) {
    return null;
  } else if (url.includes('/')) {
    return url.substring(0, url.lastIndexOf('/'));
  } else {
    return url;
  }
}

function isAlphabetic(c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
}

/** Utilities.isToken */
function isToken(tail) {
  if (!tail) {
    return false;
  }
  let result = isAlphabetic(tail.charAt(0));
  for (let i = 1; i < tail.length; i++) {
    const c = tail.charAt(i);
    result = result && (isAlphabetic(c) || (c >= '0' && c <= '9') || c === '_' || c === '[' || c === ']');
  }
  return result;
}

/** Utilities.isAbsoluteUrl */
function isAbsoluteUrl(ref) {
  if (ref && ref.includes(':')) {
    const scheme = ref.substring(0, ref.indexOf(':'));
    const details = ref.substring(ref.indexOf(':') + 1);
    return (M.existsInList(scheme, 'http', 'https', 'urn', 'file:') || (isToken(scheme) && scheme === scheme.toLowerCase()) ||
        ['urn:iso:', 'urn:iso-iec:', 'urn:iso-cie:', 'urn:iso-astm:', 'urn:iso-ieee:', 'urn:iec:'].some(p => ref.startsWith(p)))
      && details.length > 0 && !details.includes(' '); // rfc5141
  }
  return false;
}

/** Utilities.pluralize (only used for 'element') */
function pluralize(word, count) {
  return count === 1 ? word : word + 's';
}

/** Utilities.isWhitespace */
function isWhitespace(ch) {
  const c = ch.charCodeAt(0);
  if (c < 0x80) {
    return c === 0x0020 || (c >= 0x0009 && c <= 0x000D);
  }
  return [0x0085, 0x00A0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200A,
    0x2028, 0x2029, 0x202F, 0x205F, 0x3000].includes(c);
}

/** ProfileUtilities.urlTail (private static, later in the Java file) */
function urlTail(profile) {
  return profile.includes('/') ? profile.substring(profile.lastIndexOf('/') + 1) : profile;
}

/** Java String.split (a literal separator): trailing empty strings are removed */
function javaSplit(s, sep) {
  const res = s.split(sep);
  while (res.length > 0 && res[res.length - 1] === '') {
    res.pop();
  }
  return res;
}

/** Java String.replace(CharSequence, CharSequence): all of them, literally */
function replaceAll(s, from, to) {
  return from ? s.split(from).join(to) : s;
}

/** Java List<CanonicalType>.toString(): [CanonicalType[a], CanonicalType[b]] */
function canonicalListString(owner, name) {
  return '[' + M.primitiveValues(owner, name).map(v => 'CanonicalType[' + v + ']').join(', ') + ']';
}

/** TypeRefComponent.toString() */
function typeRefToString(tr) {
  let res = String(tr.code);
  if (M.has(tr, 'profile')) {
    res = res + '{' + M.primitiveValues(tr, 'profile').join('|') + '}';
  }
  if (M.has(tr, 'targetProfile')) {
    res = res + '(' + M.primitiveValues(tr, 'targetProfile').join('|') + ')';
  }
  return res;
}

/** Java setX(String): an empty value clears the element (and its extensions), else the value is set */
function setPrim(o, name, value) {
  if (value === null || value === undefined || value === '') {
    M.setEl(o, name, null);
  } else {
    o[name] = value;
  }
}

/** Java list.removeAll(toRemove), on the same array (object identity) */
function removeAllFrom(list, toRemove) {
  for (let i = list.length - 1; i >= 0; i--) {
    if (toRemove.includes(list[i])) {
      list.splice(i, 1);
    }
  }
}

// StructureDefinition.isGeneratingSnapshot / isGeneratedSnapshot: Java fields on the object (not
// copied with it), so kept against the object here
const GENERATING = new WeakSet();
const GENERATED = new WeakSet();

// Resource.getWebPath(): a Java field set by the publisher; here it's user data
const WEB_PATH = 'webPath';

/**
 * Java ProfileUtilities.TargetPageSet: the urls and pages associated with an IG. This set of information is used when
 * generating snapshots to process relative page references correctly
 */
class TargetPageSet {
  constructor(webBase = null, urls = new Set(), targets = new Set()) {
    this.webBase = webBase;
    this.urls = urls;
    this.targets = targets;
  }

  getWebBase() {
    return this.webBase;
  }

  setWebBase(webBase) {
    this.webBase = webBase;
  }

  getUrls() {
    return this.urls;
  }

  setUrls(urls) {
    this.urls = urls;
  }

  getTargets() {
    return this.targets;
  }

  setTargets(targets) {
    this.targets = targets;
  }
}

const BASE_FILENAMES = new Set([
  'async', 'ballot-intro', 'best-practices', 'bindings-list', 'biologically-derived-product-module', 'broken-link', 'cda-intro', 'change', 'clinicalreasoning-cds-on-fhir',
  'clinicalreasoning-evidence-and-statistics', 'clinicalreasoning-knowledge-artifact-distribution', 'clinicalreasoning-knowledge-artifact-representation', 'clinicalreasoning-module',
  'clinicalreasoning-quality-reporting', 'clinicalreasoning-topics-definitional-resources', 'clinicalreasoning-topics-supporting-documentation', 'clinicalreasoning-topics-template',
  'clinicalreasoning-topics-using-expressions', 'clinicalsummary-module', 'codesystem', 'comparison', 'comparison-cda', 'comparison-other', 'comparison-v2', 'comparison-v3', 'conformance-module',
  'conformance-rules', 'credits', 'datatypes', 'datatypes-definitions', 'datatypes-examples', 'datatypes-mappings', 'datatypes-profiles', 'defining-extensions', 'device-module', 'diagnostics-module',
  'diff', 'diff-r4', 'diff-r4b', 'diff-r5', 'documentation', 'documents', 'dosage', 'dosage-definitions', 'dosage-examples', 'dosage-mappings', 'dosage-profiles', 'downloads', 'ehr-fm',
  'element-definitions', 'elementdefinition', 'elementdefinition-definitions', 'elementdefinition-examples', 'elementdefinition-mappings', 'elementdefinition-profiles', 'exchange-module',
  'exchanging', 'exchanging-messaging', 'exchanging-operation', 'exchanging-polling', 'exchanging-request', 'exchanging-rest', 'exchanging-search', 'exchanging-subscription', 'extensibility',
  'extensibility-definitions', 'extensibility-examples', 'fhir-xquery', 'fhirpatch', 'fhirpath', 'financial-module', 'fmg', 'formats', 'foundation-module', 'genomics', 'glossary', 'graphql',
  'help', 'history', 'http', 'identifier-registry', 'implsupport-module', 'index', 'integrated-examples', 'json', 'languages', 'license', 'lifecycle', 'logical', 'loinc', 'managing',
  'mapping-language', 'mapping-tutorial', 'mappings', 'marketingstatus', 'marketingstatus-definitions', 'marketingstatus-examples', 'marketingstatus-mappings', 'marketingstatus-profiles',
  'medication-definition-module', 'medications-module', 'messaging', 'metadatatypes', 'metadatatypes-definitions', 'metadatatypes-examples', 'metadatatypes-mappings', 'metadatatypes-profiles',
  'modules', 'modules-fragment', 'modules-list', 'narrative', 'narrative-definitions', 'narrative-examples', 'narrative-version-maps', 'nd-json', 'ns', 'nutrition-module', 'obligations',
  'observation', 'oids', 'op-example-request', 'operations', 'operations-for-large-resources', 'operationslist', 'overview', 'overview-arch', 'overview-clinical', 'overview-dev', 'overview-patient',
  'packages', 'page', 'patient-operation-match', 'patterns', 'population-profiles', 'productshelflife', 'productshelflife-definitions', 'productshelflife-examples', 'productshelflife-mappings',
  'productshelflife-profiles', 'profilelist', 'profiling', 'profiling-examples', 'pushpull', 'qa', 'r2maps', 'r3maps', 'r4maps', 'rdf', 'redirect', 'references', 'references-definitions',
  'references-profiles', 'resource', 'resource-definitions', 'ansi', 'resource-formats', 'resourceguide', 'resourcelist', 'resourcelist-examples', 'resources-definitions',
  'resources-examples', 'safety', 'sc', 'search', 'search-build', 'search_filter', 'searchparameter-registry', 'secpriv-module', 'security', 'security-labels', 'services', 'sid-icd-10',
  'sid-icd-9', 'sid-us-ssn', 'signatures', 'snomedct', 'snomedct-usage', 'storage', 'subscriptions', 'summary', 'terminologies', 'terminologies-binding-examples', 'terminologies-conceptmaps',
  'terminologies-systems', 'terminologies-valuesets', 'terminology-module', 'terminology-service', 'toc', 'types', 'types-definitions', 'types-mappings', 'types-profiles', 'uml',
  'updates', 'usecases', 'validation', 'versioning', 'versions', 'w5', 'wglist', 'workflow', 'workflow-ad-hoc', 'workflow-communications', 'workflow-examples', 'workflow-management',
  'workflow-module', 'workflow-extensions', 'xml',
  'bundle-definitions'
]);

// ---- inner classes ---------------------------------------------------------------------------

class ElementDefinitionCounter {
  constructor(ed, i) {
    this.countMin = 0;
    this.countMax = 0;
    this.index = i;
    this.focus = ed;
    this.names = new Set();
  }

  checkMin() {
    if (this.countMin > (this.focus.min ?? 0)) {
      return this.countMin;
    } else {
      return -1;
    }
  }

  checkMax() {
    if (this.countMax > this.max(this.focus.max)) {
      return this.countMax;
    } else {
      return -1;
    }
  }

  max(max) {
    if (max === '*') {
      return Number.MAX_SAFE_INTEGER;
    } else {
      return javaParseInt(max);
    }
  }

  count(ed, name) {
    this.countMin = this.countMin + (ed.min ?? 0);
    if (this.countMax < Number.MAX_SAFE_INTEGER) {
      const m = this.max(ed.max);
      if (m === Number.MAX_SAFE_INTEGER) {
        this.countMax = m;
      } else {
        this.countMax = this.countMax + m;
      }
    }
    const ok = !this.names.has(name);
    this.names.add(name);
    return ok;
  }

  getFocus() {
    return this.focus;
  }

  checkMinMax() {
    return this.countMin <= this.countMax;
  }

  getIndex() {
    return this.index;
  }
}

const AllowUnknownProfile = Object.freeze({
  NONE: 'NONE', // exception if there's any unknown profiles
  NON_EXTENSIONS: 'NON_EXTENSIONS', // don't raise an exception except on Extension (because more is going on there)
  ALL_TYPES: 'ALL_TYPES' // allow any unknown profile. This is the default - see allowUnknownProfile below
});

/**
 * These extensions are stripped in inherited profiles (and may be replaced by
 */
// the most steps a path in a differential can have. Real paths have a handful (the deepest in the core
// specification and the published implementation guides are nowhere near 20)
const MAX_DIFFERENTIAL_PATH_DEPTH = 100;

const NON_INHERITED_ED_URLS = Object.freeze([
  'http://hl7.org/fhir/tools/StructureDefinition/binding-definition',
  'http://hl7.org/fhir/tools/StructureDefinition/no-binding',
  'http://hl7.org/fhir/StructureDefinition/elementdefinition-isCommonBinding',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-category',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-fmm',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-implements',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-explicit-type-name',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-security-category',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-wg',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-normative-version',
  'http://hl7.org/fhir/tools/StructureDefinition/obligation-profile',
  'http://hl7.org/fhir/StructureDefinition/obligation-profile',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status-reason',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-summary' /* ExtensionDefinitions.EXT_SUMMARY ,
  ExtensionDefinitions.EXT_OBLIGATION_CORE,
  ExtensionDefinitions.EXT_OBLIGATION_TOOLS */
]);

const DEFAULT_INHERITED_ED_URLS = Object.freeze([
  'http://hl7.org/fhir/StructureDefinition/questionnaire-optionRestriction',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-referenceProfile',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-referenceResource',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-unitOption',

  'http://hl7.org/fhir/StructureDefinition/mimeType'
]);

/**
 * These extensions are ignored when found in differentials
 */
const NON_OVERRIDING_ED_URLS = Object.freeze([
  'http://hl7.org/fhir/StructureDefinition/elementdefinition-translatable',
  'http://hl7.org/fhir/tools/StructureDefinition/json-name', 'http://hl7.org/fhir/tools/StructureDefinition/elementdefinition-json-name', // EXT_JSON_NAME, EXT_JSON_NAME_DEPRECATED
  'http://hl7.org/fhir/tools/StructureDefinition/implied-string-prefix',
  'http://hl7.org/fhir/tools/StructureDefinition/json-empty-behavior',
  'http://hl7.org/fhir/tools/StructureDefinition/json-nullable',
  'http://hl7.org/fhir/tools/StructureDefinition/json-primitive-choice',
  'http://hl7.org/fhir/tools/StructureDefinition/json-property-key',
  'http://hl7.org/fhir/tools/StructureDefinition/type-specifier',
  'http://hl7.org/fhir/tools/StructureDefinition/xml-choice-group',
  'http://hl7.org/fhir/tools/StructureDefinition/xml-namespace', 'http://hl7.org/fhir/StructureDefinition/elementdefinition-namespace', // EXT_XML_NAMESPACE, EXT_XML_NAMESPACE_DEPRECATED
  'http://hl7.org/fhir/tools/StructureDefinition/xml-name', 'http://hl7.org/fhir/StructureDefinition/elementdefinition-xml-name', // EXT_XML_NAME, EXT_XML_NAME_DEPRECATED
  'http://hl7.org/fhir/StructureDefinition/elementdefinition-defaulttype'
]);

/**
 * When these extensions are found, they override whatever is set on the ancestor element
 */
const OVERRIDING_ED_URLS = Object.freeze([
  'http://hl7.org/fhir/tools/StructureDefinition/elementdefinition-date-format',
  'http://hl7.org/fhir/tools/StructureDefinition/elementdefinition-date-rules', // ExtensionDefinitions.EXT_DATE_RULES
  'http://hl7.org/fhir/StructureDefinition/designNote',
  'http://hl7.org/fhir/StructureDefinition/elementdefinition-allowedUnits',
  'http://hl7.org/fhir/StructureDefinition/elementdefinition-question',
  'http://hl7.org/fhir/StructureDefinition/entryFormat',
  'http://hl7.org/fhir/StructureDefinition/maxDecimalPlaces',
  'http://hl7.org/fhir/StructureDefinition/maxSize',
  'http://hl7.org/fhir/StructureDefinition/minLength',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-choiceOrientation',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-displayCategory',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-hidden',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-itemControl',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-signatureRequired',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-sliderStepValue',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-supportLink',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-unit',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-unitValueSet',
  'http://hl7.org/fhir/StructureDefinition/questionnaire-usageMode',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-display-hint',
  'http://hl7.org/fhir/StructureDefinition/structuredefinition-explicit-type-name'
]);

class SourcedChildDefinitions {
  constructor(source, list, path = null) {
    this.source = source;
    this.list = list;
    this.path = path;
  }

  getSource() {
    return this.source;
  }

  getList() {
    return this.list;
  }

  getPath() {
    return this.path;
  }
}

class ElementDefinitionResolution {
  constructor(source, element) {
    this.source = source;
    this.element = element;
  }

  getSource() {
    return this.source;
  }

  getElement() {
    return this.element;
  }
}

/** (the rendering Row is left out) */
class ElementChoiceGroup {
  constructor(name, mandatory) {
    this.row = null;
    this.name = name;
    this.mandatory = mandatory;
    this.elements = [];
  }

  getRow() {
    return this.row;
  }

  getElements() {
    return this.elements;
  }

  setRow(row) {
    this.row = row;
  }

  getName() {
    return this.name;
  }

  isMandatory() {
    return this.mandatory;
  }

  setMandatory(mandatory) {
    this.mandatory = mandatory;
  }
}

const MAX_RECURSION_LIMIT = 10;

class ExtensionContext {
  constructor(ext, ed) {
    this.defn = ext;
    this.element = ed;
  }

  getElement() {
    return this.element;
  }

  getDefn() {
    return this.defn;
  }

  getUrl() {
    if (this.element === M.items(this.defn.snapshot, 'element')[0]) {
      return this.defn.url;
    } else {
      return this.element.sliceName;
    }
  }

  getExtensionValueDefinition() {
    const list = M.items(this.defn.snapshot, 'element');
    let i = list.indexOf(this.element) + 1;
    while (i < list.length) {
      const ed = list[i];
      if (ed.path === this.element.path) {
        return null;
      }
      if (ed.path.startsWith(this.element.path + '.value') && !M.has(ed, 'slicing')) {
        return ed;
      }
      i++;
    }
    return null;
  }
}

const COPY_BINDING_EXTENSIONS = false;
const DONT_DO_THIS = false;

/**
 * This class provides a set of utility operations for working with Profiles.
 * Key functionality:
 *  * getChildMap --?
 *  * getChildList
 *  * generateSnapshot: Given a base (snapshot) profile structure, and a differential profile, generate a new snapshot profile
 *  * closeDifferential: fill out a differential by excluding anything not mentioned
 *  * generateExtensionsTable: generate the HTML for a hierarchical table presentation of the extensions
 *  * generateTable: generate  the HTML for a hierarchical table presentation of a structure
 *  * generateSpanningTable: generate the HTML for a table presentation of a network of structures, starting at a nominated point
 *  * summarize: describe the contents of a profile
 *
 * note to maintainers: Do not make modifications to the snapshot generation without first changing the snapshot generation test cases to demonstrate the grounds for your change
 *
 * @author Grahame
 */
class ProfileUtilities {
  /**
   * Both Java constructors: (context, messages, pkp) and (context, messages, pkp, fpe).
   * messages null: errors are thrown (wantThrowExceptions)
   *
   * @param {import('./worker-context').SnapshotWorkerContext} context
   * @param {Object[]|null} messages - ValidationMessages (see makeMessage)
   * @param {import('./profile-classes').ProfileKnowledgeProvider|null} pkp
   * @param {Object|null} [fpe] - a FHIRPathEngine (made when it's first needed, if not provided)
   */
  constructor(context, messages, pkp, fpe = null) {
    this.debug = false;
    // note that ProfileUtilities are used re-entrantly internally, so nothing with process state can be here
    this.context = context;
    this._fpe = fpe;
    this.messages = [];
    this.snapshotStack = [];
    this.baseStack = []; // the bases without a snapshot whose snapshot is being generated first
    this.pkp = pkp;
    //  private boolean igmode;
    // terminologyServiceOptions: not used (see README, design decision 1)
    this.terminologyServiceOptions = null;
    this.newSlicingProcessing = false;
    this.defWebRoot = null;
    this.autoFixSliceNames = false;
    this.xver = null;
    this.wantFixDifferentialFirstElementType = false;
    /** the urls and pages of the packages in scope, for resolving relative links in markdown (see TargetPageSet) */
    this.targetPageSets = [];
    this.localFileNames = null;
    // we don't ever make URLs absolute when building the core spec
    this.coreBuild = false;
    this.childMapCache = new Map();
    this.allowUnknownProfile = AllowUnknownProfile.ALL_TYPES;
    this.mappingMergeMode = 'APPEND'; // MappingMergeModeOption.APPEND
    this.forPublication = false;
    this.wantThrowExceptions = false;
    this.suppressedMappings = [];
    this.parameters = null;
    // the binding narrowing checks, done after generation (README, design decision 1)
    this.bindingChecks = [];

    if (messages !== null && messages !== undefined) {
      this.messages = messages;
    } else {
      this.wantThrowExceptions = true;
    }
    if (context && typeof context.getExpansionParameters === 'function') {
      this.parameters = context.getExpansionParameters();
    }
  }

  /**
   * The FHIRPath engine: Java makes one in the constructor (new FHIRPathEngine(context, this));
   * here it's made when it's first used (only for parsing, in readChoices / processConstraint)
   */
  get fpe() {
    if (!this._fpe && this.context && this.context.structures) {
      const FPE = require('../fhirpath/fhirpath-engine');
      this._fpe = new FPE.FHIRPathEngine(this.context.structures, { version: this.context.getFHIRVersion() });
    }
    return this._fpe;
  }

  set fpe(value) {
    this._fpe = value;
  }

  getFpe() {
    return this.fpe;
  }

  getContext() {
    return this.context;
  }

  getParameters() {
    return this.parameters;
  }

  setParameters(parameters) {
    this.parameters = parameters;
  }

  isWantFixDifferentialFirstElementType() {
    return this.wantFixDifferentialFirstElementType;
  }

  setWantFixDifferentialFirstElementType(wantFixDifferentialFirstElementType) {
    this.wantFixDifferentialFirstElementType = wantFixDifferentialFirstElementType;
  }

  isAutoFixSliceNames() {
    return this.autoFixSliceNames;
  }

  setAutoFixSliceNames(autoFixSliceNames) {
    this.autoFixSliceNames = autoFixSliceNames;
    return this;
  }

  // ---- settings (from later in the Java file) ------------------------------------------------

  isThrowException() {
    return this.wantThrowExceptions;
  }

  setThrowException(exception) {
    this.wantThrowExceptions = exception;
  }

  getTerminologyServiceOptions() {
    return this.terminologyServiceOptions;
  }

  setTerminologyServiceOptions(terminologyServiceOptions) {
    this.terminologyServiceOptions = terminologyServiceOptions;
  }

  isNewSlicingProcessing() {
    return this.newSlicingProcessing;
  }

  setNewSlicingProcessing(newSlicingProcessing) {
    this.newSlicingProcessing = newSlicingProcessing;
    return this;
  }

  isDebug() {
    return this.debug;
  }

  setDebug(debug) {
    this.debug = debug;
  }

  getDefWebRoot() {
    return this.defWebRoot;
  }

  setDefWebRoot(defWebRoot) {
    this.defWebRoot = defWebRoot;
    if (!this.defWebRoot.endsWith('/')) {
      this.defWebRoot = this.defWebRoot + '/';
    }
  }

  setXver(xver) {
    this.xver = xver;
    return this;
  }

  getTargetPageSets() {
    return this.targetPageSets;
  }

  isCoreBuild() {
    return this.coreBuild;
  }

  setCoreBuild(coreBuild) {
    this.coreBuild = coreBuild;
  }

  getLocalFileNames() {
    return this.localFileNames;
  }

  setLocalFileNames(localFileNames) {
    this.localFileNames = localFileNames;
  }

  getPkp() {
    return this.pkp;
  }

  getAllowUnknownProfile() {
    return this.allowUnknownProfile;
  }

  setAllowUnknownProfile(allowUnknownProfile) {
    this.allowUnknownProfile = allowUnknownProfile;
  }

  isForPublication() {
    return this.forPublication;
  }

  setForPublication(forPublication) {
    this.forPublication = forPublication;
  }

  getMessages() {
    return this.messages;
  }

  setMessages(messages) {
    if (messages !== null && messages !== undefined) {
      this.messages = messages;
      this.wantThrowExceptions = false;
    }
  }

  static isSuppressIgnorableExceptions() {
    return ProfileUtilities.suppressIgnorableExceptions;
  }

  static setSuppressIgnorableExceptions(suppressIgnorableExceptions) {
    ProfileUtilities.suppressIgnorableExceptions = suppressIgnorableExceptions;
  }

  getSuppressedMappings() {
    return this.suppressedMappings;
  }

  setSuppressedMappings(suppressedMappings) {
    this.suppressedMappings = suppressedMappings;
  }

  getMappingMergeMode() {
    return this.mappingMergeMode;
  }

  setMappingMergeMode(mappingMergeMode) {
    this.mappingMergeMode = mappingMergeMode;
  }

  // ---- the Java model's transient fields --------------------------------------------------------

  /** whether the profile is marked as an obligation profile: by the flag as it is published, or by one of the two URLs it had before */
  static isObligationProfile(sd) {
    return sd !== null && sd !== undefined && (M.readBoolExtension(sd, M.ExtensionDefinitions.EXT_OBLIGATION_PROFILE_FLAG)
      || M.readBoolExtension(sd, M.ExtensionDefinitions.EXT_OBLIGATION_PROFILE_FLAG_NEW) || M.readBoolExtension(sd, M.ExtensionDefinitions.EXT_OBLIGATION_PROFILE_FLAG_OLD));
  }

  /** StructureDefinition.isGeneratingSnapshot() */
  static isGeneratingSnapshot(sd) {
    return !!sd && GENERATING.has(sd);
  }

  /** StructureDefinition.setGeneratingSnapshot() */
  static setGeneratingSnapshot(sd, value) {
    if (value) {
      GENERATING.add(sd);
    } else {
      GENERATING.delete(sd);
    }
  }

  /** StructureDefinition.isGeneratedSnapshot() */
  static isGeneratedSnapshot(sd) {
    return !!sd && GENERATED.has(sd);
  }

  /** StructureDefinition.setGeneratedSnapshot() */
  static setGeneratedSnapshot(sd, value) {
    if (value) {
      GENERATED.add(sd);
    } else {
      GENERATED.delete(sd);
    }
  }

  /** Resource.hasWebPath() */
  static hasWebPath(r) {
    return !!r && M.getUserData(r, WEB_PATH) !== null && M.getUserData(r, WEB_PATH) !== undefined;
  }

  /** Resource.getWebPath() */
  static getWebPath(r) {
    const v = r ? M.getUserData(r, WEB_PATH) : null;
    return v === undefined ? null : v;
  }

  /** Resource.setWebPath() */
  static setWebPath(r, path) {
    M.setUserData(r, WEB_PATH, path);
  }

  // ---- messages ------------------------------------------------------------------------------

  /**
   * new ValidationMessage(source, type, path, message, level)[.setIgnorableError(true)]
   *
   * @param {string} source - 'ProfileValidator', 'InstanceValidator'...
   * @param {string} type - the IssueType code ('value', 'business-rule', 'structure'...)
   * @param {string} path
   * @param {string} message
   * @param {string} level - 'error', 'warning', 'information'
   * @param {boolean} [ignorableError]
   */
  static makeMessage(source, type, path, message, level, ignorableError = false) {
    const msg = { source, type, path, message, level };
    if (ignorableError) {
      msg.ignorableError = true;
    }
    return msg;
  }

  makeMessage(source, type, path, message, level, ignorableError = false) {
    return ProfileUtilities.makeMessage(source, type, path, message, level, ignorableError);
  }

  // ---- child maps and lists --------------------------------------------------------------------

  // followed: the elements whose contentReference has been followed to get here (Java's private overload)
  getChildMap(profile, element, chaseTypes, type = null, followed = new Set()) {
    const cacheKey = 'cm.' + M.versionedUrl(profile) + '#' + (M.has(element, 'id') ? element.id : element.path) + '.' + chaseTypes;
    if (this.childMapCache.has(cacheKey)) {
      return this.childMapCache.get(cacheKey);
    }
    let src = profile;
    let res = [];
    const elements = M.items(profile.snapshot, 'element');
    const iOffs = elements.indexOf(element) + 1;
    // an element with no path (or one that follows it) is broken, and has no children here: see the check on the paths below
    const nextPath = elements.length > iOffs && M.has(elements[iOffs], 'path') ? elements[iOffs].path : null;
    const walksIntoElement = nextPath !== null && M.has(element, 'path') && nextPath.startsWith(element.path);
    if (element.contentReference !== null && element.contentReference !== undefined && !walksIntoElement) {
      let list = null;
      let id = null;
      if (element.contentReference.startsWith('#')) {
        // internal reference
        id = element.contentReference.substring(1);
        list = M.items(profile.snapshot, 'element');
      } else if (element.contentReference.includes('#')) {
        // external reference
        const ref = element.contentReference;
        const sd = this.findProfile(M.el(element, 'contentReference'), profile);
        if (sd === null || sd === undefined) {
          throw new M.DefinitionException("unable to process contentReference '" + element.contentReference + "' on element '" + element.id + "'");
        }
        src = sd;
        list = M.items(sd.snapshot, 'element');
        id = ref.substring(ref.indexOf('#') + 1);
      } else {
        throw new M.DefinitionException("unable to process contentReference '" + element.contentReference + "' on element '" + element.id + "'");
      }

      for (const e of list) {
        if (id === e.id) {
          if (e === element || (id === element.id && M.has(src, 'url') && M.versionedUrl(src) === M.versionedUrl(profile))) {
            // the element refers to itself for its content: it has no children, and asking again would never end
            throw new M.DefinitionException("The contentReference '" + element.contentReference + "' on element '" + element.id + "' refers to the element itself");
          }
          if (followed.has(element) || followed.has(e)) {
            // ... and so would elements that refer to each other (a to b, and b to a)
            throw new M.DefinitionException("The contentReference '" + element.contentReference + "' on element '" + element.id + "' leads back to an element that refers to it");
          }
          followed.add(element);
          return this.getChildMap(src, e, true, null, followed);
        }
      }
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.UNABLE_TO_RESOLVE_NAME_REFERENCE__AT_PATH_, element.contentReference, element.path));

    } else {
      const path = element.path;
      for (let index = elements.indexOf(element) + 1; index < elements.length; index++) {
        const e = elements[index];
        if (M.has(e, 'path') && M.has(element, 'path') && e.path.startsWith(path + '.')) {
          // We only want direct children, not all descendants
          if (!e.path.substring(path.length + 1).includes('.')) {
            res.push(e);
          }
        } else {
          break;
        }
      }
      if (res.length === 0 && chaseTypes) {
        // we've got no in-line children. Some consumers of this routine will figure this out for themselves but most just want to walk into
        // the type children.
        src = null;
        const types = M.items(element, 'type');
        if (type !== null && type !== undefined) {
          src = this.context.fetchTypeDefinition(type);
        } else if (types.length === 0) {
          throw new M.DefinitionException("No defined children and no type information on element '" + element.id + "'");
        } else if (types.length > 1) {
          // this is a problem. There's two separate but related issues
          // the first is what's going on here - the profile has walked into an element without fixing the type
          //   this might be ok - maybe it's just going to constrain extensions for all types, though this is generally a bad idea
          //   but if that's all it's doing, we'll just pretend we have an element. Only, it's not really an element so that might
          //   blow up on us later in mystifying ways. We'll have to wear it though, because there's profiles out there that do this
          // the second problem is whether this should be some common descendent of Element - I'm not clear about that
          //   left as a problem for the future.
          //
          // this is what the code was prior to 2025-08-27:
          //   throw new DefinitionException("No defined children and multiple possible types '"+element.typeSummary()+"' on element '"+element.getId()+"'");
          src = this.context.fetchTypeDefinition('Element');
        } else if (M.primitives(types[0], 'profile').length > 1) {
          throw new M.DefinitionException("No defined children and multiple possible type profiles '" + M.typeSummary(element) + "' on element '" + element.id + "'");
        } else if (M.has(types[0], 'profile')) {
          src = this.findProfile(M.primitives(types[0], 'profile')[0], profile);
          if (src === null || src === undefined) {
            throw new M.DefinitionException("No defined children and unknown type profile '" + M.typeSummary(element) + "' on element '" + element.id + "'");
          }
        } else {
          src = this.context.fetchTypeDefinition(M.workingCode(types[0]));
          if (src === null || src === undefined) {
            throw new M.DefinitionException("No defined children and unknown type '" + M.typeSummary(element) + "' on element '" + element.id + "'");
          }
        }
        const scd = this.getChildMap(src, M.firstRep(M.obj(src, 'snapshot'), 'element'), false);
        res = scd.list;
      }
      const result = new SourcedChildDefinitions(src, res);
      this.childMapCache.set(cacheKey, result);
      return result;
    }
  }

  getSliceList(profile, element) {
    if (!M.has(element, 'slicing')) {
      throw new Error(this.context.formatMessage(I18nConstants.GETSLICELIST_SHOULD_ONLY_BE_CALLED_WHEN_THE_ELEMENT_HAS_SLICING));
    }

    const res = [];
    const elements = M.items(profile.snapshot, 'element');
    const path = element.path;
    const start = this.findElementIndex(elements, element);
    for (let index = start + 1; index < elements.length; index++) {
      const e = elements[index];
      if (M.has(e, 'path') && (e.path.startsWith(path + '.') || e.path === path)) {
        // We want elements with the same path (until we hit an element that doesn't start with the same path)
        if (e.path === element.path) {
          res.push(e);
        }
      } else {
        break;
      }
    }
    return res;
  }

  findElementIndex(elements, element) {
    let res = elements.indexOf(element);
    if (res === -1) {
      for (let i = 0; i < elements.length; i++) {
        const t = elements[i];
        if (t.id === element.id) {
          res = i;
        }
      }
    }
    return res;
  }

  /**
   * Given a Structure, navigate to the element given by the path and return the direct children of that element
   * (Java getChildList(profile, String path, String id[, diff[, refs]]))
   *
   * @param profile The structure to navigate into
   * @param path The path of the element within the structure to get the children for
   * @return A List containing the element children (all of them are Elements)
   */
  getChildList(profile, path, id, diff = false, refs = false) {
    const res = [];

    let capturing = id === null || id === undefined;
    if ((id === null || id === undefined) && !path.includes('.')) {
      capturing = true;
    }

    const list = diff ? M.items(profile.differential, 'element') : M.items(profile.snapshot, 'element');
    for (const e of list) {
      if (e === null || e === undefined) {
        throw new M.DefinitionException(this.context.formatMessage(I18nConstants.ELEMENT__NULL_, profile.url));
      }
      //      if (e.getId() == null) // this is sort of true, but in some corner cases it's not, and in those cases, we don't care
      //        throw new Error(context.formatMessage(I18nConstants.ELEMENT_ID__NULL__ON_, e.toString(), profile.getUrl()));

      if (!capturing && id !== null && id !== undefined && e.id === id) {
        capturing = true;
      }

      // If our element is a slice, stop capturing children as soon as we see the next slice
      if (capturing && M.has(e, 'id') && id !== null && id !== undefined && e.id !== id && e.path === path) {
        break;
      }

      if (capturing) {
        const p = e.path;

        if (refs && !M.noString(e.contentReference) && path.startsWith(p)) {
          if (path.length > p.length) {
            return this.getChildList(profile, e.contentReference + '.' + path.substring(p.length + 1), null, diff);
          } else if (e.contentReference.startsWith('#')) {
            return this.getChildList(profile, e.contentReference.substring(1), null, diff);
          } else if (e.contentReference.includes('#')) {
            const url = e.contentReference.substring(0, e.contentReference.indexOf('#'));
            const sd = this.findProfile(M.el(e, 'contentReference'), profile);
            if (sd === null || sd === undefined) {
              throw new M.DefinitionException('Unable to find Structure ' + url);
            }
            return this.getChildList(sd, e.contentReference.substring(e.contentReference.indexOf('#') + 1), null, diff);
          } else {
            return this.getChildList(profile, e.contentReference, null, diff);
          }

        } else if (p.startsWith(path + '.') && p !== path) {
          const tail = p.substring(path.length + 1);
          if (!tail.includes('.')) {
            res.push(e);
          }
        }
      }
    }

    return res;
  }

  /**
   * Java getChildList(structure, ElementDefinition element[, diff[, refs]]). With just (structure, element),
   * a contentReference is followed (Java's two argument overload); with diff (and refs), it isn't.
   */
  getChildListByElement(structure, element, diff, refs) {
    if (diff === undefined && refs === undefined) {
      if (M.has(element, 'contentReference')) {
        let target = element;
        for (const t of M.items(structure.snapshot, 'element')) {
          if (t.id === element.contentReference.substring(1)) {
            target = t;
          }
        }
        return this.getChildList(structure, target.path, target.id, false);
      } else {
        return this.getChildList(structure, element.path, element.id, false);
      }
    }
    return this.getChildList(structure, element.path, element.id, !!diff, !!refs);
  }

  // ---- generateSnapshot ------------------------------------------------------------------------

  /**
   * Given a base (snapshot) profile structure, and a differential profile, generate a new snapshot profile
   *
   * @param base - the base structure on which the differential will be applied
   * @param derived - the differential to apply to the base
   * @param url - where the base has relative urls for profile references, these need to be converted to absolutes by prepending this URL (e.g. the canonical URL)
   * @param webUrl - where the base has relative urls in markdown, these need to be converted to absolutes by prepending this URL (this is not the same as the canonical URL)
   * @param profileName
   * @throws FHIRException
   * @throws DefinitionException
   */
  generateSnapshot(base, derived, url, webUrl, profileName) {
    if (base === null || base === undefined) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.NO_BASE_PROFILE_PROVIDED));
    }
    if (derived === null || derived === undefined) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.NO_DERIVED_STRUCTURE_PROVIDED));
    }
    this.checkNotGenerating(base, 'Base for generating a snapshot for the profile ' + derived.url);
    this.checkNotGenerating(derived, 'Focus for generating a snapshot');

    if (!M.has(base, 'type')) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.BASE_PROFILE__HAS_NO_TYPE, base.url));
    }
    if (!M.has(derived, 'type')) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.DERIVED_PROFILE__HAS_NO_TYPE, derived.url));
    }
    if (!M.has(derived, 'derivation')) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.DERIVED_PROFILE__HAS_NO_DERIVATION_VALUE_AND_SO_CANT_BE_PROCESSED, derived.url));
    }
    if (base.type !== derived.type && derived.derivation === 'constraint') {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.BASE__DERIVED_PROFILES_HAVE_DIFFERENT_TYPES____VS___, base.url, base.type, derived.url, derived.type));
    }
    if (!M.has(base, 'snapshot')) {
      const sdb = this.findProfile(M.el(base, 'baseDefinition'), base);
      if (sdb === null || sdb === undefined) {
        throw new M.DefinitionException(this.context.formatMessage(I18nConstants.UNABLE_TO_FIND_BASE__FOR_, base.baseDefinition, base.url));
      }
      this.checkNotGenerating(sdb, 'an extension base');
      // the bases that have no snapshot are generated here, before this profile is on the snapshot stack. If they
      // lead back to a base that is already being generated here, that would never end
      if (this.baseStack.includes(base.url)) {
        throw new M.DefinitionException(this.context.formatMessage(I18nConstants.CIRCULAR_SNAPSHOT_REFERENCES_DETECTED_CANNOT_GENERATE_SNAPSHOT_STACK__, '[' + this.baseStack.join(', ') + ']'));
      }
      this.baseStack.push(base.url);
      try {
        this.generateSnapshot(sdb, base, base.url, ProfileUtilities.hasWebPath(sdb) ? extractBaseUrl(ProfileUtilities.getWebPath(sdb)) : webUrl, base.name);
      } finally {
        const bidx = this.baseStack.indexOf(base.url);
        if (bidx >= 0) {
          this.baseStack.splice(bidx, 1);
        }
      }
    }
    if (M.hasExtension(base, M.ExtensionDefinitions.EXT_TYPE_PARAMETER)) {
      this.checkTypeParameters(base, derived);
    }

    if (this.snapshotStack.includes(derived.url)) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.CIRCULAR_SNAPSHOT_REFERENCES_DETECTED_CANNOT_GENERATE_SNAPSHOT_STACK__, '[' + this.snapshotStack.join(', ') + ']'));
    }
    ProfileUtilities.setGeneratingSnapshot(derived, true);
    this.snapshotStack.push(derived.url);
    try {
      if (!M.noString(webUrl) && !webUrl.endsWith('/')) {
        webUrl = webUrl + '/';
      }

      if (this.defWebRoot === null || this.defWebRoot === undefined) {
        this.defWebRoot = webUrl;
      }
      derived.snapshot = {};

      try {
        this.checkDifferential(M.items(derived.differential, 'element'), M.sdTypeName(derived), derived.url);
        this.checkDifferentialSliceNames(M.items(derived.differential, 'element'), derived.url);
        this.checkDifferentialBaseType(derived);

        // debug output (log.debug of the differential and the base snapshot): not ported

        this.copyInheritedExtensions(base, derived, webUrl);

        // the obligation profiles that this profile inherits from. They belong to this generation of this snapshot -
        // they're passed to what needs them, not kept: this object goes on to generate other snapshots (it's called
        // again from inside this one, for a type profile or an extension)
        const obligationProfiles = this.findInheritedObligationProfiles(derived);
        // so we have two lists - the base list, and the differential list
        // the differential list is only allowed to include things that are in the base list, but
        // is allowed to include them multiple times - thereby slicing them

        // our approach is to walk through the base list, and see whether the differential
        // says anything about them.
        // we need a diff cursor because we can only look ahead, in the bound scoped by longer paths


        // left from an earlier generation of this snapshot, these would stand in for errors that have to be found again
        for (const e of M.items(derived.differential, 'element')) {
          M.clearUserData(e, M.UserDataNames.SNAPSHOT_GENERATED_IN_SNAPSHOT);
          M.clearUserData(e, M.UserDataNames.SNAPSHOT_DIFF_ERROR_REPORTED);
        }

        // we actually delegate the work to a subroutine so we can re-enter it with a different cursors
        const diff = this.cloneDiff(derived.differential); // we make a copy here because we're sometimes going to hack the differential while processing it. Have to migrate user data back afterwards
        new (sgpp().SnapshotGenerationPreProcessor)(this).process(diff, derived, base);

        let baseSnapshot = base.snapshot;
        if (derived.derivation === 'specialization') {
          const derivedType = M.sdTypeName(derived);

          baseSnapshot = this.cloneSnapshot(baseSnapshot, M.sdTypeName(base), derivedType);
        }
        //      if (derived.getId().equals("2.16.840.1.113883.10.20.22.2.1.1")) {
        //        debug = true;
        //      }

        const mappingDetails = new (ma().MappingAssistant)(this.mappingMergeMode, base, derived, this.context.getFHIRVersion(), this.suppressedMappings);

        ppp().ProfilePathProcessor.processPaths(this, base, derived, url, webUrl, diff, baseSnapshot, mappingDetails, obligationProfiles);

        this.checkGroupConstraints(derived);
        this.removeTargetProfilesForOtherVersions(derived);
        const snapshotList = () => M.list(M.obj(derived, 'snapshot'), 'element');
        if (derived.derivation === 'specialization') {
          let i = 0;
          for (const e of M.items(diff, 'element')) {
            if (!M.hasUserData(e, M.UserDataNames.SNAPSHOT_GENERATED_IN_SNAPSHOT) && e.path.includes('.')) {
              const existing = this.getElementInCurrentContext(e.path, snapshotList());
              if (existing !== null) {
                M.setUserData(e, M.UserDataNames.SNAPSHOT_GENERATED_IN_SNAPSHOT, existing);
                this.updateFromDefinition(existing, e, profileName, false, url, base, derived, 'StructureDefinition.differential.element[' + i + ']', mappingDetails, false, obligationProfiles);
              } else {
                const insertionPoint = this.findLastChildForParent(e.path, snapshotList());
                const outcome = this.updateURLs(url, webUrl, M.copy(e), derived, true);
                M.setUserData(e, M.UserDataNames.SNAPSHOT_GENERATED_IN_SNAPSHOT, outcome);
                ProfileUtilities.markExtensions(outcome, true, derived);
                snapshotList().splice(insertionPoint, 0, outcome);
                if (this.walksInto(M.items(diff, 'element'), e)) {
                  if (M.items(e, 'type').length > 1) {
                    throw new M.DefinitionException('Unsupported scenario: specialization walks into multiple types at ' + e.id);
                  } else if (M.has(outcome, 'type')) {
                    // (not getTypeFirstRep() when there is no type: it would add an empty type to the snapshot)
                    this.addInheritedElementsForSpecialization(derived.snapshot, outcome, M.workingCode(M.firstRep(outcome, 'type')), outcome.path, url, webUrl);
                  }
                }
              }
            }
            i++;
          }
        }

        {
          const list = snapshotList();
          for (let i = 0; i < list.length; i++) {
            const ed = list[i];
            if (M.items(ed, 'type').length > 1) {
              const toRemove = [];
              for (const tr of M.items(ed, 'type')) {
                const typeSlice = this.findTypeSlice(list, i, ed.path, M.workingCode(tr));
                if (typeSlice !== null && typeSlice.max === '0') {
                  toRemove.push(tr);
                }
              }
              removeAllFrom(ed.type, toRemove);
            }
          }
        }
        if (derived.kind !== 'logical' && M.items(M.firstRep(derived.snapshot, 'element'), 'type').length > 0) {
          throw new M.DefinitionException(this.context.formatMessage(I18nConstants.TYPE_ON_FIRST_SNAPSHOT_ELEMENT_FOR__IN__FROM_, M.firstRep(derived.snapshot, 'element').path, derived.url, base.url));
        }
        mappingDetails.update();

        if (M.sdTypeName(derived) === 'Extension' && M.items(derived, 'context').length === 0) {
          for (const context of M.items(base, 'context')) {
            M.list(derived, 'context').push(M.copy(context));
          }
        }
        this.setIds(derived, false);
        this.checkSliceSlicings(derived); // after the ids are set: it goes by them

        // debug output (log.debug of the differential, the processed diff and the snapshot): not ported

        const b = [];
        //Check that all differential elements have a corresponding snapshot element
        let ce = 0;
        let i = 0;
        for (const e of M.items(diff, 'element')) {
          if (!M.hasUserData(e, M.UserDataNames.SNAPSHOT_diff_source)) {
            // was injected during preprocessing - this is ok
          } else {
            const src = M.getUserData(e, M.UserDataNames.SNAPSHOT_diff_source);
            if (M.hasUserData(e, M.UserDataNames.SNAPSHOT_DERIVATION_EQUALS)) {
              M.setUserData(src, M.UserDataNames.SNAPSHOT_DERIVATION_EQUALS, M.getUserData(e, M.UserDataNames.SNAPSHOT_DERIVATION_EQUALS));
            }
            if (M.hasUserData(e, M.UserDataNames.SNAPSHOT_DERIVATION_POINTER)) {
              M.setUserData(src, M.UserDataNames.SNAPSHOT_DERIVATION_POINTER, M.getUserData(e, M.UserDataNames.SNAPSHOT_DERIVATION_POINTER));
            }
            // so renderers can tell whether the documentation in the differential differs from the base (#616). Just the
            // answer - keeping the processed copy itself would keep a second copy of every differential alive
            M.setUserData(src, M.UserDataNames.SNAPSHOT_diff_doc_changed, ProfileUtilities.hasDocumentationChanges(e));
          }
          if (!M.hasUserData(e, M.UserDataNames.SNAPSHOT_GENERATED_IN_SNAPSHOT)) {
            b.push(M.has(e, 'id') ? 'id: ' + e.id : 'path: ' + e.path);
            ce++;
            if (M.has(e, 'id') && !M.hasUserData(e, M.UserDataNames.SNAPSHOT_DIFF_ERROR_REPORTED)) {
              const msg = 'No match found for ' + e.id + ' in the generated snapshot: check that the path and definitions are legal in the differential (including order)';
              this.addMessage(ProfileUtilities.makeMessage('ProfileValidator', 'value', 'StructureDefinition.differential.element[' + i + ']', msg, 'error'));
            }
          } else {
            const sed = M.getUserData(e, M.UserDataNames.SNAPSHOT_GENERATED_IN_SNAPSHOT);
            M.setUserData(sed, M.UserDataNames.SNAPSHOT_DERIVATION_DIFF, e); // note: this means diff/snapshot are cross-linked
          }
          i++;
        }
        if (!M.noString(b.join(', '))) {
          const msg = 'The profile ' + derived.url + ' has ' + ce + ' ' + pluralize('element', ce) + ' in the differential (' + b.join(', ') + ") that don't have a matching element in the snapshot: check that the path and definitions are legal in the differential (including order)";

          // debug output (log.debug of the differential and the snapshot): not ported

          this.handleError(url, msg);
        }
        // hack around a problem in R4 definitions (somewhere?)
        for (const ed of snapshotList()) {
          for (const mm of M.items(ed, 'mapping')) {
            if (M.has(mm, 'map')) {
              mm.map = mm.map.trim();
            }
          }
          for (const s of M.items(ed, 'constraint')) {
            if (M.has(s, 'source')) {
              const ref = s.source;
              if (!isAbsoluteUrl(ref)) {
                if (ref.includes('.')) {
                  s.source = 'http://hl7.org/fhir/StructureDefinition/' + ref.substring(0, ref.indexOf('.')) + '#' + ref;
                } else {
                  s.source = 'http://hl7.org/fhir/StructureDefinition/' + ref;
                }
              }
            }
          }
        }
        if (derived.derivation === 'specialization') {
          for (const ed of snapshotList()) {
            if (!M.has(ed, 'base')) {
              const eb = M.obj(ed, 'base');
              setPrim(eb, 'path', ed.path);
              eb.min = ed.min ?? 0;
              setPrim(eb, 'max', ed.max);
            }
          }
        }
        this.prohibitExcludedTypeSlices(derived);
        // check slicing is ok while we're at it. and while we're doing this. update the minimum count if we need to
        this.checkSliceCardinalitySums(derived);

        i = 0;
        // last, check for wrong profiles or target profiles, or unlabeled extensions
        for (const ed of snapshotList()) {
          for (const t of M.items(ed, 'type')) {
            for (const u of M.primitives(t, 'profile')) {
              let sd = this.findProfile(u, derived);
              if (sd === null || sd === undefined) {
                if (this.getXver().matchingUrl(u.value) && this.getXver().status(u.value) === xverValid()) {
                  sd = this.xver.getDefinition(u.value);
                }
              }
              if (sd === null || sd === undefined) {
                this.addMessage(ProfileUtilities.makeMessage('ProfileValidator', 'value',
                  'StructureDefinition.snapshot.element[' + i + ']', 'The type of profile ' + u.value + ' cannot be checked as the profile is not known', 'warning'));
              } else {
                let wt = M.workingCode(t);
                if (ed.path === 'Bundle.entry.response.outcome') {
                  wt = 'OperationOutcome';
                }
                let tt = sd.type;
                const elementProfile = M.hasExtension(u, M.ExtensionDefinitions.EXT_PROFILE_ELEMENT);
                if (elementProfile) {
                  const edt = M.elementById(sd, M.readStringExtension(u, M.ExtensionDefinitions.EXT_PROFILE_ELEMENT));
                  if (edt === null) {
                    this.handleError(url, 'The profile ' + u.value + ' has type ' + sd.type + ' which is not consistent with the stated type ' + wt);
                  } else {
                    tt = M.typeSummary(edt);
                  }
                }
                if (tt !== wt) {
                  const ok = !elementProfile && this.isCompatibleType(wt, sd);
                  if (!ok) {
                    this.handleError(url, 'The profile ' + u.value + ' has type ' + sd.type + ' which is not consistent with the stated type ' + wt);
                  }
                }
              }
            }
          }
          i++;
        }
      } catch (e) {
        // log.error("Exception generating snapshot for "+derived.getVersionedUrl()+": " +e.getMessage()): not ported
        // if we had an exception generating the snapshot, make sure we don't leave any half generated snapshot behind
        delete derived.snapshot;
        ProfileUtilities.setGeneratingSnapshot(derived, false);
        throw e;
      }
    } finally {
      ProfileUtilities.setGeneratingSnapshot(derived, false);
      const idx = this.snapshotStack.indexOf(derived.url);
      if (idx > -1) {
        this.snapshotStack.splice(idx, 1);
      }
    }
    if (base.version !== null && base.version !== undefined) {
      M.addExtension(M.obj(derived, 'snapshot'), M.ExtensionDefinitions.EXT_VERSION_BASE, { type: 'string', v: { value: base.version } });
    }
    ProfileUtilities.setGeneratedSnapshot(derived, true);
    //derived.setUserData(UserDataNames.SNAPSHOT_GENERATED, true); // used by the publisher
    M.setUserData(derived, M.UserDataNames.SNAPSHOT_GENERATED_MESSAGES, this.messages); // used by the publisher
  }

  findLastChildForParent(path, element) {
    const parentPath = path.substring(0, path.lastIndexOf('.'));
    let index = this.getPathForElement(parentPath, element);
    if (index === -1) {
      throw new M.FHIRException('Unable to find parent path ' + parentPath + ' for element ' + path + ' (internal code error)');
    }
    while (index < element.length && element[index].path.startsWith(parentPath)) {
      index++;
    }
    return index;
  }

  getPathForElement(parentPath, element) {
    for (let i = 0; i < element.length; i++) {
      if (element[i].path === parentPath) {
        return i;
      }
    }
    return -1;
  }

  destInfo(ed, snapshot) {
    const sed = M.getUserData(ed, M.UserDataNames.SNAPSHOT_GENERATED_IN_SNAPSHOT);
    if (sed === null || sed === undefined) {
      return '(null)';
    } else {
      const index = snapshot.indexOf(sed);
      return '' + index + ' ' + sed.id;
    }
  }

  findTypeSlice(list, i, path, typeCode) {
    for (let j = i + 1; j < list.length; j++) {
      const ed = list[j];
      if (this.pathMatches(path, ed) && this.typeMatches(ed, typeCode)) {
        return ed;
      }
    }
    return null;
  }

  /** Java pathMatches(String path, ElementDefinition ed) */
  pathMatches(path, ed) {
    const p = ed.path;
    if (path === p) {
      return true;
    }
    if (path.endsWith('[x]')) { // it should
      path = path.substring(0, path.length - 3);
      if (p.startsWith(path) && p.length > path.length && !p.substring(path.length).includes('.')) {
        return true;
      }
    }
    return false;
  }

  typeMatches(ed, typeCode) {
    const types = M.items(ed, 'type');
    return types.length === 1 && typeCode === M.workingCode(types[0]);
  }

  /**
   * When a profile restricts the types of an element that is type sliced (here or in the base), an inherited type slice
   * for a type that is no longer allowed can't be used any more. It stays in the snapshot, but is prohibited (max = 0) -
   * which is what profiles had to do by hand. A required slice (min &gt; 0) is left alone: a required type slice means
   * the base already fixed the type, so excluding it has already been reported as an invalid type constraint (#1191)
   */
  prohibitExcludedTypeSlices(derived) {
    const typeSlicers = new Map();
    for (const ed of M.items(derived.snapshot, 'element')) {
      if (!M.has(ed, 'sliceName')) {
        if (this.isTypeSlicing(ed)) {
          typeSlicers.set(ed.path, ed);
        } else {
          typeSlicers.delete(ed.path);
        }
      } else if (typeSlicers.has(ed.path) && M.items(ed, 'type').length === 1 && ed.max !== '0') {
        const slicer = typeSlicers.get(ed.path);
        const tc = M.workingCode(M.items(ed, 'type')[0]);
        let allowed = !M.has(slicer, 'type');
        for (const t of M.items(slicer, 'type')) {
          const wc = M.workingCode(t);
          if (wc !== null && wc !== undefined && wc === tc) {
            allowed = true;
          }
        }
        if (!allowed && (ed.min ?? 0) === 0) {
          ed.max = '0';
        }
      }
    }
  }

  checkSliceCardinalitySums(derived) {
    let tn = derived.type;
    if (tn.includes('/')) {
      tn = tn.substring(tn.lastIndexOf('/') + 1);
    }
    const slices = new Map();
    // reslices are counted against the slice they reslice, not the slicer: key is path:sliceName of the resliced slice (#846)
    const reslices = new Map();
    const slicesByName = new Map();
    let i = 0;
    for (const ed of M.items(derived.snapshot, 'element')) {
      if (M.has(ed, 'slicing') && !M.has(ed, 'sliceName')) {
        slices.set(ed.path, new ElementDefinitionCounter(ed, i));
      } else if (!M.has(ed, 'slicing')) {
        const toRemove = new Set();
        for (const s of slices.keys()) {
          if (charCount(s, '.') >= charCount(ed.path, '.') && s !== ed.path) {
            toRemove.add(s);
          }
        }
        for (const s of toRemove) {
          const slice = slices.get(s);
          this.checkResliceCounts(s, slice, reslices);
          this.checkSliceCounts(slice);
          slices.delete(s);
        }
      }
      if (ed.path.includes('.') && !ed.path.startsWith(tn + '.')) {
        throw new M.DefinitionException('The element ' + ed.id + " in the profile '" + M.versionedUrl(derived) + " doesn't have the right path (should start with " + tn + '.');
      }
      if (M.has(ed, 'sliceName') && !slices.has(ed.path)) {
        const msg = 'The element ' + ed.id + ' launches straight into slicing without the slicing being set up properly first';
        this.addMessage(ProfileUtilities.makeMessage('ProfileValidator', 'value',
          'StructureDefinition.snapshot.element[' + i + ']', msg, 'error', true));
      }
      if (M.has(ed, 'sliceName') && slices.has(ed.path) && ed.sliceName.includes('/') && slicesByName.has(ed.path + ':' + ed.sliceName.substring(0, ed.sliceName.lastIndexOf('/')))) {
        const key = ed.path + ':' + ed.sliceName.substring(0, ed.sliceName.lastIndexOf('/'));
        const resliced = slicesByName.get(key);
        if (!reslices.has(key)) {
          reslices.set(key, new ElementDefinitionCounter(resliced.getFocus(), resliced.getIndex()));
        }
        slicesByName.set(ed.path + ':' + ed.sliceName, new ElementDefinitionCounter(ed, i));
        if (!reslices.get(key).count(ed, ed.sliceName)) {
          const msg = this.context.formatMessage(I18nConstants.SNAPSHOT_DUPLICATE_SLICE_NAME, ed.sliceName, ed.id, String(i));
          this.addMessage(ProfileUtilities.makeMessage('ProfileValidator', 'value',
            'StructureDefinition.snapshot.element[' + i + ']', msg, 'error', true));
        }
      } else if (M.has(ed, 'sliceName') && slices.has(ed.path)) {
        slicesByName.set(ed.path + ':' + ed.sliceName, new ElementDefinitionCounter(ed, i));
        if (!slices.get(ed.path).count(ed, ed.sliceName)) {
          const msg = this.context.formatMessage(I18nConstants.SNAPSHOT_DUPLICATE_SLICE_NAME, ed.sliceName, ed.id, String(i));
          this.addMessage(ProfileUtilities.makeMessage('ProfileValidator', 'value',
            'StructureDefinition.snapshot.element[' + i + ']', msg, 'error', true));
        }
      }
      i++;
    }

    // counters still open when the elements run out belong to slice groups that reach the
    // end of the snapshot; without this they were never checked or adjusted at all
    for (const s of slices.keys()) {
      const slice = slices.get(s);
      this.checkResliceCounts(s, slice, reslices);
      this.checkSliceCounts(slice);
    }
  }

  /**
   * The reslices of a slice are checked against that slice, the same way the slices are checked against the slicer.
   * A resliced slice is never one the snapshot generator added, so a minimum that its reslices add up to more than is
   * reported (SD_SLICE_MIN_EXCEEDS_SLICER), not fixed. For what it is a slice of, a resliced slice counts for whichever
   * is more: its own minimum, or what its reslices add up to (#846). What it is a slice of is the slicer, or, for a reslice
   * that is resliced again (a/b, with a/b/c), the slice it reslices (a): so the deepest are checked first
   */
  checkResliceCounts(path, slicer, reslices) {
    const keys = [];
    for (const key of reslices.keys()) {
      if (key.startsWith(path + ':')) {
        keys.push(key);
      }
    }
    keys.sort((k1, k2) => charCount(k2, '/') - charCount(k1, '/'));
    for (const key of keys) {
      const resliced = reslices.get(key);
      reslices.delete(key);
      this.checkSliceCounts(resliced);
      if (resliced.countMin > (resliced.getFocus().min ?? 0)) {
        const sliceName = key.substring(path.length + 1);
        let parent = sliceName.includes('/') ? reslices.get(path + ':' + sliceName.substring(0, sliceName.lastIndexOf('/'))) : null;
        if (parent === null || parent === undefined) {
          parent = slicer;
        }
        parent.countMin = parent.countMin + resliced.countMin - (resliced.getFocus().min ?? 0);
      }
    }
  }

  checkSliceCounts(slice) {
    let count = slice.checkMin();
    const repeats = (slice.getFocus().base ? slice.getFocus().base.max : null) !== '1'; // type slicing if repeats = 1
    if (count > -1 && repeats) {
      if (M.hasUserData(slice.getFocus(), M.UserDataNames.SNAPSHOT_auto_added_slicing)) {
        slice.getFocus().min = count;
      } else if (slice.getFocus().max === '*' || !M.has(slice.getFocus(), 'max') || count <= javaParseInt(slice.getFocus().max)) {
        // if the slices need more than the slicer allows, they can't fit at all, and the validator reports that (SD_SLICE_MIN_EXCEEDS_SLICER_MAX)
        const msg = this.context.formatMessage(I18nConstants.SD_SLICE_MIN_EXCEEDS_SLICER,
          slice.getFocus().id, slice.getFocus().min ?? 0, count);
        this.addMessage(ProfileUtilities.makeMessage('ProfileValidator', 'value',
          'StructureDefinition.snapshot.element[' + slice.getIndex() + ']', msg, this.forPublication ? 'error' : 'information', true));
      }
    }
    count = slice.checkMax();
    if (count > -1 && repeats) {
      const msg = this.context.formatMessage(I18nConstants.SD_SLICE_MAX_EXCEEDS_SLICER,
        slice.getFocus().id, slice.getFocus().max, count);
      this.addMessage(ProfileUtilities.makeMessage('ProfileValidator', 'value',
        'StructureDefinition.snapshot.element[' + slice.getIndex() + ']', msg, 'information'));
    }
  }

  checkTypeParameters(base, derived) {
    const bt = M.readStringSubExtension(M.getExtensionByUrl(base, M.ExtensionDefinitions.EXT_TYPE_PARAMETER), 'type');
    if (!M.hasExtension(derived, M.ExtensionDefinitions.EXT_TYPE_PARAMETER)) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.SD_TYPE_PARAMETER_MISSING, M.versionedUrl(base), bt, M.versionedUrl(derived)));
    }
    const dt = M.readStringSubExtension(M.getExtensionByUrl(derived, M.ExtensionDefinitions.EXT_TYPE_PARAMETER), 'type');
    const bsd = this.context.fetchTypeDefinition(bt);
    const dsd = this.context.fetchTypeDefinition(dt);
    if (bsd === null || bsd === undefined) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.SD_TYPE_PARAMETER_UNKNOWN, M.versionedUrl(base), bt));
    }
    if (dsd === null || dsd === undefined) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.SD_TYPE_PARAMETER_UNKNOWN, M.versionedUrl(derived), dt));
    }
    let t = dsd;
    while (t !== bsd && t !== null && t !== undefined) {
      t = this.findProfile(M.el(t, 'baseDefinition'), t);
    }
    if (t === null || t === undefined) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.SD_TYPE_PARAMETER_INVALID, M.versionedUrl(base), bt, M.versionedUrl(derived), dt));
    }
  }

  /**
   * The cross-version extension manager - the one provided with setXver(), or else one created on first use
   * (the package based manager: README, design decision 4)
   */
  getXver() {
    if (this.xver === null || this.xver === undefined) {
      this.xver = new (xv().XVerExtensionManagerNew)(this.context);
    }
    return this.xver;
  }

  getElementInCurrentContext(path, list) {
    for (let i = list.length - 1; i >= 0; i--) {
      const t = list[i];
      if (t.path === path) {
        return t;
      } else if (!path.startsWith(this.head(t.path))) {
        return null;
      }
    }
    return null;
  }

  head(path) {
    return path.includes('.') ? path.substring(0, path.lastIndexOf('.') + 1) : path;
  }

  /**
   * The obligation profiles that the profile says it inherits obligations from (and that have the same base as it)
   */
  findInheritedObligationProfiles(derived) {
    const obligationProfiles = [];
    const list = M.extensions(derived).filter(x => x.url === M.ExtensionDefinitions.EXT_OBLIGATION_INHERITS_NEW || x.url === M.ExtensionDefinitions.EXT_OBLIGATION_INHERITS_OLD);
    for (const ext of list) {
      const tv = M.extensionValue(ext);
      const op = this.findProfile(tv ? tv.v : {}, derived);
      if (ProfileUtilities.isObligationProfile(op)) {
        if (M.baseDefinitionNoVersion(derived) === M.baseDefinitionNoVersion(op)) {
          obligationProfiles.push(op);
        }
      }
    }
    return obligationProfiles;
  }

  handleError(url, msg) {
    this.addMessage(ProfileUtilities.makeMessage('ProfileValidator', 'value', url, msg, 'error'));
  }

  /**
   * ElementDefinition.binding.strength is 1..1, but a profile can turn up without one - and when it
   * does, this is the message that reports it, so it must not fall over describing it.
   */
  describeStrength(binding) {
    return binding && M.has(binding, 'strength') ? binding.strength : '(none)';
  }

  addMessage(msg) {
    this.messages.push(msg);
    if (msg.level === 'error' && this.wantThrowExceptions) {
      throw new M.DefinitionException(msg.message);
    }
  }

  copyInheritedExtensions(base, derived, webUrl) {
    for (const ext of M.items(base, 'extension')) {
      if (M.has(ext, 'url') && !NON_INHERITED_ED_URLS.includes(ext.url)) { // an extension with no url is an error in the base; it's not inherited
        const action = this.getExtensionAction(ext.url);
        if (action !== 'ignore') {
          const exists = M.hasExtension(derived, ext.url);
          if (action === 'add' || !exists) {
            const next = M.copy(ext);
            this.fixMarkdownValue(next, webUrl);
            M.list(derived, 'extension').push(next);
          } else if (action === 'overwrite') {
            const oext = M.getExtensionByUrl(derived, ext.url);
            const next = M.copy(ext);
            this.fixMarkdownValue(next, webUrl);
            M.setTyped(oext, 'value', M.getTyped(next, 'value'));
          }
        }
      }
    }
  }

  /** (not in the Java) copyInheritedExtensions: if (next.hasValueMarkdownType()) { md.setValue(processRelativeUrls(...)) } */
  fixMarkdownValue(next, webUrl) {
    const tv = M.getTyped(next, 'value');
    if (tv && tv.type === 'markdown') {
      const md = M.el(next, 'valueMarkdown');
      md.value = this.processRelativeUrls(md.value, webUrl, this.context.getSpecUrl(), this.context.getResourceNames(), this.localFileNames, null, false);
    }
  }

  getExtensionAction(url) {
    const sd = this.context.fetchResourceRaw('StructureDefinition', url, M.getVersionResolutionRules());
    if (sd && M.hasExtension(sd, M.ExtensionDefinitions.EXT_SNAPSHOT_BEHAVIOR)) {
      return M.readStringExtension(sd, M.ExtensionDefinitions.EXT_SNAPSHOT_BEHAVIOR);
    }
    return 'defer';
  }

  addInheritedElementsForSpecialization(snapshot, focus, type, path, url, weburl) {
    const sd = this.context.fetchTypeDefinition(type);
    if (sd) {
      // don't do this. should already be in snapshot ... addInheritedElementsForSpecialization(snapshot, focus, sd.getBaseDefinition(), path, url, weburl);
      for (const ed of M.items(sd.snapshot, 'element')) {
        if (ed.path.includes('.')) {
          const outcome = this.updateURLs(url, weburl, M.copy(ed), sd, true);
          outcome.path = replaceAll(outcome.path, M.sdTypeName(sd), path);
          ProfileUtilities.markExtensions(outcome, false, sd);
          M.list(snapshot, 'element').push(outcome);
        } else {
          M.list(focus, 'constraint').push(...M.items(ed, 'constraint'));
          for (const ext of M.items(ed, 'extension')) {
            if (M.has(ext, 'url') && !NON_INHERITED_ED_URLS.includes(ext.url) && !M.hasExtension(focus, ext.url)) {
              M.list(focus, 'extension').push(ProfileUtilities.markExtensionSource(M.copy(ext), false, sd));
            }
          }
        }
      }
    }
  }

  walksInto(list, ed) {
    const i = list.indexOf(ed);
    return (i < list.length - 1) && list[i + 1].path.startsWith(ed.path + '.');
  }

  /**
   * Check if derived has the correct base type
   *
   * Clear first element of differential under certain conditions.
   *
   * @param derived
   * @throws Error
   */
  checkDifferentialBaseType(derived) {
    if (M.has(derived, 'differential')) {
      const first = M.firstRep(derived.differential, 'element');
      if (!String(first.path).includes('.') && M.items(first, 'type').length > 0) {
        if (this.wantFixDifferentialFirstElementType && this.typeMatchesAncestor(M.items(first, 'type'), M.el(derived, 'baseDefinition'), derived)) {
          delete first.type;
        } else if (derived.kind !== 'logical') {
          throw new M.DefinitionException(this.context.formatMessage(I18nConstants.TYPE_ON_FIRST_DIFFERENTIAL_ELEMENT));
        }
      }
    }
  }

  typeMatchesAncestor(type, baseDefinition, src) {
    const sd = this.findProfile(baseDefinition, src);
    return !!sd && type.length === 1 && sd.type === type[0].code;
  }

  /**
   * A target profile can carry the version-specific-use extension, when the target only exists in
   * some versions of FHIR (e.g. Media, R4/R4B only). The differential keeps it (that's how the
   * definition is authored, and what other versions are converted from), but the snapshot is
   * for this version of FHIR, and validation against it can't refer to a type this version
   * doesn't have
   */
  removeTargetProfilesForOtherVersions(derived) {
    const version = this.context.getFHIRVersion();
    for (const ed of M.items(derived.snapshot, 'element')) {
      for (const tr of M.items(ed, 'type')) {
        const tps = M.primitives(tr, 'targetProfile');
        const keep = tps.filter(tp => ProfileUtilities.isApplicableToVersion(tp, version));
        if (keep.length !== tps.length) {
          M.setPrimitives(tr, 'targetProfile', keep);
        }
      }
    }
  }

  /**
   * whether an element (a context, a target profile, a search parameter base...) applies to the given
   * version of FHIR, according to the version-specific-use extension on it: absent means all versions;
   * start and end are each optional and inclusive, and are compared at major.minor
   *
   * @param e - an element: an object, a PrimitiveElement or a primitive holder
   */
  static isApplicableToVersion(e, version) {
    const ext = M.getExtensionByUrl(e, M.ExtensionDefinitions.EXT_FHIRVERSION_SPECIFIC_USE);
    if (ext === null || version === null || version === undefined) {
      return true;
    }
    const start = M.readStringExtension(ext, M.ExtensionDefinitions.EXT_FHIRVERSION_SPECIFIC_USE_START);
    if (!M.noString(start) && !VU.VersionUtilities.isThisOrLater(start, version, VU.VersionPrecision.MINOR)) {
      return false;
    }
    const end = M.readStringExtension(ext, M.ExtensionDefinitions.EXT_FHIRVERSION_SPECIFIC_USE_END);
    if (!M.noString(end) && !VU.VersionUtilities.isThisOrLater(version, end, VU.VersionPrecision.MINOR)) {
      return false;
    }
    return true;
  }

  /**
   * A slice can have a slicing of its own, that says how the slice is resliced (phone, with phone/work and phone/home). If
   * this profile gives a slice a slicing, and the slice has no reslices, here or inherited, the slicing has no effect: it
   * doesn't change the slicing that the slice is part of, which is what was probably meant. So there's a warning.
   * A slicing that only restates the slicing of the slicer isn't kept in the snapshot, so it isn't seen here
   */
  checkSliceSlicings(derived) {
    const list = M.items(derived.snapshot, 'element');
    for (let i = 0; i < list.length; i++) {
      const slice = list[i];
      if (M.has(slice, 'sliceName') && M.has(slice, 'slicing') && M.has(slice, 'id')) {
        let diffIndex = -1;
        const diff = M.items(derived.differential, 'element');
        for (let j = 0; j < diff.length; j++) {
          if (slice.id === diff[j].id && M.has(diff[j], 'slicing')) {
            diffIndex = j;
          }
        }
        let resliced = false;
        for (let j = i + 1; j < list.length && list[j].path.startsWith(slice.path); j++) {
          if (list[j].path === slice.path && M.has(list[j], 'sliceName') && list[j].sliceName.startsWith(slice.sliceName + '/')) {
            resliced = true;
          }
        }
        let slicer = null;
        for (let j = i - 1; j >= 0 && slicer === null; j--) {
          if (list[j].path === slice.path && !M.has(list[j], 'sliceName')) {
            slicer = list[j];
          }
        }
        if (diffIndex >= 0 && !resliced && slicer !== null && M.has(slicer, 'slicing')) {
          this.addMessage(this.makeMessage('ProfileValidator', 'business-rule', 'StructureDefinition.differential.element[' + diffIndex + ']',
            this.context.formatMessage(I18nConstants.SLICE_SLICING_WITHOUT_RESLICES, slicer.id, ProfileUtilities.summarizeSlicing(slicer.slicing), slice.id, ProfileUtilities.summarizeSlicing(slice.slicing), slice.sliceName),
            'warning'));
        }
      }
    }
  }

  checkGroupConstraints(derived) {
    const toRemove = [];
    //    List<ElementDefinition> processed = new ArrayList<>();
    for (const element of M.items(derived.snapshot, 'element')) {
      if (!toRemove.includes(element) && !M.has(element, 'slicing') && element.max !== '0') {
        this.checkForChildrenInGroup(derived, toRemove, element);
      }
    }
    if (toRemove.length > 0) {
      removeAllFrom(M.list(M.obj(derived, 'snapshot'), 'element'), toRemove);
    }
  }

  checkForChildrenInGroup(derived, toRemove, element) {
    const children = this.getChildren(derived, element);
    const groups = this.readChoices(element, children);
    for (const group of groups) {
      let mandated = null;
      const names = new Set();
      for (const ed of children) {
        const name = this.tail(ed.path);
        if (names.has(name)) {
          throw new M.DefinitionException('Error: the element ' + element.path + ' in ' + derived.url + ' has more than one child named ' + name);
        } else {
          names.add(name);
        }
        if (group.getElements().includes(name)) {
          if ((ed.min ?? 0) === 1) {
            if (mandated === null) {
              mandated = name;
            } else {
              throw new M.DefinitionException('Error: there are two mandatory elements in ' + derived.url + ' when there can only be one: ' + mandated + ' and ' + name);
            }
          }
        }
      }
      if (mandated !== null) {
        for (const ed of children) {
          const name = this.tail(ed.path);
          if (group.getElements().includes(name) && mandated !== name) {
            ed.max = '0';
            this.addAllChildren(derived, ed, toRemove);
          }
        }
      }
    }
  }

  getChildren(derived, element) {
    const elements = M.items(derived.snapshot, 'element');
    let index = elements.indexOf(element) + 1;
    const path = element.path + '.';
    const list = [];
    while (index < elements.length) {
      const e = elements[index];
      const p = e.path;
      if (p.startsWith(path) && !M.has(e, 'sliceName')) {
        if (!p.substring(path.length).includes('.')) {
          list.push(e);
        }
        index++;
      } else {
        break;
      }
    }
    return list;
  }

  addAllChildren(derived, element, toRemove) {
    const children = this.getChildListByElement(derived, element);
    for (const child of children) {
      toRemove.push(child);
      this.addAllChildren(derived, child, toRemove);
    }
  }

  /**
   * Check that a differential is valid.
   * @param elements
   * @param type
   * @param url
   */
  /**
   * A slice name can only be used once for an element in a differential: a second slice with the same name would be a
   * different slice that can't be told apart from the first (in the snapshot they'd have the same id)
   */
  checkDifferentialSliceNames(elements, url) {
    const seen = new Set();
    const stack = []; // [path, key] for the element's ancestors
    for (const ed of elements) {
      const p = ed.path;
      while (stack.length > 0 && !p.startsWith(stack[stack.length - 1][0] + '.')) {
        stack.pop();
      }
      // the key is the element's id: the closest ancestor's key, plus the rest of the path (the differential can skip levels)
      const key = (stack.length === 0 ? p : stack[stack.length - 1][1] + p.substring(stack[stack.length - 1][0].length)) + (M.has(ed, 'sliceName') ? ':' + ed.sliceName : '');
      if (M.has(ed, 'sliceName')) {
        if (seen.has(key)) {
          throw new M.FHIRException(this.context.formatMessage(I18nConstants.SNAPSHOT_DIFF_DUPLICATE_SLICE_NAME, ed.sliceName, p, url));
        }
        seen.add(key);
      }
      stack.push([p, key]);
    }
  }

  checkDifferential(elements, type, url) {
    let first = true;
    const t = urlTail(type);
    for (const ed of elements) {
      if (!M.has(ed, 'path')) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.NO_PATH_ON_ELEMENT_IN_DIFFERENTIAL_IN_, url));
      }
      const p = ed.path;
      if (p === null || p === undefined) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.NO_PATH_VALUE_ON_ELEMENT_IN_DIFFERENTIAL_IN_, url));
      }
      if (!((first && t === p) || p.startsWith(t + '.'))) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.ILLEGAL_PATH__IN_DIFFERENTIAL_IN__MUST_START_WITH_, p, url, t, (first ? " (or be '" + t + "')" : '')));
      }
      if (p.includes('.')) {
        // Element names (the parts of a path delineated by the '.' character) SHALL NOT contain whitespace (i.e. Unicode characters marked as whitespace)
        // Element names SHALL NOT contain the characters ,:;'"/|?!@#$%^&*()[]{}
        // Element names SHOULD not contain non-ASCII characters
        // Element names SHALL NOT exceed 64 characters in length
        const pl = javaSplit(p, '.');
        if (pl.length > MAX_DIFFERENTIAL_PATH_DEPTH) {
          // not a rule of FHIR, but the snapshot generator works through a path by recursion (a level for each step through a
          // content reference or a type), and a path with thousands of steps ends in a stack overflow
          throw new M.FHIRException(this.context.formatMessage(I18nConstants.ILLEGAL_PATH__IN_DIFFERENTIAL_IN__TOO_DEEP, p.substring(0, Math.min(p.length, 200)) + '...', url, MAX_DIFFERENTIAL_PATH_DEPTH));
        }
        for (const pp of pl) {
          if (pp.length < 1) {
            throw new M.FHIRException(this.context.formatMessage(I18nConstants.ILLEGAL_PATH__IN_DIFFERENTIAL_IN__NAME_PORTION_MISING_, p, url));
          }
          if (pp.length > 64) {
            throw new M.FHIRException(this.context.formatMessage(I18nConstants.ILLEGAL_PATH__IN_DIFFERENTIAL_IN__NAME_PORTION_EXCEEDS_64_CHARS_IN_LENGTH, p, url));
          }
          for (let ci = 0; ci < pp.length; ci++) {
            const ch = pp.charAt(ci);
            if (isWhitespace(ch)) {
              throw new M.FHIRException(this.context.formatMessage(I18nConstants.ILLEGAL_PATH__IN_DIFFERENTIAL_IN__NO_UNICODE_WHITESPACE, p, url));
            }
            if (M.existsInList(ch, ',', ':', ';', '\'', '"', '/', '|', '?', '!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '{', '}')) {
              throw new M.FHIRException(this.context.formatMessage(I18nConstants.ILLEGAL_PATH__IN_DIFFERENTIAL_IN__ILLEGAL_CHARACTER_, p, url, ch));
            }
            if (ch < ' ' || ch > 'z') {
              throw new M.FHIRException(this.context.formatMessage(I18nConstants.ILLEGAL_PATH__IN_DIFFERENTIAL_IN__ILLEGAL_CHARACTER_, p, url, ch));
            }
          }
          if (pp.includes('[') || pp.includes(']')) {
            if (!pp.endsWith('[x]') || (pp.substring(0, pp.length - 3).includes('[') || (pp.substring(0, pp.length - 3).includes(']')))) {
              throw new M.FHIRException(this.context.formatMessage(I18nConstants.ILLEGAL_PATH__IN_DIFFERENTIAL_IN__ILLEGAL_CHARACTERS_, p, url));
            }
          }
        }
      }
      first = false; // only the first element can be the root
    }
  }

  isCompatibleType(base, sdt) {
    const sdb = this.context.fetchTypeDefinitionRaw(base);
    if (sdb.type === sdt.type) {
      return true;
    }
    let sd = this.context.fetchTypeDefinitionRaw(sdt.type);
    while (sd !== null && sd !== undefined) {
      if (sd.type === sdb.type) {
        return true;
      }
      if (sd.url === sdb.url) {
        return true;
      }
      sd = this.findProfile(M.el(sd, 'baseDefinition'), sd);
    }
    return false;
  }

  cloneDiff(source) {
    const diff = { element: [] };
    for (const sed of M.items(source, 'element')) {
      const ted = M.copy(sed);
      diff.element.push(ted);
      M.setUserData(ted, M.UserDataNames.SNAPSHOT_diff_source, sed);
    }
    return diff;
  }

  cloneSnapshot(source, baseType, derivedType) {
    const diff = { element: [] };
    for (const sed of M.items(source, 'element')) {
      const ted = M.copy(sed);
      //FHIR type names are plain alphanumeric identifiers; safe
      const newId = ted.id.replace(baseType, derivedType);
      ted.id = newId;
      //FHIR type names are plain alphanumeric identifiers; safe
      const newPath = ted.path.replace(baseType, derivedType);
      ted.path = newPath;
      diff.element.push(ted);
    }
    return diff;
  }

  constraintSummary(ed) {
    const b = [];
    if (M.hasTyped(ed, 'pattern')) {
      b.push('pattern=' + M.getTyped(ed, 'pattern').type);
    }
    if (M.hasTyped(ed, 'fixed')) {
      b.push('fixed=' + M.getTyped(ed, 'fixed').type);
    }
    if (M.has(ed, 'constraint')) {
      b.push('constraints=' + M.items(ed, 'constraint').length);
    }
    return b.join(', ');
  }

  sliceSummary(ed) {
    if (!M.has(ed, 'slicing') && !M.has(ed, 'sliceName')) {
      return '';
    }
    if (M.has(ed, 'sliceName')) {
      return ' (slicename = ' + ed.sliceName + ')';
    }

    return ' (slicing by ' + M.items(ed.slicing, 'discriminator').map(d => d.path).join('|') + ')';
  }

  //  private String typeSummary(ElementDefinition ed) { ... } (commented out in the Java)

  typeSummaryWithProfile(ed) {
    let b = '';
    let first = true;
    for (const tr of M.items(ed, 'type')) {
      if (first) {
        first = false;
      } else {
        b = b + '|';
      }
      b = b + M.workingCode(tr);
      if (M.has(tr, 'profile')) {
        b = b + '(' + canonicalListString(tr, 'profile') + ')';
      }
    }
    return b;
  }

  //  private boolean findMatchingElement(String id, List<ElementDefinition> list) { ... } (commented out in the Java)

  getById(list, baseId) {
    for (const t of list) {
      if (baseId === t.id) {
        return t;
      }
    }
    return null;
  }

  updateConstraintSources(ed, url) {
    for (const c of M.items(ed, 'constraint')) {
      if (!M.has(c, 'source')) {
        c.source = url;
      }
    }
  }

  /** @returns {Set<string>} */
  getListOfTypes(e) {
    const result = new Set();
    for (const t of M.items(e, 'type')) {
      result.add(t.code);
    }
    return result;
  }

  getTypeForElement(differential, diffCursor, profileName, diffMatches, outcome, webUrl, srcSD) {
    const types = M.items(outcome, 'type');
    if (types.length === 0) {
      if (M.has(outcome, 'contentReference')) {
        throw new M.DefinitionException(this.context.formatMessage(I18nConstants.UNABLE_TO_RESOLVE_CONTENT_REFERENCE_IN_THIS_CONTEXT, outcome.contentReference, outcome.id, outcome.path));
      } else {
        throw new M.DefinitionException(this.context.formatMessage(I18nConstants._HAS_NO_CHILDREN__AND_NO_TYPES_IN_PROFILE_, diffMatches[0].path, M.items(differential, 'element')[diffCursor].path, profileName));
      }
    }
    if (types.length > 1) {
      for (const t of types) {
        if (M.workingCode(t) !== 'Reference') {
          throw new M.DefinitionException(this.context.formatMessage(I18nConstants._HAS_CHILDREN__AND_MULTIPLE_TYPES__IN_PROFILE_, diffMatches[0].path, M.items(differential, 'element')[diffCursor].path, ProfileUtilities.typeCode(types), profileName));
        }
      }
    }
    const dt = this.getProfileForDataType(types[0], webUrl, srcSD);
    if (dt === null || dt === undefined) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.UNKNOWN_TYPE__AT_, typeRefToString(types[0]), diffMatches[0].path));
    }
    return dt;
  }

  sliceNames(diffMatches) {
    const b = [];
    for (const ed of diffMatches) {
      if (M.has(ed, 'sliceName')) {
        b.push(ed.sliceName);
      }
    }
    return b.join(', ');
  }

  /** Java isMatchingType(StructureDefinition sd, List<TypeRefComponent> types, String inner) */
  isMatchingType(sd, types, inner) {
    let tsd = sd;
    const visited = new Set(); // the bases can form a circle
    while (tsd !== null && tsd !== undefined && !visited.has(M.versionedUrl(tsd))) {
      visited.add(M.versionedUrl(tsd));
      for (const tr of types) {
        if (tsd.url.startsWith('http://hl7.org/fhir/StructureDefinition') && tsd.type === tr.code) {
          return true;
        }
        if ((inner === null || inner === undefined) && tsd.url === tr.code) {
          return true;
        }
        if (inner !== null && inner !== undefined) {
          let ed = null;
          for (const t of M.items(tsd.snapshot, 'element')) {
            if (inner === t.id) {
              ed = t;
            }
          }
          if (ed !== null) {
            return this.isMatchingTypeList(M.items(ed, 'type'), types);
          }
        }
      }
      tsd = this.findProfile(M.el(tsd, 'baseDefinition'), tsd);
    }
    return false;
  }

  /** Java isMatchingType(List<TypeRefComponent> test, List<TypeRefComponent> desired) */
  isMatchingTypeList(test, desired) {
    for (const t of test) {
      for (const d of desired) {
        if (t.code === d.code) {
          return true;
        }
      }
    }
    return false;
  }

  isValidType(t, base) {
    for (const tr of M.items(base, 'type')) {
      if (tr.code === t.code) {
        return true;
      }
      if (M.workingCode(tr) === t.code) {
        // log.error("Type error: use of a simple type \""+t.getCode()+"\" wrongly constraining "+base.getPath()): not ported
        return true;
      }
    }
    return false;
  }

  checkNotGenerating(sd, role) {
    if (ProfileUtilities.isGeneratingSnapshot(sd)) {
      throw new M.FHIRException(this.context.formatMessage(I18nConstants.ATTEMPT_TO_USE_A_SNAPSHOT_ON_PROFILE__AS__BEFORE_IT_IS_GENERATED, sd.url, role));
    }
  }

  isBaseResource(types) {
    if (types.length === 0) {
      return false;
    }
    for (const type of types) {
      const t = M.workingCode(type);
      if (t === 'Resource') {
        return false;
      }
    }
    return true;
  }

  determineFixedType(diffMatches, fixedType, i) {
    const dm = diffMatches[i];
    const types = M.items(dm, 'type');
    if (types.length === 0 && M.has(dm, 'sliceName')) {
      const n = replaceAll(this.tail(dm.path), '[x]', '');
      const t = dm.sliceName.substring(n.length);
      if (this.isDataType(t)) {
        fixedType = t;
      } else if (this.isPrimitive(M.uncapitalize(t))) {
        fixedType = M.uncapitalize(t);
      } else {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.UNEXPECTED_CONDITION_IN_DIFFERENTIAL_TYPESLICETYPELISTSIZE__10_AND_IMPLICIT_SLICE_NAME_DOES_NOT_CONTAIN_A_VALID_TYPE__AT_, t, dm.path, dm.sliceName));
      }
    } else if (types.length === 1) {
      fixedType = types[0].code;
    } else {
      throw new M.FHIRException(this.context.formatMessage(I18nConstants.UNEXPECTED_CONDITION_IN_DIFFERENTIAL_TYPESLICETYPELISTSIZE__1_AT_, dm.path, dm.sliceName));
    }
    return fixedType;
  }

  chooseMatchingBaseSlice(baseSlices, type) {
    for (const bs of baseSlices) {
      if (type !== null && type !== undefined && type === bs.getType()) { // a base slice with no type matches nothing
        return bs;
      }
    }
    return null;
  }

  /** @param list - a snapshot component ({ element: [...] }) */
  findBaseSlices(list, start) {
    const res = [];
    const elements = M.items(list, 'element');
    const base = elements[start];
    let i = start + 1;
    while (i < elements.length && elements[i].path.startsWith(base.path + '.')) {
      i++;
    }
    while (i < elements.length && elements[i].path === base.path && M.has(elements[i], 'sliceName')) {
      const s = i;
      i++;
      while (i < elements.length && elements[i].path.startsWith(base.path + '.')) {
        i++;
      }
      // getTypeFirstRep() adds an empty type to the element when it has none, which
      // would modify the base snapshot just by looking at it
      const slice = elements[s];
      const sliceType = M.has(slice, 'type') ? M.items(slice, 'type')[0].code : null;
      res.push(new (ppp().BaseTypeSlice)(slice, sliceType, s, i - 1));
    }
    return res;
  }

  getWebUrl(dt, webUrl) {
    if (ProfileUtilities.hasWebPath(dt)) {
      // this is a hack, but it works for now, since we don't have deep folders
      const url = ProfileUtilities.getWebPath(dt);
      const i = url.lastIndexOf('/');
      if (i < 1) {
        return this.defWebRoot;
      } else {
        return url.substring(0, i + 1);
      }
    } else {
      return webUrl;
    }
  }

  descED(list, index) {
    return index >= 0 && index < list.length ? (M.has(list[index], 'id') ? list[index].id : list[index].path) : 'X';
  }

  rootName(cpath) {
    const t = this.tail(cpath);
    return replaceAll(t, '[x]', '');
  }

  determineTypeSlicePath(path, cpath) {
    const headP = path.substring(0, path.lastIndexOf('.'));
    //    String tailP = path.substring(path.lastIndexOf(".")+1);
    const tailC = cpath.substring(cpath.lastIndexOf('.') + 1);
    return headP + '.' + tailC;
  }

  isImplicitSlicing(ed, path) {
    if (ed === null || ed === undefined || ed.path === null || ed.path === undefined || path === null || path === undefined) {
      return false;
    }
    if (path === ed.path) {
      return false;
    }
    const ok = path.endsWith('[x]') && ed.path.startsWith(path.substring(0, path.length - 3));
    return ok;
  }

  diffsConstrainTypes(diffMatches, cPath, typeList) {
    //    if (diffMatches.size() < 2)
    //      return false;
    const TypeSlice = ppp().TypeSlice;
    const p = diffMatches[0].path;
    if (!p.endsWith('[x]') && !cPath.endsWith('[x]')) {
      return false;
    }
    typeList.length = 0;
    let rn = this.tail(cPath);
    rn = rn.substring(0, rn.length - 3);
    for (let i = 0; i < diffMatches.length; i++) {
      const ed = diffMatches[i];
      const n = this.tail(ed.path);
      if (!n.startsWith(rn)) {
        return false;
      }
      const s = n.substring(rn.length);
      if (!s.includes('.')) {
        const types = M.items(ed, 'type');
        if (M.has(ed, 'sliceName') && types.length === 1) {
          typeList.push(new TypeSlice(ed, M.workingCode(types[0])));
        } else if (M.has(ed, 'sliceName') && types.length === 0) {
          if (this.isDataType(s)) {
            typeList.push(new TypeSlice(ed, s));
          } else if (this.isPrimitive(M.uncapitalize(s))) {
            typeList.push(new TypeSlice(ed, M.uncapitalize(s)));
          } else {
            // a type slice that doesn't state its type: the slice name says what it is (valueQuantity -> Quantity)
            const tn = ed.sliceName.startsWith(rn) ? ed.sliceName.substring(rn.length) : ed.sliceName;
            if (this.isDataType(tn)) {
              typeList.push(new TypeSlice(ed, tn));
            } else if (this.isPrimitive(M.uncapitalize(tn))) {
              typeList.push(new TypeSlice(ed, M.uncapitalize(tn)));
            }
          }
        } else if (!M.has(ed, 'sliceName') && s !== '[x]') {
          if (this.isDataType(s)) {
            typeList.push(new TypeSlice(ed, s));
          } else if (this.isConstrainedDataType(s)) {
            typeList.push(new TypeSlice(ed, this.baseType(s)));
          } else if (this.isPrimitive(M.uncapitalize(s))) {
            typeList.push(new TypeSlice(ed, M.uncapitalize(s)));
          }
        } else if (!M.has(ed, 'sliceName') && s === '[x]') {
          typeList.push(new TypeSlice(ed, null));
        }
      }
    }
    return true;
  }

  redirectorStack(redirector, outcome, path) {
    const result = [];
    result.push(...redirector);
    result.push(new PC.ElementRedirection(outcome, path));
    return result;
  }

  getByTypeName(type, t) {
    const res = [];
    for (const tr of type) {
      if (t === M.workingCode(tr)) {
        res.push(tr);
      }
    }
    return res;
  }

  replaceFromContentReference(outcome, tgt) {
    M.setEl(outcome, 'contentReference', null);
    const types = M.list(outcome, 'type');
    types.length = 0; // though it should be clear anyway
    types.push(...M.items(tgt, 'type'));
    // the invariants of the referenced element apply here too (e.g. cmp-1 on Composition.section.section)
    for (const inv of M.items(tgt, 'constraint')) {
      if (!M.hasConstraintKey(outcome, inv.key)) {
        M.list(outcome, 'constraint').push(M.copy(inv));
      }
    }
  }

  baseWalksInto(elements, cursor) {
    if (cursor >= elements.length) {
      return false;
    }
    const path = elements[cursor].path;
    const prevPath = elements[cursor - 1].path;
    return path.startsWith(prevPath + '.');
  }

  /**
   * The characteristics of a type (see ExtensionDefinitions.EXT_TYPE_CHARACTERISTICS), which say what kinds of
   * constraints make sense on an element of that type: can-bind, has-length, has-range, is-continuous, has-size etc.
   * They come from the type definition if it has them, and otherwise from what's known about the core types (older
   * versions don't say). Returns null if nothing is known about the type
   *
   * @returns {Set<string>|null}
   */
  static getTypeCharacteristics(context, type) {
    if (type === null || type === undefined) {
      return null;
    }
    const res = new Set();
    // only the type definition's own extensions are read, so it doesn't need a snapshot: the type may be the one
    // whose snapshot is being generated (core #2895)
    const sd = context ? context.fetchTypeDefinitionRaw(type) : null;
    if (sd && M.hasExtension(sd, M.ExtensionDefinitions.EXT_TYPE_CHARACTERISTICS)) {
      for (const ext of M.getExtensionsByUrl(sd, M.ExtensionDefinitions.EXT_TYPE_CHARACTERISTICS)) {
        const tv = M.extensionValue(ext);
        if (tv && !M.isEmpty(tv.v)) {
          res.add(M.typedPrimitiveValue(tv));
        }
      }
      return res;
    }
    return ProfileUtilities.addKnownTypeCharacteristics(res, type) ? res : null;
  }

  /**
   * The characteristics of the core types, for when the type definition doesn't say. Returns false if the type isn't known
   */
  static addKnownTypeCharacteristics(set, type) {
    const add = (...values) => values.forEach(v => set.add(v));
    switch (type) {
      case 'boolean' : break;
      case 'integer' : add('has-range', 'has-length'); break;
      case 'integer64' : add('has-range', 'has-length'); break;
      case 'decimal' : add('has-range', 'is-continuous', 'has-length'); break;
      case 'base64Binary' : add('has-size'); break;
      case 'instant' : add('has-range', 'is-continuous', 'has-length'); break;
      case 'string' : add('has-length', 'do-translations', 'can-bind'); break;
      case 'uri' : add('has-length', 'can-bind'); break;
      case 'date' : add('has-range', 'has-length'); break;
      case 'dateTime' : add('has-range', 'is-continuous', 'has-length'); break;
      case 'time' : add('has-range', 'is-continuous', 'has-length'); break;
      case 'canonical' : add('has-target', 'has-length'); break;
      case 'code' : add('has-length', 'can-bind'); break;
      case 'id' : add('has-length'); break;
      case 'markdown' : add('do-translations', 'has-length'); break;
      case 'oid' : add('has-length', 'can-bind'); break;
      case 'positiveInt' : add('has-range', 'has-length'); break;
      case 'unsignedInt' : add('has-range', 'has-length'); break;
      case 'url' : add('has-length', 'can-bind'); break;
      case 'uuid' : add('has-length', 'can-bind'); break;
      case 'xhtml' : break;
      case 'Address' : add('do-translations'); break;
      case 'Age' : add('has-range', 'is-continuous', 'can-bind', 'has-units'); break;
      case 'Annotation' : break;
      case 'Attachment' : add('has-size', 'do-translations'); break;
      case 'CodeableConcept' : add('can-bind', 'do-translations'); break;
      case 'CodeableReference' : add('has-target', 'can-bind', 'do-translations'); break;
      case 'Coding' : add('can-bind', 'do-translations'); break;
      case 'ContactPoint' : break;
      case 'Count' : add('has-range'); break;
      case 'Distance' : add('has-range', 'is-continuous', 'can-bind', 'has-units'); break;
      case 'Duration' : add('has-range', 'is-continuous', 'can-bind', 'has-units'); break;
      case 'HumanName' : break;
      case 'Identifier' : break;
      case 'Money' : add('has-range', 'is-continuous'); break;
      case 'Period' : break;
      case 'Quantity' : add('has-range', 'is-continuous', 'can-bind', 'has-units'); break;
      case 'Range' : add('has-units', 'can-bind'); break;
      case 'Ratio' : add('has-units'); break;
      case 'RatioRange' : add('has-units'); break;
      case 'Reference' : add('has-target'); break;
      case 'SampledData' : break;
      case 'Signature' : break;
      case 'Timing' : break;
      case 'ContactDetail' : break;
      case 'Contributor' : break;
      case 'DataRequirement' : break;
      case 'Expression' : break;
      case 'ParameterDefinition' : break;
      case 'RelatedArtifact' : break;
      case 'TriggerDefinition' : break;
      case 'UsageContext' : break;
      case 'Dosage' : break;
      case 'Meta' : break;
      case 'Resource' : break;
      case 'Extension' : add('can-bind'); break;
      case 'Narrative' : break;
      case 'MoneyQuantity' : add('has-range', 'is-continuous', 'can-bind', 'has-units'); break;
      case 'SimpleQuantity' : add('has-range', 'is-continuous', 'can-bind', 'has-units'); break;
      case 'MarketingStatus' : break;
      case 'ExtendedContactDetail' : break;
      case 'VirtualServiceDetail' : break;
      case 'Availability' : break;
      case 'MonetaryComponent' : break;
      case 'ElementDefinition' : break;
      case 'BackboneElement' : break;
      case 'Element' : break;
      case 'Base' : break;
      default:
        return false;
    }
    return true;
  }

  /**
   * An element that allows more than one type can have constraints that only make sense for some of them (a binding,
   * maxLength, minValue etc), and they only apply to those types. When the types are restricted (e.g. in a type slice)
   * to ones that can't have them, they don't apply at all, so they're removed. A binding is removed whenever there's no
   * bindable type left (see task 8477); the others only when typesRestricted, and only if everything is known about the
   * types that are left. (If the differential states them anyway, the validator reports that they don't make sense)
   */
  removeInapplicableTypeConstraints(ed, typesRestricted) {
    if (M.has(ed, 'binding') && !this.hasBindableType(ed)) {
      delete ed.binding;
    }
    if (!typesRestricted || !M.has(ed, 'type')) {
      return;
    }
    const characteristics = new Set();
    for (const tr of M.items(ed, 'type')) {
      const tc = ProfileUtilities.getTypeCharacteristics(this.context, M.workingCode(tr));
      if (tc === null) {
        return; // don't know about this type, so don't know what makes sense
      }
      tc.forEach(c => characteristics.add(c));
    }
    if (!characteristics.has('has-length')) {
      M.setEl(ed, 'maxLength', null);
      M.removeExtension(ed, M.ExtensionDefinitions.EXT_MIN_LENGTH);
    }
    if (!characteristics.has('has-range')) {
      M.setTyped(ed, 'minValue', null);
      M.setTyped(ed, 'maxValue', null);
    }
    if (!characteristics.has('is-continuous')) {
      M.removeExtension(ed, M.ExtensionDefinitions.EXT_MAX_DECIMALS);
    }
    if (!characteristics.has('has-size')) {
      M.removeExtension(ed, M.ExtensionDefinitions.EXT_MAX_SIZE);
    }
  }

  fillOutFromBase(profile, usage) {
    const res = M.copy(profile);
    if (!M.has(res, 'sliceName')) {
      setPrim(res, 'sliceName', usage.sliceName);
    }
    if (!M.has(res, 'label')) {
      setPrim(res, 'label', usage.label);
    }
    for (const c of M.items(usage, 'code')) {
      if (!M.items(res, 'code').some(t => t.system === c.system && t.code === c.code)) {
        M.list(res, 'code').push(c);
      }
    }

    if (!M.has(res, 'definition')) {
      setPrim(res, 'definition', usage.definition);
    }
    if (!M.has(res, 'short') && M.has(usage, 'short')) {
      setPrim(res, 'short', usage.short);
    }
    if (!M.has(res, 'comment') && M.has(usage, 'comment')) {
      setPrim(res, 'comment', usage.comment);
    }
    if (!M.has(res, 'requirements') && M.has(usage, 'requirements')) {
      setPrim(res, 'requirements', usage.requirements);
    }
    for (const c of M.primitiveValues(usage, 'alias')) {
      if (!M.listHasValue(M.primitiveValues(res, 'alias'), c)) {
        M.addPrimitive(res, 'alias', c);
      }
    }
    if (!M.has(res, 'min') && M.has(usage, 'min')) {
      res.min = usage.min ?? 0;
    }
    if (!M.has(res, 'max') && M.has(usage, 'max')) {
      setPrim(res, 'max', usage.max);
    }

    if (!M.hasTyped(res, 'fixed') && M.hasTyped(usage, 'fixed')) {
      M.setTyped(res, 'fixed', M.getTyped(usage, 'fixed'));
    }
    if (!M.hasTyped(res, 'pattern') && M.hasTyped(usage, 'pattern')) {
      M.setTyped(res, 'pattern', M.getTyped(usage, 'pattern'));
    }
    if (!M.has(res, 'example') && M.has(usage, 'example')) {
      res.example = usage.example;
    }
    if (!M.hasTyped(res, 'minValue') && M.hasTyped(usage, 'minValue')) {
      M.setTyped(res, 'minValue', M.getTyped(usage, 'minValue'));
    }
    if (!M.hasTyped(res, 'maxValue') && M.hasTyped(usage, 'maxValue')) {
      M.setTyped(res, 'maxValue', M.getTyped(usage, 'maxValue'));
    }
    if (!M.has(res, 'maxLength') && M.has(usage, 'maxLength')) {
      res.maxLength = usage.maxLength ?? 0;
    }
    if (!M.has(res, 'mustSupport') && M.has(usage, 'mustSupport')) {
      res.mustSupport = usage.mustSupport ?? false;
    }
    if (!M.has(res, 'isSummary') && M.has(usage, 'isSummary')) {
      res.isSummary = usage.isSummary ?? false;
    }
    if (!M.has(res, 'isModifier') && M.has(usage, 'isModifier')) {
      res.isModifier = usage.isModifier ?? false;
    }
    if (!M.has(res, 'isModifierReason') && M.has(usage, 'isModifierReason')) {
      setPrim(res, 'isModifierReason', usage.isModifierReason);
    }
    if (!M.has(res, 'mustHaveValue') && M.has(usage, 'mustHaveValue')) {
      res.mustHaveValue = usage.mustHaveValue ?? false;
    }
    if (!M.has(res, 'binding') && M.has(usage, 'binding')) {
      res.binding = M.copy(usage.binding);
    }
    for (const c of M.items(usage, 'constraint')) {
      if (!M.hasConstraintKey(res, c.key)) {
        M.list(res, 'constraint').push(c);
      }
    }
    for (const e of M.items(usage, 'extension')) {
      if (!M.hasExtension(res, e.url)) {
        M.list(res, 'extension').push(M.copy(e));
      }
    }

    return res;
  }

  hasTypeProfile(ed) {
    for (const tr of M.items(ed, 'type')) {
      if (M.has(tr, 'profile')) {
        return true;
      }
    }
    return false;
  }

  checkExtensionDoco(base) {
    // see task 3970. For an extension, there's no point copying across all the underlying definitional stuff
    const isExtension = (base.path === 'Extension' || base.path.endsWith('.extension') || base.path.endsWith('.modifierExtension')) &&
          (!M.has(base, 'base') || base.base.path !== 'II.extension');
    // but an inherited sub-extension defined inline in a complex extension (a slice without a profile) is documented by its own definition, so keep that
    if (isExtension && !(M.hasUserData(base, M.UserDataNames.SNAPSHOT_INHERITED_INLINE_EXTENSION) && !this.hasTypeProfile(base))) {
      base.definition = 'An Extension';
      base.short = 'Extension';
      M.setEl(base, 'comment', null);
      M.setEl(base, 'requirements', null);
      M.setPrimitives(base, 'alias', []);
      delete base.mapping;
    }
    return isExtension;
  }

  pathTail(diffMatches, i) {
    const d = diffMatches[i];
    const s = d.path.includes('.') ? d.path.substring(d.path.lastIndexOf('.') + 1) : d.path;
    const types = M.items(d, 'type');
    return '.' + s + (M.has(d, 'type') && M.has(types[0], 'profile') ? '[' + canonicalListString(types[0], 'profile') + ']' : '');
  }

  markDerived(outcome) {
    for (const inv of M.items(outcome, 'constraint')) {
      M.setUserData(inv, M.UserDataNames.SNAPSHOT_IS_DERIVED, true);
    }
  }

  static summarizeSlicing(slice) {
    let b = '';
    let first = true;
    for (const d of M.items(slice, 'discriminator')) {
      if (first) {
        first = false;
      } else {
        b = b + ', ';
      }
      b = b + d.type + ':' + d.path;
    }
    b = b + ' (';
    if (M.has(slice, 'ordered')) {
      b = b + (slice.ordered ? 'ordered' : 'unordered');
    }
    b = b + '/';
    if (M.has(slice, 'rules')) {
      b = b + slice.rules;
    }
    b = b + ')';
    if (M.has(slice, 'description')) {
      b = b + ' "';
      b = b + slice.description;
      b = b + '"';
    }
    return b;
  }

  updateFromBase(derived, base, baseProfileUrl) {
    M.setUserData(derived, M.UserDataNames.SNAPSHOT_BASE_MODEL, baseProfileUrl);
    M.setUserData(derived, M.UserDataNames.SNAPSHOT_BASE_PATH, base.path);
    if (M.has(base, 'base')) {
      if (!M.has(derived, 'base')) {
        derived.base = {};
      }
      const db = M.obj(derived, 'base');
      setPrim(db, 'path', base.base.path);
      db.min = base.base.min ?? 0;
      setPrim(db, 'max', base.base.max);
    } else {
      if (!M.has(derived, 'base')) {
        derived.base = {};
      }
      const db = M.obj(derived, 'base');
      setPrim(db, 'path', base.path);
      db.min = base.min ?? 0;
      setPrim(db, 'max', base.max);
    }
  }

  pathStartsWith(p1, p2) {
    return p1.startsWith(p2) || (p2.endsWith('[x].') && p1.startsWith(p2.substring(0, p2.length - 4)));
  }

  /** Java pathMatches(String p1, String p2) */
  pathMatchesPaths(p1, p2) {
    return p1 === p2 || (p2.endsWith('[x]') && p1.startsWith(p2.substring(0, p2.length - 3)) && !p1.substring(p2.length - 3).includes('.'));
  }

  fixedPathSource(contextPath, pathSimple, redirector) {
    if (contextPath === null || contextPath === undefined) {
      return pathSimple;
    }
    //    String ptail = pathSimple.substring(contextPath.length() + 1);
    if (redirector && redirector.length > 0) {
      let ptail = null;
      if (contextPath.length >= pathSimple.length) {
        ptail = pathSimple.substring(pathSimple.indexOf('.') + 1);
      } else {
        ptail = pathSimple.substring(contextPath.length + 1);
      }
      return redirector[redirector.length - 1].getPath() + '.' + ptail;
      //      return contextPath+"."+tail(redirector.getPath())+"."+ptail.substring(ptail.indexOf(".")+1);
    } else {
      const ptail = pathSimple.substring(pathSimple.indexOf('.') + 1);
      return contextPath + '.' + ptail;
    }
  }

  fixedPathDest(contextPath, pathSimple, redirector, redirectSource) {
    let s;
    if (contextPath === null || contextPath === undefined) {
      s = pathSimple;
    } else {
      if (redirector && redirector.length > 0) {
        let ptail = null;
        if (redirectSource.length >= pathSimple.length) {
          ptail = pathSimple.substring(pathSimple.indexOf('.') + 1);
        } else {
          ptail = pathSimple.substring(redirectSource.length + 1);
        }
        //      ptail = ptail.substring(ptail.indexOf(".")+1);
        s = contextPath + '.' + /*tail(redirector.getPath())+"."+*/ptail;
      } else {
        const ptail = pathSimple.substring(pathSimple.indexOf('.') + 1);
        s = contextPath + '.' + ptail;
      }
    }
    return s;
  }

  /**
   * Java getProfileForDataType(TypeRefComponent type, String webUrl, StructureDefinition src) and
   * getProfileForDataType(String type)
   */
  getProfileForDataType(type, webUrl, src) {
    if (typeof type === 'string') {
      const sd = this.context.fetchTypeDefinition(type);
      // if (sd == null) log.warn("XX: failed to find profle for type: " + type): not ported
      return sd || null;
    }
    let sd = null;
    if (M.has(type, 'profile')) {
      const p = M.primitives(type, 'profile')[0];
      sd = this.findProfile(p, src);
      if (sd === null || sd === undefined) {
        if (this.getXver().matchingUrl(p.value) && this.getXver().status(p.value) === xverValid()) {
          sd = this.xver.getDefinition(p.value);
          this.generateSnapshot(this.context.fetchTypeDefinition('Extension'), sd, sd.url, webUrl, sd.name);
        }
      }
      // if (sd == null) log.debug("Failed to find referenced profile: " + type.getProfileList()): not ported
      if (sd !== null && sd !== undefined && ProfileUtilities.isGeneratingSnapshot(sd)) {
        // the elements of this profile are wanted (the differential goes below an element of this type), and its
        // snapshot is still being generated - which can only be because it, or something it uses, wants the elements
        // of the profile that is being generated here. Neither can be finished first. (A profile that only names the
        // other as a type, and says nothing below it, needs no more than its root, and doesn't get here)
        throw new M.DefinitionException(this.context.formatMessage(I18nConstants.SNAPSHOT_CIRCULAR_TYPE_PROFILES, src === null || src === undefined ? '?' : M.versionedUrl(src), M.versionedUrl(sd)));
      }
    }
    if (sd === null || sd === undefined) {
      sd = this.context.fetchTypeDefinition(M.workingCode(type));
    }
    // if (sd == null) log.warn("XX: failed to find profle for type: " + type.getWorkingCode()): not ported
    return sd || null;
  }

  static typeCode(types) {
    let b = '';
    let first = true;
    for (const type of types) {
      if (first) {
        first = false;
      } else {
        b = b + ', ';
      }
      b = b + M.workingCode(type);
      if (M.has(type, 'targetProfile')) {
        b = b + '{' + canonicalListString(type, 'targetProfile') + '}';
      } else if (M.has(type, 'profile')) {
        b = b + '{' + canonicalListString(type, 'profile') + '}';
      }
    }
    return b;
  }
}

/** XVerExtensionManager.XVerExtensionStatus.Valid */
function xverValid() {
  const m = xv();
  return (m.XVerExtensionStatus && m.XVerExtensionStatus.Valid) || 'Valid';
}

ProfileUtilities.suppressIgnorableExceptions = false;
ProfileUtilities.BASE_FILENAMES = BASE_FILENAMES;
ProfileUtilities.NON_INHERITED_ED_URLS = NON_INHERITED_ED_URLS;
ProfileUtilities.DEFAULT_INHERITED_ED_URLS = DEFAULT_INHERITED_ED_URLS;
ProfileUtilities.NON_OVERRIDING_ED_URLS = NON_OVERRIDING_ED_URLS;
ProfileUtilities.OVERRIDING_ED_URLS = OVERRIDING_ED_URLS;
ProfileUtilities.MAX_RECURSION_LIMIT = MAX_RECURSION_LIMIT;
ProfileUtilities.COPY_BINDING_EXTENSIONS = COPY_BINDING_EXTENSIONS;
ProfileUtilities.DONT_DO_THIS = DONT_DO_THIS;
ProfileUtilities.AllowUnknownProfile = AllowUnknownProfile;
ProfileUtilities.ElementDefinitionCounter = ElementDefinitionCounter;
ProfileUtilities.SourcedChildDefinitions = SourcedChildDefinitions;
ProfileUtilities.ElementDefinitionResolution = ElementDefinitionResolution;
ProfileUtilities.ElementChoiceGroup = ElementChoiceGroup;
ProfileUtilities.ExtensionContext = ExtensionContext;
ProfileUtilities.TargetPageSet = TargetPageSet;

module.exports = {
  ProfileUtilities,
  TargetPageSet,
  ElementDefinitionCounter,
  AllowUnknownProfile,
  SourcedChildDefinitions,
  ElementDefinitionResolution,
  ElementChoiceGroup,
  ExtensionContext,
  NON_INHERITED_ED_URLS,
  DEFAULT_INHERITED_ED_URLS,
  NON_OVERRIDING_ED_URLS,
  OVERRIDING_ED_URLS,
  MAX_RECURSION_LIMIT
};
