//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath functions: a port of the Java FHIRPathEngine's func* methods (the R6 engine,
 * org.hl7.fhir.services.fhirpath.FHIRPathEngine, core commit 51c48e6c9c), as methods on the
 * engine's class, each named as Java's (funcEmpty for Function.Empty). fhirpath-execute.js calls
 * them; a function with no method here isn't ported yet.
 *
 * Each is func<Name>(context, focus, exp), async where it evaluates its parameters.
 *
 * @module library/fhir/fhirpath/fhirpath-functions
 */

const { Element } = require('../element-model');
const { equalsDeep, capitalize } = require('./fhirpath-operators');
const { addAll } = require('../../utils/utilities');

/** As Java's MAX_REPEAT_ROUNDS: repeat() stops with an error after this many */
const MAX_REPEAT_ROUNDS = 1000;

/** As Java's Base.isEmpty: no value, and no children (a System value is never empty) */
function isEmpty(e) {
  if (e == null) {
    return true;
  }
  if (e.isSystem()) {
    return false;
  }
  return !e.hasValue() && e.getChildren().every(isEmpty);
}

/**
 * Whether an item counts for exists() and empty() (Java's isPresent). An element with no value and
 * no children does not: one may be there that the content never had (and an element must have a
 * value or children: ele-1). No rule says a resource has to have content, so a resource that is
 * there counts, whatever is in it
 */
function isPresent(item) {
  if (item == null) {
    return false;
  }
  if (item.isResource()) {
    return true;
  }
  return !isEmpty(item);
}

