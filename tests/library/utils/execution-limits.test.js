//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// library/utils/execution-limits.js: the port of Java's ExecutionLimitsTest, with a clock the
// tests move on (in place of Thread.sleep), and the yielding that the JS version adds.

const {
  ExecutionLimits, LimitedExecutionContext, WORK_UNITS_PER_CLOCK_READ, YIELD_INTERVAL
} = require('../../../library/utils/execution-limits');

/** A clock the test moves on */
function fakeClock() {
  const clock = { t: 1000 };
  clock.now = () => clock.t;
  return clock;
}

/** limits on a fake clock: (maxMillis, maxDepth, maxItems, maxStringLength, maxSteps) */
function limitsOn(clock, maxMillis, maxDepth = 0, maxItems = 0, maxStringLength = 0, maxSteps = 0, yieldToEventLoop = undefined) {
  return new ExecutionLimits(maxMillis, maxDepth, maxItems, maxStringLength, maxSteps, { now: clock.now, yieldToEventLoop });
}

describe('time', () => {
  // a huge time limit, or none, is never out of time
  test.each([Number.MAX_VALUE, Number.MAX_SAFE_INTEGER, Infinity, 0, -1, -Infinity])('no time limit: %s', (maxMillis) => {
    const clock = fakeClock();
    const limits = limitsOn(clock, maxMillis);
    for (let i = 0; i < WORK_UNITS_PER_CLOCK_READ * 3; i++) {
      expect(limits.isOutOfTime()).toBe(false);
      clock.t += 1e9;
    }
    expect(limits.isOutOfTimeNow()).toBe(false);
  });

  test('running out of time', () => {
    const clock = fakeClock();
    const limits = limitsOn(clock, 1);
    expect(limits.isOutOfTimeNow()).toBe(false); // starts the clock
    clock.t += 20;
    expect(limits.isOutOfTimeNow()).toBe(true);
    expect(limits.maxSeconds()).toBe('0.001');
    expect(new ExecutionLimits().maxSeconds()).toBe('60');
    expect(limitsOn(clock, 1500).maxSeconds()).toBe('1.5');
  });

  test('isOutOfTime() reads the clock one call in WORK_UNITS_PER_CLOCK_READ, and then stays out of time', () => {
    const clock = fakeClock();
    const limits = limitsOn(clock, 1);
    expect(limits.isOutOfTime()).toBe(false); // starts the clock
    clock.t += 20;
    let calls = 0;
    while (!limits.isOutOfTime()) {
      calls++;
      expect(calls).toBeLessThan(WORK_UNITS_PER_CLOCK_READ);
    }
    for (let i = 0; i < WORK_UNITS_PER_CLOCK_READ * 3; i++) {
      expect(limits.isOutOfTime()).toBe(true);
    }
    expect(limits.isOutOfTimeNow()).toBe(true);
  });

  test('a call that says it is WORK_UNITS_PER_CLOCK_READ units of work reads the clock itself', () => {
    const clock = fakeClock();
    const limits = limitsOn(clock, 1);
    expect(limits.isOutOfTime()).toBe(false);
    clock.t += 20;
    expect(limits.isOutOfTime(WORK_UNITS_PER_CLOCK_READ)).toBe(true);
    expect(limits.isOutOfTime()).toBe(true);
  });

  test('work adds up across calls', () => {
    const clock = fakeClock();
    const limits = limitsOn(clock, 1);
    expect(limits.isOutOfTime()).toBe(false);
    clock.t += 20;
    const half = Math.floor(WORK_UNITS_PER_CLOCK_READ / 2);
    expect(limits.isOutOfTime(half - 1)).toBe(false); // clock not read yet
    expect(limits.isOutOfTime(WORK_UNITS_PER_CLOCK_READ - half + 1)).toBe(true);
  });

  test('while there is time, it is never out of time, however often it is asked', () => {
    const clock = fakeClock();
    const limits = limitsOn(clock, 60000);
    for (let i = 0; i < WORK_UNITS_PER_CLOCK_READ * 10; i++) {
      expect(limits.isOutOfTime()).toBe(false);
      clock.t += 1;
    }
    expect(limits.isOutOfTimeNow()).toBe(false);
  });

  test('time spent waiting for the host counts', async () => {
    const clock = fakeClock();
    const limits = limitsOn(clock, 100);
    expect(limits.isOutOfTimeNow()).toBe(false);
    // a slow terminology call: the run waits, and the time is the run's
    await new Promise(resolve => {
      clock.t += 150;
      resolve();
    });
    expect(limits.isOutOfTimeNow()).toBe(true);
  });
});

