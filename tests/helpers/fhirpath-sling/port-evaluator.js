//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The sling's evaluator (./sling.js) for the port of the Java FHIRPath engine
 * (library/fhir/fhirpath): it evaluates over the element model (library/fhir/element-model.js),
 * with the host services Java's FHIRPathTests has (the terminology functions, conformsTo, a
 * resolveReference that can't), a small terminology service (TestTerminology), and the time limit
 * the sling asks for.
 *
 * @module tests/helpers/fhirpath-sling/port-evaluator
 */

const fs = require('fs');
const path = require('path');
const { FHIRPathEngine } = require('../../../library/fhir/fhirpath/fhirpath-engine');
const { BaseHostServices, TERMINOLOGY_FUNCTIONS } = require('../../../library/fhir/fhirpath/base-host-services');
const { Element } = require('../../../library/fhir/element-model');
const { sharedUcumService } = require('../../../tx/library/ucum-service');

/** The UCUM service (loaded once: it's slow to load) */
const ucum = sharedUcumService;

/**
 * A small terminology service for the tests (Java's tests use a real one), over the value sets,
 * code systems and concept maps in the packages. The tests that use it (memberOf(), the document
 * functions, %terminologies) are deliberately simple:
 *  - a code is in a value set when an include of it has the code's system (any system, for a bare
 *    code) and lists the code, or has the whole system and the code is in the code system (or the
 *    code system isn't in the packages). Anything else - filters, imported value sets - it can't tell
 *    (TOO_COSTLY)
 *  - an expansion is the listed codes, and every code of a whole code system
 *  - a translation is the concept map's targets for the code
 */
class TestTerminology {
  constructor(packageFolders) {
    this.valueSets = new Map();
    this.codeSystems = new Map();
    this.conceptMaps = new Map();
    const maps = { ValueSet: this.valueSets, CodeSystem: this.codeSystems, ConceptMap: this.conceptMaps };
    for (const folder of packageFolders) {
      const dir = fs.existsSync(path.join(folder, 'package')) ? path.join(folder, 'package') : folder;
      for (const f of fs.readdirSync(dir)) {
        const type = f.substring(0, f.indexOf('-'));
        if (maps[type] && f.endsWith('.json')) {
          const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
          if (r.url) {
            maps[type].set(r.url, r);
            if (r.version) {
              maps[type].set(r.url + '|' + r.version, r);
            }
          }
        }
      }
    }
  }

  resolveValueSet(engine, appContext, frame, url) {
    return this.valueSets.get(url) || null;
  }

  resolveConceptMap(engine, appContext, frame, url) {
    return this.conceptMaps.get(url) || null;
  }

  /** the codes of a code system (null if it isn't in the packages) */
  codesOf(system) {
    const cs = this.codeSystems.get(system);
    if (!cs) {
      return null;
    }
    const codes = [];
    const walk = (list) => {
      for (const c of list || []) {
        codes.push({ code: c.code, display: c.display });
        walk(c.concept);
      }
    };
    walk(cs.concept);
    return codes;
  }

  canTell(vs) {
    return !((vs.compose && vs.compose.include) || []).some(inc => inc.filter || inc.valueSet || !inc.system);
  }

  expand(engine, appContext, frame, vs) {
    if (!this.canTell(vs)) {
      return { ok: false, errorClass: 'TOO_COSTLY', message: 'The test terminology service can\'t expand this' };
    }
    const contains = [];
    for (const inc of vs.compose.include) {
      const codes = inc.concept || this.codesOf(inc.system);
      if (codes == null) {
        return { ok: false, errorClass: 'CODESYSTEM_UNSUPPORTED', message: `Unknown code system ${inc.system}` };
      }
      for (const c of codes) {
        contains.push({ system: inc.system, code: c.code, ...(c.display ? { display: c.display } : {}) });
      }
    }
    return { ok: true, valueSet: { ...vs, expansion: { timestamp: '2026-01-01T00:00:00Z', total: contains.length, contains } } };
  }

