//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath engine's class, with parsing, the host services and the type checking: the type
 * checking half of the Java FHIRPathEngine (org.hl7.fhir.r5.fhirpath.FHIRPathEngine, core commit
 * 43f1b8066d): check() and checkOnTypes() work out the types an expression can have, from the
 * StructureDefinitions, and throw a PathEngineException when it can't be right (a name no type
 * has, a function on the wrong type...), collecting warnings as Java does.
 *
 * The evaluation is in fhirpath-execute.js and the files it installs; fhirpath-engine.js puts the
 * two together, and is what users require.
 *
 * The method names, the order things are done in and the messages (by id, from
 * translations/Messages.properties) are Java's, so changes there can be carried across. Where
 * the Java works on a StructureDefinition or ElementDefinition, this works on the JSON; where it
 * uses the IWorkerContext, this uses a StructureDefinitionContext (library/fhir/
 * structure-definition-context.js); where it uses ProfileUtilities to find a profile, the
 * context's findProfile.
 *
 * Expressions are ExpressionNode trees (library/fhir/fhirpath/expression-node.js), from
 * library/fhir/fhirpath/parser.js (parse() here passes it the host's functions).
 *
 * Every use of the engine is given a frame (FHIRPathEvaluationFrame, library/fhir/fhirpath/
 * fhirpath-settings.js: engine.newFrame()), with the settings, the location, the type warnings and
 * the trace log: the engine itself keeps nothing about a use. Java's order: the frame comes after
 * the app context (check(appContext, frame, ...)), or first where there is none (parse(frame, ...),
 * evaluate(frame, ...)).
 *
 * Host services, as Java's IHostApplicationServices (any can be left out). Every service that is
 * given the app context is given the frame after it:
 *  - resolveConstantType(engine, appContext, frame, name, mode): the TypeDetails of a %constant (or a
 *    name the host knows), or null; may throw a PathEngineException
 *  - resolveFunction(engine, name): {minParameters, maxParameters} for a function the host has
 *  - checkFunction(engine, appContext, frame, name, focus, parameters): the TypeDetails a host function
 *    returns
 *  - paramIsType(name, index): whether a host function's parameter is a type name
 * library/fhir/fhirpath/base-host-services.js is a start.
 *
 * Differences from Java:
 *  - elementDependencies is a Set of the ElementDefinitions (JSON objects) the check used
 *  - there are no methods without a frame (Java keeps them, deprecated, for the API): a missing
 *    frame is a TypeError
 *
 * @module library/fhir/fhirpath/fhirpath-checker
 */

const { englishMessage } = require('../../i18n/i18nsupport');
const { parse } = require('./parser');
const { FHIRPathEngineSettings, FHIRPathEvaluationFrame, IssueMessage, requireFrame } = require('./fhirpath-settings');
const { Kind, Function, Operation, CollectionStatus, functionToCode, operationToCode } = require('./expression-node');
const {
  TypeDetails, ProfiledType, FHIR_NS, FP_NS, FP_String, FP_Boolean, FP_Integer, FP_Decimal, FP_Quantity, FP_DateTime,
  FP_Time, FP_SimpleTypeInfo, FP_ClassInfo, FP_NUMBERS, javaHashSetOrder, javaListString, isAbsoluteUrl
} = require('./type-details');

// the types the System model has (FHIRPath's own types): an unqualified type name that isn't a FHIR type is one of these
const SYSTEM_TYPE_NAMES = ['Boolean', 'String', 'Integer', 'Long', 'Decimal', 'Date', 'DateTime', 'Time', 'Quantity',
  'SimpleTypeInfo', 'ClassInfo', 'ListTypeInfo', 'TupleTypeInfo'];

const NS_SYSTEM_TYPE = 'http://hl7.org/fhirpath/System.';
const NS_FHIR_ROOT = 'http://hl7.org/fhir';
const NS_CDA_ROOT = 'http://hl7.org/cda/stds/core';
const EXT_FHIR_TYPE = 'http://hl7.org/fhir/StructureDefinition/structuredefinition-fhir-type';

/** How a constant is being resolved (Java's FHIRPathConstantEvaluationMode) */
const FHIRPathConstantEvaluationMode = Object.freeze({
  EXPLICIT: 'EXPLICIT', // the FHIRPath has a %constant
  NOVALUE: 'NOVALUE', // the expression is being checked, with no focus: the name is looked up as a constant
  IMPLICIT_BEFORE: 'IMPLICIT_BEFORE', // looking for a constant before the name is looked up
  IMPLICIT_AFTER: 'IMPLICIT_AFTER' // looking for a constant after the name didn't resolve
});

/**
 * An error in an expression (Java's PathEngineException): the message, its id, and where in the
 * expression (as Java: ' (@char n)' after the message when on the first line)
 */
class PathEngineException extends Error {
  constructor(message, id = null, location = null, expression = null) {
    super(message + (location !== null || expression !== null ? PathEngineException.rep(location, expression) : ''));
    this.name = 'PathEngineException';
    this.id = id;
    this.location = location;
    this.expression = expression;
  }

  static rep(loc, expr) {
    if (loc != null) {
      return loc.line === 1 ? ` (@char ${loc.column})` : ` (@line ${loc.line} char ${loc.column})`;
    } else if (expr == null || expr === '') { // can happen in some contexts...
      return ` (@~${expr})`;
    }
    return '';
  }
}

/** Java's Function.toCode() */
function toCode(f) {
  return functionToCode(f);
}

// the categories of types for arithmetic (see arithmeticTypes)
const SYSTEM_ARITHMETIC_CATEGORIES = {
  Integer: 'integer', Decimal: 'decimal', String: 'string', Boolean: 'boolean', Date: 'date', DateTime: 'dateTime',
  Time: 'time', Quantity: 'Quantity', Long: 'unknown'
};
const FHIR_ARITHMETIC_CATEGORIES = {
  integer: 'integer', positiveInt: 'integer', unsignedInt: 'integer', decimal: 'decimal', boolean: 'boolean',
  string: 'string', uri: 'string', code: 'string', oid: 'string', id: 'string', uuid: 'string', sid: 'string',
  markdown: 'string', base64Binary: 'string', canonical: 'string', url: 'string', xhtml: 'string',
  date: 'date', dateTime: 'dateTime', instant: 'dateTime', time: 'time',
  Quantity: 'Quantity', Age: 'Quantity', Duration: 'Quantity', Distance: 'Quantity', Count: 'Quantity',
  SimpleQuantity: 'Quantity', MoneyQuantity: 'Quantity', integer64: 'unknown'
};

/** the result of an operator on a pair of operand categories (the left's type, for date arithmetic), or null if they can't go together */
function arithmeticResultType(operation, l, r, leftType) {
  const ln = l === 'integer' || l === 'decimal';
  const rn = r === 'integer' || r === 'decimal';
  const ints = l === 'integer' && r === 'integer';
  // a Quantity with a Quantity or a number (which is a Quantity with a unit of '1')
  const qty = (l === 'Quantity' || ln) && (r === 'Quantity' || rn) && (l === 'Quantity' || r === 'Quantity');
  const dateArithmetic = (l === 'date' || l === 'dateTime' || l === 'time') && r === 'Quantity';
  switch (operation) {
    case Operation.Plus:
      if (l === 'string' && r === 'string') {
        return FP_String;
      }
      return ints ? FP_Integer : ln && rn ? FP_Decimal : qty ? FP_Quantity : dateArithmetic ? leftType : null;
    case Operation.Minus:
      return ints ? FP_Integer : ln && rn ? FP_Decimal : qty ? FP_Quantity : dateArithmetic ? leftType : null;
    case Operation.Times:
      return ints ? FP_Integer : ln && rn ? FP_Decimal : qty ? FP_Quantity : null;
    case Operation.DivideBy:
      return ln && rn ? FP_Decimal : qty ? FP_Quantity : null;
    case Operation.Div:
    case Operation.Mod:
      return ints ? FP_Integer : ln && rn ? FP_Decimal : null;
    case Operation.Concatenate:
      return l === 'string' && r === 'string' ? FP_String : null;
    default:
      return null;
  }
}

const uncapitalize = (s) => (s ? s.charAt(0).toLowerCase() + s.substring(1) : s);
const noString = (s) => s == null || s === '';

// ---- ElementDefinition and StructureDefinition, as JSON ---------------------------------------

const edTypes = (ed) => (Array.isArray(ed.type) ? ed.type : []);
const snapshotElements = (sd) => (sd && sd.snapshot && Array.isArray(sd.snapshot.element) ? sd.snapshot.element : []);

/** TypeRefComponent.getWorkingCode */
function workingCode(t) {
  const ext = Array.isArray(t.extension) ? t.extension.find(e => e.url === EXT_FHIR_TYPE) : null;
  if (ext) {
    return ext.valueUrl ?? ext.valueUri ?? ext.valueString ?? ext.valueCode ?? null;
  }
  if (t.code == null) {
    return null;
  }
  const xml = Array.isArray(t._code?.extension) ? t._code.extension.find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/structuredefinition-xml-type') : null;
  if (xml) {
    const s = xml.valueString;
    if (typeof s === 'string' && s.toLowerCase() === 'xsd:gyear or xsd:gyearmonth or xsd:date or xsd:datetime') {
      return 'dateTime';
    }
  }
  return t.code;
}

/** ElementDefinition.unbounded */
function unbounded(ed) {
  if (ed.max == null) {
    throw new Error('No max on ' + ed.path);
  }
  return ed.max === '*' || parseInt(ed.max, 10) > 1;
}

/** The primitive value of an ElementDefinition's fixed[x], or undefined */
function fixedPrimitive(ed) {
  for (const k of Object.keys(ed)) {
    if (k.startsWith('fixed') && k.length > 5) {
      const v = ed[k];
      return v !== null && typeof v === 'object' ? undefined : String(v);
    }
  }
  return undefined;
}

const hasFixed = (ed) => Object.keys(ed).some(k => k.startsWith('fixed') && k.length > 5);

/** StructureDefinition.getBaseDefinitionNoVersion */
function baseDefinitionNoVersion(sd) {
  const bd = sd.baseDefinition;
  return bd != null && bd.includes('|') ? bd.substring(0, bd.indexOf('|')) : bd;
}

/** StructureDefinition.getTypeName */
const typeName = (sd) => (sd.kind === 'logical' && sd.type.includes('/') ? sd.type.substring(sd.type.lastIndexOf('/') + 1) : sd.type);

/** ProfileUtilities.sdNs */
function sdNs(type, overrideVersionNs) {
  if (isAbsoluteUrl(type)) {
    return type;
  } else if (overrideVersionNs != null) {
    return overrideVersionNs.endsWith('/') ? overrideVersionNs + type : overrideVersionNs + '/' + type;
  }
  return 'http://hl7.org/fhir/StructureDefinition/' + type;
}

/** Utilities.pathURL for the two-part urls used here */
const pathURL = (...args) => args.filter(a => a != null).reduce((s, a) => (s === '' ? a : (s.endsWith('/') || a.startsWith('/') ? s + a : s + '/' + a)), '');

/** DocumentFunctions.isTypeName */
function isDocTypeName(s) {
  return typeof s === 'string' && s.length >= 2 && s.length <= 64 && /^[A-Z][A-Za-z]*$/.test(s);
}

/** A constant's primitive value (Base.primitiveValue) */
function primitiveValue(c) {
  return c == null ? null : c.value != null ? String(c.value) : null;
}

const isSystemVariable = (name) => ['sct', 'loinc', 'ucum', 'resource', 'rootResource', 'context'].includes(name);

// ---- the type contexts --------------------------------------------------------------------------

class ExecutionTypeContext {
  constructor(appInfo, frame, rootResource, resource, context, thisItem) {
    this.appInfo = appInfo;
    this.frame = frame;
    this.rootResource = rootResource;
    this.resource = resource;
    this.context = context;
    this.thisItem = thisItem;
    this.total = null;
    this.definedVariables = null;
  }

  getResource() {
    return this.resource;
  }

  getThisItem() {
    return this.thisItem;
  }

  hasDefinedVariable(name) {
    return this.definedVariables != null && this.definedVariables.has(name);
  }

  getDefinedVariable(name) {
    return this.definedVariables == null ? null : this.definedVariables.get(name) ?? null;
  }

  setDefinedVariable(name, value) {
    if (isSystemVariable(name)) {
      throw new PathEngineException('Redefine of variable ' + name, 'FHIRPATH_REDEFINE_VARIABLE');
    }
    if (this.definedVariables == null) {
      this.definedVariables = new Map();
    } else if (this.definedVariables.has(name)) {
      // Can't do this, so throw an error
      throw new PathEngineException('Redefine of variable ' + name, 'FHIRPATH_REDEFINE_VARIABLE');
    }
    this.definedVariables.set(name, value);
  }
}

/**
 * Type guards. When a boolean expression tests the type of $this (e.g. $this is dateTime, $this.is(dateTime),
 * (...).not() of those, and combinations of them with and / or / implies), then the other operand of an
 * and / or / implies, or the branches of an iif(), can only affect the outcome for some of the types that $this
 * might have, so they are only type checked against those types (see the Java for the rules).
 * whenTrue / whenFalse are the types $this can have when the expression is true / false. A null TypeGuard
 * means 'nothing known'
 */
class TypeGuard {
  constructor(whenTrue, whenFalse) {
    this.whenTrue = whenTrue;
    this.whenFalse = whenFalse;
  }

  not() {
    return new TypeGuard(this.whenFalse, this.whenTrue);
  }
}

const TypeRelationship = Object.freeze({ IS_A: 'IS_A', SUPERTYPE: 'SUPERTYPE', UNRELATED: 'UNRELATED', UNKNOWN: 'UNKNOWN' });

class ElementDefinitionMatch {
  constructor(definition, fixedType) {
    this.definition = definition;
    this.sourceDefinition = null; // if there was a content reference
    this.fixedType = fixedType;
  }

  getDefinition() {
    return this.definition;
  }

  getSourceDefinition() {
    return this.sourceDefinition;
  }

  getFixedType() {
    return this.fixedType;
  }
}

class ExtensionDefinition {
  constructor(root, sd, ed) {
    this.root = root;
    this.sd = sd;
    this.ed = ed;
  }
}

const setsEqual = (a, b) => a.size === b.size && [...a].every(x => b.has(x));

// ---- the engine ---------------------------------------------------------------------------------

class FHIRPathEngine {
  /**
   * @param {Object} host - the StructureDefinition context (library/fhir/structure-definition-context.js),
   *   or the host object: { structures (required), constants, functions, resources, conformance,
   *   terminology, ucum, logger, clock } (see setServices)
   * @param {Object} [options]
   * @param {string} [options.version] - the FHIR version (default 5.0.0): the default settings are
   *   FHIRPathEngineSettings.forVersion(version)
   * @param {number} [options.maxExecutionMillis] - the default settings' maxExecutionMillis
   * @param {{formatMessage: function(string, ...*): string, formatMessagePlural: function(number, string, ...*): string}} [options.messages]
   *   - the messages (default: English, from translations/Messages.properties)
   */
  constructor(host, options = {}) {
    const worker = host && host.structures ? host.structures : host;
    this.worker = worker;
    this.services = {};
    this.version = options.version || '5.0.0';
    /** the default settings, that newFrame() copies (Java's getSettings()) */
    this.settings = FHIRPathEngineSettings.forVersion(this.version);
    if (options.maxExecutionMillis) {
      this.settings.maxExecutionMillis = options.maxExecutionMillis;
    }
    this.messages = options.messages || {
      formatMessage: (id, ...args) => englishMessage(id, args.map(a => String(a))),
      formatMessagePlural: (n, id, ...args) => englishMessage(id + (n === 1 ? '_one' : '_other'), [n, ...args].map(a => String(a)))
    };
    this.hostServices = null;
    if (host && host.structures) {
      this.setServices(host);
    }
    // what Java keeps as its FHIRPathAnalysis
    this.allTypes = new Map();
    this.primitiveTypes = new Set();
    for (const sd of worker.fetchSpecializations()) {
      if (sd.derivation === 'specialization' && sd.kind !== 'logical') {
        this.allTypes.set(sd.name, sd);
      }
      if (sd.derivation === 'specialization' && sd.kind === 'primitive-type') {
        this.primitiveTypes.add(sd.name);
      }
    }
    // in Java's HashSet / HashMap order, since it shows in messages and in the order of types
    this.primitiveTypes = new Set(javaHashSetOrder(this.primitiveTypes));
    this.allTypeNames = javaHashSetOrder(this.allTypes.keys());
  }

  /** @returns {FHIRPathEngineSettings} the default settings, that newFrame() copies: change them before making frames */
  getSettings() {
    return this.settings;
  }

  /** @returns {FHIRPathEvaluationFrame} a new frame, with a copy of the engine's settings, for one use of the engine */
  newFrame() {
    return new FHIRPathEvaluationFrame(this.settings);
  }

  getWorker() {
    return this.worker;
  }

  getHostServices() {
    return this.hostServices;
  }

  /**
   * The host's services (design: claude/js-validator-design.md 3.6.1), each optional. Each one that
   * is given the app context is given the frame of the use of the engine after it:
   *  - constants: { resolveType(engine, appContext, frame, name, mode) (sync), resolve(engine, appContext, frame, name, mode) (async) }
   *  - functions: { details(engine, name), check(engine, appContext, frame, name, focus, parameterTypes),
   *    paramIsType(name, index) (sync), execute(engine, appContext, frame, focus, name, parameters) (async) }
   *  - resources: { resolveReference(engine, appContext, frame, url, identifier, refContext) (async),
   *    findContainingResource(appContext, item) }
   *  - conformance: { conformsTo(engine, appContext, frame, item, url) (async) }
   *  - terminology: { resolveValueSet(engine, appContext, frame, url), resolveConceptMap(engine, appContext, frame, url),
   *    validateCode(engine, appContext, frame, coded, valueSet, options), expand(engine, appContext, frame, valueSet, options),
   *    translate(engine, appContext, frame, coded, conceptMap, options) (async); options are the frame's
   *    settings.terminologyServiceOptions, with guessSystem where Java adds it
   *  - ucum (the UCUM service), logger: { log(name, items) }, clock: () => ms
   * @param {Object} services
   */
  setServices(services) {
    this.services = { ...services };
    delete this.services.structures;
    this.hostServices = services.constants || services.functions ? services : null;
  }

  /**
   * Java's host services (IHostApplicationServices): an object with any of resolveConstantType,
   * resolveConstant, resolveFunction, checkFunction, executeFunction, paramIsType, resolveReference,
   * findContainingResource, conformsToProfile, resolveValueSet, log - taken as the services
   * setServices describes
   */
  setHostServices(hs) {
    const fn = (name) => (hs && typeof hs[name] === 'function' ? hs[name].bind(hs) : undefined);
    this.services = {
      ...this.services,
      constants: { resolveType: fn('resolveConstantType'), resolve: fn('resolveConstant') },
      functions: { details: fn('resolveFunction'), check: fn('checkFunction'), execute: fn('executeFunction'), paramIsType: fn('paramIsType') },
      resources: { resolveReference: fn('resolveReference'), findContainingResource: fn('findContainingResource') },
      conformance: { conformsTo: fn('conformsToProfile') },
      terminology: { ...(this.services.terminology || {}), resolveValueSet: fn('resolveValueSet') },
      logger: { log: fn('log') }
    };
    this.hostServices = hs;
  }

  /** a service's method, or undefined */
  service(name, method) {
    const s = this.services[name];
    return s && typeof s[method] === 'function' ? s[method].bind(s) : undefined;
  }

  /**
   * Parse an expression, knowing the host's functions (FHIRPathParseError when it isn't FHIRPath).
   * @param {FHIRPathEvaluationFrame} frame - for the settings allowUnknownFunctions and allowDoubleQuotes
   * @param {string} path
   * @returns {import('./expression-node').ExpressionNode}
   */
  parse(frame, path) {
    requireFrame(frame, 'parse');
    const details = this.service('functions', 'details');
    return parse(path, {
      resolveFunction: details ? (name) => details(this, name) : null,
      allowUnknownFunctions: frame.settings.allowUnknownFunctions,
      allowDoubleQuotes: frame.settings.allowDoubleQuotes
    });
  }

  // ---- the checks ------------------------------------------------------------------------------

  /**
   * Check that the paths in an expression are valid, and return the types it can have. Java's
   * check overloads, all with a frame after the app context, whose type warnings are cleared first:
   *  - check(appContext, frame, rootResourceType, resourceType, context, expr[, elementDependencies]):
   *    context is a type name, or a path in one (Patient.name), or null for none (the first name
   *    has to be a constant the host knows); expr is an ExpressionNode or text
   *  - check(appContext, frame, rootResourceType, resourceType, [types], expr[, elementDependencies]):
   *    on any of the types
   *  - check(appContext, frame, rootResourceType, sd, context, expr), check(appContext, frame, rootResourceType, sd, expr):
   *    on a StructureDefinition (an object), at the path context (or none)
   * @returns {TypeDetails}
   * @throws {PathEngineException}
   */
  check(appContext, frame, rootResourceType, a, b, c, d) {
    requireFrame(frame, 'check');
    frame.typeWarnings = [];
    if (a !== null && typeof a === 'object' && a.resourceType === 'StructureDefinition') {
      return c === undefined ? this.checkOnStructure(appContext, frame, rootResourceType, a, b) : this.checkOnStructurePath(appContext, frame, rootResourceType, a, b, c);
    }
    if (a === null && c === undefined && b != null && typeof b === 'object' && !Array.isArray(b)) {
      // check(appContext, frame, rootResourceType, null, expr): Java's check(.., StructureDefinition sd = null, expr)
      return this.checkOnStructure(appContext, frame, rootResourceType, null, b);
    }
    const expr = typeof c === 'string' ? this.parse(frame, c) : c;
    if (Array.isArray(b)) {
      return this.checkOnResourceTypes(appContext, frame, rootResourceType, a, b, expr, d || null);
    }
    return this.checkOnContext(appContext, frame, rootResourceType, a, b, expr, d || null);
  }

  // check(appContext, frame, rootResourceType, resourceType, context, expr, elementDependencies)
  checkOnContext(appContext, frame, rootResourceType, resourceType, context, expr, elementDependencies) {
    // if context is a path that refers to a type, do that conversion now
    let types;
    if (context == null) {
      types = null; // this is a special case; the first path reference will have to resolve to something in the context
    } else if (!context.includes('.')) {
      const sd = this.worker.fetchTypeDefinition(context);
      if (sd == null) {
        throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_CONTEXT', context);
      }
      types = new TypeDetails(CollectionStatus.SINGLETON, sd.url);
    } else {
      let ctxt = context.substring(0, context.indexOf('.'));
      if (isAbsoluteUrl(resourceType)) {
        ctxt = resourceType;
      }
      const sd = this.worker.findType(ctxt);
      if (sd == null) {
        throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_CONTEXT', context);
      }
      const edl = this.getElementDefinition(frame, sd, context, true, expr);
      if (edl.length === 0) {
        throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_CONTEXT_ELEMENT', context);
      }
      if (edl.length > 1) {
        throw new Error('Not handled here yet');
      }
      const ed = edl[0];
      if (ed.fixedType != null) {
        types = new TypeDetails(CollectionStatus.SINGLETON, ed.fixedType);
      } else if (edTypes(ed.getDefinition()).length === 0 || this.isAbstractTypeList(edTypes(ed.getDefinition()))) {
        types = new TypeDetails(CollectionStatus.SINGLETON, ctxt + '#' + context);
      } else {
        types = new TypeDetails(CollectionStatus.SINGLETON);
        for (const t of edTypes(ed.getDefinition())) {
          types.addType(t.code);
        }
      }
    }
    return this.executeType(new ExecutionTypeContext(appContext, frame, rootResourceType, resourceType, types, types), types, expr, elementDependencies, true, false, expr);
  }

  /**
   * Check an expression on a list of types (Java's checkOnTypes overloads):
   *  - checkOnTypes(appContext, frame, rootResourceType, resourceType, typeList, expr, warnings): typeList
   *    are type names, paths (Patient.name), {url}#{path} or urls
   *  - checkOnTypes(appContext, frame, rootResourceType, resourceType, types, expr, warnings[, canBeNone]):
   *    types is a TypeDetails
   * The frame's type warnings are cleared first; they are also added to the warnings array, if there is one.
   * @returns {TypeDetails}
   */
  checkOnTypes(appContext, frame, rootResourceType, resourceType, typeList, expr, warnings, canBeNone = false) {
    requireFrame(frame, 'checkOnTypes');
    frame.typeWarnings = [];
    let types;
    if (typeList instanceof TypeDetails) {
      types = typeList;
    } else {
      // if context is a path that refers to a type, do that conversion now
      types = new TypeDetails(CollectionStatus.SINGLETON);
      for (let t of typeList) {
        if (!t.includes('.')) {
          const sd = this.worker.fetchTypeDefinition(t);
          if (sd == null) {
            throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_CONTEXT', t);
          }
          types.addType(sd.url);
        } else {
          let checkTypeName = false;
          let ctxt = null;
          if (t.includes('#')) {
            ctxt = t.substring(0, t.indexOf('#'));
            t = t.substring(t.indexOf('#') + 1);
          } else if (isAbsoluteUrl(t)) {
            ctxt = t;
            t = ctxt.substring(ctxt.lastIndexOf('/') + 1);
            checkTypeName = true;
          } else {
            ctxt = t.substring(0, t.indexOf('.'));
          }
          const sd = this.worker.findType(ctxt);
          if (sd == null) {
            throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_CONTEXT', t);
          }
          const tn = checkTypeName ? snapshotElements(sd)[0]?.path : t;
          const edl = this.getElementDefinition(frame, sd, tn, true, expr);
          if (edl.length === 0) {
            throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_CONTEXT_ELEMENT', t);
          }
          if (edl.length > 1) {
            throw new Error('not handled here either');
          }
          const ed = edl[0];
          if (ed.fixedType != null) {
            types.addType(ed.fixedType);
          } else if (edTypes(ed.getDefinition()).length === 0 || this.isAbstractTypeList(edTypes(ed.getDefinition()))) {
            types.addType(sd.type + '#' + t);
          } else {
            for (const tt of edTypes(ed.getDefinition())) {
              types.addType(tt.code);
            }
          }
        }
      }
    }
    const res = this.executeType(new ExecutionTypeContext(appContext, frame, rootResourceType, resourceType, types, types), types, expr, null, true, canBeNone, expr);
    if (warnings) {
      warnings.push(...frame.typeWarnings);
    }
    return res;
  }

  // check(appContext, frame, rootResourceType, resourceType, List<String> resourceTypes, expr, elementDependencies)
  checkOnResourceTypes(appContext, frame, rootResourceType, resourceType, resourceTypes, expr, elementDependencies) {
    // if context is a path that refers to a type, do that conversion now
    let types = null;
    for (const rt of resourceTypes) {
      if (types == null) {
        types = new TypeDetails(CollectionStatus.SINGLETON, rt);
      } else {
        types.addType(rt);
      }
    }
    return this.executeType(new ExecutionTypeContext(appContext, frame, rootResourceType, resourceType, types, types), types, expr, elementDependencies, true, false, expr);
  }

  // check(appContext, frame, rootResourceType, StructureDefinition sd, String context, expr)
  checkOnStructurePath(appContext, frame, rootResourceType, sd, context, expr) {
    expr = typeof expr === 'string' ? this.parse(frame, expr) : expr;
    // if context is a path that refers to a type, do that conversion now
    let types;
    if (!context.includes('.')) {
      types = new TypeDetails(CollectionStatus.SINGLETON, sd.url);
    } else {
      const edl = this.getElementDefinition(frame, sd, context, true, expr);
      if (edl.length === 0) {
        throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_CONTEXT_ELEMENT', context);
      }
      if (edl.length > 1) {
        throw new Error('Unhandled case?');
      }
      const ed = edl[0];
      if (ed.fixedType != null) {
        types = new TypeDetails(CollectionStatus.SINGLETON, ed.fixedType);
      } else if (edTypes(ed.getDefinition()).length === 0 || this.isAbstractTypeList(edTypes(ed.getDefinition()))) {
        types = new TypeDetails(CollectionStatus.SINGLETON, sd.url + '#' + context);
      } else {
        types = new TypeDetails(CollectionStatus.SINGLETON);
        for (const t of edTypes(ed.getDefinition())) {
          types.addType(t.code);
        }
      }
    }
    return this.executeType(new ExecutionTypeContext(appContext, frame, rootResourceType, sd.url, types, types), types, expr, null, true, false, expr);
  }

  // check(appContext, frame, rootResourceType, StructureDefinition sd, expr)
  checkOnStructure(appContext, frame, rootResourceType, sd, expr) {
    expr = typeof expr === 'string' ? this.parse(frame, expr) : expr;
    // if context is a path that refers to a type, do that conversion now
    const types = null; // this is a special case; the first path reference will have to resolve to something in the context
    return this.executeType(new ExecutionTypeContext(appContext, frame, rootResourceType, sd == null ? null : sd.url, null, types), types, expr, null, true, false, expr);
  }

  makeExceptionPlural(frame, num, holder, constName, ...args) {
    let fmt = this.messages.formatMessagePlural(num, constName, ...args);
    if (frame != null && frame.location != null) {
      fmt = fmt + ' ' + this.messages.formatMessagePlural(num, 'FHIRPATH_LOCATION', frame.location);
    }
    if (holder != null) {
      return new PathEngineException(fmt, constName, holder.start, holder.toString());
    }
    return new PathEngineException(fmt, constName);
  }

  makeException(frame, holder, constName, ...args) {
    let fmt = this.messages.formatMessage(constName, ...args);
    if (frame != null && frame.location != null) {
      fmt = fmt + ' ' + this.messages.formatMessage('FHIRPATH_LOCATION', frame.location);
    }
    if (holder != null) {
      return new PathEngineException(fmt, constName, holder.start, holder.toString());
    }
    return new PathEngineException(fmt, constName);
  }

  warn(frame, id, ...args) {
    frame.typeWarnings.push(new IssueMessage(this.messages.formatMessage(id, ...args), id));
  }

  // ---- the type walk --------------------------------------------------------------------------

  executeTypeName(context, focus, exp, atEntry) { // eslint-disable-line no-unused-vars
    return new TypeDetails(CollectionStatus.SINGLETON, exp.name);
  }

  executeType(inContext, focus, exp, elementDependencies, atEntry, canBeNone, container) {
    let context = this.contextForParameter(inContext);
    let result = new TypeDetails(null);
    switch (exp.kind) {
      case Kind.Name:
        if (atEntry && exp.name === '$this') {
          result.update(context.getThisItem());
        } else if (atEntry && exp.name === '$total') {
          result.update(this.anything(CollectionStatus.UNORDERED));
        } else if (atEntry && exp.name === '$index') {
          result.addType(FP_Integer);
        } else if (atEntry && focus == null) {
          result.update(this.executeContextType(context, exp.name, exp, FHIRPathConstantEvaluationMode.NOVALUE));
        } else {
          for (const s of focus.getTypes()) {
            result.update(this.executeTypeOnType(s, exp, atEntry, focus, elementDependencies, inContext));
          }
          if (result.hasNoTypes()) {
            if (!canBeNone) {
              throw this.makeException(context.frame, exp, 'FHIRPATH_UNKNOWN_NAME', exp.name, focus.describe());
            }
          }
        }
        this.doSQLOnFHIRCheck(context, result, exp);
        break;
      case Kind.Function:
        result.update(this.evaluateFunctionType(context, focus, exp, elementDependencies, container));
        break;
      case Kind.Unary:
        result.addType(FP_Integer);
        result.addType(FP_Decimal);
        result.addType(FP_Quantity);
        break;
      case Kind.Constant:
        result.update(this.resolveConstantType(context, exp.constant, exp, FHIRPathConstantEvaluationMode.EXPLICIT));
        break;
      case Kind.Group:
        result.update(this.executeType(context, focus, exp.group, elementDependencies, atEntry, canBeNone, exp));
        break;
    }
    exp.types = result;
    if (exp.inner != null) {
      result = this.executeType(context, result, exp.inner, elementDependencies, false, false, exp);
    }
    if (exp.proximal && exp.operation != null) {
      let next = exp.opNext;
      let last = exp;
      // type guards: in a chain of and / or / implies, an operand only matters for some of the types $this
      // might have (e.g. $this is dateTime implies ...). see TypeGuard
      const guardSubject = this.isLogicalOperation(exp.operation) ? this.typeGuardSubject(inContext) : null;
      let guard = guardSubject == null ? null : this.typeGuardForOperand(exp, guardSubject, focus);
      while (next != null) {
        context = this.contextForParameter(inContext);
        let work;
        if (last.operation === Operation.Is || last.operation === Operation.As) {
          work = this.executeTypeName(context, focus, next, atEntry);
        } else {
          const narrowed = guardSubject == null ? null : this.narrowedTypesForOperand(last.operation, guard, guardSubject);
          if (narrowed == null) {
            work = this.executeType(context, focus, next, elementDependencies, atEntry, canBeNone, exp);
          } else if (narrowed.size === 0) {
            // the operand can't affect the outcome for any type $this might have, so it's not type checked
            work = new TypeDetails(CollectionStatus.SINGLETON, FP_Boolean);
          } else {
            const nThis = this.narrowTypes(context.thisItem, narrowed);
            work = this.executeType(this.changeThis(context, nThis), this.isSameTypes(focus, context.thisItem) ? nThis : focus, next, elementDependencies, atEntry, canBeNone, exp);
          }
        }
        result = this.operateTypes(context, result, last.operation, work, last);
        if (guardSubject != null) {
          guard = this.combineTypeGuards(last.operation, guard, this.typeGuardForOperand(next, guardSubject, focus), guardSubject);
        }
        last = next;
        next = next.opNext;
      }
      exp.opTypes = result;
    }
    return result;
  }

  isLogicalOperation(op) {
    return op === Operation.And || op === Operation.Or || op === Operation.Xor || op === Operation.Implies;
  }

  /**
   * the types of $this that type guards can narrow, or null if there's nothing to narrow.
   * Only a singleton - for a collection, 'is' is false because of the cardinality, not the type
   */
  typeGuardSubject(context) {
    const thisItem = context.thisItem;
    if (thisItem == null || thisItem.hasNoTypes() || thisItem.getCollectionStatus() !== CollectionStatus.SINGLETON) {
      return null;
    }
    return thisItem.getTypes();
  }

  isSameTypes(focus, thisItem) {
    return focus != null && thisItem != null && (focus === thisItem || setsEqual(focus.getTypes(), thisItem.getTypes()));
  }

  /** the types to check the operand after 'op' against, or null if no narrowing applies */
  narrowedTypesForOperand(op, guard, subject) { // eslint-disable-line no-unused-vars
    if (guard == null) {
      return null;
    }
    switch (op) {
      case Operation.And:
      case Operation.Implies:
        return guard.whenTrue;
      case Operation.Or:
        return guard.whenFalse;
      default:
        return null;
    }
  }

  combineTypeGuards(op, left, right, subject) {
    if (left == null && right == null) {
      return null;
    }
    const lt = left == null ? subject : left.whenTrue;
    const lf = left == null ? subject : left.whenFalse;
    const rt = right == null ? subject : right.whenTrue;
    const rf = right == null ? subject : right.whenFalse;
    switch (op) {
      case Operation.And:
        return new TypeGuard(this.intersectTypes(lt, rt), this.unionTypes(lf, rf));
      case Operation.Or:
        return new TypeGuard(this.unionTypes(lt, rt), this.intersectTypes(lf, rf));
      case Operation.Implies:
        return new TypeGuard(this.unionTypes(lf, rt), this.intersectTypes(lt, rf));
      default:
        return null;
    }
  }

  // (Java's HashSets: kept in the order Java would iterate them)
  intersectTypes(left, right) {
    return new Set(javaHashSetOrder([...left].filter(t => right.has(t))));
  }

  unionTypes(left, right) {
    return new Set(javaHashSetOrder([...left, ...right]));
  }

  /** what the expression node (including its inner chain and operator chain, if it's proximal) tells us about the type of $this */
  typeGuardForNode(node, subject, focus) {
    if (node.proximal && node.operation != null && node.opNext != null) {
      if (node.operation === Operation.Is) {
        // $this is X - Is binds tighter than anything logical, so the whole chain is just this
        if (this.isThis(node) && node.opNext.operation == null) {
          return this.typeGuardForIs(node.opNext, subject);
        }
        return null;
      }
      if (!this.isLogicalOperation(node.operation)) {
        return null;
      }
      let guard = this.typeGuardForOperand(node, subject, focus);
      let last = node;
      let next = node.opNext;
      while (next != null) {
        if (!this.isLogicalOperation(last.operation)) {
          return null;
        }
        guard = this.combineTypeGuards(last.operation, guard, this.typeGuardForOperand(next, subject, focus), subject);
        last = next;
        next = next.opNext;
      }
      return guard;
    }
    return this.typeGuardForOperand(node, subject, focus);
  }

  /** what the node tells us about the type of $this, ignoring any operation that follows it */
  typeGuardForOperand(node, subject, focus) {
    let guard;
    let isSubject; // true if the value of the node so far is $this itself
    let inner = node.inner;
    if (node.kind === Kind.Group) {
      guard = this.typeGuardForNode(node.group, subject, focus);
      isSubject = false;
      if (guard == null) {
        return null;
      }
    } else if (node.kind === Kind.Name && node.name === '$this') {
      guard = null;
      isSubject = true;
    } else if (node.kind === Kind.Function && node.function === Function.Is && this.isSameTypes(focus, new TypeDetails(CollectionStatus.SINGLETON, subject))) {
      // is(X) with an implied focus that is $this
      guard = this.typeGuardForIs(node.parameters[0], subject);
      isSubject = false;
      if (guard == null) {
        return null;
      }
    } else {
      return null;
    }
    while (inner != null) {
      if (isSubject && inner.kind === Kind.Function && inner.function === Function.Is) {
        guard = this.typeGuardForIs(inner.parameters[0], subject);
        isSubject = false;
        if (guard == null) {
          return null;
        }
      } else if (!isSubject && inner.kind === Kind.Function && inner.function === Function.Not) {
        guard = guard.not();
      } else {
        return null;
      }
      inner = inner.inner;
    }
    return isSubject ? null : guard;
  }

  isThis(node) {
    return node.kind === Kind.Name && node.name === '$this' && node.inner == null;
  }

  typeGuardForIs(typeNode, subject) {
    let tn;
    if (typeNode.kind !== Kind.Name) {
      return null;
    } else if (typeNode.inner == null) {
      tn = typeNode.name;
    } else if (typeNode.name === 'FHIR' && typeNode.inner.inner == null) {
      tn = typeNode.inner.name;
    } else {
      return null; // System types etc - not worth it for now
    }
    const whenTrue = [];
    const whenFalse = [];
    for (const t of subject) {
      switch (this.typeRelationship(t, tn)) {
        case TypeRelationship.IS_A:
          whenTrue.push(t);
          break;
        case TypeRelationship.SUPERTYPE:
          whenTrue.push(ProfiledType.ns(tn));
          whenFalse.push(t);
          break;
        case TypeRelationship.UNRELATED:
          whenFalse.push(t);
          break;
        default:
          return null;
      }
    }
    return new TypeGuard(new Set(javaHashSetOrder(whenTrue)), new Set(javaHashSetOrder(whenFalse)));
  }

  /**
   * @param {string} type - a type uri from TypeDetails
   * @param {string} tn - the name of a FHIR type
   * @returns IS_A if type is tn or a specialization of it, SUPERTYPE if tn is a specialization of type
   */
  typeRelationship(type, tn) {
    if (!type.startsWith(FHIR_NS) || type.includes('#')) {
      return TypeRelationship.UNKNOWN;
    }
    const n = type.substring(FHIR_NS.length);
    if (n === tn) {
      return TypeRelationship.IS_A;
    }
    let sd = this.worker.fetchTypeDefinition(n);
    let sdt = this.worker.fetchTypeDefinition(tn);
    if (sd == null || sdt == null) {
      return TypeRelationship.UNKNOWN;
    }
    while (sd != null) {
      if (tn === sd.type) {
        return TypeRelationship.IS_A;
      }
      sd = this.worker.findProfile(sd.baseDefinition);
    }
    while (sdt != null) {
      if (n === sdt.type) {
        return TypeRelationship.SUPERTYPE;
      }
      sdt = this.worker.findProfile(sdt.baseDefinition);
    }
    return TypeRelationship.UNRELATED;
  }

  /** the subset of types (keeping profiles and bindings) that are in the narrowed set, plus any types in the narrowed set that aren't (more specialised types) */
  narrowTypes(types, narrowed) {
    const res = new TypeDetails(types.getCollectionStatus());
    for (const pt of types.getProfiledTypes()) {
      if (narrowed.has(pt.getUri())) {
        res.addType(pt);
      }
    }
    for (const t of narrowed) {
      if (!res.getTypes().has(t)) {
        res.addType(t);
      }
    }
    res.addTargets(types.getTargets());
    return res;
  }

  doSQLOnFHIRCheck(context, focus, expr) {
    if (context.frame.settings.emitSQLonFHIRWarning) {
      // special Logic for SQL-on-FHIR:
      if (focus.isChoice()) {
        if (expr.inner == null || expr.inner.function !== Function.OfType) {
          this.warn(context.frame, 'FHIRPATH_CHOICE_NO_TYPE_SPECIFIER', expr.toString());
        }
      } else if (expr.inner != null && expr.inner.function === Function.OfType) {
        this.warn(context.frame, 'FHIRPATH_CHOICE_SPURIOUS_TYPE_SPECIFIER', expr.toString());
      }
    }
  }

  /**
   * Resolves a type name in is, as or ofType (the operator or the function). A qualified name (System.X, FHIR.x,
   * CDA.x) names its model. An unqualified name is a type of the context's model (FHIR) if there is one, and
   * otherwise a System type: Quantity is FHIR.Quantity, String is System.String. Type names are case sensitive,
   * unless fhirPathTypesCaseInsensitive is set: then a FHIR type name matches whatever its case, so String is
   * FHIR.string (and doesn't fall through to System), and so is FHIR.sTRING
   *
   * @returns {string|null} the qualified name (System.X, FHIR.x, CDA.x), or null if there's no such type
   */
  resolveTypeName(frame, tn) {
    if (tn == null) {
      return null;
    }
    const i = tn.indexOf('.');
    if (i < 0) {
      const f = this.fhirTypeName(frame, tn);
      if (f != null) {
        return 'FHIR.' + f;
      }
      return SYSTEM_TYPE_NAMES.includes(tn) ? 'System.' + tn : null;
    }
    const ns = tn.substring(0, i);
    const n = tn.substring(i + 1);
    if (ns === 'System') {
      return SYSTEM_TYPE_NAMES.includes(n) ? tn : null;
    } else if (ns === 'FHIR') {
      const f = this.fhirTypeName(frame, n);
      return f == null ? null : 'FHIR.' + f;
    } else if (ns === 'CDA') {
      return this.isKnownType(tn) ? tn : null;
    }
    return null;
  }

  /** The FHIR type with the name n (whatever its case, if fhirPathTypesCaseInsensitive is set), or null */
  fhirTypeName(frame, n) {
    if (!n || n.includes('.')) {
      return null;
    }
    try {
      const sd = this.worker.fetchTypeDefinition(n);
      if (sd != null && sd.type === n) {
        return n;
      }
    } catch (e) {
      // not a type
    }
    if (!frame.settings.fhirPathTypesCaseInsensitive) {
      return null;
    }
    if (this.fhirTypeNamesByLowerCase == null) {
      this.fhirTypeNamesByLowerCase = new Map();
      for (const sd of this.allTypes.values()) {
        const t = sd.type ?? sd.name;
        if (t && !this.fhirTypeNamesByLowerCase.has(t.toLowerCase())) {
          this.fhirTypeNamesByLowerCase.set(t.toLowerCase(), t);
        }
      }
    }
    return this.fhirTypeNamesByLowerCase.get(n.toLowerCase()) ?? null;
  }

  isKnownType(tn) {
    const SYSTEM = ['String', 'Boolean', 'Integer', 'Decimal', 'Quantity', 'DateTime', 'Time', 'SimpleTypeInfo', 'ClassInfo'];
    const fetches = (n) => {
      try {
        return this.worker.fetchTypeDefinition(n) != null;
      } catch (e) {
        return false;
      }
    };
    if (!tn.includes('.')) {
      return SYSTEM.includes(tn) || fetches(tn);
    }
    const t = tn.split('.');
    if (t.length !== 2) {
      return false;
    }
    if (t[0] === 'System') {
      return SYSTEM.includes(t[1]);
    } else if (t[0] === 'FHIR') {
      return fetches(t[1]);
    } else if (t[0] === 'CDA') {
      return fetches(pathURL(NS_CDA_ROOT, 'StructureDefinition', t[1]));
    }
    return false;
  }

  checkCardinalityForComparabilitySame(context, left, operation, right, expr) {
    if (left.isList() && !right.isList()) {
      this.warn(context.frame, 'FHIRPATH_COLLECTION_STATUS_OPERATION_LEFT', expr.toString());
    } else if (!left.isList() && right.isList()) {
      this.warn(context.frame, 'FHIRPATH_COLLECTION_STATUS_OPERATION_RIGHT', expr.toString());
    }
  }

  checkCardinalityForSingle(context, left, operation, right, expr) {
    if (left.isList()) {
      this.warn(context.frame, 'FHIRPATH_COLLECTION_STATUS_OPERATION_LEFT', expr.toString());
    }
    if (right.isList()) {
      this.warn(context.frame, 'FHIRPATH_COLLECTION_STATUS_OPERATION_RIGHT', expr.toString());
    }
  }

  /**
   * The type of the result of an arithmetic operator (+ - * / div mod &), from the possible types of its operands:
   * the pairings that can go together, as the operators allow when the expression is run. If none can (and the types
   * of both sides are known), the expression is an error: 1 + 'a', 'a' - 'b', true * 2. An operand of an abstract type,
   * a logical model, or a type that can't be found could be anything, so it's never an error (as Java's arithmeticTypes)
   */
  arithmeticTypes(left, operation, right, expr) {
    const result = new TypeDetails(CollectionStatus.SINGLETON);
    if (expr.kind === Kind.Unary) {
      // a sign (-x is 0 - x): the type of its operand. Not checked: sort() takes a sign on anything (descending)
      for (const t of right.getTypes()) {
        result.addType(t);
      }
      return result;
    }
    if (left.hasNoTypes() || right.hasNoTypes()) {
      if (operation === Operation.Concatenate) {
        result.addType(FP_String);
      }
      return result;
    }
    let unknown = false;
    let dates = true;
    for (const lt of left.getTypes()) {
      const lc = this.arithmeticCategory(lt);
      dates = dates && (lc === 'date' || lc === 'dateTime');
      for (const rt of right.getTypes()) {
        const rc = this.arithmeticCategory(rt);
        if (lc === 'unknown' || rc === 'unknown') {
          unknown = true;
        } else {
          const t = arithmeticResultType(operation, lc, rc, lt);
          if (t != null) {
            result.addType(t);
          }
        }
      }
    }
    if (result.hasNoTypes() && !unknown) {
      if (dates && operation === Operation.Plus) {
        throw new PathEngineException(this.messages.formatMessage('FHIRPATH_ARITHMETIC_PLUS', right.getType(), left.getType()), 'FHIRPATH_ARITHMETIC_PLUS', expr.opStart, expr.toString());
      } else if (dates && operation === Operation.Minus) {
        throw new PathEngineException(this.messages.formatMessage('FHIRPATH_ARITHMETIC_MINUS', right.getType(), left.getType()), 'FHIRPATH_ARITHMETIC_MINUS', expr.opStart, expr.toString());
      } else {
        throw new PathEngineException(this.messages.formatMessage('FHIRPATH_OP_INCOMPATIBLE', operationToCode(operation), left.describe(), right.describe()), 'FHIRPATH_OP_INCOMPATIBLE', expr.opStart, expr.toString());
      }
    }
    if (operation === Operation.Concatenate) {
      return new TypeDetails(CollectionStatus.SINGLETON, FP_String);
    }
    return result;
  }

  /** what an operand type is, for arithmetic (as Java's arithmeticCategory) */
  arithmeticCategory(type) {
    if (type.startsWith(FP_NS)) {
      const sn = type.substring(FP_NS.length);
      return SYSTEM_ARITHMETIC_CATEGORIES[sn.startsWith('System.') ? sn.substring(7) : sn] || 'other';
    }
    if (type.includes('#')) {
      return 'other'; // an element defined in a type or a resource
    }
    let sd = null;
    try {
      sd = isAbsoluteUrl(type) ? this.worker.fetchStructureDefinition(type) : this.worker.fetchTypeDefinition(type);
    } catch (e) {
      sd = null;
    }
    if (sd == null || sd.kind === 'logical' || sd.abstract === true || !sd.type) {
      return 'unknown';
    }
    return FHIR_ARITHMETIC_CATEGORIES[sd.type] || 'other';
  }

  operateTypes(context, left, operation, right, expr) {
    const boolean = () => new TypeDetails(CollectionStatus.SINGLETON, FP_Boolean);
    switch (operation) {
      case Operation.Equals:
      case Operation.Equivalent:
      case Operation.NotEquals:
      case Operation.NotEquivalent:
        this.checkCardinalityForComparabilitySame(context, left, operation, right, expr);
        return boolean();
      case Operation.LessThan:
      case Operation.Greater:
      case Operation.LessOrEqual:
      case Operation.GreaterOrEqual:
      case Operation.Is:
        this.checkCardinalityForSingle(context, left, operation, right, expr);
        return boolean();
      case Operation.As: {
        this.checkCardinalityForSingle(context, left, operation, right, expr);
        const td = new TypeDetails(CollectionStatus.SINGLETON, right.getTypes());
        if (td.typesHaveTargets()) {
          td.addTargets(left.getTargets());
        }
        return td;
      }
      case Operation.Union:
        return left.union(right);
      case Operation.Or:
      case Operation.And:
      case Operation.Xor:
      case Operation.Implies:
        return boolean();
      case Operation.Times:
      case Operation.DivideBy:
      case Operation.Concatenate:
      case Operation.Plus:
      case Operation.Minus:
      case Operation.Div:
      case Operation.Mod:
        this.checkCardinalityForSingle(context, left, operation, right, expr);
        return this.arithmeticTypes(left, operation, right, expr);
      case Operation.In:
      case Operation.MemberOf:
      case Operation.Contains:
        return boolean();
      default:
        return null;
    }
  }

  resolveConstantType(context, constant, expr, mode) {
    if (constant != null && typeof constant === 'object') {
      switch (constant.type) {
        case 'boolean':
          return new TypeDetails(CollectionStatus.SINGLETON, FP_Boolean);
        case 'integer':
          return new TypeDetails(CollectionStatus.SINGLETON, FP_Integer);
        case 'decimal':
          return new TypeDetails(CollectionStatus.SINGLETON, FP_Decimal);
        case 'constant':
          return this.resolveConstantTypeName(context, constant.value, expr, mode);
        case 'Quantity':
          return new TypeDetails(CollectionStatus.SINGLETON, FP_Quantity);
        default:
          return new TypeDetails(CollectionStatus.SINGLETON, FP_String);
      }
    } else if (constant == null) {
      return new TypeDetails(CollectionStatus.SINGLETON);
    }
    return this.resolveConstantTypeName(context, String(constant), expr, mode);
  }

  // Java: resolveConstantType(ExecutionTypeContext context, String s, ...)
  resolveConstantTypeName(context, s, expr, mode) {
    if (s.startsWith('@')) {
      return new TypeDetails(CollectionStatus.SINGLETON, s.startsWith('@T') ? FP_Time : FP_DateTime);
    } else if (s === '%sct' || s === '%loinc' || s === '%ucum') {
      return new TypeDetails(CollectionStatus.SINGLETON, FP_String);
    } else if (s === '%resource') {
      if (context.resource == null) {
        throw this.makeException(context.frame, expr, 'FHIRPATH_CANNOT_USE', '%resource', 'no focus resource');
      }
      return new TypeDetails(CollectionStatus.SINGLETON, context.resource);
    } else if (s === '%rootResource') {
      if (context.rootResource == null) {
        throw this.makeException(context.frame, expr, 'FHIRPATH_CANNOT_USE', '%rootResource', 'no focus rootResource');
      }
      return new TypeDetails(CollectionStatus.SINGLETON, context.rootResource);
    } else if (s === '%context') {
      return context.context;
    } else if (s === '%map-codes' || s === '%us-zip') {
      return new TypeDetails(CollectionStatus.SINGLETON, FP_String);
    } else if (s.startsWith('%`vs-') || s.startsWith('%`cs-') || s.startsWith('%`ext-')) {
      return new TypeDetails(CollectionStatus.SINGLETON, FP_String);
    } else if (this.hostServices == null) {
      const varName = s.substring(1);
      if (context.hasDefinedVariable(varName)) {
        return context.getDefinedVariable(varName);
      }
      throw this.makeException(context.frame, expr, 'FHIRPATH_UNKNOWN_CONSTANT', s);
    } else {
      const varName = s.substring(1);
      if (context.hasDefinedVariable(varName)) {
        return context.getDefinedVariable(varName);
      }
      const v = this.hostResolveConstantType(context.appInfo, context.frame, mode === FHIRPathConstantEvaluationMode.EXPLICIT ? s.substring(1) : s, mode);
      if (v == null) {
        throw this.makeException(context.frame, expr, 'FHIRPATH_UNKNOWN_CONSTANT', s);
      }
      return v;
    }
  }

  hostResolveConstantType(appInfo, frame, name, mode) {
    const resolveType = this.service('constants', 'resolveType');
    return resolveType ? resolveType(this, appInfo, frame, name, mode) : null;
  }

  executeContextType(context, name, expr, mode) {
    if (this.hostServices == null) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_HO_HOST_SERVICES', 'Context Reference');
    }
    return this.hostResolveConstantType(context.appInfo, context.frame, name, mode);
  }

  // Java: executeType(String type, ExpressionNode exp, boolean atEntry, TypeDetails focus, ...)
  executeTypeOnType(type, exp, atEntry, focus, elementDependencies, inContext) {
    if (atEntry && inContext.appInfo != null && this.hostServices != null && inContext.frame.settings.checkWithHostServicesBeforeHand) {
      // we'll see if the name matches a constant known by the context.
      const td = this.hostResolveConstantType(inContext.appInfo, inContext.frame, exp.name, FHIRPathConstantEvaluationMode.IMPLICIT_BEFORE);
      if (td != null && !td.hasNoTypes()) {
        return td;
      }
    }
    const c = exp.name.charAt(0);
    if (atEntry && c === c.toUpperCase() && c !== c.toLowerCase() && (this.hashTail(type) === exp.name || this.isAncestor(type, exp.name))) { // special case for start up
      return new TypeDetails(CollectionStatus.SINGLETON, type);
    }
    const result = new TypeDetails(focus.getCollectionStatus());
    this.getChildTypesByName(inContext.frame, type, exp.name, result, exp, focus, elementDependencies);
    if (atEntry && inContext.appInfo != null && this.hostServices != null && result.hasNoTypes()) {
      // well, we didn't get a match on the name - we'll see if the name matches a constant known by the context.
      // (if the name does match, and the user wants to get the constant value, they'll have to try harder...
      const td = this.hostResolveConstantType(inContext.appInfo, inContext.frame, exp.name, FHIRPathConstantEvaluationMode.IMPLICIT_AFTER);
      if (td != null && !td.hasNoTypes()) {
        return td;
      }
    }
    return result;
  }

  isAncestor(wanted, stated) {
    try {
      let sd = this.worker.fetchTypeDefinition(wanted);
      while (sd != null) {
        if (stated === typeName(sd)) {
          return true;
        }
        sd = this.worker.findProfile(sd.baseDefinition);
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  hashTail(type) {
    return type.includes('#') ? '' : type.substring(type.lastIndexOf('/') + 1);
  }

  evaluateParameters(context, focus, exp, elementDependencies, paramTypes, canBeNone) {
    for (const exprParam of exp.parameters) {
      if (this.hasExpressionParameter(exp)) {
        const newContext = this.changeThis(context, focus);
        paramTypes.push(this.executeType(newContext, newContext.thisItem, exprParam, elementDependencies, true, canBeNone, exp));
      } else {
        paramTypes.push(this.executeType(context, context.thisItem, exprParam, elementDependencies, true, canBeNone, exp));
      }
    }
  }

  /**
   * as for evaluateParameters, but the true and otherwise branches are checked against the types $this can
   * have when the criterion is true and false respectively (see TypeGuard)
   */
  evaluateIifParameters(context, focus, exp, elementDependencies, paramTypes) {
    const newContext = this.changeThis(context, focus);
    const criterion = exp.parameters[0];
    paramTypes.push(this.executeType(newContext, newContext.thisItem, criterion, elementDependencies, true, false, exp));
    const subject = this.typeGuardSubject(newContext);
    const guard = subject == null ? null : this.typeGuardForNode(criterion, subject, newContext.thisItem);
    for (let i = 1; i < exp.parameters.length; i++) {
      const narrowed = guard == null ? null : i === 1 ? guard.whenTrue : guard.whenFalse;
      if (narrowed == null) {
        paramTypes.push(this.executeType(newContext, newContext.thisItem, exp.parameters[i], elementDependencies, true, false, exp));
      } else if (narrowed.size === 0) {
        // this branch can't be taken, so it's not type checked, and contributes no types
        paramTypes.push(new TypeDetails(CollectionStatus.SINGLETON));
      } else {
        const nContext = this.changeThis(newContext, this.narrowTypes(newContext.thisItem, narrowed));
        paramTypes.push(this.executeType(nContext, nContext.thisItem, exp.parameters[i], elementDependencies, true, false, exp));
      }
    }
  }

  evaluateFunctionType(context, focus, exp, elementDependencies, container) {
    const S = (...t) => new TypeDetails(CollectionStatus.SINGLETON, ...t);
    const fn = exp.function;
    const code = toCode(fn);
    const paramTypes = [];
    if (fn === Function.Is || fn === Function.As || fn === Function.OfType ||
      (fn === Function.Custom && this.service('functions', 'paramIsType') && this.service('functions', 'paramIsType')(exp.name, 0))) {
      paramTypes.push(S(FP_String));
    } else if (fn === Function.Repeat && exp.parameters.length === 1) {
      const base = TypeDetails.empty();
      let lFocus = focus;
      let changed = false;
      do {
        paramTypes.length = 0; // the types of this round: evaluateParameters() adds to the list
        this.evaluateParameters(context, lFocus, exp, elementDependencies, paramTypes, true);
        changed = false;
        if (!base.contains(paramTypes[0])) {
          base.addTypesFrom(paramTypes[0]);
          lFocus = base;
          // go around again only if that made a difference. An expression with no types (e.g. on {}) has no collection status,
          // so base never contains() it, and the loop would not end
          changed = base.contains(paramTypes[0]);
        }
      } while (changed);
      paramTypes.length = 0;
      paramTypes.push(base);
    } else if (fn === Function.Iif) {
      this.evaluateIifParameters(context, focus, exp, elementDependencies, paramTypes);
    } else if ([Function.Where, Function.Select, Function.Exists, Function.All, Function.AllTrue, Function.AnyTrue, Function.AllFalse, Function.AnyFalse].includes(fn)) {
      this.evaluateParameters(context, focus.toSingleton(), exp, elementDependencies, paramTypes, false);
    } else {
      this.evaluateParameters(context, focus, exp, elementDependencies, paramTypes, false);
    }
    if ([Function.First, Function.Last, Function.Tail, Function.Skip, Function.Take].includes(fn)) {
      if (focus.getCollectionStatus() === CollectionStatus.SINGLETON) {
        this.warn(context.frame, 'FHIRPATH_NOT_A_COLLECTION', container.toString());
      }
    }
    switch (fn) {
      case Function.Empty:
      case Function.Not:
        return S(FP_Boolean);
      case Function.Exists:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_Boolean));
        return S(FP_Boolean);
      case Function.SubsetOf:
        this.checkParamTypes(context, exp, code, paramTypes, this.comparableTypes(focus.toUnordered()));
        return S(FP_Boolean);
      case Function.SupersetOf:
        this.checkParamTypes(context, exp, code, paramTypes, this.comparableTypes(focus));
        return S(FP_Boolean);
      case Function.IsDistinct:
        return S(FP_Boolean);
      case Function.Distinct:
        return focus;
      case Function.Count:
        return S(FP_Integer);
      case Function.Where:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_Boolean));
        // special case: where the focus is Reference, and the parameter to where is resolve() "is", we will suck up the target types
        if (focus.hasType('Reference')) {
          let canRestrictTargets = exp.parameters.length > 0;
          const targets = [];
          if (canRestrictTargets) {
            const p = exp.parameters[0];
            if (p.kind === Kind.Function && p.name === 'resolve' && p.operation === Operation.Is) {
              targets.push(p.opNext.name);
            } else {
              canRestrictTargets = false;
            }
          }
          if (canRestrictTargets) {
            const td = focus.copy();
            td.targets = new Set(targets);
            return td;
          }
          return focus;
        }
        return focus;
      case Function.Select:
        return paramTypes[0];
      case Function.All:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_Boolean));
        return S(FP_Boolean);
      case Function.Repeat:
        return paramTypes[0];
      case Function.Aggregate:
        return this.anything(focus.getCollectionStatus());
      case Function.Item:
        this.checkOrdered(context, focus, 'item', exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_Integer));
        return focus.toSingleton();
      case Function.As:
      case Function.OfType: {
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        const tn = this.checkType(context, focus, exp);
        const td = S(tn);
        if (td.typesHaveTargets()) {
          td.addTargets(focus.getTargets());
        }
        return td;
      }
      case Function.Type: {
        let s = false;
        let c = false;
        for (const pt of focus.getProfiledTypes()) {
          s = s || pt.isSystemType();
          c = c || !pt.isSystemType();
        }
        if (s && c) {
          return S(FP_SimpleTypeInfo, FP_ClassInfo);
        }
        return S(s ? FP_SimpleTypeInfo : FP_ClassInfo);
      }
      case Function.Is:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_Boolean);
      case Function.Single:
        return focus.toSingleton();
      case Function.First:
        this.checkOrdered(context, focus, 'first', exp);
        return focus.toSingleton();
      case Function.Last:
        this.checkOrdered(context, focus, 'last', exp);
        return focus.toSingleton();
      case Function.Tail:
        this.checkOrdered(context, focus, 'tail', exp);
        return focus;
      case Function.Skip:
        this.checkOrdered(context, focus, 'skip', exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_Integer));
        return focus;
      case Function.Take:
        this.checkOrdered(context, focus, 'take', exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_Integer));
        return focus;
      case Function.Union:
      case Function.Combine:
        return focus.union(paramTypes[0]);
      case Function.Intersect:
        return focus.intersect(paramTypes[0]);
      case Function.Exclude:
        return focus;
      case Function.Iif: {
        const types = new TypeDetails(null);
        this.checkSingleton(context, focus, 'iif', exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_Boolean));
        types.update(paramTypes[1]);
        if (paramTypes.length > 2) {
          types.update(paramTypes[2]);
        }
        return types;
      }
      case Function.Lower:
        this.checkContextString(context, focus, 'lower', exp, true);
        this.checkSingleton(context, focus, 'lower', exp);
        return S(FP_String);
      case Function.Upper:
        this.checkContextString(context, focus, 'upper', exp, true);
        this.checkSingleton(context, focus, 'upper', exp);
        return S(FP_String);
      case Function.ToChars:
        this.checkContextString(context, focus, 'toChars', exp, true);
        this.checkSingleton(context, focus, 'toChars', exp);
        return new TypeDetails(CollectionStatus.ORDERED, FP_String);
      case Function.IndexOf:
        this.checkContextString(context, focus, 'indexOf', exp, true);
        this.checkSingleton(context, focus, 'indexOf', exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_Integer);
      case Function.Substring:
        this.checkContextString(context, focus, 'subString', exp, true);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_Integer), S(FP_Integer));
        return S(FP_String);
      case Function.StartsWith:
        this.checkContextString(context, focus, 'startsWith', exp, true);
        this.checkSingleton(context, focus, 'startsWith', exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_Boolean);
      case Function.EndsWith:
        this.checkContextString(context, focus, 'endsWith', exp, true);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_Boolean);
      case Function.Matches:
      case Function.MatchesFull:
        this.checkContextString(context, focus, 'matches', exp, true);
        this.checkSingleton(context, focus, 'matches', exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_Boolean);
      case Function.ReplaceMatches:
        this.checkContextString(context, focus, 'replaceMatches', exp, true);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String), S(FP_String));
        return S(FP_String);
      case Function.Contains:
        this.checkContextString(context, focus, 'contains', exp, true);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_Boolean);
      case Function.Replace:
        this.checkContextString(context, focus, 'replace', exp, true);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String), S(FP_String));
        return S(FP_String);
      case Function.Length:
        this.checkContextPrimitive(context, focus, 'length', false, exp);
        this.checkSingleton(context, focus, 'length', exp);
        return S(FP_Integer);
      case Function.Children:
        return this.childTypes(context, focus, '*', exp);
      case Function.Descendants:
        return this.childTypes(context, focus, '**', exp);
      case Function.MemberOf:
        this.checkContextCoded(context, focus, 'memberOf', exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_Boolean);
      case Function.Trace:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return focus;
      case Function.DefineVariable: {
        this.checkParamTypes(context, exp, code, paramTypes, new TypeDetails(CollectionStatus.UNORDERED, FP_String));
        // set the type of the variable
        // Actually evaluate the value of the first parameter (to get the name of the variable if possible)
        // and if have that, set it into the context
        const p = exp.parameters[0];
        if (p.kind === Kind.Constant && p.constant != null) {
          const varName = primitiveValue(p.constant);
          if (varName != null) {
            context.setDefinedVariable(varName, paramTypes.length > 1 ? paramTypes[1] : focus);
          }
        }
        // else: this variable is not a constant, so we can't analyze what name it could have
        return focus;
      }
      case Function.Check:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return focus;
      case Function.Today:
      case Function.Now:
        return S(FP_DateTime);
      case Function.Resolve:
        this.checkContextReference(context, focus, 'resolve', exp);
        return new TypeDetails(focus.getCollectionStatus(), 'Resource');
      case Function.Extension: {
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        const p = exp.parameters[0];
        if (p.kind === Kind.Constant && p.constant != null) {
          // (a %constant as it was written, as Java has it - for the warning when it isn't known)
          const url = primitiveValue(p.constant);
          if (!isAbsoluteUrl(url) && focus.hasType('Extension')) {
            const res = new TypeDetails(CollectionStatus.ORDERED);
            const profiles = focus.getProfiles('Extension');
            if (profiles != null) {
              for (const pt of profiles) {
                const extn = pt.includes('#') ? pt.substring(0, pt.indexOf('#')) : pt;
                const subExtn = pt.includes('#') ? pt.substring(0, pt.indexOf('#')) : null;
                const sd = this.worker.findProfileStr(extn); // source doesn't matter looking up extensions
                if (sd != null) {
                  const id = subExtn == null ? 'Extension.extension:' + url : subExtn + '.extension:' + url;
                  const ed = snapshotElements(sd).find(e => e.id === id);
                  if (ed != null) {
                    res.addType('Extension', sd.url + '#' + id);
                  }
                }
              }
            }
            if (res.isEmpty()) {
              this.warn(context.frame, 'FHIRPATH_UNKNOWN_EXTENSION', url);
            } else {
              return res;
            }
          } else {
            const ed = this.findExtensionDefinition(focus, url);
            if (ed != null) {
              return new TypeDetails(CollectionStatus.ORDERED, new ProfiledType(ed.sd.url));
            }
            this.warn(context.frame, 'FHIRPATH_UNKNOWN_EXTENSION', url);
          }
          return new TypeDetails(CollectionStatus.ORDERED, 'Extension');
        }
        // the url isn't a constant, so which extensions isn't known, but they are extensions
        return new TypeDetails(CollectionStatus.ORDERED, 'Extension');
      }
      case Function.AnyTrue:
      case Function.AllTrue:
      case Function.AnyFalse:
      case Function.AllFalse:
      case Function.HasValue:
      case Function.HtmlChecks1:
      case Function.HtmlChecks2:
      case Function.Comparable:
        return S(FP_Boolean);
      case Function.Encode:
      case Function.Decode:
      case Function.Escape:
      case Function.Unescape:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_String);
      case Function.Trim:
        return S(FP_String);
      case Function.Split:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return new TypeDetails(CollectionStatus.ORDERED, FP_String);
      case Function.Join:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_String);
      case Function.ToInteger:
        this.checkContextPrimitive(context, focus, 'toInteger', true, exp);
        this.checkSingleton(context, focus, 'toInteger', exp);
        return S(FP_Integer);
      case Function.ToDecimal:
        this.checkContextPrimitive(context, focus, 'toDecimal', true, exp);
        return S(FP_Decimal);
      case Function.ToString:
        this.checkContextPrimitive(context, focus, 'toString', true, exp);
        return S(FP_String);
      case Function.ToQuantity:
        this.checkContextPrimitive(context, focus, 'toQuantity', true, exp);
        return S(FP_Quantity);
      case Function.ToBoolean:
        this.checkContextPrimitive(context, focus, 'toBoolean', false, exp);
        return S(FP_Boolean);
      case Function.ToDate:
        // the engines have no Date type of their own: a date is a DateTime, as @2015 and today() are
        this.checkContextPrimitive(context, focus, 'toDate', false, exp);
        return S(FP_DateTime);
      case Function.ToDateTime:
        this.checkContextPrimitive(context, focus, 'ToDateTime', false, exp);
        return S(FP_DateTime);
      case Function.ToTime:
        this.checkContextPrimitive(context, focus, 'ToTime', false, exp);
        return S(FP_Time);
      case Function.ConvertsToString:
      case Function.ConvertsToQuantity:
        this.checkContextPrimitive(context, focus, code, true, exp);
        return S(FP_Boolean);
      case Function.ConvertsToInteger:
      case Function.ConvertsToDecimal:
      case Function.ConvertsToDateTime:
      case Function.ConvertsToDate:
      case Function.ConvertsToTime:
      case Function.ConvertsToBoolean:
        this.checkContextPrimitive(context, focus, code, false, exp);
        return S(FP_Boolean);
      case Function.ConformsTo:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_Boolean);
      case Function.Abs:
        this.checkContextNumerical(context, focus, 'abs', exp);
        return S(focus.getTypes());
      case Function.Sort:
        return new TypeDetails(CollectionStatus.ORDERED, focus.getTypes());
      case Function.Coalesce: {
        const types = new TypeDetails(null);
        this.checkParamTypes(context, exp, code, paramTypes);
        for (const t of paramTypes) {
          types.update(t);
        }
        return types;
      }
      case Function.Truncate:
      case Function.Floor:
      case Function.Ceiling:
        this.checkContextDecimal(context, focus, code, exp);
        return S(FP_Integer);
      case Function.Round:
        this.checkContextDecimal(context, focus, 'round', exp);
        if (paramTypes.length > 0) {
          this.checkParamTypes(context, exp, code, paramTypes, S(FP_Integer));
        }
        return S(FP_Decimal);
      case Function.Exp:
      case Function.Ln:
      case Function.Sqrt:
        this.checkContextNumerical(context, focus, code, exp);
        return S(FP_Decimal);
      case Function.Log:
        this.checkContextNumerical(context, focus, code, exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_NUMBERS));
        return S(FP_Decimal);
      case Function.Power:
        this.checkContextNumerical(context, focus, code, exp);
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_NUMBERS));
        return S(focus.getTypes());
      case Function.LowBoundary:
      case Function.HighBoundary:
        this.checkContextContinuous(context, focus, code, exp, true);
        if (paramTypes.length > 0) {
          this.checkParamTypes(context, exp, code, paramTypes, S(FP_Integer));
        }
        if (focus.hasType('date') || focus.hasType('datetime') || focus.hasType('instant')) {
          return S(FP_Decimal, FP_DateTime);
        } else if (focus.hasType('time')) {
          return S(FP_Time, FP_Time);
        } else if (focus.hasType('decimal') || focus.hasType('integer')) {
          return S(FP_Decimal);
        }
        return S(FP_DateTime);
      case Function.Precision:
        this.checkContextContinuous(context, focus, code, exp, false);
        return S(FP_Integer);
      case Function.hasTemplateIdOf:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String));
        return S(FP_Boolean);
      case Function.Debug:
        return focus;
      case Function.Section:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String), S(FP_String), S(FP_Integer), S(FP_Integer, FP_String));
        return new TypeDetails(CollectionStatus.ORDERED, FHIR_NS + 'Composition#Composition.section');
      case Function.Entry:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String), S(FP_String), S(FP_Integer), S(FP_Integer, FP_String));
        return new TypeDetails(CollectionStatus.ORDERED, 'Resource');
      case Function.EntryIn:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String), S(FP_Integer), S(FP_Integer, FP_String));
        return new TypeDetails(CollectionStatus.ORDERED, 'Resource');
      case Function.Resources:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String), S(FP_String), S(FP_String));
        return new TypeDetails(CollectionStatus.ORDERED, this.documentResourceType(exp, 2));
      case Function.ResourcesIn:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String), S(FP_String));
        return new TypeDetails(CollectionStatus.ORDERED, this.documentResourceType(exp, 1));
      case Function.SameSubject:
      case Function.IsKnown:
      case Function.HasData:
        return S(FP_Boolean);
      case Function.HasCoding:
        this.checkParamTypes(context, exp, code, paramTypes, S(FP_String), S(FP_String), S(FP_String));
        if (!focus.hasNoTypes() && !focus.hasType(this.worker, 'Coding') && !focus.hasType(this.worker, 'CodeableConcept')) {
          throw this.makeException(context.frame, exp, 'FHIRPATH_DOC_CODING_ONLY', code, focus.describe());
        }
        return S(FP_Boolean);
      case Function.Custom:
        return this.service('functions', 'check')(this, context.appInfo, context.frame, exp.name, focus, paramTypes);
      default:
        break;
    }
    throw new Error('not Implemented yet');
  }

  documentResourceType(exp, index) {
    if (exp.parameters.length > index) {
      const p = exp.parameters[index];
      if (p.kind === Kind.Constant && p.inner == null && p.constant != null && isDocTypeName(primitiveValue(p.constant)) &&
        this.worker.getResourceNames().includes(primitiveValue(p.constant))) {
        return primitiveValue(p.constant);
      }
    }
    return 'Resource';
  }

  findExtensionDefinition(focus, url) {
    if (isAbsoluteUrl(url)) {
      const sd = this.worker.findProfileStr(url);
      return sd == null ? null : new ExtensionDefinition(true, sd, snapshotElements(sd)[0]);
    }
    const sd = this.worker.findProfileStr(focus.getType());
    if (sd != null) {
      for (const ed of snapshotElements(sd)) {
        if (hasFixed(ed) && url === fixedPrimitive(ed)) {
          return new ExtensionDefinition(false, sd, ed);
        }
      }
    }
    return null;
  }

  checkType(context, focus, exp) {
    let tn;
    const p = exp.parameters[0];
    if (p.inner != null) {
      tn = p.name + '.' + p.inner.name;
    } else {
      tn = p.name;
    }
    // resolved as is, as and ofType resolve it (resolveTypeName): an unknown name is left as a FHIR type name
    const rtn = this.resolveTypeName(context.frame, tn);
    tn = rtn != null ? rtn : tn.includes('.') ? tn : 'FHIR.' + tn;
    if (tn.startsWith('System.')) {
      tn = FP_NS + tn; // as TypeDetails names System types (http://hl7.org/fhirpath/System.String)
    } else if (tn.startsWith('FHIR.')) {
      tn = pathURL(NS_FHIR_ROOT, 'StructureDefinition', tn.substring(5));
    } else if (tn.startsWith('CDA.')) {
      tn = pathURL(NS_CDA_ROOT, 'StructureDefinition', tn.substring(4));
    }
    if (this.typeCastIsImpossible(focus, tn)) {
      this.warn(context.frame, 'FHIRPATH_OFTYPE_IMPOSSIBLE', focus.describeMin(), tn, exp.toString());
    }
    return tn;
  }

  typeCastIsImpossible(focus, tn) {
    for (const pt of focus.getProfiledTypes()) {
      if (!pt.hasProfiles()) { // get back to this later
        let purl = tn;
        while (purl != null && purl !== pt.getUri()) {
          const sd = this.worker.findProfileStr(purl); // #TODO: fix up TypeDetails to track down the source of the profiled Types
          purl = sd == null ? null : baseDefinitionNoVersion(sd) ?? null;
        }
        if (purl != null) {
          return false;
        }
      }
    }
    return !focus.hasType(tn);
  }

  hasExpressionParameter(exp) {
    return [Function.Sort, Function.Iif, Function.Where, Function.Exists, Function.All, Function.Select, Function.Repeat,
      Function.Aggregate, Function.Trace, Function.DefineVariable].includes(exp.function);
  }

  /**
   * The types the parameter of subsetOf() or supersetOf() can have: the types of the focus, and the System types they
   * are (a code is a System.String). The items are compared with FHIRPath equality, which compares them as those, so
   * Patient.gender.supersetOf('male') is as good as 'male'.subsetOf(Patient.gender)
   */
  comparableTypes(focus) {
    const res = focus.copy();
    for (const t of focus.getTypes()) {
      for (const st of [FP_String, FP_Boolean, FP_Integer, FP_Decimal, FP_DateTime, FP_Time, FP_Quantity]) {
        if (new TypeDetails(CollectionStatus.SINGLETON, st).hasType(this.worker, t)) {
          res.addType(new ProfiledType(st));
        }
      }
    }
    return res;
  }

  checkParamTypes(context, expr, funcName, paramTypes, ...typeSet) {
    let i = 0;
    for (const pt of typeSet) {
      if (i === paramTypes.length) {
        return;
      }
      const actual = paramTypes[i];
      i++;
      for (const a of actual.getTypes()) {
        if (!pt.hasType(this.worker, a)) {
          throw this.makeException(context.frame, expr, 'FHIRPATH_WRONG_PARAM_TYPE', funcName, i, a, pt.toString());
        }
      }
      if (actual.getCollectionStatus() !== CollectionStatus.SINGLETON && pt.getCollectionStatus() === CollectionStatus.SINGLETON) {
        this.warn(context.frame, 'FHIRPATH_COLLECTION_STATUS_PARAMETER', funcName, i, expr.toString());
      }
    }
  }

  checkSingleton(context, focus, name, expr) {
    if (focus.getCollectionStatus() !== CollectionStatus.SINGLETON) {
      this.warn(context.frame, 'FHIRPATH_COLLECTION_STATUS_CONTEXT', name, expr.toString());
    }
  }

  checkOrdered(context, focus, name, expr) {
    if (focus.getCollectionStatus() === CollectionStatus.UNORDERED) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_ORDERED_ONLY', name);
    }
  }

  checkContextReference(context, focus, name, expr) {
    const w = this.worker;
    if (!focus.hasType(w, 'string') && !focus.hasType(w, 'uri') && !focus.hasType(w, 'url') && !focus.hasType(w, 'Reference') && !focus.hasType(w, 'canonical')) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_REFERENCE_ONLY', name, focus.describe());
    }
  }

  checkContextCoded(context, focus, name, expr) {
    const w = this.worker;
    if (!focus.hasType(w, 'string') && !focus.hasType(w, 'code') && !focus.hasType(w, 'uri') && !focus.hasType(w, 'Coding') && !focus.hasType(w, 'CodeableConcept')) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_CODED_ONLY', name, focus.describe());
    }
  }

  checkContextString(context, focus, name, expr, sing) {
    const w = this.worker;
    if (!focus.hasNoTypes() && !focus.hasType(w, 'string') && !focus.hasType(w, 'code') && !focus.hasType(w, 'uri') && !focus.hasType(w, 'url') &&
      !focus.hasType(w, 'canonical') && !focus.hasType(w, 'id')) {
      throw this.makeException(context.frame, expr, sing ? 'FHIRPATH_STRING_SING_ONLY' : 'FHIRPATH_STRING_ORD_ONLY', name, focus.describe());
    }
  }

  checkContextPrimitive(context, focus, name, canQty, expr) {
    if (!focus.hasNoTypes()) {
      if (canQty) {
        if (!focus.hasType(this.primitiveTypes) && !focus.hasType('Quantity')) {
          throw this.makeExceptionPlural(context.frame, focus.getTypes().size, expr, 'FHIRPATH_PRIMITIVE_ONLY', name, focus.describe(), 'Quantity, ' + javaListString(this.primitiveTypes));
        }
      } else if (!focus.hasType(this.primitiveTypes)) {
        throw this.makeExceptionPlural(context.frame, focus.getTypes().size, expr, 'FHIRPATH_PRIMITIVE_ONLY', name, focus.describe(), javaListString(this.primitiveTypes));
      }
    }
  }

  checkContextNumerical(context, focus, name, expr) {
    if (!focus.hasNoTypes() && !focus.hasType('integer') && !focus.hasType('decimal') && !focus.hasType('Quantity')) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_NUMERICAL_ONLY', name, focus.describe());
    }
  }

  checkContextDecimal(context, focus, name, expr) {
    if (!focus.hasNoTypes() && !focus.hasType('decimal') && !focus.hasType('integer')) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_DECIMAL_ONLY', name, focus.describe());
    }
  }

  checkContextContinuous(context, focus, name, expr, allowInteger) {
    if (!focus.hasNoTypes() && !focus.hasType('decimal') && !focus.hasType('date') && !focus.hasType('dateTime') && !focus.hasType('time') &&
      !focus.hasType('Quantity') && !(allowInteger && focus.hasType('integer'))) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_CONTINUOUS_ONLY', name, focus.describe());
    }
  }

  childTypes(context, focus, mask, expr) {
    const result = new TypeDetails(CollectionStatus.UNORDERED);
    for (const f of focus.getTypes()) {
      this.getChildTypesByName(context.frame, f, mask, result, expr, null, null);
    }
    return result;
  }

  anything(status) {
    return new TypeDetails(status, this.allTypeNames);
  }

  changeThis(context, newThis) {
    const newContext = new ExecutionTypeContext(context.appInfo, context.frame, context.rootResource, context.resource, context.context, newThis);
    // append all of the defined variables from the context into the new context
    if (context.definedVariables != null) {
      for (const [s, v] of context.definedVariables) {
        newContext.setDefinedVariable(s, v);
      }
    }
    return newContext;
  }

  contextForParameter(context) {
    const newContext = new ExecutionTypeContext(context.appInfo, context.frame, context.rootResource, context.resource, context.context, context.thisItem);
    // append all of the defined variables from the context into the new context
    if (context.definedVariables != null) {
      for (const [s, v] of context.definedVariables) {
        newContext.setDefinedVariable(s, v);
      }
    }
    return newContext;
  }

  // ---- the types of names ---------------------------------------------------------------------

  getChildTypesByName(frame, type, name, result, expr, focus, elementDependencies) {
    const addDep = (ed) => {
      if (elementDependencies != null) {
        elementDependencies.add(ed);
      }
    };
    if (noString(type)) {
      throw this.makeException(frame, expr, 'FHIRPATH_NO_TYPE', '', 'getChildTypesByName');
    }
    if (type === 'http://hl7.org/fhir/StructureDefinition/xhtml') {
      return;
    }
    if (type === FP_Quantity) {
      // a System.Quantity has a value and a unit (the UCUM code, or a calendar duration keyword: see systemUnit)
      if (name === 'value') {
        result.addType(FP_Decimal);
      } else if (name === 'unit') {
        result.addType(FP_String);
      }
      return;
    }
    if (type === FP_SimpleTypeInfo) {
      this.getSimpleTypeChildTypesByName(name, result);
      return;
    } else if (type === FP_ClassInfo) {
      this.getClassInfoChildTypesByName(name, result);
      return;
    }
    if (type.startsWith(NS_SYSTEM_TYPE)) {
      return;
    }
    const url = type.includes('#') ? type.substring(0, type.indexOf('#')) : type;
    let tail = '';
    let sd = this.worker.fetchTypeDefinition(url);
    if (sd == null) {
      sd = this.worker.findProfileStr(url); // #TODO: add version correctness here. It's not version correct as is
    }
    if (sd == null) {
      if (url.startsWith(FP_NS)) {
        return;
      }
      throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_TYPE', url, 'getChildTypesByName#1');
    }
    const sdl = [];
    let m = null;
    if (type.includes('#')) {
      const list = this.getElementDefinition(frame, sd, type.substring(type.indexOf('#') + 1), false, expr);
      m = list.length === 1 ? list[0] : null;
    }
    if (m != null && this.hasDataType(m.definition)) {
      if (m.fixedType != null) {
        const dt = this.worker.findProfileStr(sdNs(m.fixedType, null));
        if (dt == null) {
          throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_TYPE', sdNs(m.fixedType, null), 'getChildTypesByName#2');
        }
        sdl.push(dt);
      } else {
        for (const t of edTypes(m.definition)) {
          const dt = this.worker.findProfileStr(sdNs(t.code, null)); // #TODO: Version correctness
          if (dt == null) {
            throw this.makeException(frame, expr, 'FHIRPATH_UNKNOWN_TYPE', sdNs(t.code, null), 'getChildTypesByName#3');
          }
          this.addTypeAndDescendents(sdl, dt, this.worker.allStructures());
          // also add any descendant types
        }
      }
    } else {
      this.addTypeAndDescendents(sdl, sd, this.worker.allStructures());
      if (type.includes('#')) {
        tail = type.substring(type.indexOf('#') + 1);
        tail = tail.includes('.') ? tail.substring(tail.indexOf('.')) : '';
      }
    }
    for (const sdi of sdl) {
      const elements = snapshotElements(sdi);
      let path = elements[0].path + tail + '.';
      if (name === '**') {
        for (const ed of elements) {
          if (ed.path.startsWith(path)) {
            if (ed.contentReference) {
              let cpath = ed.contentReference;
              if (!cpath.startsWith('#')) {
                if (!cpath.includes('#')) {
                  throw new Error('ContentReference doesn\'t contain a #: ' + cpath);
                }
                cpath = cpath.substring(cpath.indexOf('#'));
              }
              const tn = sdi.type + cpath;
              if (!result.hasType(this.worker, tn)) {
                addDep(ed);
                this.getChildTypesByName(frame, result.addType(tn), '**', result, expr, null, elementDependencies);
              }
            } else {
              for (const t of edTypes(ed)) {
                if (t.code) {
                  let tn;
                  if (['Element', 'BackboneElement', 'Base'].includes(t.code) || this.worker.isAbstractType(t.code)) {
                    tn = sdi.type + '#' + ed.path;
                  } else {
                    tn = t.code;
                  }
                  if (t.code === 'Resource') {
                    for (const rn of this.worker.getResourceNames()) {
                      if (!result.hasType(this.worker, rn)) {
                        addDep(ed);
                        this.getChildTypesByName(frame, result.addType(rn), '**', result, expr, null, elementDependencies);
                      }
                    }
                  } else if (!result.hasType(this.worker, tn)) {
                    addDep(ed);
                    this.getChildTypesByName(frame, result.addType(tn), '**', result, expr, null, elementDependencies);
                  }
                }
              }
            }
          }
        }
      } else if (name === '*') {
        for (const ed of elements) {
          if (ed.path.startsWith(path) && !ed.path.substring(path.length).includes('.')) {
            for (const t of edTypes(ed)) {
              if (noString(t.code)) { // Element.id or Extension.url
                addDep(ed);
                result.addType(FP_String);
              } else if (t.code === 'Element' || t.code === 'BackboneElement') {
                addDep(ed);
                result.addType(sdi.type + '#' + ed.path);
              } else if (t.code === 'Resource') {
                addDep(ed);
                result.addTypes(this.worker.getResourceNames());
              } else {
                addDep(ed);
                result.addType(t.code);
                this.copyTargetProfiles(ed, t, focus, result);
              }
            }
          }
        }
      } else {
        path = elements[0].path + tail + '.' + name;
        const edl = this.getElementDefinition(frame, sdi, path, frame.settings.allowPolymorphicNames, expr);
        for (const ed of edl) {
          if (ed.getDefinition().path.endsWith('[x]')) {
            result.setChoice(true);
          }
          if (!noString(ed.getFixedType())) {
            addDep(ed.definition);
            result.addType(ed.getFixedType());
          } else if (ed.getSourceDefinition() != null) {
            const pt = new ProfiledType(sdi.type + '#' + ed.definition.path);
            result.addType(unbounded(ed.getSourceDefinition()) ? CollectionStatus.ORDERED : CollectionStatus.SINGLETON, pt);
          } else {
            for (const t of edTypes(ed.getDefinition())) {
              if (noString(t.code)) {
                if (['Element.id', 'Extension.url'].includes(ed.getDefinition().id) || ['Resource.id', 'Element.id', 'Extension.url'].includes(ed.getDefinition().base?.path)) {
                  addDep(ed.definition);
                  result.addType(FP_String);
                }
                break; // throw new PathEngineException("Illegal reference to primitive value attribute @ "+path);
              }
              let pt = null;
              if (t.code === 'Element' || t.code === 'BackboneElement' || this.isAbstractType(t.code)) {
                pt = new ProfiledType(sdi.url + '#' + path);
              } else if (t.code === 'Resource') {
                addDep(ed.definition);
                result.addTypes(this.worker.getResourceNames());
              } else {
                pt = new ProfiledType(workingCode(t));
              }
              if (pt != null) {
                if (Array.isArray(t.profile) && t.profile.length > 0) {
                  pt.addProfiles(t.profile);
                }
                if (ed.getDefinition().binding) {
                  pt.addBinding(ed.getDefinition().binding);
                }
                addDep(ed.definition);
                result.addType(unbounded(ed.definition) ? CollectionStatus.ORDERED : CollectionStatus.SINGLETON, pt);
                this.copyTargetProfiles(ed.getDefinition(), t, focus, result);
              }
            }
          }
        }
      }
    }
  }

  copyTargetProfiles(ed, t, focus, result) {
    if (Array.isArray(t.targetProfile) && t.targetProfile.length > 0) {
      for (const u of t.targetProfile) {
        result.addTarget(u);
      }
    } else if (focus != null && focus.hasType('CodeableReference') && ed.path.endsWith('.reference') && focus.getTargets() != null) { // special case, targets are on parent
      for (const s of focus.getTargets()) {
        result.addTarget(s);
      }
    }
  }

  addTypeAndDescendents(sdl, dt, types) {
    sdl.push(dt);
    for (const sd of types) {
      if (sd.baseDefinition && baseDefinitionNoVersion(sd) === dt.url && sd.derivation === 'specialization') {
        this.addTypeAndDescendents(sdl, sd, types);
      }
    }
  }

  getClassInfoChildTypesByName(name, result) {
    if (name === 'namespace') {
      result.addType(FP_String);
    }
    if (name === 'name') {
      result.addType(FP_String);
    }
  }

  getSimpleTypeChildTypesByName(name, result) {
    if (name === 'namespace') {
      result.addType(FP_String);
    }
    if (name === 'name') {
      result.addType(FP_String);
    }
  }

  /**
   * The element definitions a path in a StructureDefinition is (more than one when an element has
   * more than one type): walking into types, choices (allowTypedName: valueString is value[x]) and
   * content references.
   * @returns {ElementDefinitionMatch[]}
   */
  getElementDefinition(frame, sd, path, allowTypedName, expr) {
    for (const ed of snapshotElements(sd)) {
      if (ed.path === path) {
        if (ed.contentReference) {
          const res = this.getElementDefinitionById(sd, ed.contentReference);
          if (res == null) {
            throw new Error('Unable to find ' + ed.contentReference);
          }
          res.sourceDefinition = ed;
          return [res];
        }
        return [new ElementDefinitionMatch(ed, null)];
      }
      if (ed.path.endsWith('[x]') && path.startsWith(ed.path.substring(0, ed.path.length - 3)) && path.length === ed.path.length - 3) {
        return [new ElementDefinitionMatch(ed, null)];
      }
      if (allowTypedName && ed.path.endsWith('[x]') && path.startsWith(ed.path.substring(0, ed.path.length - 3)) && path.length > ed.path.length - 3) {
        const s = uncapitalize(path.substring(ed.path.length - 3));
        if (this.primitiveTypes.has(s)) {
          return [new ElementDefinitionMatch(ed, s)];
        }
        return [new ElementDefinitionMatch(ed, path.substring(ed.path.length - 3))];
      }
      if (ed.path.includes('.') && path.startsWith(ed.path + '.') && edTypes(ed).length > 0 && !this.isAbstractTypeList(edTypes(ed))) {
        // now we walk into the type.
        if (edTypes(ed).length > 1) { // if there's more than one type, the test above would fail this, but we can get here with CDA
          const list = [];
          // for each type, does it have the next node in the path?
          for (const tr of edTypes(ed)) {
            const nsd = this.worker.findProfileStr(sdNs(tr.code, null));
            if (nsd == null) {
              throw this.makeException(frame, expr, 'FHIRPATH_NO_TYPE', edTypes(ed)[0].code, 'getElementDefinition');
            }
            list.push(...this.getElementDefinition(frame, nsd, nsd.id + path.substring(ed.path.length), allowTypedName, expr));
          }
          return list;
        }
        const nsd = this.worker.findProfileStr(sdNs(edTypes(ed)[0].code, null));
        if (nsd == null) {
          throw this.makeException(frame, expr, 'FHIRPATH_NO_TYPE', edTypes(ed)[0].code, 'getElementDefinition');
        }
        return this.getElementDefinition(frame, nsd, nsd.id + path.substring(ed.path.length), allowTypedName, expr);
      }
      if (ed.contentReference && path.startsWith(ed.path + '.')) {
        const m = this.getElementDefinitionById(sd, ed.contentReference);
        if (m == null) {
          throw new Error('Unable to find path ' + path + ' with a content reference of ' + ed.contentReference);
        }
        // the path continues past the element that holds the content reference, so the match is a child of the
        // referenced element and keeps its own cardinality; sourceDefinition is only for the referring element itself
        return this.getElementDefinition(frame, sd, m.definition.path + path.substring(ed.path.length), allowTypedName, expr);
      }
    }
    return [];
  }

  // Java: isAbstractType(List<TypeRefComponent> list)
  isAbstractTypeList(list) {
    return list.length === 1 ? this.isAbstractType(list[0].code) : false;
  }

  isAbstractType(code) {
    const sd = this.worker.fetchTypeDefinition(code);
    return sd != null && sd.abstract === true && sd.kind !== 'resource';
  }

  hasDataType(ed) {
    const t = edTypes(ed);
    return t.length > 0 && !(t[0].code === 'Element' || t[0].code === 'BackboneElement' || this.isAbstractType(t[0].code));
  }

  getElementDefinitionById(sd, ref) {
    let sdt = sd;
    while (sdt != null) {
      if (ref.startsWith(sdt.url + '#')) {
        ref = ref.replace(sdt.url + '#', '#');
        break;
      }
      sdt = this.worker.findProfile(sdt.baseDefinition);
    }
    for (const ed of snapshotElements(sd)) {
      if (ref === '#' + ed.id) {
        return new ElementDefinitionMatch(ed, null);
      }
    }
    return null;
  }
}

module.exports = {
  FHIRPathEngine,
  PathEngineException,
  IssueMessage,
  FHIRPathEngineSettings,
  FHIRPathEvaluationFrame,
  FHIRPathConstantEvaluationMode,
  ExecutionTypeContext
};
