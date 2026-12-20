//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath engine's settings and evaluation frame: Java's FHIRPathEngine.FHIRPathEngineSettings
 * and FHIRPathEngine.FHIRPathEvaluationFrame (org.hl7.fhir.services.fhirpath.FHIRPathEngine).
 *
 * The engine keeps no state about an evaluation: everything an evaluation (or a check, or a parse)
 * needs that can change is in the frame it is given. Evaluation is async (the host's services are
 * awaited), so two evaluations on one engine interleave even on one thread: each needs its own
 * frame. A frame can be reused for one evaluation after another, and an evaluation can be inside
 * another one with the same frame (a host service can evaluate FHIRPath again).
 *
 * Differences from Java:
 *  - no regexTimeoutMillis: matches() and replaceMatches() use re2js, which runs in linear time
 *  - no liquidMode (deprecated in Java, and never had an effect)
 *  - terminologyServiceOptions is a plain object, whose properties the terminology service knows
 *    (see tx-server-terminology.js); the engine adds its own (guessSystem) to a copy
 *  - the properties are plain properties, not getters and setters
 *
 * @module library/fhir/fhirpath/fhirpath-settings
 */

const { VersionUtilities } = require('../version-utilities');

/** How long an evaluation can take by default, in milliseconds (Java's MAX_EXECUTION_MILLIS) */
const MAX_EXECUTION_MILLIS = 60000;

/**
 * Settings for the FHIRPath engine. Some are about how the engine is being used (SQL on FHIR, the
 * terminology service options), and the others allow variations from FHIRPath, for content written
 * for older engines or older versions of FHIR.
 *
 * The engine has a settings object (engine.getSettings()) that its frames start from (engine.newFrame()).
 * A frame makes its own copy, so changing a settings object doesn't change the frames made from it.
 */
class FHIRPathEngineSettings {
  constructor() {
    /**
     * FHIRPath says that a choice element such as Observation.value[x] is named with a plain `value`,
     * but authors find it easy to write Observation.valueString. If this is false (the default), that's
     * an error; if it's true, it's read as (Observation.value as String)
     */
    this.allowPolymorphicNames = false;

    /**
     * Whether the string functions (contains(), startsWith(), endsWith(), indexOf(), length(), lower(),
     * upper(), toChars(), matches(), matchesFull(), replace() and replaceMatches()) also work on a focus
     * that isn't a string, by converting it to one first. FHIRPath says they only work on strings. False
     * by default
     */
    this.doImplicitStringConversion = false;

    /**
     * FHIRPath says that what `as` and as() apply to must be a single item. If this is true, it can be a
     * collection, which they filter (like ofType()). forVersion sets this to true for a version of FHIR
     * before R5, because content for those versions assumes it
     */
    this.doNotEnforceAsSingletonRule = false;

    /**
     * Whether FHIR type names in is, as and ofType match whatever their case: String is FHIR.string, as
     * is FHIR.sTRING. Off by default, as FHIRPath says: type names are case sensitive, and an unqualified
     * name that isn't a FHIR type is a System type. This is for content written for engines that didn't
     * do that - it won't work with other FHIRPath engines. It has no other effect
     */
    this.fhirPathTypesCaseInsensitive = false;

    /**
     * Whether an expression can call a function that neither FHIRPath nor the host services know. If
     * this is false (the default), parsing the expression fails
     */
    this.allowUnknownFunctions = false;

    /**
     * Some R2 and R3 constraints assume that != is true when one side is empty, where FHIRPath says the
     * result is empty. If this is true, != works that way; set it when running constraints from R2 or
     * R3. That is its only effect
     */
    this.legacyMode = false;

    /**
     * How long an evaluation can take, in milliseconds. An expression comes from content (an invariant,
     * say), and can be written so that it doesn't end
     */
    this.maxExecutionMillis = MAX_EXECUTION_MILLIS;

    /**
     * The engine asks the host services about a name that isn't an element, in case it's an implicit
     * constant. If this is true, it asks them first, and a constant they know hides any element with
     * that name
     */
    this.checkWithHostServicesBeforeHand = false;

    /** FHIRPath strings are in single quotes. If this is true, double quotes can be used as well, as some implementations allow */
    this.allowDoubleQuotes = false;

    /**
     * Turn this on when checking expressions for SQL on FHIR: then the type check warns when a choice
     * element is used without ofType() (a column needs a single type), and when ofType() is used on
     * something that isn't a choice
     */
    this.emitSQLonFHIRWarning = false;

    /**
     * The terminology service options, passed to the terminology service for the operations the engine
     * needs: memberOf(), entryIn(), resourcesIn() and the %terminologies functions. The properties are
     * the terminology service's (see tx-server-terminology.js); the engine adds guessSystem to a copy
     * where Java does
     */
    this.terminologyServiceOptions = Object.freeze({});
  }

