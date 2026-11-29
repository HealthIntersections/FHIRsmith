//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Host services for the FHIRPath engine's type checking (library/fhir/fhirpath/fhirpath-engine.js):
 * the checking half of the Java BaseHostServices (org.hl7.fhir.r5.fhirpath.BaseHostServices, core
 * commit 43f1b8066d), with the functions registered by name, and the %terminologies constant.
 *
 * A function definition (Java's FHIRPathFunctionDefinition, the checking part):
 *   { name, details: {description, minParameters, maxParameters}, check(engine, appContext, focus, parameters) }
 *
 * TERMINOLOGY_FUNCTIONS are the checking parts of Java's TerminologyFunctions (expand,
 * validateVS, translate), the functions of %terminologies.
 *
 * @module library/fhir/fhirpath/base-host-services
 */

const { CollectionStatus } = require('./expression-node');
const { TypeDetails } = require('./type-details');
const { PathEngineException, FHIRPathConstantEvaluationMode } = require('./fhirpath-engine');
const { englishMessage } = require('../../i18n/i18nsupport');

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

  checkFunction(engine, appContext, functionName, focus, parameters) {
    const fd = this.functions.get(functionName);
    return fd ? fd.check(engine, appContext, focus, parameters) : null;
  }

  /** @returns {BaseHostServices} */
  registerFunction(fd) {
    this.functions.set(fd.name, fd);
    return this;
  }

  resolveConstantType(engine, appContext, name, mode) {
    if (mode === FHIRPathConstantEvaluationMode.EXPLICIT && name === 'terminologies') {
      return new TypeDetails(CollectionStatus.SINGLETON, 'TerminologyServices');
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

const TERMINOLOGY_FUNCTIONS = [
  {
    name: 'expand',
    details: { description: 'Perform a value set expansion', minParameters: 1, maxParameters: 2 },
    check: () => new TypeDetails(CollectionStatus.SINGLETON, 'Resource')
  },
  {
    name: 'validateVS',
    details: { description: 'Validate a code against a ValueSet', minParameters: 2, maxParameters: 3 },
    check: () => new TypeDetails(CollectionStatus.SINGLETON, 'Parameters')
  },
  {
    name: 'translate',
    details: { description: 'Translate from terminology to another', minParameters: 2, maxParameters: 3 },
    check: () => new TypeDetails(CollectionStatus.SINGLETON, 'Parameters')
  }
];

module.exports = { BaseHostServices, TERMINOLOGY_FUNCTIONS };
