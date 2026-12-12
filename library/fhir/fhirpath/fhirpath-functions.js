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
 * @module library/fhir/fhirpath/fhirpath-functions
 */

const { Element } = require('../element-model');

const methods = {

  // ---- existence ------------------------------------------------------------------------------

  funcEmpty(context, focus) {
    return this.makeBoolean(focus.every(isEmpty));
  },

  async funcExists(context, focus, exp) {
    let empty = true;
    for (const f of focus) {
      if (exp.parameters.length === 1) {
        const v = this.asBool(await this.execute(this.changeThis(context, f), [f], exp.parameters[0], true), exp);
        if (v === 'True') {
          empty = false;
        }
      } else if (!isEmpty(f)) {
        empty = false;
      }
    }
    return this.makeBoolean(!empty);
  },

  funcNot(context, focus, exp) {
    const v = this.asBool(focus, exp);
    return v === 'Null' ? [] : this.makeBoolean(v !== 'True');
  },

  funcCount(context, focus) {
    return [Element.system('Integer', focus.length)];
  },

  // ---- subsetting -----------------------------------------------------------------------------

  funcFirst(context, focus) {
    return focus.length > 0 ? [focus[0]] : [];
  },

  funcLast(context, focus) {
    return focus.length > 0 ? [focus[focus.length - 1]] : [];
  }
};

/** As Java's Base.isEmpty: no value, and no children (a System value is never empty) */
function isEmpty(e) {
  if (e == null) {
    return true;
  }
  if (e.isSystem()) {
    return false;
  }
  return !e.hasValue() && (e.isPrimitive() ? e.getChildren().length === 0 : e.json == null || e.getChildren().length === 0);
}

function install(FHIRPathEngine) {
  Object.assign(FHIRPathEngine.prototype, methods);
}

module.exports = { install, isEmpty };
