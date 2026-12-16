const { TimeTracker, OperationContext } = require('../../tx/operation-context');
const { Languages } = require('../../library/i18n/languages');

describe('TimeTracker', () => {
  let timeTracker;

  beforeEach(() => {
    timeTracker = new TimeTracker();
  });

  test('should initialize with start time and empty steps', () => {
    expect(timeTracker.steps).toEqual([]);
    expect(timeTracker.startTime).toBeDefined();
    expect(typeof timeTracker.startTime).toBe('number');
  });

  test('should record steps with elapsed time', (done) => {
    timeTracker.step('first step');

    setTimeout(() => {
      timeTracker.step('second step');

      expect(timeTracker.steps).toHaveLength(2);
      expect(timeTracker.steps[0]).toMatch(/^\d+ms first step$/);
      expect(timeTracker.steps[1]).toMatch(/^\d+ms second step$/);

      // Second step should have higher elapsed time
      const firstElapsed = parseInt(timeTracker.steps[0].match(/(\d+)ms/)[1]);
      const secondElapsed = parseInt(timeTracker.steps[1].match(/(\d+)ms/)[1]);
      expect(secondElapsed).toBeGreaterThanOrEqual(firstElapsed);

      done();
    }, 10);
  });

  test('should return formatted log', () => {
    timeTracker.step('step 1');
    timeTracker.step('step 2');

    const log = timeTracker.log();
    expect(log).toContain('step 1');
    expect(log).toContain('step 2');
    expect(log).toContain('\n');
  });

  test('should create linked copy', () => {
    timeTracker.step('original step');
    const linked = timeTracker.link();

    expect(linked).toBeInstanceOf(TimeTracker);
    expect(linked.startTime).toBe(timeTracker.startTime);
    expect(linked.steps).toEqual(timeTracker.steps);
    expect(linked.steps).not.toBe(timeTracker.steps); // Should be copy, not reference
  });

  test('evaluates lazy step thunks only when log() is called', () => {
    const fn = jest.fn(() => 'expensive note');
    timeTracker.step(fn, 'http://example.org/vs');
    const linked = timeTracker.link();

    expect(fn).not.toHaveBeenCalled();

    const out = linked.log();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(out).toMatch(/\d+ms http:\/\/example\.org\/vs: expensive note/);
  });
});

describe('OperationContext lazy addNote', () => {
  test('does not invoke lazy note thunks when diagnostics are not read, and evaluates them on diagnostics()', () => {
    const ctx = new OperationContext(new Languages(), null, 'op-lazy-1', 20);
    const fn = jest.fn(() => 'lazy detail');
    ctx.addNote({ vurl: 'http://example.org/vs|1.0' }, fn);

    expect(fn).not.toHaveBeenCalled();

    const diag = ctx.diagnostics();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(diag).toContain('http://example.org/vs|1.0: lazy detail');
  });

  test('evaluates lazy note thunks on deadCheck time-limit too-costly error', () => {
    const ctx = new OperationContext(new Languages(), null, 'op-lazy-timeout', 0.001);
    ctx.debugging = false;
    ctx.operationName = 'ValueSet/$validate-code';
    const fn = jest.fn(() => 'checking code 1234-5 in http://loinc.org');
    ctx.addNote({ vurl: 'http://example.org/vs/slow|1.0' }, fn);

    expect(fn).not.toHaveBeenCalled();

    // Force compute elapsed past the 1ms limit and hit the check frequency threshold
    ctx._clock.compute = 5000;
    OperationContext._checkCounter = 1000;
    let caught = null;
    try {
      ctx.deadCheck('test-timeout');
    } catch (err) {
      caught = err;
    }

    expect(caught).not.toBeNull();
    expect(caught.cause).toBe('too-costly');
    expect(fn).toHaveBeenCalledTimes(1);
    expect(caught.diagnostics).toContain('http://example.org/vs/slow|1.0: checking code 1234-5 in http://loinc.org');
  });
});

describe('OperationContext.copy()', () => {
  test('preserves request-scoped auth, special-code-system, and cache limit fields', () => {
    const ctx = new OperationContext(new Languages(), null, 'op-test-1', 20);
    const specialCodeSystems = new Set(['http://example.org/listed']);
    const mayUploadSpecialCheck = async () => true;
    const usageTracker = { record: () => {} };

    ctx.cacheId = 'cache-123';
    ctx.operationName = 'ValueSet/$batch-validate-code';
    ctx.usageTracker = usageTracker;
    ctx.ecosystemForwarded = true;
    ctx.specialCodeSystems = specialCodeSystems;
    ctx.administratorEmail = 'tx-admin@example.org';
    ctx.mayUploadSpecialCheck = mayUploadSpecialCheck;
    ctx.mayUploadSpecial = true;
    ctx.loggedIn = true;
    ctx.cacheMaxConcepts = 500000;
    ctx.cacheMaxConceptsLoggedIn = 500000;
    ctx.anonymousMaxRows = 50;
    ctx.noteSameUrlSupplement('http://example.org/supp|1');
    ctx.batchPrefetch = { marker: true };

    const copy = ctx.copy({ ownProviders: true });

    expect(copy.id).toBe('op-test-1');
    expect(copy.cacheId).toBe('cache-123');
    expect(copy.operationName).toBe('ValueSet/$batch-validate-code');
    expect(copy.usageTracker).toBe(usageTracker);
    expect(copy.ecosystemForwarded).toBe(true);
    expect(copy.specialCodeSystems).toBe(specialCodeSystems);
    expect(copy.administratorEmail).toBe('tx-admin@example.org');
    expect(copy.mayUploadSpecialCheck).toBe(mayUploadSpecialCheck);
    expect(copy.mayUploadSpecial).toBe(true);
    expect(copy.loggedIn).toBe(true);
    expect(copy.cacheMaxConcepts).toBe(500000);
    expect(copy.cacheMaxConceptsLoggedIn).toBe(500000);
    expect(copy.anonymousMaxRows).toBe(50);

    // Entry-scoped fields stay unshared
    expect(copy.sameUrlSupplements).toBeNull();
    expect(copy.batchPrefetch).toBeNull();
    expect(copy._providers).not.toBe(ctx._providers);
    expect(copy._clock).toBe(ctx._clock);
    expect(copy._external).toBe(ctx._external);
  });

  test('preserves undefined mayUploadSpecial and false loggedIn without coercion', () => {
    const ctx = new OperationContext(new Languages(), null, 'op-test-2', 20);
    const check = async () => false;
    ctx.administratorEmail = 'admin@example.org';
    ctx.mayUploadSpecialCheck = check;
    ctx.loggedIn = false;

    const copy = ctx.copy();
    expect(copy.administratorEmail).toBe('admin@example.org');
    expect(copy.mayUploadSpecialCheck).toBe(check);
    expect(copy.mayUploadSpecial).toBeUndefined();
    expect(copy.loggedIn).toBe(false);
    expect(copy._providers).toBe(ctx._providers);
  });
});
