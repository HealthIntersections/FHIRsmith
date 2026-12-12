//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The sling's evaluator (./sling.js) for the port of the Java FHIRPath engine
 * (library/fhir/fhirpath): it evaluates over the element model (library/fhir/element-model.js),
 * with the host services Java's FHIRPathTests has (the terminology functions), and the time limit
 * the sling asks for.
 *
 * @module tests/helpers/fhirpath-sling/port-evaluator
 */

const fs = require('fs');
const path = require('path');
const { FHIRPathEngine } = require('../../../library/fhir/fhirpath/fhirpath-engine');
const { BaseHostServices, TERMINOLOGY_FUNCTIONS } = require('../../../library/fhir/fhirpath/base-host-services');
const { Element } = require('../../../library/fhir/element-model');
const { UcumService } = require('../../../tx/library/ucum-service');

let ucumService = null;

/** The UCUM service (loaded once: it's slow to load) */
function ucum() {
  if (ucumService == null) {
    ucumService = new UcumService();
    ucumService.init(fs.readFileSync(path.join(__dirname, '../../../tx/data/ucum-essence.xml'), 'utf8'));
  }
  return ucumService;
}

const QUANTITY_TYPES = new Set(['Quantity', 'Age', 'Duration', 'Distance', 'Count', 'SimpleQuantity', 'MoneyQuantity']);

class PortEvaluator {
  constructor() {
    this.name = 'port';
    this.structures = null;
    // the root element of each input, so that the same JSON is the same element
    this.roots = new WeakMap();
  }

  /** The sling's context: the R6 StructureDefinitions */
  prepare({ structures }) {
    this.structures = structures;
  }

  makeEngine(settings) {
    const engine = new FHIRPathEngine(this.structures, { maxExecutionMillis: settings.maxExecutionMillis });
    const hs = new BaseHostServices();
    for (const f of TERMINOLOGY_FUNCTIONS) {
      hs.registerFunction(f);
    }
    engine.setHostServices(hs);
    engine.services.ucum = ucum();
    engine.setAllowPolymorphicNames(!!settings.allowPolymorphicNames);
    return engine;
  }

  /** The element for an input (its JSON) */
  root(json) {
    if (json == null) {
      return null;
    }
    if (!this.roots.has(json)) {
      this.roots.set(json, Element.fromResource(json, this.structures));
    }
    return this.roots.get(json);
  }

  async evaluate(focus, expression, node, settings) {
    const engine = this.makeEngine(settings);
    const resource = this.root(settings.resource);
    const base = focus == null ? null : focus instanceof Element ? focus : this.root(focus);
    return engine.evaluate(base, node, { focusResource: resource, rootResource: resource });
  }

  outcomes(items) {
    return items.map(item => {
      const type = item.fhirType();
      if (QUANTITY_TYPES.has(type)) {
        return { type, primitive: false, quantity: quantityOf(item) };
      }
      const primitive = item.isPrimitive() && item.hasValue();
      return { type, primitive, value: item.primitiveValue(), fpValue: item.fpValue() };
    });
  }
}

/** A quantity: { value, unit, code, system } (a System Quantity, or a Quantity element) */
function quantityOf(item) {
  if (item.isSystem()) {
    const q = item.value;
    return { value: q.value != null ? q.value.toString() : null, unit: q.unit, code: q.code, system: q.system };
  }
  const child = (n) => {
    const c = item.getChildrenByName(n)[0];
    return c ? c.primitiveValue() : null;
  };
  return { value: child('value'), unit: child('unit'), code: child('code'), system: child('system') };
}

module.exports = { PortEvaluator };
