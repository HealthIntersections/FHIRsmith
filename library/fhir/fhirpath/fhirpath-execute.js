//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The evaluation half of the FHIRPath engine: a port of the Java FHIRPathEngine's execute, its
 * execution context, constants and operators (org.hl7.fhir.services.fhirpath.FHIRPathEngine, the R6
 * engine, core commit 51c48e6c9c), as methods on the same class as the type checking
 * (fhirpath-engine.js installs them on the class from fhirpath-checker.js). The other operators are in fhirpath-operators.js, and the
 * functions in fhirpath-functions.js (collections, existence, types, utility), fhirpath-strings.js
 * fhirpath-conversions.js (conversions, maths, boundaries, dates) and fhirpath-documents.js (the
 * host services' functions - resolve(), conformsTo(), memberOf() - htmlChecks() and the document
 * functions).
 *
 * As Java, with these differences:
 *  - evaluation is async (the host's services can be), and gives the event loop a turn now and
 *    then (ExecutionLimits.yieldIfDue)
 *  - what it evaluates over is the element model (library/fhir/element-model.js): Elements over a
 *    resource's JSON, and System values (Element.system) for what it makes
 *  - an operator or function not ported yet throws a NotImplementedError (not a
 *    PathEngineException), so that a test expecting an error doesn't pass because of it
 *
 * @module library/fhir/fhirpath/fhirpath-execute
 */

const { Element } = require('../element-model');
const { BigDecimal } = require('../../utils/big-decimal');
const { ExecutionLimits, LimitedExecutionContext } = require('../../utils/execution-limits');
const { DateType, DateTimeType, TimeType, TemporalPrecision } = require('./date-time');
const { Kind, Function, Operation, operationToCode, functionToCode } = require('./expression-node');
const { addAll } = require('../../utils/utilities');
const { requireFrame } = require('./fhirpath-settings');

/** Java's Equality: true, false, or empty (null) */
const Equality = Object.freeze({ Null: 'Null', True: 'True', False: 'False' });

const FHIR_TYPES_STRING = ['string', 'uri', 'code', 'oid', 'id', 'uuid', 'sid', 'markdown', 'base64Binary', 'canonical', 'url', 'xhtml'];

/** Something not ported yet: not a FHIRPath error */
class NotImplementedError extends Error {
  constructor(what) {
    super(`Not implemented yet: ${what}`);
    this.name = 'NotImplementedError';
    this.notImplemented = true;
  }
}

/**
 * Java's ExecutionContext: the frame, the app context, %resource, %rootResource, %context, $this,
 * $total, $index, the defined variables, and the run's limits
 */
class ExecutionContext extends LimitedExecutionContext {
  constructor(engine, frame, appInfo, focusResource, rootResource, context, thisItem, limits = null) {
    super(limits != null ? limits : engine.limitsFor(appInfo, frame));
    this.engine = engine;
    this.frame = frame;
    this.appInfo = appInfo;
    this.focusResource = focusResource;
    this.rootResource = rootResource;
    this.context = context;
    this.thisItem = thisItem;
    this.total = null;
    this.index = 0;
    this.definedVariables = null;
  }

  getFocusResource() {
    return this.focusResource;
  }

  getRootResource() {
    return this.rootResource;
  }

  getThisItem() {
    return this.thisItem;
  }

  getTotal() {
    return this.total;
  }

  next() {
    this.index++;
  }

  getIndex() {
    return Element.system('Integer', this.index);
  }

  setIndex(i) {
    this.index = i;
    return this;
  }

  hasDefinedVariable(name) {
    return this.definedVariables != null && this.definedVariables.has(name);
  }

  getDefinedVariable(name) {
    return this.definedVariables == null ? [] : this.definedVariables.get(name);
  }

  setDefinedVariable(name, value) {
    if (this.engine.isSystemVariable(name) || (this.definedVariables != null && this.definedVariables.has(name))) {
      throw this.engine.makePathEngineException(this.frame, 'FHIRPATH_REDEFINE_VARIABLE', name);
    }
    if (this.definedVariables == null) {
      this.definedVariables = new Map();
    }
    this.definedVariables.set(name, value);
  }
}

/** The methods, installed on FHIRPathEngine.prototype */
const methods = {

  // ---- limits ---------------------------------------------------------------------------------

  /** A budget for a run, from the frame's settings */
  makeExecutionLimits(frame) {
    return new ExecutionLimits(frame.settings.maxExecutionMillis);
  },

  /**
   * The limits of an evaluation: those of the app context, if it's the context of a run of another
   * engine, so the whole run has one budget; otherwise new ones
   */
  limitsFor(appInfo, frame) {
    const limits = LimitedExecutionContext.limitsOf(appInfo);
    if (limits == null) {
      return this.makeExecutionLimits(frame);
    }
    limits.isOutOfTimeNow();
    return limits;
  },

  /** The time, and the size of a collection being made (null if there isn't one) */
  checkLimits(context, exp, list, work = 1) {
    const limits = context.getExecutionLimits();
    if (limits.isOutOfTime(work)) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_TIMEOUT', limits.maxSeconds());
    }
    if (list != null && limits.isTooManyItems(list.length)) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_TOO_MANY_ITEMS', String(limits.getMaxItems()));
    }
  },

  checkLimitsNow(context, exp) {
    const limits = context.getExecutionLimits();
    if (limits.isOutOfTimeNow()) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_TIMEOUT', limits.maxSeconds());
    }
  },

  /** checks the length of a string about to be made */
  checkLength(context, exp, length) {
    if (context.getExecutionLimits().isTooLong(length)) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_STRING_TOO_LONG', String(context.getExecutionLimits().getMaxStringLength()));
    }
  },

  /** a PathEngineException with no expression (for the context) */
  makePathEngineException(frame, id, ...args) {
    return this.makeException(frame, null, id, ...args);
  },

  // ---- evaluate -------------------------------------------------------------------------------

  /**
   * Evaluate an expression (Java's evaluate overloads)
   * @param {import('./fhirpath-settings').FHIRPathEvaluationFrame} frame - for this evaluation only (engine.newFrame()):
   *   evaluations are async, so two at the same time can't share one
   * @param {Element|null} base - the focus
   * @param {string|import('./expression-node').ExpressionNode} expr
   * @param {Object} [options]
   * @param {*} [options.appContext] - passed, unchanged, to the host's services
   * @param {Element} [options.focusResource] - %resource (default: base, if it's a resource)
   * @param {Element} [options.rootResource] - %rootResource (default: base, if it's a resource)
   * @param {Map<string, Element[]>|Object} [options.variables] - defined variables
   * @returns {Promise<Element[]>}
   */
  async evaluate(frame, base, expr, options = {}) {
    requireFrame(frame, 'evaluate');
    const node = typeof expr === 'string' ? this.parse(frame, expr) : expr;
    const list = base != null ? [base] : [];
    const isResource = base != null && !base.isSystem() && base.isResource();
    const focusResource = options.focusResource !== undefined ? options.focusResource : isResource ? base : null;
    const rootResource = options.rootResource !== undefined ? options.rootResource : isResource ? base : null;
    const context = new ExecutionContext(this, frame, options.appContext === undefined ? null : options.appContext, focusResource, rootResource, base, base);
    if (options.variables) {
      const entries = options.variables instanceof Map ? options.variables.entries() : Object.entries(options.variables);
      for (const [k, v] of entries) {
        context.setDefinedVariable(k, v);
      }
    }
    return this.execute(context, list, node, true);
  },

  /** As Java's convertToBoolean: a single boolean's value, else whether there's anything */
  convertToBoolean(items) {
    if (items == null) {
      return false;
    }
    if (items.length === 1 && items[0].fhirType() === 'boolean' && items[0].isPrimitive()) {
      return items[0].primitiveValue() === 'true';
    }
    return items.length > 0;
  },

  /** As Java's convertToString(List): the items' text, comma separated */
  convertToString(items) {
    if (Array.isArray(items)) {
      return items.map(i => this.convertItemToString(i)).join(',');
    }
    return this.convertItemToString(items);
  },

  /** As Java's convertToString(Base) */
  convertItemToString(item) {
    if (item == null) {
      return '';
    }
    if (item.fhirType() === 'id' && item.isPrimitive() && item.primitiveValue() != null) {
      // Java's IIdType.getIdPart: the id of a reference-like id (Patient/123/_history/2 is 123)
      return idPart(item.primitiveValue());
    }
    if (item.isPrimitive()) {
      return item.primitiveValue();
    }
    if (item.type === 'System.ClassInfo') {
      // the type, as it is written in an expression: namespace.name
      return `${item.value.namespace}.${item.value.name}`;
    }
    if (item.fhirType() === 'Quantity') {
      const q = require('./fhirpath-operators').makeQuantity(item);
      const v = q.value == null ? '' : decimalToString(q.value);
      if (q.unit && ['year', 'years', 'month', 'months', 'week', 'weeks', 'day', 'days', 'hour', 'hours', 'minute', 'minutes',
        'second', 'seconds', 'millisecond', 'milliseconds'].includes(q.unit) && (!q.system || q.system === 'http://unitsofmeasure.org')) {
        return `${v} ${q.unit}`;
      }
      if (q.system === 'http://unitsofmeasure.org') {
        return `${v} '${q.code}'`;
      }
      // not a FHIRPath Quantity (no UCUM code): its value, and its unit as text
      return (v + (q.unit ? ' ' + q.unit : '')).trim();
    }
    return String(item);
  },

  contextForParameter(context) {
    const c = new ExecutionContext(this, context.frame, context.appInfo, context.focusResource, context.rootResource, context.context, context.thisItem, context.getExecutionLimits());
    c.total = context.total;
    c.index = context.index;
    if (context.definedVariables != null) {
      c.definedVariables = new Map(context.definedVariables);
    }
    return c;
  },

  changeThis(context, newThis) {
    const c = new ExecutionContext(this, context.frame, context.appInfo, context.focusResource, context.rootResource, context.context, newThis, context.getExecutionLimits());
    if (context.definedVariables != null) {
      c.definedVariables = new Map(context.definedVariables);
    }
    return c;
  },

  isSystemVariable(name) {
    return ['sct', 'loinc', 'ucum', 'resource', 'rootResource', 'context'].includes(name);
  },

  // ---- execute --------------------------------------------------------------------------------

  async execute(inContext, focus, exp, atEntry) {
    this.checkLimits(inContext, exp, null);
    await inContext.getExecutionLimits().yieldIfDue();
    let context = this.contextForParameter(inContext);
    let work = [];
    switch (exp.kind) {
      case Kind.Unary:
        work.push(Element.system('Integer', 0));
        break;
      case Kind.Name:
        if (atEntry && exp.name === '$this') {
          work.push(context.getThisItem());
        } else if (atEntry && exp.name === '$total') {
          // (outside aggregate() there is no total: empty)
          if (context.getTotal() != null) {
            addAll(work, context.getTotal());
          }
        } else if (atEntry && exp.name === '$index') {
          work.push(context.getIndex());
        } else {
          for (const item of focus) {
            const outcome = await this.executeName(context, item, exp, atEntry);
            for (const b of outcome) {
              if (b != null) {
                work.push(b);
              }
            }
          }
        }
        break;
      case Kind.Function:
        addAll(work, await this.evaluateFunction(context, focus, exp));
        break;
      case Kind.Constant:
        addAll(work, await this.resolveConstantValue(context, exp.constant, 'EXPLICIT', exp));
        break;
      case Kind.Group:
        addAll(work, await this.execute(context, focus, exp.group, atEntry));
        break;
      default:
        break;
    }
    if (exp.inner != null) {
      work = await this.execute(context, work, exp.inner, false);
    }
    if (exp.proximal && exp.operation != null) {
      let next = exp.opNext;
      let last = exp;
      while (next != null) {
        context = this.contextForParameter(inContext);
        const work2 = this.preOperate(context, work, last.operation, exp);
        if (work2 != null) {
          work = work2;
        } else if (last.operation === Operation.Is || last.operation === Operation.As) {
          work = await this.operate(context, work, last.operation, this.executeTypeName(context, focus, next, false), last);
        } else {
          work = await this.operate(context, work, last.operation, await this.execute(context, focus, next, true), last);
        }
        last = next;
        next = next.opNext;
      }
    }
    this.checkLimits(context, exp, work);
    return work;
  },

  /** The type named after is / as, as a string */
  executeTypeName(context, focus, next) {
    return [Element.system('String', next.inner != null ? next.name + '.' + next.inner.name : next.name)];
  },

  /** and, or and implies, decided by their left side alone */
  preOperate(context, left, operation, expr) {
    if (left.length === 0) {
      return null;
    }
    switch (operation) {
      case Operation.And:
        return this.isBoolean(left, false) ? this.makeBoolean(false) : null;
      case Operation.Or:
        return this.isBoolean(left, true) ? this.makeBoolean(true) : null;
      case Operation.Implies:
        return this.asBool(context, left, expr) === Equality.False ? this.makeBoolean(true) : null;
      default:
        return null;
    }
  },

  makeBoolean(b) {
    return [Element.system('Boolean', b)];
  },

  makeNull() {
    return [];
  },

  /** A single boolean with the value b */
  isBoolean(list, b) {
    return list.length === 1 && list[0].isSystem() && list[0].type === 'System.Boolean' && list[0].value === b;
  },

  isBooleanPrimitive(item) {
    return item.fhirType() === 'boolean' && item.isPrimitive();
  },

  /** As Java's asBool(List): empty is Null, a boolean its value, anything else single is True */
  asBool(context, items, expr) {
    if (items.length === 0) {
      return Equality.Null;
    } else if (items.length === 1 && this.isBooleanPrimitive(items[0])) {
      return this.asBoolItem(items[0], true);
    } else if (items.length === 1) {
      return Equality.True;
    }
    throw this.makeException(context.frame, expr, 'FHIRPATH_UNABLE_BOOLEAN', this.convertToString(items));
  },

  /** As Java's asBool(Base, narrow) */
  asBoolItem(item, narrow) {
    const t = item.fhirType();
    if (this.isBooleanPrimitive(item)) {
      const v = item.primitiveValue();
      return v === 'true' ? Equality.True : v === 'false' ? Equality.False : Equality.Null;
    } else if (narrow) {
      return Equality.False;
    } else if (['integer', 'positiveint', 'unsignedInt'].includes(t)) {
      return this.asBoolFromInt(item.primitiveValue());
    } else if (t === 'decimal') {
      return this.asBoolFromDec(item.primitiveValue());
    } else if (FHIR_TYPES_STRING.includes(t)) {
      const v = item.primitiveValue();
      if (['true', 't', 'yes', 'y'].includes(v)) {
        return Equality.True;
      } else if (['false', 'f', 'no', 'n'].includes(v)) {
        return Equality.False;
      } else if (/^-?\d+$/.test(v)) {
        return this.asBoolFromInt(v);
      } else if (/^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(v)) {
        return this.asBoolFromDec(v);
      }
      return Equality.Null;
    }
    return Equality.Null;
  },

  asBoolFromInt(s) {
    const i = Number(s);
    return i === 0 ? Equality.False : i === 1 ? Equality.True : Equality.Null;
  },

  asBoolFromDec(s) {
    try {
      const d = BigDecimal.parse(s);
      return d.compareTo(BigDecimal.ZERO) === 0 ? Equality.False : d.compareTo(BigDecimal.ONE) === 0 ? Equality.True : Equality.Null;
    } catch (e) {
      return Equality.Null;
    }
  },

  // ---- names ----------------------------------------------------------------------------------

  /** Java's execute(context, Base item, exp, atEntry): a name on one item */
  async executeName(context, item, exp, atEntry) {
    const result = [];
    const resolve = this.service('constants', 'resolve');
    if (atEntry && context.appInfo != null && resolve && context.frame.settings.checkWithHostServicesBeforeHand) {
      // we'll see if the name matches a constant known by the context
      const temp = await resolve(this, context.appInfo, context.frame, exp.name, 'IMPLICIT_BEFORE');
      if (temp && temp.length > 0) {
        return [...temp];
      }
    }
    const c = exp.name != null ? exp.name.charAt(0) : '';
    if (atEntry && exp.name != null && c !== c.toLowerCase() && c === c.toUpperCase()) {
      // special case for start up: the type name
      let sd = this.worker.fetchTypeDefinition(item.fhirType());
      if (sd == null) {
        // a logical model
        if (exp.name === item.fhirType()) {
          result.push(item);
        }
      } else {
        while (sd != null) {
          if (sd.type === exp.name || typeTail(sd.type) === exp.name) {
            result.push(item);
            break;
          }
          sd = sd.baseDefinition ? this.worker.findProfile(sd.baseDefinition) : null;
        }
      }
    } else {
      this.getChildrenByName(context.frame, item, exp.name, result);
    }
    if (atEntry && context.appInfo != null && resolve && result.length === 0) {
      // well, we didn't get a match on the name - we'll see if the name matches a constant known by the context
      addAll(result, await resolve(this, context.appInfo, context.frame, exp.name, 'IMPLICIT_AFTER'));
    }
    return result;
  },

  /** The children of an item with a name ("*": all of them) */
  getChildrenByName(frame, item, name, result) {
    if (item.type === 'System.ClassInfo') {
      // what type() gives: its name and namespace (Java's ClassTypeInfo.getNamedValue)
      if (name === 'name' || name === 'namespace') {
        result.push(Element.system('String', item.value[name]));
      }
      return;
    }
    if (item.type === 'System.Quantity') {
      // a System.Quantity has a value (a Decimal) and a unit (a String: the UCUM code, or a calendar
      // duration keyword) - nothing else (a code is a type error, which the checker finds)
      const q = item.value;
      if ((name === 'value' || name === '*') && q.value != null) {
        result.push(Element.system('Decimal', q.value));
      }
      if ((name === 'unit' || name === '*') && q.unit != null) {
        result.push(Element.system('String', q.unit));
      }
      return;
    }
    if (item.isSystem()) {
      return;
    }
    const children = name === '*' ? item.getChildren() : item.getChildrenByName(name, frame.settings.allowPolymorphicNames);
    addAll(result, children);
  },

  // ---- constants ------------------------------------------------------------------------------

  /** Java's resolveConstant(context, Base constant, mode, expr): a literal, a %name or a date */
  async resolveConstantValue(context, constant, mode, expr) {
    if (constant == null) {
      return [];
    }
    switch (constant.type) {
      case 'string':
        return [Element.system('String', constant.value)];
      case 'boolean':
        return [Element.system('Boolean', constant.value === 'true')];
      case 'integer':
        return [Element.system('Integer', Number(constant.value))];
      case 'decimal':
        return [Element.system('Decimal', BigDecimal.parse(constant.value), constant.value)];
      case 'Quantity': {
        const ucum = constant.code;
        const unit = constant.unit != null ? constant.unit : ucum;
        return [Element.system('Quantity', {
          value: BigDecimal.parse(constant.value), unit, system: ucum == null ? null : 'http://unitsofmeasure.org', code: ucum
        })];
      }
      case 'constant': {
        const v = constant.value;
        if (v.startsWith('%')) {
          const varName = v.substring(1);
          if (context.hasDefinedVariable(varName)) {
            return context.getDefinedVariable(varName);
          }
          return this.resolveConstantByName(context, v, mode, expr);
        } else if (v.startsWith('@')) {
          const date = this.processDateConstant(context, v.substring(1), expr);
          // (a time that there isn't - @T25:00 - is no value: empty)
          return date == null ? [] : [date];
        }
        throw this.makeException(context.frame, expr, 'FHIRPATH_UNKNOWN_CONSTANT', v);
      }
      default:
        throw this.makeException(context.frame, expr, 'FHIRPATH_UNKNOWN_CONSTANT', String(constant.value));
    }
  },

  /** Java's resolveConstant(context, String s, mode, expr): a %name */
  async resolveConstantByName(context, s, mode, expr) {
    const str = (v) => [Element.system('String', v)];
    if (s === '%sct') {
      return str('http://snomed.info/sct');
    } else if (s === '%loinc') {
      return str('http://loinc.org');
    } else if (s === '%ucum') {
      return str('http://unitsofmeasure.org');
    } else if (s === '%resource') {
      if (context.focusResource == null) {
        throw this.makeException(context.frame, expr, 'FHIRPATH_CANNOT_USE', '%resource', 'no focus resource');
      }
      return [context.focusResource];
    } else if (s === '%rootResource') {
      if (context.rootResource == null) {
        throw this.makeException(context.frame, expr, 'FHIRPATH_CANNOT_USE', '%rootResource', 'no focus rootResource');
      }
      return [context.rootResource];
    } else if (s === '%context') {
      return [context.context];
    } else if (s === '%us-zip') {
      return str('[0-9]{5}(-[0-9]{4}){0,1}');
    } else if (s.startsWith('%`vs-')) {
      return str('http://hl7.org/fhir/ValueSet/' + s.substring(5, s.length - 1));
    } else if (s.startsWith('%`cs-')) {
      return str('http://hl7.org/fhir/' + s.substring(5, s.length - 1));
    } else if (s.startsWith('%`ext-')) {
      return str('http://hl7.org/fhir/StructureDefinition/' + s.substring(6, s.length - 1));
    }
    const resolve = this.service('constants', 'resolve');
    if (!resolve) {
      throw this.makeException(context.frame, expr, 'FHIRPATH_UNKNOWN_CONSTANT', s);
    }
    return (await resolve(this, context.appInfo, context.frame, mode === 'EXPLICIT' ? s.substring(1) : s, mode)) || [];
  },

  /** A date, date-time or time literal (after the @); null for a time that isn't a time of day */
  processDateConstant(context, value, expr) {
    let date = null;
    let time = null;
    let tz = null;
    let temp = null;
    if (value.startsWith('T')) {
      time = value.substring(1);
    } else if (!value.includes('T')) {
      date = value;
    } else {
      // (as Java's split, which drops trailing empty strings: @2015T is a date-time with no time)
      const p = value.split('T');
      date = p[0];
      if (p.length > 1 && p[1] !== '') {
        time = p[1];
      }
    }
    if (time != null) {
      let i = time.indexOf('-');
      if (i === -1) {
        i = time.indexOf('+');
      }
      if (i === -1) {
        i = time.indexOf('Z');
      }
      if (i > -1) {
        tz = time.substring(i);
        time = time.substring(0, i);
      }
      if (!isTimeOfDay(time)) {
        return null;
      }
      if (time.length === 2) {
        time = time + ':00:00';
        temp = TemporalPrecision.MINUTE;
      } else if (time.length === 5) {
        temp = TemporalPrecision.MINUTE;
        time = time + ':00';
      } else if (time.includes('.')) {
        temp = TemporalPrecision.MILLI;
      } else {
        temp = TemporalPrecision.SECOND;
      }
    }
    if (date == null) {
      if (tz != null) {
        throw this.makeException(context.frame, expr, 'FHIRPATH_UNKNOWN_CONTEXT', value);
      }
      return Element.system('Time', new TimeType(time).setPrecision(temp));
    } else if (time != null) {
      return Element.system('DateTime', new DateTimeType(date + 'T' + time + (tz == null ? '' : tz)).setPrecision(temp));
    }
    return Element.system('Date', new DateType(date));
  },

  // ---- operators ------------------------------------------------------------------------------

  async operate(context, left, operation, right, holder) {
    const op = OPERATORS[operation];
    if (!op || typeof this[op] !== 'function') {
      throw new NotImplementedError(`the operator ${operationToCode(operation)}`);
    }
    return this[op](context, left, right, holder);
  },

  opAnd(context, left, right, expr) {
    const l = this.asBool(context, left, expr);
    const r = this.asBool(context, right, expr);
    if (l === Equality.False) {
      return this.makeBoolean(false);
    }
    if (l === Equality.Null) {
      return r === Equality.False ? this.makeBoolean(false) : this.makeNull();
    }
    return r === Equality.False ? this.makeBoolean(false) : r === Equality.Null ? this.makeNull() : this.makeBoolean(true);
  },

  opOr(context, left, right, expr) {
    const l = this.asBool(context, left, expr);
    const r = this.asBool(context, right, expr);
    if (l === Equality.True) {
      return this.makeBoolean(true);
    }
    if (l === Equality.Null) {
      return r === Equality.True ? this.makeBoolean(true) : this.makeNull();
    }
    return r === Equality.False ? this.makeBoolean(false) : r === Equality.Null ? this.makeNull() : this.makeBoolean(true);
  },

  opXor(context, left, right, expr) {
    const l = this.asBool(context, left, expr);
    const r = this.asBool(context, right, expr);
    if (l === Equality.Null || r === Equality.Null) {
      return this.makeNull();
    }
    return this.makeBoolean((l === Equality.True) !== (r === Equality.True));
  },

  opImplies(context, left, right, expr) {
    const eq = this.asBool(context, left, expr);
    if (eq === Equality.False) {
      return this.makeBoolean(true);
    } else if (right.length === 0) {
      return this.makeNull();
    }
    switch (this.asBool(context, right, expr)) {
      case Equality.False:
        return eq === Equality.Null ? this.makeNull() : this.makeBoolean(false);
      case Equality.True:
        return this.makeBoolean(true);
      default:
        return this.makeNull();
    }
  },

  // ---- functions ------------------------------------------------------------------------------

  async evaluateFunction(context, focus, exp) {
    if (exp.function === Function.Custom) {
      const execute = this.service('functions', 'execute');
      if (!execute) {
        throw this.makeException(context.frame, exp, 'FHIRPATH_HO_HOST_SERVICES', 'Custom function ' + exp.name);
      }
      const params = [];
      const paramIsType = this.service('functions', 'paramIsType');
      if (paramIsType && paramIsType(exp.name, 0)) {
        // the parameter is a type name, given as its text (Java gives a CodeType)
        if (exp.parameters.length > 0) {
          const p = exp.parameters[0];
          params.push([Element.system('String', p.inner != null ? p.name + '.' + p.inner.name : 'FHIR.' + p.name)]);
        }
      } else {
        for (const p of exp.parameters) {
          params.push(await this.execute(context, this.thisList(context), p, true));
        }
      }
      return (await execute(this, context.appInfo, context.frame, focus, exp.name, params)) || [];
    }
    const name = 'func' + exp.function;
    if (typeof this[name] !== 'function') {
      throw new NotImplementedError(`the function ${functionToCode(exp.function)}()`);
    }
    return this[name](context, focus, exp);
  }
};

