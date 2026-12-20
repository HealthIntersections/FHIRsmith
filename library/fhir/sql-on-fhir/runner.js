//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Runs SQL on FHIR ViewDefinitions (https://sql-on-fhir.org) over FHIR resources, producing rows
 * in a storage (JSON, SQLite, CSV, or one of your own). A port of the Runner in org.hl7.fhir.core
 * (org.hl7.fhir.services.sql.Runner), on the port of its FHIRPath engine (library/fhir/fhirpath)
 * over the element model (library/fhir/element-model.js).
 *
 * The runner is given:
 *   - structures: the StructureDefinitions of the FHIR version of the resources
 *     (library/fhir/structure-definition-context.js; see loadCoreStructures there)
 *   - a provider: where the resources come from, and how references are resolved
 *       fetch(resourceType) -> array | iterable | async iterable (or a promise of one)
 *       resolveReference(rootResource, reference, resourceType) -> resource | null (or a promise
 *         of one). rootResource is the resource being processed, so contained (#id) and
 *         Bundle-local references can be resolved.
 *   - a storage: where the rows go (see storage-json.js for the interface)
 *
 * Then either run a view as a batch:
 *     await runner.execute(viewDefinition)
 * or trickle resources through it:
 *     const wc = runner.prepare(viewDefinition);
 *     for (...) await runner.processResource(wc, resource);
 *     await runner.finish(wc);
 *
 * Resources are plain FHIR JSON (read with library/fhir/fhir-json.js, decimals keep their
 * precision). The ViewDefinition is checked for structure, not types (see view-definition.js).
 *
 * The engine's host services are the runner, as in Java: %rowIndex and the view's constants,
 * getResourceKey() and getReferenceKey(), and the functions passed in (which may be asynchronous:
 * the IPS module's value set functions, say). Beyond Java's runner:
 *   - resolve() resolves through the provider (in a Bundle, contained resources...), with no
 *     stub targets
 *   - with a terminology service (options.terminology: the engine's, e.g.
 *     library/fhir/fhirpath/tx-server-terminology.js over a server), memberOf() and the
 *     %terminologies functions; without one, memberOf() is an error, and %terminologies unknown
 *   - with a UCUM service (options.ucum: tx/library/ucum-service.js), quantities in different
 *     units compare and convert
 *   - trace() writes to the console (or options.logger)
 * conformsTo() is an error, as in Java.
 */

const { FHIRPathEngine, FHIRPathConstantEvaluationMode } = require('../fhirpath/fhirpath-engine');
const { BaseHostServices, TERMINOLOGY_FUNCTIONS } = require('../fhirpath/base-host-services');
const { CollectionStatus } = require('../fhirpath/expression-node');
const { TypeDetails } = require('../fhirpath/type-details');
const { Element } = require('../element-model');
const { prepareView, SOF_FUNCTIONS } = require('./view-definition');
const { Cell, toValue, valueForColumn } = require('./model');
const { addAll } = require('../../utils/utilities');

class Runner {
  /**
   * @param {Object} options
   * @param {Object} options.structures - the StructureDefinitions (library/fhir/structure-definition-context.js)
   * @param {Object} options.provider - see above
   * @param {Object} options.storage - see storage-json.js
   * @param {Object[]} [options.functions] - more FHIRPath functions, as the engine's host functions
   *   (library/fhir/fhirpath/base-host-services.js): { name, details: {minParameters, maxParameters},
   *   check(engine, appContext, frame, focus, parameters) (optional), execute(engine, appContext, frame, focus, parameters) (async) }
   * @param {Object} [options.terminology] - the engine's terminology service (claude/js-validator-design.md 3.6.1)
   * @param {Object} [options.ucum] - the UCUM service (tx/library/ucum-service.js)
   * @param {{log: function(string, Element[])}} [options.logger] - where trace() goes (default: the console)
   * @param {number} [options.maxExecutionMillis] - how long one evaluation may take (default 60 seconds)
   * @param {number} [options.maxRepeatDepth=100] - how deep a repeat may go (guards against cyclical repeat paths such as $this)
   * @param {number} [options.maxRepeatNodes=100000] - how many nodes a repeat may collect (guards against paths such as descendants())
   * @param {function} [options.observer] - called with (resource, total, cursor) as each resource is processed
   */
  constructor(options) {
    if (!options || !options.structures) {
      throw new Error('No structures provided');
    }
    this.structures = options.structures;
    this.provider = options.provider || null;
    this.storage = options.storage || null;
    this.functions = new Map((options.functions || []).map(f => [f.name, f]));
    this.observer = options.observer || null;
    this.setMaxRepeatDepth(options.maxRepeatDepth || 100);
    this.setMaxRepeatNodes(options.maxRepeatNodes || 100000);

    this.logger = options.logger || null;
    // %terminologies and its functions, when there's a terminology service
    this.terminologyHost = null;
    if (options.terminology) {
      this.terminologyHost = new BaseHostServices();
      for (const f of TERMINOLOGY_FUNCTIONS) {
        this.terminologyHost.registerFunction(f);
      }
    }

    this.engine = new FHIRPathEngine(this.structures, { maxExecutionMillis: options.maxExecutionMillis });
    this.engine.setHostServices(this);
    this.engine.getSettings().emitSQLonFHIRWarning = true;
    if (options.terminology) {
      this.engine.services.terminology = options.terminology;
    }
    if (options.ucum) {
      this.engine.services.ucum = options.ucum;
    }
    // the resources resolve() has made elements of, so the same one is the same element
    this.resolved = new WeakMap();

    // getReferenceKey() keys, per reference and type specifier: the same Reference can be asked
    // for getReferenceKey(), getReferenceKey(Patient) and getReferenceKey(Observation) in one
    // view, and those need not resolve to the same target - or to a target at all.
    this.referenceKeys = new WeakMap();
    this.resourceKeys = new WeakMap();
    this.resCount = 0;
  }

  setMaxRepeatDepth(value) {
    if (!(value >= 1)) {
      throw new Error('maxRepeatDepth must be at least 1');
    }
    this.maxRepeatDepth = value;
  }

  setMaxRepeatNodes(value) {
    if (!(value >= 1)) {
      throw new Error('maxRepeatNodes must be at least 1');
    }
    this.maxRepeatNodes = value;
  }

  /**
   * Checks and parses a view and creates its store. Throws a ViewDefinitionError if the view
   * cannot run.
   * @returns {Object} the work context, for processResource and finish
   */
  prepare(viewDefinition, path) {
    if (!this.storage) {
      throw new Error('No storage provided');
    }
    if (!viewDefinition) {
      throw new Error('No viewDefinition provided');
    }
    const view = prepareView(viewDefinition, {
      structures: this.structures,
      resolveFunction: (name) => this.resolveFunction(this.engine, name),
      hostConstants: this.terminologyHost ? ['terminologies'] : [],
      needsName: !!this.storage.needsName,
      path: path || 'ViewDefinition'
    });
    const store = this.storage.createStore(view.name, view.columns);
    return { view, store };
  }

  /**
   * Runs a view over everything the provider has of its resource type.
   */
  async execute(viewDefinition, path) {
    if (!this.provider) {
      throw new Error('No provider provided');
    }
    const wc = this.prepare(viewDefinition, path);
    let ok = false;
    try {
      const data = await this.provider.fetch(wc.view.resourceName);
      const total = Array.isArray(data) ? data.length : -1;
      let i = 0;
      for await (const resource of data) {
        if (this.observer) {
          this.observer(resource, total, i);
        }
        await this.processRows(wc, resource);
        i++;
      }
      ok = true;
    } finally {
      await this.finish(wc, ok);
    }
  }

  /**
   * Trickle mode: processes one resource. A resource of another type than the view's produces no rows.
   */
  async processResource(wc, resource) {
    if (this.observer) {
      this.observer(resource, -1, this.resCount);
    }
    await this.processRows(wc, resource);
    this.resCount++;
    if (wc.store && typeof wc.store.flush === 'function') {
      await wc.store.flush();
    }
  }

  /**
   * @param {Object} wc - the work context from prepare
   * @param {boolean} [ok=true] - false when the run failed, so a storage can discard what it has
   */
  async finish(wc, ok = true) {
    await this.storage.finish(wc.store, ok);
  }

  async processRows(wc, resource) {
    const view = wc.view;
    // Spec, "Process a Resource" step 1: a resource of another type emits nothing. Batch mode
    // fetches by type, but trickle mode hands over whatever the caller has.
    if (!resource || resource.resourceType !== view.resourceName) {
      return;
    }
    const root = Element.fromResource(resource, this.structures);
    // The resource is row 0 of its own scope: %rowIndex is 0 until a select starts iterating.
    const ctx = this.newContext(view, root, 0);
    for (const w of view.where) {
      const result = await this.engine.evaluate(this.engine.newFrame(), root, w.fn, { appContext: ctx, focusResource: root, rootResource: root });
      if (!this.asBoolean(w, result)) {
        return;
      }
    }
    let rows = [new Map()];
    for (const select of view.selects) {
      rows = await this.executeSelect(ctx, select, root, rows);
    }
    for (const row of rows) {
      await this.storage.addRow(wc.store, view.columns.map(c => row.get(c.name.toLowerCase()) || new Cell(c)));
    }
  }

  asBoolean(where, result) {
    if (result.length === 0) {
      return false;
    }
    const v = result.length === 1 ? toValue(result[0]) : null;
    if (v && v.kind === 'boolean') {
      return v.value;
    }
    throw new Error(`A where path must return a boolean, but the expression ${where.path} returned ${describe(result)}`);
  }

  /** The appContext of an evaluation (Java's Runner.ExecutionContext) */
  newContext(view, root, rowIndex) {
    return { view, root, rowIndex };
  }

  withRowIndex(ctx, rowIndex) {
    return this.newContext(ctx.view, ctx.root, rowIndex);
  }

  async evaluate(ctx, focus, fn) {
    // focus is the resource, a node from an earlier evaluation, or null for the synthetic row of an
    // empty forEachOrNull - which still evaluates, so %rowIndex resolves and paths give nothing.
    // A frame per evaluation: a runner can process resources at the same time
    return this.engine.evaluate(this.engine.newFrame(), focus, fn, { appContext: ctx });
  }

  /**
   * Rows are Maps of lower-case column name -> Cell. Returns the rows after this select.
   */
  async executeSelect(ctx, select, focusBase, rows) {
    let focus;
    // An iterating select opens a new %rowIndex scope, numbering the elements it produces. A
    // select without one leaves the enclosing scope in place.
    let iterates = true;
    if (select.forEach) {
      focus = await this.evaluate(ctx, focusBase, select.forEach);
    } else if (select.forEachOrNull) {
      focus = await this.evaluate(ctx, focusBase, select.forEachOrNull);
      // One synthetic null row when the collection is empty, so %rowIndex still resolves to 0 and
      // other paths give null cells
      if (focus.length === 0) {
        focus = [null];
      }
    } else if (select.repeat) {
      // the index runs over the flattened traversal, not over each level of it
      focus = await this.executeRepeat(ctx, select, focusBase);
    } else {
      iterates = false;
      focus = [focusBase];
    }

    const result = [];
    let idx = 0;
    for (const f of focus) {
      const fctx = iterates ? this.withRowIndex(ctx, idx) : ctx;
      let rowsToAdd = rows.map(cloneRow);

      for (const column of select.columns) {
        await this.executeColumn(fctx, column, f, rowsToAdd);
      }

      if (f !== null) {
        for (const sub of select.selects) {
          rowsToAdd = await this.executeSelect(fctx, sub, f, rowsToAdd);
        }
        rowsToAdd = await this.executeUnionAll(fctx, select.unionAll, f, rowsToAdd);
      } else {
        // The synthetic null row of an empty forEachOrNull does not descend into nested selects or
        // unions: they would clear the pending rows and add nothing back, swallowing the null row.
        // Instead every column declared under this select gets a null cell.
        for (const row of rowsToAdd) {
          for (const c of select.allColumns) {
            const key = c.name.toLowerCase();
            if (!row.has(key)) {
              row.set(key, new Cell(c));
            }
          }
        }
      }
      addAll(result, rowsToAdd);
      idx++;
    }
    return result;
  }

  async executeUnionAll(ctx, unionList, focus, rows) {
    if (unionList.length === 0) {
      return rows;
    }
    const result = [];
    for (const union of unionList) {
      addAll(result, await this.executeSelect(ctx, union, focus, rows));
    }
    return result;
  }

  /**
   * Collects the nodes matched by the repeat directive, depth-first. The root node is not
   * included; a node reached by more than one path is added once per path, as in the spec
   * algorithm and the reference implementation. Recursion is bounded so that a cyclical path such
   * as $this, or a path whose output grows exponentially with depth such as descendants(), fails
   * rather than running away.
   */
  async executeRepeat(ctx, select, focus) {
    const result = [];
    if (select.repeat && focus !== null) {
      await this.expandRepeat(ctx, focus, select.repeat, result, 0);
    }
    return result;
  }

  async expandRepeat(ctx, b, fns, result, depth) {
    if (depth >= this.maxRepeatDepth) {
      throw new Error(`ViewDefinition repeat reached the maximum nesting depth of ${this.maxRepeatDepth}; ` +
        'the repeat expressions are likely cyclical (for example, a path that matches its own result)');
    }
    for (const fn of fns) {
      for (const child of await this.evaluate(ctx, b, fn)) {
        if (result.length >= this.maxRepeatNodes) {
          throw new Error(`ViewDefinition repeat produced more than ${this.maxRepeatNodes} nodes; ` +
            'constrain the repeat expressions or raise the configured limit');
        }
        result.push(child);
        await this.expandRepeat(ctx, child, fns, result, depth + 1);
      }
    }
  }

  async executeColumn(ctx, pc, focus, rows) {
    const values = [];
    for (const item of await this.evaluate(ctx, focus, pc.fn)) {
      const v = toValue(item);
      if (v) {
        values.push(valueForColumn(pc.column, v));
      }
    }
    const key = pc.column.name.toLowerCase();
    for (const row of rows) {
      let cell = row.get(key);
      if (!cell) {
        cell = new Cell(pc.column);
        row.set(key, cell);
      }
      if (values.length > 0) {
        if (values.length + cell.values.length > 1 && !cell.column.collection) {
          throw new Error(`The column ${cell.column.name} is not allowed multiple values, but at least one row has multiple values`);
        }
        addAll(cell.values, values);
      }
    }
  }

  // --- the engine's host services (Java's Runner implements IHostApplicationServices) --------

  resolveConstantType(engine, appContext, frame, name, mode) {
    if (mode === FHIRPathConstantEvaluationMode.EXPLICIT) {
      if (name === 'rowIndex') {
        return new TypeDetails(CollectionStatus.SINGLETON, 'integer');
      }
      const c = appContext && appContext.view ? appContext.view.constants[name] : undefined;
      if (c) {
        return new TypeDetails(CollectionStatus.SINGLETON, c.fhirType());
      }
    }
    return null;
  }

  async resolveConstant(engine, appContext, frame, name, mode) {
    if (mode === FHIRPathConstantEvaluationMode.EXPLICIT) {
      if (name === 'rowIndex') {
        return [Element.system('Integer', appContext ? appContext.rowIndex : 0)];
      }
      const c = appContext && appContext.view ? appContext.view.constants[name] : undefined;
      if (c) {
        return [c];
      }
      if (name === 'terminologies' && this.terminologyHost) {
        return this.terminologyHost.resolveConstant(engine, appContext, frame, name, mode);
      }
    }
    return [];
  }

  /** a function the host has: SQL on FHIR's, the caller's, or (with a terminology service) %terminologies' */
  hostFunction(functionName) {
    if (this.functions.has(functionName)) {
      return this.functions.get(functionName);
    }
    return this.terminologyHost ? this.terminologyHost.functions.get(functionName) || null : null;
  }

  resolveFunction(engine, functionName) {
    if (SOF_FUNCTIONS[functionName]) {
      return SOF_FUNCTIONS[functionName];
    }
    const f = this.hostFunction(functionName);
    return f ? f.details : null;
  }

  checkFunction(engine, appContext, frame, functionName, focus, parameters) {
    if (SOF_FUNCTIONS[functionName]) {
      return new TypeDetails(CollectionStatus.SINGLETON, 'string');
    }
    const f = this.hostFunction(functionName);
    if (f && f.check) {
      return f.check(engine, appContext, frame, focus, parameters);
    }
    throw new Error('Unknown function ' + functionName);
  }

  async executeFunction(engine, appContext, frame, focus, functionName, parameters) {
    switch (functionName) {
      case 'getResourceKey':
        return this.executeResourceKey(appContext, focus);
      case 'getReferenceKey':
        return this.executeReferenceKey(appContext, focus, parameters);
      default: {
        const f = this.hostFunction(functionName);
        if (f && f.execute) {
          return f.execute(engine, appContext, frame, focus, parameters);
        }
        throw new Error('Unknown function ' + functionName);
      }
    }
  }

  paramIsType(name, index) {
    return name === 'getReferenceKey' && index === 0;
  }

  /**
   * resolve(): the provider's target for the reference, looked for from the resource the
   * reference is in (so a relative reference in a Bundle entry resolves against the entry's
   * fullUrl), with no stub targets. Nothing when there's no provider, or no target.
   */
  async resolveReference(engine, appContext, frame, url, identifier, refContext) {
    if (!url || !this.provider) {
      return null;
    }
    const from = (refContext && refContext.getResource()) || (appContext ? appContext.root : null);
    const target = await this.provider.resolveReference(from ? from.json : null, url, null, { stubs: false });
    if (!target || typeof target !== 'object' || typeof target.resourceType !== 'string') {
      return null;
    }
    let e = this.resolved.get(target);
    if (!e) {
      e = Element.fromResource(target, this.structures);
      this.resolved.set(target, e);
    }
    return e;
  }

  /** The resource whose contained resources a #id reference is to: the one it's in, or that one's container */
  findContainingResource(appContext, item) {
    let res = item ? item.getResource() : null;
    if (res && res.name === 'contained' && res.parent) {
      res = res.parent.getResource();
    }
    return res;
  }

  conformsToProfile() {
    throw new Error('The SQL on FHIR runner does not support the FHIRPath function conformsTo()');
  }

  /** (only used with no terminology service: one given takes the engine's terminology place) */
  resolveValueSet() {
    throw new Error('The SQL on FHIR runner has no terminology service, for the FHIRPath function memberOf()');
  }

  /** trace(): to the logger, or the console */
  log(name, items) {
    const text = items.map(b => this.engine.convertItemToString(b)).join(',');
    if (this.logger) {
      this.logger.log(name, items, text);
    } else {
      console.log(`SQL on FHIR trace: ${name}: ${text}`); // eslint-disable-line no-console -- reviewed: trace() is asked to write to the console
    }
    return true;
  }

  // --- getResourceKey() and getReferenceKey() ----------------------------------------------

  executeResourceKey(ctx, focus) {
    const result = [];
    const root = ctx && ctx.root ? ctx.root.json : null;
    for (const node of focus) {
      const res = node.isSystem() ? null : node.json;
      if (res && typeof res === 'object') {
        let key = this.resourceKeys.get(res);
        if (key === undefined) {
          key = this.storage.getKeyForSourceResource(res, root);
          if (key === null || key === undefined) {
            throw new Error(`Unidentified resource: ${res.resourceType}/${res.id}`);
          }
          this.resourceKeys.set(res, key);
        }
        result.push(Element.system('String', key));
      }
    }
    return result;
  }

  async executeReferenceKey(ctx, focus, parameters) {
    let rt = parameters.length > 0 && parameters[0].length > 0 ? parameters[0][0].primitiveValue() : null;
    if (rt && rt.startsWith('FHIR.')) {
      rt = rt.substring(5);
    }
    const root = ctx && ctx.root ? ctx.root.json : null;
    const result = [];
    for (const node of focus) {
      let ref;
      let cacheOn = null;
      if (node.fhirType() === 'Reference') {
        const r = node.getChildrenByName('reference')[0];
        ref = r ? r.primitiveValue() : null;
        cacheOn = node.json;
      } else if (node.isPrimitive()) {
        ref = node.primitiveValue();
      } else {
        throw new Error('Unable to generate a reference key based on a ' + node.fhirType());
      }
      if (!ref) {
        continue;
      }
      const slot = rt || '';
      const cache = cacheOn ? this.referenceKeys.get(cacheOn) : null;
      let key;
      if (cache && cache.has(slot)) {
        key = cache.get(slot);
      } else {
        const target = this.provider ? await this.provider.resolveReference(root, ref, rt) : null;
        key = target ? this.storage.getKeyForTargetResource(target, root) : null;
        if (target && (key === null || key === undefined)) {
          throw new Error(`Unidentified resource: ${target.resourceType}/${target.id}`);
        }
        if (cacheOn) {
          let c = this.referenceKeys.get(cacheOn);
          if (!c) {
            c = new Map();
            this.referenceKeys.set(cacheOn, c);
          }
          c.set(slot, key);
        }
      }
      if (key !== null && key !== undefined) {
        result.push(Element.system('String', key));
      }
    }
    return result;
  }
}

function cloneRow(row) {
  const r = new Map();
  for (const [k, cell] of row) {
    r.set(k, cell.copy());
  }
  return r;
}

function describe(result) {
  return result.map(r => {
    const v = toValue(r);
    return v ? `${v.type} ${typeof v.value === 'object' ? JSON.stringify(v.value) : String(v.value)}` : String(r);
  }).join(', ') || 'nothing';
}

module.exports = { Runner };