  /** coded: a code, Coding or CodeableConcept (an Element) */
  validateCode(engine, appContext, frame, coded, vs) {
    const value = (e, n) => {
      const c = e.getChildrenByName(n)[0];
      return c ? c.primitiveValue() : null;
    };
    let codings;
    if (coded.isPrimitive()) {
      codings = [{ system: null, code: coded.primitiveValue() }];
    } else {
      const list = coded.fhirType() === 'CodeableConcept' ? coded.getChildrenByName('coding') : [coded];
      codings = list.map(c => ({ system: value(c, 'system'), code: value(c, 'code') }));
    }
    if (!this.canTell(vs)) {
      return { ok: false, errorClass: 'TOO_COSTLY', message: 'The test terminology service can\'t tell' };
    }
    for (const c of codings) {
      for (const inc of vs.compose.include) {
        if (c.system != null && inc.system !== c.system) {
          continue;
        }
        const codes = inc.concept || this.codesOf(inc.system);
        const found = codes == null ? (c.system != null ? { code: c.code } : null) : codes.find(cc => cc.code === c.code);
        if (found) {
          return { ok: true, system: inc.system, code: c.code, display: found.display };
        }
      }
    }
    return { ok: false, message: 'Not in the value set' };
  }

  /** coded: a code or Coding (an Element): the concept map's targets for it, as $translate gives them */
  translate(engine, appContext, frame, coded, cm) {
    const value = (n) => {
      const c = coded.getChildrenByName(n)[0];
      return c ? c.primitiveValue() : null;
    };
    const system = coded.isPrimitive() ? null : value('system');
    const code = coded.isPrimitive() ? coded.primitiveValue() : value('code');
    const parameter = [];
    for (const g of cm.group || []) {
      if (system != null && g.source !== system) {
        continue;
      }
      for (const el of g.element || []) {
        if (el.code === code) {
          for (const t of el.target || []) {
            parameter.push({ name: 'match', part: [
              { name: 'relationship', valueCode: t.relationship },
              { name: 'concept', valueCoding: { system: g.target, code: t.code, ...(t.display ? { display: t.display } : {}) } }
            ] });
          }
        }
      }
    }
    return { resourceType: 'Parameters', parameter: [{ name: 'result', valueBoolean: parameter.length > 0 }, ...parameter] };
  }
}

const QUANTITY_TYPES = new Set(['Quantity', 'Age', 'Duration', 'Distance', 'Count', 'SimpleQuantity', 'MoneyQuantity']);

class PortEvaluator {
  constructor() {
    this.structures = null;
    // the root element of each input, so that the same JSON is the same element
    this.roots = new WeakMap();
  }

  /** The sling's context: the R6 StructureDefinitions, and the packages (for their value sets) */
  prepare({ structures, packageFolders }) {
    this.structures = structures;
    this.terminology = new TestTerminology(packageFolders || []);
  }

  makeEngine(settings) {
    const engine = new FHIRPathEngine(this.structures, { maxExecutionMillis: settings.maxExecutionMillis });
    const hs = new BaseHostServices();
    for (const f of TERMINOLOGY_FUNCTIONS) {
      hs.registerFunction(f);
    }
    engine.setHostServices(hs);
    engine.services.ucum = ucum();
    // as Java's FHIRPathTests host services: two profiles it knows; references it can't resolve
    engine.services.conformance = {
      conformsTo: (eng, appContext, frame, item, url) => {
        if (url === 'http://hl7.org/fhir/StructureDefinition/Patient') {
          return true;
        }
        if (url === 'http://hl7.org/fhir/StructureDefinition/Person') {
          return false;
        }
        throw new Error('unknown profile ' + url);
      }
    };
    engine.services.terminology = this.terminology;
    engine.services.resources = {
      resolveReference: () => {
        throw new Error('Not done yet (resolveReference)');
      },
      findContainingResource: () => null
    };
    engine.getSettings().allowPolymorphicNames = !!settings.allowPolymorphicNames;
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
    return engine.evaluate(engine.newFrame(), base, node, { focusResource: resource, rootResource: resource });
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
