// When the event loop is held, a worker thread reads the main thread's stack and writes it to
// a file in the log folder, and the stall is logged once the loop runs again
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startStallWatchdog, readProcState, describeProcState } = require('../../../library/monitor/stall-watchdog');

// holds the event loop until the watchdog has written a stack sample (or 20 s): a sample that
// lands after the loop is free again doesn't show this function
function heldHere(dir) {
  const end = Date.now() + 20000;
  let n = 0;
  while (Date.now() < end) {
    n += [1, 2, 3].map(x => x * 2).length;
    if (n % 200000 === 0) {
      const files = fs.readdirSync(dir);
      if (files.length > 0 && / blocked \d+s/.test(fs.readFileSync(path.join(dir, files[0]), 'utf8'))) {
        break;
      }
    }
  }
  return n;
}

describe('stall watchdog', () => {
  test('a held event loop: its stack is in a file, and in the log once it runs again', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stall-'));
    const warnings = [];
    const log = { warn: (m) => warnings.push(m), error: (m) => warnings.push('ERROR ' + m) };
    const wd = startStallWatchdog({ thresholdSeconds: 1, dir, label: 'tx9', log });
    try {
      await new Promise(r => setTimeout(r, 1200)); // the worker starts
      heldHere(dir);
      await new Promise(r => setTimeout(r, 2500)); // it notices the loop is running again
      const files = fs.readdirSync(dir);
      expect(files).toHaveLength(1);
      expect(files[0]).toMatch(/^stall-tx9-.*\.txt$/);
      const text = fs.readFileSync(path.join(dir, files[0]), 'utf8');
      expect(text).toContain('has not run since');
      expect(text).toContain('at heldHere (');
      expect(text).toContain('stall-watchdog.test.js');
      expect(text).toContain('the event loop is running again');
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toMatch(/The event loop was blocked for about \d+s/);
      expect(warnings[0]).toContain('heldHere (');
      if (fs.existsSync('/proc/self/stat')) {
        // on Linux, what the kernel says over the stall: the thread was running, on the CPU
        expect(text).toMatch(/over the stall: main thread R; cpu \d+\.\d\ds in \d+\.\d\ds; major faults \+\d+/);
        expect(warnings[0]).toContain('over the stall: main thread R');
      }
    } finally {
      await wd.stop();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 40000);

  test('one operation\'s step that holds the loop: the verdict says so, and it is a warning', async () => {
    const { OperationContext } = require('../../../tx/operation-context');
    const { TestUtilities } = require('../../test-utilities');
    const i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stall-'));
    const warnings = [];
    const infos = [];
    const log = { warn: (m) => warnings.push(m), info: (m) => infos.push(m), error: (m) => warnings.push('ERROR ' + m) };
    const wd = startStallWatchdog({ thresholdSeconds: 1, dir, label: 'tx7', log });
    try {
      await new Promise(r => setTimeout(r, 1200)); // the worker starts
      new OperationContext('en', i18n, null, 30); // an operation starts: its first step
      heldHere(dir);
      await new Promise(r => setTimeout(r, 2500));
      const text = fs.readFileSync(path.join(dir, fs.readdirSync(dir)[0]), 'utf8');
      expect(text).toMatch(/, in an operation's step of (\d+\.\ds|\d+ ms):/);
      expect(text).toMatch(/verdict: one operation's step held the loop: (\d+\.\ds|\d+ ms) without a pause/);
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toContain('one operation\'s step held the loop');
      expect(infos).toHaveLength(0);
    } finally {
      await wd.stop();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 40000);

  test('load: many operations, each pausing, whose steps fill a turn - the verdict says so, and it is logged as information', async () => {
    const { OperationContext } = require('../../../tx/operation-context');
    const { TestUtilities } = require('../../test-utilities');
    const i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stall-'));
    const warnings = [];
    const infos = [];
    const log = { warn: (m) => warnings.push(m), info: (m) => infos.push(m), error: (m) => warnings.push('ERROR ' + m) };
    const wd = startStallWatchdog({ thresholdSeconds: 1, dir, label: 'tx6', log });
    try {
      await new Promise(r => setTimeout(r, 1200));
      // 40 operations, steps of 40 ms each with a pause between: a turn of the loop is 1.6 s
      await Promise.all(Array.from({ length: 40 }, async () => {
        await new Promise(r => setImmediate(r));
        const oc = new OperationContext('en', i18n, null, 60);
        for (let k = 0; k < 4; k++) {
          const until = Date.now() + 40;
          while (Date.now() < until) { /* a step */ }
          await oc.checkAndYield('test');
        }
      }));
      await new Promise(r => setTimeout(r, 2500));
      const files = fs.readdirSync(dir);
      expect(files.length).toBeGreaterThan(0);
      const verdicts = files.map(f => (fs.readFileSync(path.join(dir, f), 'utf8').match(/verdict: (.*)/) || [])[1]);
      // (the first turn: each operation's first step; the later ones: a step each)
      expect(verdicts.filter(v => v && v.startsWith('load: '))).not.toHaveLength(0);
      expect(verdicts).toEqual(verdicts.map(() => expect.stringMatching(/^load: /)));
      expect(infos.length).toBe(files.length);
      expect(infos[0]).toMatch(/The event loop was busy for about \d+s .*load: \d+ operation steps ran one after another in this turn of the loop \(\d+(\.\d)?m?s\), the longest \d+ ms/);
      expect(warnings).toHaveLength(0);
    } finally {
      await wd.stop();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 40000);

  // a held loop with the verdict it gets: start the watchdog, run setup (in the loop), then hold it
  async function verdictFor(label, hold) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stall-'));
    const warnings = [];
    const infos = [];
    const log = { warn: (m) => warnings.push(m), info: (m) => infos.push(m), error: (m) => warnings.push('ERROR ' + m) };
    const wd = startStallWatchdog({ thresholdSeconds: 1, dir, label, log });
    try {
      await new Promise(r => setTimeout(r, 1200));
      await hold(dir);
      await new Promise(r => setTimeout(r, 2500));
      const text = fs.readFileSync(path.join(dir, fs.readdirSync(dir)[0]), 'utf8');
      return { verdict: (text.match(/verdict: (.*)/) || [])[1], warnings, infos };
    } finally {
      await wd.stop();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  test('a few short steps and then a hold outside any operation is not load: the steps don\'t account for it (tx2, 2027-01-01)', async () => {
    const { OperationContext } = require('../../../tx/operation-context');
    const { TestUtilities } = require('../../test-utilities');
    const meter = require('../../../library/monitor/slice-meter');
    const i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
    const r = await verdictFor('tx5', async (dir) => {
      const oc = new OperationContext('en', i18n, null, 30);
      for (let k = 0; k < 2; k++) {
        const until = Date.now() + 17;
        while (Date.now() < until) { /* a step */ }
        await oc.checkAndYield('test');
      }
      meter.stepEnded(); // its last step ends; what holds the loop next isn't an operation's
      heldHere(dir);
    });
    expect(r.verdict).toMatch(/^not JavaScript that was seen: the operations' steps account for \d+ ms of the \d+\.\ds/);
    expect(r.warnings).toHaveLength(1);
    expect(r.infos).toHaveLength(0);
  }, 40000);

  test('garbage collection that is most of the stall: the verdict says so', async () => {
    const meter = require('../../../library/monitor/slice-meter');
    const r = await verdictFor('tx4', async (dir) => {
      // (a collection can't be made to order: its entry, as the observer would record it)
      heldHere(dir); // (the stall has begun: its sample is written)
      meter.gcSeen(1100);
    });
    expect(r.verdict).toMatch(/^garbage collection: 1\.1s of the \d+\.\ds \(\d+ collection\(s\), the longest 1\.1s\) - the heap, not a step/);
    expect(r.warnings).toHaveLength(1);
  }, 40000);

  test('a step that held the loop says how much of it was garbage collection', async () => {
    const { OperationContext } = require('../../../tx/operation-context');
    const { TestUtilities } = require('../../test-utilities');
    const meter = require('../../../library/monitor/slice-meter');
    const i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
    const r = await verdictFor('tx3', async (dir) => {
      new OperationContext('en', i18n, null, 30);
      heldHere(dir);
      meter.gcSeen(300);
    });
    expect(r.verdict).toMatch(/^one operation's step held the loop: .* without a pause \(the stack shows where\); garbage collection \d+ ms \(\d+, the longest 300 ms\)/);
  }, 40000);

  test('a block only a little over the threshold is seen too', async () => {
    // a beat and a look once a second missed most of these: the beat is a threshold old for only
    // the last part of the block (tx.fhir.org: a 2.1 s block, with a 2 s threshold, had no file)
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stall-'));
    const warnings = [];
    const log = { warn: (m) => warnings.push(m), error: (m) => warnings.push('ERROR ' + m) };
    const wd = startStallWatchdog({ thresholdSeconds: 1, dir, label: 'tx8', log });
    try {
      for (let round = 0; round < 3; round++) {
        await new Promise(r => setTimeout(r, 1200)); // the worker starts; the loop runs between blocks
        const until = Date.now() + 1300;
        while (Date.now() < until) { /* held for 1.3 s */ }
      }
      await new Promise(r => setTimeout(r, 1000));
      // (each block is seen; a hiccup on a busy machine can add one, so at least three)
      expect(fs.readdirSync(dir).filter(f => f.startsWith('stall-tx8-')).length).toBeGreaterThanOrEqual(3);
    } finally {
      await wd.stop();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 40000);

  test('what /proc says, and what changed (Linux only)', () => {
    const before = readProcState(process.pid);
    if (!before) {
      expect(fs.existsSync('/proc/self/stat')).toBe(false);
      return;
    }
    expect(before.state).toMatch(/^[A-Za-z]$/);
    expect(Number.isFinite(before.cpuMs)).toBe(true);
    expect(Number.isFinite(before.majflt)).toBe(true);
    const after = { ...before, at: before.at + 2000, cpuMs: before.cpuMs + 1500, majflt: before.majflt + 12, state: 'D', wchan: 'folio_wait_bit',
      pressure: { io: { some: { avg10: 40.5, total: 1000000 }, full: { avg10: 30, total: 900000 } } } };
    const before2 = { ...before, pressure: { io: { some: { avg10: 0, total: 0 }, full: { avg10: 0, total: 0 } } } };
    const line = describeProcState(before2, after);
    expect(line).toMatch(/^main thread D in folio_wait_bit; cpu 1\.50s in 2\.00s; major faults \+12; rss \d+ MB, swap /);
    expect(line).toContain('pressure some/full avg10: io 40.5%/30% (+1.00s)');
  });

  test('0: not started', () => {
    expect(startStallWatchdog({ thresholdSeconds: 0, dir: os.tmpdir(), label: 'x', log: {} })).toBeNull();
  });
});
