//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The way into the transpiled Java convertors (library/fhir/convertors/java/conv40_N) from the
 * JSON API (library/fhir/convertors/conv40_N/VersionConvertor_40_N): resources and values in,
 * as JSON, and out again, with the caller's advisor.
 *
 * @module library/fhir/convertors/java/entry40_N
 */

const J = require('./runtime');
const S = require('../conversion-support');

// the Java advisor methods, over a JSON one (library/fhir/convertors/advisors/BaseAdvisor_40_N)
class AdvisorAdapter {
  constructor(advisor) {
    this.advisor = advisor;
  }

  failFastOnNullOrUnknownEntry() {
    return this.advisor.failFastOnNullOrUnknownEntry();
  }

  produceIllegalParameters() {
    return this.advisor.produceIllegalParameters ? this.advisor.produceIllegalParameters() : false;
  }

  ignoreExtension(ext) {
    return this.advisor.ignoreExtension(J.raw(ext));
  }

  useAdvisorForExtension(ext) {
    return this.advisor.useAdvisorForExtension(J.raw(ext));
  }

  handleExtension(src, tgt) {
    const r = {};
    this.advisor.handleExtension(J.raw(src), r, tgt.__ver === 'r6' ? 'R6' : 'R4');
    for (const [k, v] of Object.entries(r)) {
      tgt.__raw[k] = v;
    }
  }
}

const CONVERTORS = new WeakMap();

// the Java convertor for a JSON one (made once)
function javaConvertor(vc) {
  J.setModels({ r4: vc.r4, r5: vc.r5, r6: vc.r6 });
  let jvc = CONVERTORS.get(vc);
  if (!jvc) {
    const { VersionConvertor_40_N } = require('./conv40_N/VersionConvertor_40_N');
    jvc = new VersionConvertor_40_N(new AdvisorAdapter(vc.advisor()));
    CONVERTORS.set(vc, jvc);
  }
  return jvc;
}

/**
 * Convert a resource (JSON) with the transpiled convertors
 * @param {Object} vc - the JSON VersionConvertor_40_N (its models and advisor)
 * @param {Object} src - the resource
 * @param {string} from - 'r4' or 'r6'
 * @returns {Object} the resource in the other version
 */
function convertResource(vc, src, from) {
  if (!src) {
    return null;
  }
  const jvc = javaConvertor(vc);
  const res = jvc.convertResource(J.wrap(from, null, src));
  return res ? withResourceDefinition(vc, from === 'r4' ? 'r6' : 'r4', J.prune(J.raw(res), from === 'r4' ? 'r6' : 'r4')) : null;
}

// a resource from an IG (R6 GraphDefinition, TestScript...) says which definition it is, as Java writes it
function withResourceDefinition(vc, to, r) {
  const defs = vc[to] && vc[to].resourceDefinitions;
  const def = defs && defs[r.resourceType];
  if (!def) {
    return r;
  }
  // (in place, after resourceType: a new object would lose how its numbers were written - fhir-json)
  const rest = Object.keys(r).filter(k => k !== 'resourceType');
  r.resourceDefinition = def;
  for (const k of rest) {
    const v = r[k];
    delete r[k];
    r[k] = v;
  }
  return r;
}

/**
 * Convert a value ({ type, v } - see conversion-support) with the transpiled convertors
 * @param {Object} vc - the JSON VersionConvertor_40_N
 * @param {Object} src - the typed value
 * @param {string} from - 'r4' or 'r6'
 * @returns {Object} the typed value in the other version
 */
function convertType(vc, src, from) {
  if (!S.hasTyped(src)) {
    return null;
  }
  const jvc = javaConvertor(vc);
  const m = J.model(from);
  const v = m.isPrimitive(src.type) ? new J.JPrim(from, src.type, { ...src.v }) : J.obj(from, src.type, src.v);
  const res = jvc.convertType(v);
  if (!res) {
    return null;
  }
  if (res instanceof J.JPrim) {
    const h = { ...res.h };
    if (h.extension) {
      h.extension = J.prune(h.extension, res.__ver);
    }
    return { type: res.fhirType(), v: h };
  }
  return { type: res.fhirType(), v: J.prune(J.raw(res), res.__ver) };
}

/**
 * Run f with the Java convertor for vc as the one converting (ConversionContext40_N), for calling the
 * transpiled convertor functions directly
 * @param {Object} vc - the JSON VersionConvertor_40_N
 * @param {function(Object): *} f - gets the runtime
 */
function within(vc, f) {
  const jvc = javaConvertor(vc);
  const ctx = J.context('40_N');
  ctx.init(jvc);
  try {
    return f(J);
  } finally {
    ctx.close();
  }
}

module.exports = { convertResource, convertType, within, AdvisorAdapter };
