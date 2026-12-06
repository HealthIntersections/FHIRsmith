//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A budget for one run of an expression language or template engine (FHIRPath, and in time
 * Liquid, StructureMap, SQL on FHIR) over content that can't be trusted: an expression comes from
 * content (an invariant, a template, a ViewDefinition), and can be written so that it never ends,
 * or so that it makes collections or strings too big for memory.
 *
 * A port of the Java ExecutionLimits and LimitedExecutionContext (org.hl7.fhir.utilities, core
 * commit 51c48e6c9c), with the same names and limits. One budget covers a whole run, however it's
 * made up: when one engine runs another, it passes its context as the app context, and the engine
 * it runs uses the limits it finds there (limitsOf), rather than each getting a fresh one.
 *
 * Time: what the run takes, from the first time it's asked (as Java), including the time it
 * waits for the host's services (terminology, resolve(), ...): a run that is slow because its
 * services are slow is still too slow. What isn't counted is the time the run gives away when it
 * yields (yieldIfDue), so that the other work on the event loop can go on: that's time spent on
 * other work, not on this run. (This is where it differs from the tx module's OperationContext,
 * which counts compute time only.)
 *
 * @module library/utils/execution-limits
 */

const { performance } = require('perf_hooks');

/** the longest a run can take (ms) */
const DEFAULT_MAX_MILLIS = 60000;
/** how deeply a run can nest */
const DEFAULT_MAX_DEPTH = 100;
/** the biggest collection a run can make */
const DEFAULT_MAX_ITEMS = 10000000;
/** the longest string a run can make (characters) */
const DEFAULT_MAX_STRING_LENGTH = 10000000;

/**
 * isOutOfTime() reads the clock once per this many units of work (a call is one unit, unless it
 * says how many it is). A run goes over its time by no more than this many units of work
 */
const WORK_UNITS_PER_CLOCK_READ = 50;

/** how much time (ms) can go by without the run giving the event loop a turn, when it asks yieldIfDue() */
const YIELD_INTERVAL = 10;

const yieldToEventLoop = () => new Promise(resolve => setImmediate(resolve));

class ExecutionLimits {
  /**
   * Each limit that is 0 or less isn't a limit
   *
   * @param {number} [maxMillis]
   * @param {number} [maxDepth]
   * @param {number} [maxItems]
   * @param {number} [maxStringLength]
   * @param {number} [maxSteps] - how many steps of work the run can take, where an engine counts
   *   them (e.g. each rule a StructureMap transform runs). Default: no limit
   * @param {Object} [options]
   * @param {function(): number} [options.now] - the clock (ms), for tests. Default performance.now
   * @param {function(): Promise} [options.yieldToEventLoop] - how to give the event loop a turn,
   *   for tests. Default: a setImmediate
   */
  constructor(maxMillis = DEFAULT_MAX_MILLIS, maxDepth = DEFAULT_MAX_DEPTH, maxItems = DEFAULT_MAX_ITEMS,
    maxStringLength = DEFAULT_MAX_STRING_LENGTH, maxSteps = 0, options = {}) {
    this.maxMillis = maxMillis;
    this.maxDepth = maxDepth;
    this.maxItems = maxItems;
    this.maxStringLength = maxStringLength;
    this.maxSteps = maxSteps;
    this.now = options.now || (() => performance.now());
    this.yieldToEventLoop = options.yieldToEventLoop || yieldToEventLoop;

    this.started = false; // whether the clock has started
    this.start = 0; // when it did
    this.yielded = 0; // the time (ms) given away in yields, which doesn't count
    this.lastYield = 0; // when the run last gave the event loop a turn (or started)
    this.outOfTime = false; // once out of time, always out of time
    this.workUnitsSinceLastClockRead = 0;
    this.depth = 0;
    this.steps = 0;
  }

  getMaxMillis() {
    return this.maxMillis;
  }

  getMaxDepth() {
    return this.maxDepth;
  }

  getMaxItems() {
    return this.maxItems;
  }

  getMaxStringLength() {
    return this.maxStringLength;
  }

  getMaxSteps() {
    return this.maxSteps;
  }

  getDepth() {
    return this.depth;
  }

