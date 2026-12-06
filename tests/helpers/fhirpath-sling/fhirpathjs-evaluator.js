//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The sling's baseline evaluator (./sling.js): fhirpath.js, which FHIRsmith used before the port
 * of the Java engine. It gives the pass rate the port has to beat, and shows the sling works.
 *
 * fhirpath.js has no R6 model, so it runs with its R5 one. It has no execution limits, and runs
 * synchronously, so a hacker test could hold the process for ever: they're skipped. So are the
 * terminology tests (mode tx): there's no terminology service.
 *
 * @module tests/helpers/fhirpath-sling/fhirpathjs-evaluator
 */

const fhirpath = require('fhirpath');
const r5Model = require('fhirpath/fhir-context/r5');

// fhirpath.js's System types, as Java's fhirType() names them
const SYSTEM_TYPES = {
  Boolean: 'boolean', String: 'string', Integer: 'integer', Long: 'integer64', Decimal: 'decimal', Date: 'date',
  DateTime: 'dateTime', Time: 'time', Quantity: 'Quantity'
};

const QUANTITY_TYPES = new Set(['Quantity', 'Age', 'Duration', 'Distance', 'Count', 'SimpleQuantity', 'MoneyQuantity']);

/** The type name fhirpath.js gives (FHIR.string, System.Boolean) as Java's fhirType() */
function fhirType(tn) {
  if (tn == null) {
    return null;
  }
  if (tn.startsWith('System.')) {
    const n = tn.substring(7);
    return SYSTEM_TYPES[n] || n;
  }
  return tn.startsWith('FHIR.') ? tn.substring(5) : tn;
}

function isPrimitiveValue(v) {
  return v !== null && typeof v !== 'object';
}

/** The value of an item, as text (Java's primitiveValue) */
function valueOf(item) {
  if (item && typeof item === 'object' && 'data' in item) {
    // a ResourceNode
    return isPrimitiveValue(item.data) ? String(item.data) : null;
  }
  return item == null ? null : String(item);
}

class FhirPathJsEvaluator {
  constructor() {
    this.name = 'fhirpath.js';
  }

  skip(test) {
    if (test.hacker) {
      return 'hacker: fhirpath.js has no execution limits';
    }
    if (test.mode === 'tx') {
      return 'tx: no terminology service';
    }
    return null;
  }

  async evaluate(focus, expression, node, settings) {
    // the constants the spec defines (fhirpath.js has %context, but not these); trace() goes
    // nowhere (Java's test host services take it, and say nothing)
    const env = { resource: settings.resource, rootResource: settings.resource, ucum: 'http://unitsofmeasure.org', sct: 'http://snomed.info/sct', loinc: 'http://loinc.org' };
    // and what fhirpath.js says on the console as it goes ("The quantity value was truncated...") isn't wanted
    const warn = console.warn; // eslint-disable-line no-console
    console.warn = () => {}; // eslint-disable-line no-console
    try {
      return fhirpath.evaluate(focus, expression, env, r5Model, { resolveInternalTypes: false, traceFn: () => {} });
    } finally {
      console.warn = warn; // eslint-disable-line no-console
    }
  }

  outcomes(items) {
    const types = fhirpath.types(items);
    return items.map((item, i) => {
      const type = fhirType(types[i]);
      if (QUANTITY_TYPES.has(type)) {
        return { type, primitive: false, quantity: quantityOf(item) };
      }
      const value = valueOf(item);
      const primitive = value != null;
      let fpValue = value;
      if (primitive && ['date', 'dateTime', 'instant'].includes(type)) {
        fpValue = '@' + value;
      } else if (primitive && type === 'time') {
        fpValue = '@T' + value;
      }
      return { type, primitive, value, fpValue };
    });
  }
}

/** A quantity: { value, unit, code, system } (an FP_Quantity, or a Quantity element) */
function quantityOf(item) {
  if (item && typeof item === 'object' && 'data' in item) {
    const d = item.data || {};
    return { value: d.value != null ? String(d.value) : null, unit: d.unit || null, code: d.code || null, system: d.system || null };
  }
  // an FP_Quantity: its unit is quoted when it's a UCUM code ('mg'), or a calendar word (year)
  const unit = item.unit || '';
  const ucum = unit.startsWith('\'') && unit.endsWith('\'');
  return {
    value: String(item.value),
    unit: ucum ? null : unit,
    code: ucum ? unit.substring(1, unit.length - 1) : null,
    system: ucum ? 'http://unitsofmeasure.org' : null
  };
}

module.exports = { FhirPathJsEvaluator };
