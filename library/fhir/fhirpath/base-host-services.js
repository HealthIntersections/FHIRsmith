//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Host services for the FHIRPath engine (library/fhir/fhirpath/fhirpath-engine.js): Java's
 * BaseHostServices (org.hl7.fhir.services.fhirpath.BaseHostServices, core commit 51c48e6c9c), with
 * the functions registered by name, and the %terminologies constant.
 *
 * A function definition (Java's FHIRPathFunctionDefinition):
 *   { name, details: {description, minParameters, maxParameters}, check(engine, appContext, frame, focus, parameters),
 *     execute(engine, appContext, frame, focus, parameters) (async; optional - a function only checked has none) }
 * where frame is the FHIRPathEvaluationFrame of the use of the engine (as for every host service
 * that is given the app context)
 *
 * TERMINOLOGY_FUNCTIONS are Java's TerminologyFunctions (expand, validateVS, translate), the
 * functions of %terminologies. They use the engine's terminology service (see the design,
 * claude/js-validator-design.md 3.6.1): resolveValueSet, expand and validateCode for expand() and
 * validateVS(), resolveConceptMap and translate for translate(), each given the frame after the app
 * context, and the frame's terminology service options. What the service gives back (a ValueSet, a
 * Parameters) is a resource as JSON, which they give as the function's result.
 *
 * @module library/fhir/fhirpath/base-host-services
 */

const { CollectionStatus } = require('./expression-node');
const { TypeDetails } = require('./type-details');
const { PathEngineException, FHIRPathConstantEvaluationMode } = require('./fhirpath-checker');
const { englishMessage } = require('../../i18n/i18nsupport');
const { Element } = require('../element-model');
const { terminologyOptions } = require('./fhirpath-documents');

class BaseHostServices {
  /**
   * @param {Object} [options]
   * @param {function(string, ...*): string} [options.formatMessage] - the messages (default English)
   */
  constructor(options = {}) {
    this.functions = new Map();
    this.formatMessage = options.formatMessage || ((id, ...args) => englishMessage(id, args.map(a => String(a))));
  }

  /** @returns {{minParameters: number, maxParameters: number}|null} */
  resolveFunction(engine, functionName) {
    const fd = this.functions.get(functionName);
    return fd ? fd.details : null;
  }

  checkFunction(engine, appContext, frame, functionName, focus, parameters) {
    const fd = this.functions.get(functionName);
    return fd ? fd.check(engine, appContext, frame, focus, parameters) : null;
  }

  /** @returns {Promise<Element[]|null>} */
  async executeFunction(engine, appContext, frame, focus, functionName, parameters) {
    const fd = this.functions.get(functionName);
    return fd && fd.execute ? fd.execute(engine, appContext, frame, focus, parameters) : null;
  }

  /** @returns {BaseHostServices} */
  registerFunction(fd) {
    this.functions.set(fd.name, fd);
    return this;
  }

  resolveConstantType(engine, appContext, frame, name, mode) {
    if (mode === FHIRPathConstantEvaluationMode.EXPLICIT && name === 'terminologies') {
      return new TypeDetails(CollectionStatus.SINGLETON, 'TerminologyServices');
    }
    throw this.makeException('FHIRPATH_UNKNOWN_CONSTANT', name);
  }

  /** %terminologies: the focus of the terminology functions */
  async resolveConstant(engine, appContext, frame, name, mode) {
    if (mode === FHIRPathConstantEvaluationMode.EXPLICIT && name === 'terminologies') {
      return [Element.system('TerminologyServices', {})];
    }
    throw this.makeException('FHIRPATH_UNKNOWN_CONSTANT', name);
  }

  paramIsType(name, index) { // eslint-disable-line no-unused-vars
    return false;
  }

  makeException(constName, ...args) {
    return new PathEngineException(this.formatMessage(constName, ...args), constName);
  }
}

/**
 * The checks the terminology functions share (Java's TerminologyFunctionBase): a single focus, which
 * is %terminologies; and the first parameter, a single url, resolved by the service's method. Gives
 * { base, resource } (base null when the focus is empty or isn't %terminologies)
 */
async function terminologyFocus(engine, appContext, frame, focus, parameters, name, minParameters, resolverName, paramName) {
  if (focus.length === 0) {
    return { base: null };
  }
  if (focus.length !== 1) {
    throw engine.makeExceptionPlural(frame, focus.length, null, 'FHIRPATH_FOCUS', name, focus.length);
  }
  const base = focus[0];
  if (base.fhirType() !== 'TerminologyServices' || parameters.length < minParameters) {
    return { base: null };
  }
  const param1 = parameters[0];
  if (param1.length !== 1) {
    throw engine.makeExceptionPlural(frame, param1.length, null, 'FHIRPATH_PARAMETER_CARD', paramName, focus.length);
  }
  let resource = null;
  if (param1[0].isPrimitive()) {
    const resolve = engine.service('terminology', resolverName);
    if (!resolve) {
      throw engine.makeException(frame, null, 'FHIRPATH_HO_HOST_SERVICES', name + '()');
    }
    resource = await resolve(engine, appContext, frame, param1[0].primitiveValue());
  }
  return { base, resource };
}

