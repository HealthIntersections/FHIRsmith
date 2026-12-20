//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath engine: a port of the Java FHIRPathEngine (the R6 engine,
 * org.hl7.fhir.services.fhirpath.FHIRPathEngine). This is what users require. It puts the parts
 * together, on one class, as Java has them in one:
 *
 *  - fhirpath-checker.js: the class, parsing (parser.js), the host services, and the type
 *    checking (check(), checkOnTypes())
 *  - fhirpath-execute.js: evaluation (evaluate(), the execution context, execute(), constants, the
 *    boolean operators, function dispatch), which installs the rest: fhirpath-operators.js,
 *    fhirpath-functions.js, fhirpath-strings.js, fhirpath-conversions.js, fhirpath-documents.js
 *  - fhirpath-settings.js: the settings (FHIRPathEngineSettings) and the frame
 *    (FHIRPathEvaluationFrame) that every use of the engine is given (engine.newFrame())
 *
 * See claude/js-validator-design.md 3.6 for the design, and 3.6.1 for the host services.
 *
 * @module library/fhir/fhirpath/fhirpath-engine
 */

const checker = require('./fhirpath-checker');

require('./fhirpath-execute').install(checker.FHIRPathEngine);

module.exports = checker;
