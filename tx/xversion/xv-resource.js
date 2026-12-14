const {codeSystemFromR5, codeSystemToR5} = require("./xv-codesystem");
const {capabilityStatementFromR5, capabilityStatementToR5} = require("./xv-capabiliityStatement");
const {terminologyCapabilitiesFromR5, terminologyCapabilitiesToR5} = require("./xv-terminologyCapabilities");
const {valueSetFromR5, valueSetToR5, valueSetToR5G} = require("./xv-valueset");
const {conceptMapFromR5, conceptMapToR5} = require("./xv-conceptmap");
const {parametersFromR5, parametersToR5, parametersToR5G} = require("./xv-parameters");
const {operationOutcomeFromR5, operationOutcomeToR5} = require("./xv-operationoutcome");
const {bundleFromR5, bundleToR5, bundleToR5G} = require("./xv-bundle");
const {namingSystemFromR5, namingSystemToR5} = require("./xv-namingsystem");


function convertResourceToR5(data, sourceVersion) {
  if (!data || sourceVersion == "5.0" || !data.resourceType) {
    return data;
  }
  switch (data.resourceType) {
    case "CodeSystem": return codeSystemToR5(data, sourceVersion);
    case "CapabilityStatement": return capabilityStatementToR5(data, sourceVersion);
    case "TerminologyCapabilities": return terminologyCapabilitiesToR5(data, sourceVersion);
    case "ValueSet": return valueSetToR5(data, sourceVersion);
    case "ConceptMap": return conceptMapToR5(data, sourceVersion);
    case "NamingSystem": return namingSystemToR5(data, sourceVersion);
    case "Parameters": return parametersToR5(data, sourceVersion);
    case "OperationOutcome": return operationOutcomeToR5(data, sourceVersion);
    case "Bundle": return bundleToR5(data, sourceVersion);
    default: return data;
  }
}

/**
 * convertResourceToR5, as a generator that yields where the conversion may let other work run:
 * through a ValueSet's expansion (every EXPANSION_STEP items), in a Parameters or a Bundle too.
 * The other resources are converted in one step.
 */
function* convertResourceToR5G(data, sourceVersion) {
  if (!data || sourceVersion == "5.0" || !data.resourceType) {
    return data;
  }
  switch (data.resourceType) {
    case "ValueSet": return yield* valueSetToR5G(data, sourceVersion);
    case "Parameters": return yield* parametersToR5G(data, sourceVersion);
    case "Bundle": return yield* bundleToR5G(data, sourceVersion);
    default: return convertResourceToR5(data, sourceVersion);
  }
}

/**
 * convertResourceToR5 for a request body: the same result, but it gives the event loop a turn
 * whenever it has run for yieldMs. A body can carry a value set with an expansion of tens of
 * thousands of codes (an inline VSAC value set sent to $validate-code), which took seconds on
 * tx.fhir.org - while no other request was answered
 * @param {Object} data the resource (changed, as convertResourceToR5 does)
 * @param {string} sourceVersion
 * @param {Object} [options]
 * @param {number} [options.yieldMs] how long (ms) it runs before giving a turn (default 20)
 * @param {function(): Promise} [options.pause] how it gives a turn (default: a setImmediate)
 * @returns {Promise<Object>} the resource, as R5
 */
async function convertResourceToR5Async(data, sourceVersion, options = {}) {
  const yieldMs = options.yieldMs ?? 20;
  const pause = options.pause || (() => new Promise(resolve => setImmediate(resolve)));
  const g = convertResourceToR5G(data, sourceVersion);
  let last = performance.now();
  let r = g.next();
  while (!r.done) {
    if (performance.now() - last >= yieldMs) {
      await pause();
      last = performance.now();
    }
    r = g.next();
  }
  return r.value;
}

function convertResourceFromR5(data, targetVersion) {
  if (!data || !data.resourceType) {
    return data;
  }
  switch (data.resourceType) {
    case "CodeSystem": return codeSystemFromR5(data, targetVersion);
    case "CapabilityStatement": return capabilityStatementFromR5(data, targetVersion);
    case "TerminologyCapabilities": return terminologyCapabilitiesFromR5(data, targetVersion);
    case "ValueSet": return valueSetFromR5(data, targetVersion);
    case "ConceptMap": return conceptMapFromR5(data, targetVersion);
    case "NamingSystem": return namingSystemFromR5(data, targetVersion);
    case "Parameters": return parametersFromR5(data, targetVersion);
    case "OperationOutcome": return operationOutcomeFromR5(data, targetVersion);
    case "Bundle": return bundleFromR5(data, targetVersion);
    default: return data;
  }
}

module.exports = { convertResourceToR5, convertResourceToR5G, convertResourceToR5Async, convertResourceFromR5 };