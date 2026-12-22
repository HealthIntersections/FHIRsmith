'use strict';
//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The time one request may spend on SNOMED CT ECL (settings.eclTimeLimitMs; modules.tx.eclTimeLimit,
 * seconds, default 10): compiling expressions and evaluating them, in this engine or in main's
 * evaluator (sct-main-ecl.js), all together. Compute time, as the request's own time limit counts it
 * (OperationContext.computeElapsed): not the time it waits for a turn while others run.
 *
 * Compiling is synchronous and reads no rows (the evaluator reads them, a piece at a time), but it
 * checks for itself all the same (Compiler.eclCheck, at each expression node); evaluating checks at
 * each pause (OperationContext.deadCheck, while an ECL section is open), at each planned read
 * (Evaluator.spend), and between a member filter's statements. Over the limit is a 422 too-costly
 * (ECL_TOO_COSTLY_TIME). On tx.fhir.org (2026-12) one expression compiled for 175 s, while nothing
 * else ran: the request's own time limit (20 s) is only checked where the work pauses.
 */

const { settings } = require('./settings');
const { Issue } = require('../library/operation-outcome');

class EclBudget {
  /**
   * @param {object|null} opContext the request's (its clock, i18n and languages)
   * @param {number} limitMs 0 or Infinity: no limit
   */
  constructor(opContext, limitMs) {
    this.opContext = opContext;
    this.limitMs = limitMs;
    this.spent = 0; // compute time in ECL sections closed so far
    this.depth = 0; // ECL sections open (they nest: an expression's evaluation inside a compile)
    this.since = 0; // when the outermost open section began
    this.text = null; // the expression of the outermost section open (or last open), for the message
  }

  /** the request's budget (made on first use), or null without a request */
  static of(opContext) {
    if (!opContext) return null;
    if (!opContext.eclBudget) opContext.eclBudget = new EclBudget(opContext, settings.eclTimeLimitMs);
    return opContext.eclBudget;
  }

  now() {
    const oc = this.opContext;
    return oc && typeof oc.computeElapsed === 'function' ? oc.computeElapsed() : performance.now();
  }

  /** is an ECL section open? */
  get active() { return this.depth > 0; }

  /** open an ECL section (text: the expression, for the message) */
  begin(text = null) {
    // (the outermost section's expression: the one running when the budget runs out, not the
    // request's first, which may have been quick: #546)
    if (this.depth++ === 0) {
      this.since = this.now();
      this.text = text ? String(text) : null;
    } else if (text && !this.text) {
      this.text = String(text);
    }
  }

  /** close one */
  end() {
    if (this.depth > 0 && --this.depth === 0) this.spent += this.now() - this.since;
  }

  /** compute time spent on ECL so far, the open section included */
  elapsed() {
    return this.spent + (this.depth > 0 ? this.now() - this.since : 0);
  }

  /** throw the too-costly Issue when over the limit */
  check(place = 'ecl') {
    if (!(this.limitMs > 0) || this.limitMs === Infinity || this.elapsed() <= this.limitMs) return;
    const seconds = Math.round(this.limitMs / 100) / 10;
    const text = this.text ? (this.text.length > 200 ? this.text.slice(0, 200) + '...' : this.text) : '';
    const params = [seconds, text];
    const oc = this.opContext;
    const message = oc && oc.i18n ? oc.i18n.translate('ECL_TOO_COSTLY_TIME', oc.langs, params)
      : `The ECL took too long to evaluate (>${seconds}sec): '${text}'`;
    const err = new Issue('error', 'too-costly', null, 'ECL_TOO_COSTLY_TIME', message, 'too-costly', 422);
    err.place = place;
    if (oc && typeof oc.diagnostics === 'function') err.diagnostics = oc.diagnostics();
    throw err;
  }
}

module.exports = { EclBudget };
