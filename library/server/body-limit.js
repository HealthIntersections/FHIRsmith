/**
 * The largest request body the server's body parsers accept, from server.maxBodyMB
 * (megabytes; default 50). A body is read whole into memory before it is parsed, so this
 * bounds the memory one request can take. A body over it gets a 413 - an OperationOutcome
 * on a tx endpoint (see TXModule.setupEndpoint).
 */

const DEFAULT_MAX_BODY_MB = 50;

// FHIR media types that Express should buffer as raw bytes before each module parses them
const FHIR_RAW_JSON_TYPES = ['application/fhir+json', 'application/json+fhir'];
const FHIR_RAW_XML_TYPES = ['application/fhir+xml', 'application/xml', 'application/xml+fhir', 'text/xml'];

/**
 * @param {Object} serverConfig - the "server" section of config.json
 * @returns {number} the limit in bytes
 */
function maxBodyBytes(serverConfig) {
  let mb = Number(serverConfig?.maxBodyMB ?? DEFAULT_MAX_BODY_MB);
  if (!Number.isFinite(mb) || mb <= 0) {
    mb = DEFAULT_MAX_BODY_MB; // not a usable number: the default, not no limit
  }
  return Math.round(mb * 1024 * 1024);
}

module.exports = { maxBodyBytes, DEFAULT_MAX_BODY_MB, FHIR_RAW_JSON_TYPES, FHIR_RAW_XML_TYPES };