/** The operators, by the method that does each (those not ported yet have none) */
const OPERATORS = {
  [Operation.Equals]: 'opEquals',
  [Operation.Equivalent]: 'opEquivalent',
  [Operation.NotEquals]: 'opNotEquals',
  [Operation.NotEquivalent]: 'opNotEquivalent',
  [Operation.LessThan]: 'opLessThan',
  [Operation.Greater]: 'opGreater',
  [Operation.LessOrEqual]: 'opLessOrEqual',
  [Operation.GreaterOrEqual]: 'opGreaterOrEqual',
  [Operation.Union]: 'opUnion',
  [Operation.In]: 'opIn',
  [Operation.MemberOf]: 'opMemberOf',
  [Operation.Contains]: 'opContains',
  [Operation.Or]: 'opOr',
  [Operation.And]: 'opAnd',
  [Operation.Xor]: 'opXor',
  [Operation.Implies]: 'opImplies',
  [Operation.Plus]: 'opPlus',
  [Operation.Times]: 'opTimes',
  [Operation.Minus]: 'opMinus',
  [Operation.Concatenate]: 'opConcatenate',
  [Operation.DivideBy]: 'opDivideBy',
  [Operation.Div]: 'opDiv',
  [Operation.Mod]: 'opMod',
  [Operation.Is]: 'opIs',
  [Operation.As]: 'opAs'
};