const methods = {

  /** $this as a collection (Java's baseToList(context.thisItem)): what most parameters are evaluated on */
  thisList(context) {
    return context.thisItem == null ? [] : [context.thisItem];
  },

  /**
   * Keys for the items of two lists (equalityKeys, of both together), as two sets of keys and
   * the first list's keys in order, or null if they have to be compared pair by pair
   */
  keysOfBoth(a, b) {
    const keys = this.equalityKeys(a.concat(b));
    if (keys == null) {
      return null;
    }
    return { a: keys.slice(0, a.length), aSet: new Set(keys.slice(0, a.length)), bSet: new Set(keys.slice(a.length)) };
  },

  /** Whether the item is in the list, by FHIRPath equality (Java's doContains) */
  doContains(list, item) {
    return list.some(test => this.doEquals(test, item) === true);
  },

  // ---- existence ------------------------------------------------------------------------------

  funcEmpty(context, focus) {
    return this.makeBoolean(!focus.some(isPresent));
  },

  async funcExists(context, focus, exp) {
    let index = 0; // $index: the position of the item in the focus
    let empty = true;
    for (const f of focus) {
      if (exp.parameters.length === 1) {
        const v = this.asBool(context, await this.execute(this.changeThis(context, f).setIndex(index++), [f], exp.parameters[0], true), exp);
        if (v === 'True') {
          empty = false;
        }
      } else if (isPresent(f)) {
        empty = false;
      }
    }
    return this.makeBoolean(!empty);
  },

  funcNot(context, focus, exp) {
    const v = this.asBool(context, focus, exp);
    return v === 'Null' ? [] : this.makeBoolean(v !== 'True');
  },

  funcCount(context, focus) {
    return [Element.system('Integer', focus.length)];
  },

  async funcAll(context, focus, exp) {
    let index = 0; // $index: the position of the item in the focus
    for (const item of focus) {
      const eq = exp.parameters.length === 1
        ? this.asBool(context, await this.execute(this.changeThis(context, item).setIndex(index++), [item], exp.parameters[0], true), exp)
        : this.asBoolItem(item, true);
      if (eq !== 'True') {
        return this.makeBoolean(false);
      }
    }
    return this.makeBoolean(true);
  },

  /** allTrue, anyTrue, allFalse, anyFalse: whether all (or any) of the items are want */
  async boolAggregate(context, focus, exp, want, all) {
    for (const item of focus) {
      let v;
      if (exp.parameters.length === 1) {
        // (as Java, the parameter is evaluated with the context's $this)
        v = this.asBool(context, await this.execute(context, [item], exp.parameters[0], true), exp);
      } else {
        if (!this.isBooleanPrimitive(item)) {
          throw new Error(`Unable to convert '${this.convertItemToString(item)}' to a boolean`);
        }
        v = this.asBoolItem(item, true);
      }
      if (all && v !== want) {
        return this.makeBoolean(false);
      }
      if (!all && v === want) {
        return this.makeBoolean(true);
      }
    }
    return this.makeBoolean(all);
  },

  funcAllTrue(context, focus, exp) {
    return this.boolAggregate(context, focus, exp, 'True', true);
  },

  funcAnyTrue(context, focus, exp) {
    return this.boolAggregate(context, focus, exp, 'True', false);
  },

  funcAllFalse(context, focus, exp) {
    return this.boolAggregate(context, focus, exp, 'False', true);
  },

  funcAnyFalse(context, focus, exp) {
    return this.boolAggregate(context, focus, exp, 'False', false);
  },

  async funcSubsetOf(context, focus, exp) {
    const target = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    const keys = this.keysOfBoth(focus, target);
    if (keys != null) {
      this.checkLimits(context, exp, null, focus.length + target.length);
      return this.makeBoolean(keys.a.every(k => keys.bSet.has(k)));
    }
    for (const item of focus) {
      this.checkLimits(context, exp, null, target.length);
      if (!this.doContains(target, item)) {
        return this.makeBoolean(false);
      }
    }
    return this.makeBoolean(true);
  },

  async funcSupersetOf(context, focus, exp) {
    const target = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    const keys = this.keysOfBoth(focus, target);
    if (keys != null) {
      this.checkLimits(context, exp, null, focus.length + target.length);
      return this.makeBoolean([...keys.bSet].every(k => keys.aSet.has(k)));
    }
    for (const item of target) {
      this.checkLimits(context, exp, null, focus.length);
      if (!this.doContains(focus, item)) {
        return this.makeBoolean(false);
      }
    }
    return this.makeBoolean(true);
  },

  /** Whether no two items are equal (empty if any comparison is) */
  funcIsDistinct(context, focus, exp) {
    if (focus.length <= 1) {
      return this.makeBoolean(true);
    }
    const keys = this.equalityKeys(focus);
    if (keys != null) {
      this.checkLimits(context, exp, null, focus.length);
      return this.makeBoolean(new Set(keys).size === keys.length);
    }
    let distinct = true;
    for (let i = 0; i < focus.length; i++) {
      this.checkLimits(context, exp, null, focus.length - i);
      for (let j = i + 1; j < focus.length; j++) {
        const eq = this.doEquals(focus[j], focus[i]);
        if (eq == null) {
          return [];
        } else if (eq === true) {
          distinct = false;
          break;
        }
      }
    }
    return this.makeBoolean(distinct);
  },

  // ---- filtering and projection ---------------------------------------------------------------

  async funcWhere(context, focus, exp) {
    let index = 0; // $index: the position of the item in the focus
    const result = [];
    for (const item of focus) {
      const v = this.asBool(context, await this.execute(this.changeThis(context, item).setIndex(index++), [item], exp.parameters[0], true), exp);
      if (v === 'True') {
        result.push(item);
      }
    }
    return result;
  },

  async funcSelect(context, focus, exp) {
    const result = [];
    let i = 0;
    for (const item of focus) {
      addAll(result, await this.execute(this.changeThis(context, item).setIndex(i), [item], exp.parameters[0], true));
      this.checkLimits(context, exp, result);
      i++;
    }
    return result;
  },

  async funcRepeat(context, focus, exp) {
    const result = [];
    let current = [...focus];
    let rounds = 0;
    let more = true;
    while (more) {
      rounds++;
      if (rounds > MAX_REPEAT_ROUNDS) {
        throw this.makeException(context.frame, exp, 'FHIRPATH_REPEAT_TOO_MANY_ROUNDS', String(MAX_REPEAT_ROUNDS));
      }
      const added = [];
      for (const item of current) {
        addAll(added, await this.execute(this.changeThis(context, item), [item], exp.parameters[0], true));
        this.checkLimits(context, exp, added);
      }
      more = false;
      current = [];
      for (const b of added) {
        this.checkLimits(context, exp, result, result.length);
        if (!result.some(t => equalsDeep(b, t))) {
          result.push(b);
          current.push(b);
          more = true;
        }
      }
    }
    return result;
  },

  async funcAggregate(context, focus, exp) {
    let total = [];
    if (exp.parameters.length > 1) {
      total = await this.execute(context, focus, exp.parameters[1], false);
    }
    for (const item of focus) {
      const c = this.changeThis(context, item);
      c.total = total;
      c.next();
      total = await this.execute(c, [], exp.parameters[0], true);
    }
    return total;
  },

  async funcIif(context, focus, exp) {
    if (focus.length > 1) {
      throw this.makeException(context.frame, exp, 'FHIRPATH_NO_COLLECTION', 'iif', focus.length);
    }
    const n1 = await this.execute(focus.length === 0 ? context : this.changeThis(context, focus[0]), focus, exp.parameters[0], true);
    if (this.asBool(context, n1, exp) === 'True') {
      return this.execute(context, focus, exp.parameters[1], true);
    } else if (exp.parameters.length < 3) {
      return [];
    }
    return this.execute(context, focus, exp.parameters[2], true);
  },

  async funcCoalesce(context, focus, exp) {
    for (const p of exp.parameters) {
      const pc = await this.execute(context, focus, p, true);
      if (pc.length > 0) {
        return pc;
      }
    }
    return [];
  },

  // ---- subsetting -----------------------------------------------------------------------------

  async funcItem(context, focus, exp) {
    const s = this.convertToString(await this.execute(context, this.thisList(context), exp.parameters[0], true));
    if (/^-?\d+$/.test(s)) {
      const i = Number(s);
      if (i >= 0 && i < focus.length) {
        return [focus[i]];
      }
    }
    return [];
  },

  funcSingle(context, focus, exp) {
    if (focus.length <= 1) {
      // (no items: empty)
      return focus;
    }
    throw this.makeException(context.frame, exp, 'FHIRPATH_NO_COLLECTION', 'single', focus.length);
  },

  funcFirst(context, focus) {
    return focus.length > 0 ? [focus[0]] : [];
  },

  funcLast(context, focus) {
    return focus.length > 0 ? [focus[focus.length - 1]] : [];
  },

  funcTail(context, focus) {
    return focus.slice(1);
  },

  /** The parameter as an int (Java's Integer.parseInt, which throws on anything else), or null if empty */
  async intParameter(context, exp, index) {
    const n = await this.execute(context, this.thisList(context), exp.parameters[index], true);
    if (n.length === 0) {
      return null;
    }
    const s = n[0].primitiveValue();
    if (s == null || !/^[+-]?\d+$/.test(s) || Math.abs(Number(s)) > 2147483647) {
      throw new Error(`For input string: "${s}"`);
    }
    return Number(s);
  },

  async funcSkip(context, focus, exp) {
    const i1 = await this.intParameter(context, exp, 0);
    return i1 == null ? [] : focus.slice(Math.max(i1, 0));
  },

  async funcTake(context, focus, exp) {
    const i1 = await this.intParameter(context, exp, 0);
    return i1 == null || i1 <= 0 ? [] : focus.slice(0, i1);
  },

  async funcIntersect(context, focus, exp) {
    const result = [];
    const other = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    const keys = this.keysOfBoth(focus, other);
    if (keys != null) {
      // the first of a set of equal items in focus, if other has one too
      const seen = new Set();
      for (let i = 0; i < focus.length; i++) {
        this.checkLimits(context, exp, result);
        const k = keys.a[i];
        if (!seen.has(k) && keys.bSet.has(k)) {
          seen.add(k);
          result.push(focus[i]);
        }
      }
      return result;
    }
    for (const item of focus) {
      this.checkLimits(context, exp, result, result.length + other.length);
      if (!this.doContains(result, item) && this.doContains(other, item)) {
        result.push(item);
      }
    }
    return result;
  },

  async funcExclude(context, focus, exp) {
    const result = [];
    const other = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    const keys = this.keysOfBoth(focus, other);
    if (keys != null) {
      for (let i = 0; i < focus.length; i++) {
        this.checkLimits(context, exp, result);
        if (!keys.bSet.has(keys.a[i])) {
          result.push(focus[i]);
        }
      }
      return result;
    }
    for (const item of focus) {
      this.checkLimits(context, exp, result, other.length);
      if (!this.doContains(other, item)) {
        result.push(item);
      }
    }
    return result;
  },

  /** As Java: of a set of equal items, the last is kept (empty if any comparison is) */
  funcDistinct(context, focus, exp) {
    if (focus.length <= 1) {
      return focus;
    }
    const keys = this.equalityKeys(focus);
    if (keys != null) {
      // the loop below keeps the last of a set of equal items, so walk backwards to keep the same ones, in the same order
      this.checkLimits(context, exp, null, focus.length);
      const seen = new Set();
      const kept = [];
      for (let i = focus.length - 1; i >= 0; i--) {
        if (!seen.has(keys[i])) {
          seen.add(keys[i]);
          kept.push(focus[i]);
        }
      }
      return kept.reverse();
    }
    const result = [];
    for (let i = 0; i < focus.length; i++) {
      this.checkLimits(context, exp, null, focus.length - i);
      let found = false;
      for (let j = i + 1; j < focus.length; j++) {
        const eq = this.doEquals(focus[j], focus[i]);
        if (eq == null) {
          return [];
        } else if (eq === true) {
          found = true;
          break;
        }
      }
      if (!found) {
        result.push(focus[i]);
      }
    }
    return result;
  },

  // ---- combining ------------------------------------------------------------------------------

  async funcUnion(context, focus, exp) {
    const other = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    return this.union(context, exp, focus, other);
  },

  async funcCombine(context, focus, exp) {
    return [...focus, ...await this.execute(context, this.thisList(context), exp.parameters[0], true)];
  },

  // ---- types ----------------------------------------------------------------------------------

  /** The type named by a function's parameter (a name, or two: FHIR.string) */
  typeNameParameter(exp) {
    const p = exp.parameters[0];
    return p.inner != null ? p.name + '.' + p.inner.name : p.name;
  },

  funcIs(context, focus, exp) {
    if (focus.length !== 1) {
      return [];
    }
    const texp = exp.parameters[0];
    if (texp.kind !== 'Name') {
      throw this.makeException(context.frame, exp, 'FHIRPATH_PARAM_WRONG', texp.kind, '0', 'is');
    }
    if (texp.inner != null && texp.inner.kind !== 'Name') {
      throw this.makeException(context.frame, exp, 'FHIRPATH_PARAM_WRONG', texp.kind, '1', 'is');
    }
    const rtn = this.resolveTypeName(context.frame, this.typeNameParameter(exp));
    if (rtn == null) {
      return this.makeBoolean(false);
    }
    const ns = rtn.substring(0, rtn.indexOf('.'));
    const n = rtn.substring(rtn.indexOf('.') + 1);
    const item = focus[0];
    if (ns === 'System') {
      if (!item.isSystem()) {
        return this.makeBoolean(false);
      }
      const t = capitalize(item.fhirType());
      return this.makeBoolean(n === t || (t === 'Date' && n === 'DateTime'));
    } else if (ns === 'FHIR') {
      // a System value isn't of a FHIR type (FHIR.string is not System.String)
      return this.makeBoolean(!item.isSystem() && this.isTypeOrDerived(item.fhirType(), n, true));
    }
    return this.makeBoolean(false);
  },

  funcAs(context, focus, exp) {
    const tn = this.typeNameParameter(exp);
    const rtn = this.resolveTypeName(context.frame, tn);
    if (rtn == null) {
      throw this.makeException(context.frame, null, 'FHIRPATH_INVALID_TYPE', tn);
    }
    if (!context.frame.settings.doNotEnforceAsSingletonRule && focus.length > 1) {
      throw this.makeException(context.frame, null, 'FHIRPATH_AS_COLLECTION', focus.length, String(exp));
    }
    return focus.filter(b => (rtn.startsWith('System.') || rtn.startsWith('FHIR.')) && this.isOfResolvedType(b, rtn, false));
  },

  funcOfType(context, focus, exp) {
    const tn = this.typeNameParameter(exp);
    const rtn = this.resolveTypeName(context.frame, tn);
    if (rtn == null) {
      throw this.makeException(context.frame, null, 'FHIRPATH_INVALID_TYPE', tn);
    }
    return focus.filter(b => this.isOfResolvedType(b, rtn, false));
  },

  /** As Java's ClassTypeInfo: System and the capitalised type for a System value, else FHIR and the type */
  funcType(context, focus) {
    return focus.map(item => Element.system('ClassInfo', item.isSystem()
      ? { namespace: 'System', name: capitalize(item.fhirType()) }
      : { namespace: 'FHIR', name: item.fhirType() }));
  },

  // ---- tree navigation ------------------------------------------------------------------------

  funcChildren(context, focus) {
    const result = [];
    for (const b of focus) {
      this.getChildrenByName(context.frame, b, '*', result);
    }
    return result;
  },

  funcDescendants(context, focus, exp) {
    const result = [];
    let current = [...focus];
    while (current.length > 0) {
      const added = [];
      for (const item of current) {
        this.getChildrenByName(context.frame, item, '*', added);
        this.checkLimits(context, exp, added);
      }
      addAll(result, added);
      this.checkLimits(context, exp, result);
      current = added;
    }
    return result;
  },

  // ---- utility --------------------------------------------------------------------------------

  async funcTrace(context, focus, exp) {
    const nl = await this.execute(context, this.thisList(context), exp.parameters[0], true);
    const name = nl[0].primitiveValue();
    if (exp.parameters.length === 2) {
      this.addToLog(context, name, await this.execute(context, this.thisList(context), exp.parameters[1], true));
    } else {
      this.addToLog(context, name, focus);
    }
    return focus;
  },

  async funcDefineVariable(context, focus, exp) {
    const nl = await this.execute(context, focus, exp.parameters[0], true);
    const name = nl[0].primitiveValue();
    const value = exp.parameters.length === 2 ? await this.execute(context, focus, exp.parameters[1], true) : focus;
    context.setDefinedVariable(name, value);
    return focus;
  },

  async funcCheck(context, focus, exp) {
    const n1 = await this.execute(context, focus, exp.parameters[0], true);
    if (!this.convertToBoolean(n1)) {
      const n2 = await this.execute(context, focus, exp.parameters[1], true);
      throw this.makeException(context.frame, exp, 'FHIRPATH_CHECK_FAILED', n2[0].primitiveValue());
    }
    return focus;
  },

  /**
   * trace() output: to the host's logger, if it takes it (log returns true), else to the frame's
   * trace log (frame.getTraceLog()), cut off at the string length limit
   */
  addToLog(context, name, contents) {
    const log = this.service('logger', 'log');
    if (log && log(name, contents)) {
      return;
    }
    const max = context.getExecutionLimits().getMaxStringLength();
    let s = context.frame.traceLog;
    if (max > 0 && s.length >= max) {
      return;
    }
    s += (s.length > 0 ? '; ' : '') + name + ': ' + contents.map(b => this.convertItemToString(b)).join(',');
    if (max > 0 && s.length > max) {
      s = s.substring(0, max) + '...';
    }
    context.frame.traceLog = s;
  }
};

function install(FHIRPathEngine) {
  Object.assign(FHIRPathEngine.prototype, methods);
}

module.exports = { install, isEmpty, MAX_REPEAT_ROUNDS };