/** A resource the terminology service gave back, as an element (or nothing) */
const asResult = (engine, json) => (json == null ? [] : [Element.fromResource(json, engine.worker)]);

/** As Java's ValidationResult.getOrMakeParameters: the service's Parameters, or one made from what it said */
function validationParameters(vr) {
  if (vr.parameters) {
    return vr.parameters;
  }
  const parameter = [{ name: 'result', valueBoolean: !!vr.ok }];
  const add = (name, key, value) => {
    if (value != null) {
      parameter.push({ name, [key]: value });
    }
  };
  add('message', 'valueString', vr.message);
  add('display', 'valueString', vr.display);
  add('system', 'valueUri', vr.system);
  add('version', 'valueString', vr.version);
  add('code', 'valueCode', vr.code);
  return { resourceType: 'Parameters', parameter };
}

const TERMINOLOGY_FUNCTIONS = [
  {
    name: 'expand',
    details: { description: 'Perform a value set expansion', minParameters: 1, maxParameters: 2 },
    check: () => new TypeDetails(CollectionStatus.SINGLETON, 'Resource'),
    async execute(engine, appContext, frame, focus, parameters) {
      const { base, resource: vs } = await terminologyFocus(engine, appContext, frame, focus, parameters, 'expand', 1, 'resolveValueSet', 'valueSet');
      if (base == null) {
        return [];
      }
      if (vs == null) {
        throw new Error('Not supported yet'); // (as Java)
      }
      const expand = engine.service('terminology', 'expand');
      if (!expand) {
        throw engine.makeException(frame, null, 'FHIRPATH_HO_HOST_SERVICES', 'expand()');
      }
      const exp = await expand(engine, appContext, frame, vs, terminologyOptions(frame));
      return exp && exp.ok && exp.valueSet ? asResult(engine, exp.valueSet) : [];
    }
  },
  {
    name: 'validateVS',
    details: { description: 'Validate a code against a ValueSet', minParameters: 2, maxParameters: 3 },
    check: () => new TypeDetails(CollectionStatus.SINGLETON, 'Parameters'),
    async execute(engine, appContext, frame, focus, parameters) {
      const { base, resource: vs } = await terminologyFocus(engine, appContext, frame, focus, parameters, 'validateVS', 2, 'resolveValueSet', 'valueSet');
      if (base == null || vs == null) {
        return [];
      }
      const param2 = parameters[1];
      if (param2.length !== 1) {
        throw engine.makeExceptionPlural(frame, parameters[0].length, null, 'FHIRPATH_PARAMETER_CARD', 'coded', focus.length);
      }
      const coded = param2[0];
      if (!coded.isPrimitive() && !['Coding', 'CodeableConcept'].includes(coded.fhirType())) {
        return [];
      }
      const validate = engine.service('terminology', 'validateCode');
      if (!validate) {
        throw engine.makeException(frame, null, 'FHIRPATH_HO_HOST_SERVICES', 'validateVS()');
      }
      // (Java passes a Coding or CodeableConcept's primitive value - null - here: the coded item is what's meant)
      const vr = await validate(engine, appContext, frame, coded, vs, terminologyOptions(frame, { guessSystem: coded.isPrimitive() }));
      return vr == null ? [] : asResult(engine, validationParameters(vr));
    }
  },
  {
    name: 'translate',
    details: { description: 'Translate from terminology to another', minParameters: 2, maxParameters: 3 },
    check: () => new TypeDetails(CollectionStatus.SINGLETON, 'Parameters'),
    async execute(engine, appContext, frame, focus, parameters) {
      const { base, resource: cm } = await terminologyFocus(engine, appContext, frame, focus, parameters, 'translate', 2, 'resolveConceptMap', 'valueSet');
      if (base == null || cm == null) {
        return [];
      }
      const param2 = parameters[1];
      if (param2.length !== 1) {
        throw engine.makeExceptionPlural(frame, parameters[0].length, null, 'FHIRPATH_PARAMETER_CARD', 'coded', focus.length);
      }
      const coded = param2[0];
      if (!coded.isPrimitive() && coded.fhirType() !== 'Coding') {
        return [];
      }
      const translate = engine.service('terminology', 'translate');
      if (!translate) {
        throw engine.makeException(frame, null, 'FHIRPATH_HO_HOST_SERVICES', 'translate()');
      }
      return asResult(engine, await translate(engine, appContext, frame, coded, cm, terminologyOptions(frame)));
    }
  }
];

module.exports = { BaseHostServices, TERMINOLOGY_FUNCTIONS };