  /**
   * Whether the run is out of time. The clock starts the first time this is asked. To keep this
   * cheap, the clock is only read once per WORK_UNITS_PER_CLOCK_READ units of work, so a run is
   * found to be out of time up to that many units late. Once out of time, the run stays out of time
   * (so a caller can ask, after an engine has failed, whether that was why).
   *
   * @param {number} [workUnit] - how many units of work this step is: e.g. one pass of the outer
   *   loop of a pair-wise comparison (distinct(), ~, union()...), where the work is the number of
   *   items the inner loop compares against
   * @returns {boolean}
   */
  isOutOfTime(workUnit = 1) {
    if (!(this.maxMillis > 0) || !Number.isFinite(this.maxMillis)) {
      return false;
    }
    if (this.outOfTime) {
      return true;
    }
    if (!this.started) {
      return this.startClock();
    }
    this.workUnitsSinceLastClockRead += Math.max(workUnit, 1);
    if (this.workUnitsSinceLastClockRead < WORK_UNITS_PER_CLOCK_READ) {
      return false;
    }
    return this.readClock();
  }

  /**
   * As isOutOfTime(), but always reads the clock: for a check before a step that may itself take
   * a while (a lookup or search that the host does)
   * @returns {boolean}
   */
  isOutOfTimeNow() {
    if (!(this.maxMillis > 0) || !Number.isFinite(this.maxMillis)) {
      return false;
    }
    if (this.outOfTime) {
      return true;
    }
    if (!this.started) {
      return this.startClock();
    }
    return this.readClock();
  }

  startClock() {
    this.started = true;
    this.start = this.now();
    this.lastYield = this.start;
    return false;
  }

  readClock() {
    this.workUnitsSinceLastClockRead = 0;
    this.outOfTime = this.elapsed() > this.maxMillis;
    return this.outOfTime;
  }

  /**
   * The time (ms) the run has taken so far: since it started, less the time it gave away in yields
   * @returns {number}
   */
  elapsed() {
    return this.started ? this.now() - this.start - this.yielded : 0;
  }

  /**
   * Give the event loop a turn, if the run has gone YIELD_INTERVAL ms without one, so that other
   * work isn't held up while this run goes on. The time until the run gets its turn back isn't
   * counted against it. Call it (awaited) where an async engine can stop for a moment: e.g. as it
   * goes round a loop over a collection.
   */
  async yieldIfDue() {
    if (!this.started) {
      this.startClock();
      return;
    }
    const now = this.now();
    if (now - this.lastYield >= YIELD_INTERVAL) {
      await this.yieldToEventLoop();
      const resumed = this.now();
      this.yielded += resumed - now;
      this.lastYield = resumed;
    }
  }

  /**
   * Going a level deeper. False (and still at the same level) if that's too deep: then don't call exit()
   * @returns {boolean}
   */
  enter() {
    this.depth++;
    if (this.maxDepth > 0 && this.depth > this.maxDepth) {
      this.depth--;
      return false;
    }
    return true;
  }

  /** Coming back out of a level that enter() let in */
  exit() {
    this.depth--;
  }

  /**
   * One more step of work: false if that's more than the run can take
   * @returns {boolean}
   */
  step() {
    this.steps++;
    return this.maxSteps <= 0 || this.steps <= this.maxSteps;
  }

  /** whether a collection of this many items is too big */
  isTooManyItems(count) {
    return this.maxItems > 0 && count > this.maxItems;
  }

  /** whether a string this long is too long */
  isTooLong(length) {
    return this.maxStringLength > 0 && length > this.maxStringLength;
  }

  /** the time limit in seconds, as messages say it (as Java: "60", "0.001") */
  maxSeconds() {
    return String(this.maxMillis / 1000);
  }
}

/**
 * The context of a run of an expression language or template engine, which carries the run's
 * ExecutionLimits. When one engine runs another, it passes its context as the app context, and
 * the engine it runs uses the limits it finds there, so that the whole run has one budget. An app
 * context that isn't one of these gets a budget of its own.
 */
class LimitedExecutionContext {
  /** @param {ExecutionLimits} executionLimits */
  constructor(executionLimits) {
    this.executionLimits = executionLimits;
  }

  getExecutionLimits() {
    return this.executionLimits;
  }

  /**
   * The limits of the run an app context belongs to, if it's the context of an engine's run; null
   * if it isn't
   * @param {*} appContext
   * @returns {ExecutionLimits|null}
   */
  static limitsOf(appContext) {
    return appContext instanceof LimitedExecutionContext ? appContext.getExecutionLimits() : null;
  }
}

module.exports = {
  ExecutionLimits,
  LimitedExecutionContext,
  DEFAULT_MAX_MILLIS,
  DEFAULT_MAX_DEPTH,
  DEFAULT_MAX_ITEMS,
  DEFAULT_MAX_STRING_LENGTH,
  WORK_UNITS_PER_CLOCK_READ,
  YIELD_INTERVAL
};