/**
 * Whether the time part of a date/time literal (hh, hh:mm, hh:mm:ss or hh:mm:ss.fff) is a time of day:
 * up to 23:59:59.999, or with 60 for the seconds (a leap second). What isn't in one of these forms is
 * left to the caller, as before (Java's isTimeOfDay)
 */
function isTimeOfDay(time) {
  const parts = time.split(':');
  if (parts.length > 3) {
    return true;
  }
  const max = [23, 59, 60]; // (60: a leap second, as FHIR allows in time, dateTime and instant)
  for (let i = 0; i < parts.length; i++) {
    let part = parts[i];
    if (i === 2 && part.includes('.')) {
      part = part.substring(0, part.indexOf('.'));
    }
    const digit = (ch) => ch >= '0' && ch <= '9';
    if (part.length !== 2 || !digit(part.charAt(0)) || !digit(part.charAt(1))) {
      return true;
    }
    if (Number(part) > max[i]) {
      return false;
    }
  }
  return true;
}

/** A decimal written out, unless it's too big to (then with an exponent), as Java's decimalToString */
const decimalToString = (value) => (value.precision() < 1000 && Math.abs(value.scale()) < 1000 ? value.toPlainString() : value.toString());

/** As Java's IdType.getIdPart */
function idPart(v) {
  let s = v;
  const h = s.indexOf('/_history/');
  if (h >= 0) {
    s = s.substring(0, h);
  }
  return s.includes('/') ? s.substring(s.lastIndexOf('/') + 1) : s;
}

const typeTail = (t) => (t && t.includes('/') ? t.substring(t.lastIndexOf('/') + 1) : t);

/**
 * Put the methods on the engine's class (and the functions' too). Where the type checking has a
 * method of the same name (Java overloads them: ExecutionTypeContext or ExecutionContext), the
 * one called is chosen by the context it's given
 */
function install(FHIRPathEngine) {
  const proto = FHIRPathEngine.prototype;
  for (const [name, fn] of Object.entries(methods)) {
    const checking = Object.prototype.hasOwnProperty.call(proto, name) ? proto[name] : null;
    proto[name] = checking == null ? fn : function overloaded(context, ...rest) {
      return context instanceof ExecutionContext ? fn.call(this, context, ...rest) : checking.call(this, context, ...rest);
    };
  }
  require('./fhirpath-operators').install(FHIRPathEngine);
  require('./fhirpath-functions').install(FHIRPathEngine);
  require('./fhirpath-strings').install(FHIRPathEngine);
  require('./fhirpath-conversions').install(FHIRPathEngine);
  require('./fhirpath-documents').install(FHIRPathEngine);
}

module.exports = { install, ExecutionContext, Equality, NotImplementedError, FHIR_TYPES_STRING };