describe('yielding', () => {
  test('gives the event loop a turn after YIELD_INTERVAL ms, and the time until it gets its turn back does not count', async () => {
    const clock = fakeClock();
    let yields = 0;
    const limits = limitsOn(clock, 100, 0, 0, 0, 0, async () => {
      yields++;
      clock.t += 1000; // other work on the event loop
    });
    await limits.yieldIfDue(); // starts the clock
    clock.t += YIELD_INTERVAL - 1;
    await limits.yieldIfDue();
    expect(yields).toBe(0); // not due yet
    clock.t += 1;
    await limits.yieldIfDue();
    expect(yields).toBe(1);
    expect(limits.elapsed()).toBe(YIELD_INTERVAL);
    expect(limits.isOutOfTimeNow()).toBe(false);
    await limits.yieldIfDue();
    expect(yields).toBe(1); // just had one
    clock.t += 95;
    expect(limits.isOutOfTimeNow()).toBe(true); // 105 ms of its own
  });

  test('a real yield lets other work run', async () => {
    const limits = new ExecutionLimits();
    await limits.yieldIfDue();
    let ran = false;
    setImmediate(() => {
      ran = true;
    });
    limits.lastYield -= YIELD_INTERVAL;
    await limits.yieldIfDue();
    expect(ran).toBe(true);
  });
});

describe('the other limits', () => {
  test('depth', () => {
    const limits = new ExecutionLimits(0, 2, 0, 0);
    expect(limits.enter()).toBe(true);
    expect(limits.enter()).toBe(true);
    expect(limits.enter()).toBe(false);
    expect(limits.getDepth()).toBe(2);
    limits.exit();
    expect(limits.enter()).toBe(true);
    const none = new ExecutionLimits(0, 0, 0, 0);
    for (let i = 0; i < 1000; i++) {
      expect(none.enter()).toBe(true);
    }
  });

  test('sizes', () => {
    const limits = new ExecutionLimits(0, 0, 10, 20);
    expect(limits.isTooManyItems(10)).toBe(false);
    expect(limits.isTooManyItems(11)).toBe(true);
    expect(limits.isTooLong(20)).toBe(false);
    expect(limits.isTooLong(21)).toBe(true);
    const none = new ExecutionLimits(0, 0, 0, 0);
    expect(none.isTooManyItems(Number.MAX_SAFE_INTEGER)).toBe(false);
    expect(none.isTooLong(Number.MAX_SAFE_INTEGER)).toBe(false);
  });

  test('steps', () => {
    const limits = new ExecutionLimits(0, 0, 0, 0, 3);
    expect(limits.step()).toBe(true);
    expect(limits.step()).toBe(true);
    expect(limits.step()).toBe(true);
    expect(limits.step()).toBe(false);
    const none = new ExecutionLimits();
    for (let i = 0; i < 1000; i++) {
      expect(none.step()).toBe(true);
    }
  });

  test('the defaults are Java\'s', () => {
    const limits = new ExecutionLimits();
    expect([limits.getMaxMillis(), limits.getMaxDepth(), limits.getMaxItems(), limits.getMaxStringLength(), limits.getMaxSteps()])
      .toEqual([60000, 100, 10000000, 10000000, 0]);
  });
});

test('the limits of an app context', () => {
  const limits = new ExecutionLimits();
  const ctxt = new LimitedExecutionContext(limits);
  expect(LimitedExecutionContext.limitsOf(ctxt)).toBe(limits);
  class EngineContext extends LimitedExecutionContext {}
  expect(LimitedExecutionContext.limitsOf(new EngineContext(limits))).toBe(limits);
  expect(LimitedExecutionContext.limitsOf('an app context')).toBeNull();
  expect(LimitedExecutionContext.limitsOf({ executionLimits: limits })).toBeNull();
  expect(LimitedExecutionContext.limitsOf(null)).toBeNull();
});