  /**
   * Settings with the right defaults for a version of FHIR
   * @param {string} version
   * @returns {FHIRPathEngineSettings}
   */
  static forVersion(version) {
    const res = new FHIRPathEngineSettings();
    if (!VersionUtilities.isR5Plus(version)) {
      res.doNotEnforceAsSingletonRule = true;
    }
    return res;
  }

  /**
   * @returns {FHIRPathEngineSettings} a copy of these settings, that changes to these settings don't
   *   affect. The terminology service options are shared, not copied: replace them, don't change them
   */
  copy() {
    return Object.assign(new FHIRPathEngineSettings(), this);
  }
}

/** A warning from the type checking (Java's IssueMessage) */
class IssueMessage {
  constructor(message, id) {
    this.message = message;
    this.id = id;
  }

  getMessage() {
    return this.message;
  }

  getId() {
    return this.id;
  }
}

/**
 * What one use of the FHIRPath engine (parse, check, evaluate...) works with: a copy of the settings,
 * the location, the type warnings and the trace log. A frame is for one use at a time; it can be
 * reused, but two uses that can run at the same time (any two evaluations, since they are async) each
 * need their own.
 *
 * The frame's settings can't be changed (they are a frozen copy, made when the frame is). The location
 * is the frame's, not a setting: it's where the expression is, and can change between uses
 */
class FHIRPathEvaluationFrame {
  /**
   * @param {FHIRPathEngineSettings} settings - copied
   */
  constructor(settings) {
    if (!(settings instanceof FHIRPathEngineSettings)) {
      throw new TypeError('A FHIRPathEvaluationFrame needs FHIRPathEngineSettings');
    }
    this.settings = Object.freeze(settings.copy());
    /** If this has a value, it is added to every error message, to help a user find the expression when it is in some bigger document */
    this.location = null;
    this.typeWarnings = [];
    this.traceLog = '';
  }

  getLocation() {
    return this.location;
  }

  setLocation(location) {
    this.location = location;
  }

  /**
   * @returns {IssueMessage[]} the type warnings from the last check() or checkOnTypes() that used this
   *   frame: each one starts with none
   */
  getTypeWarnings() {
    return [...this.typeWarnings];
  }

  /**
   * @returns {string} what trace() has logged in the evaluations that used this frame since it was made
   *   or last cleared ('' if nothing). The engine never clears it - an evaluation can be inside another
   *   one with the same frame - so the application decides when to, with clearTraceLog(). The log is cut
   *   at the string limit of the run that fills it, and then ends with an ellipsis, and nothing more is
   *   added until it's cleared
   */
  getTraceLog() {
    return this.traceLog;
  }

  /** Empties the trace log (see getTraceLog) */
  clearTraceLog() {
    this.traceLog = '';
  }
}

/**
 * Throws a TypeError unless frame is a FHIRPathEvaluationFrame: in JavaScript a call that leaves the
 * frame out doesn't fail, its arguments just move along one
 * @param {*} frame
 * @param {string} method - for the message
 */
function requireFrame(frame, method) {
  if (!(frame instanceof FHIRPathEvaluationFrame)) {
    throw new TypeError(`FHIRPathEngine.${method} needs a FHIRPathEvaluationFrame (engine.newFrame()), and was given ${frame === null ? 'null' : typeof frame}`);
  }
}

module.exports = { FHIRPathEngineSettings, FHIRPathEvaluationFrame, IssueMessage, requireFrame, MAX_EXECUTION_MILLIS };
