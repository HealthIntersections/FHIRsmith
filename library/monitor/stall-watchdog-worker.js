'use strict';

// The stall watchdog's watcher (library/monitor/stall-watchdog.js), run as a worker thread: it watches
// the heartbeat the main thread writes, and when that stops, samples the main thread's stack
// through the inspector and records what /proc says.
//
// A file of its own, not source put together from functions' toString(): under jest --coverage
// those carry the coverage counters, which don't exist in the worker, so it failed on its
// first readProcState and recorded nothing (the CI run).

const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const inspector = require('inspector');
const { readProcState, describeProcState } = require('./proc-state');

const MAX_PROC_LINES = 60;

const beat = new BigInt64Array(workerData.buffer);
// the operations' steps (slice-meter.js): [began, ended, longest ended]
const meter = workerData.meter ? new Float64Array(workerData.meter) : null;
const { thresholdMs, checkMs, dir, label, maxSamples, sampleTimeoutMs, stackExpression } = workerData;
// how often the heartbeat is looked at (stall-watchdog.js: as often as it is written)
const CHECK_MS = Number.isInteger(checkMs) && checkMs > 0 ? checkMs : 1000;
// the kernel's view of the thread goes in the file once a second of the stall
const PROC_EVERY_MS = 1000;

let stall = null; // { since, samples, file }
let busy = false;

const secs = (ms) => (ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + 's');

/**
 * How long the step under way has run, ms, at now; or null: no operation's step is under way, or
 * the one recorded began before the last heartbeat (so it's over: a step can't span one)
 */
function stepAge(now, lastBeat) {
  if (!meter) return null;
  const began = meter[0];
  return began > 0 && began >= lastBeat ? now - began : null;
}

/**
 * Which kind of stall it was: one step that held the loop (the longest seen at a sample, or ended
 * in the stall, is most of the threshold), load (many steps, none of them long), or not known
 */
function verdictOf(s) {
  if (!meter) return null;
  const ended = meter[1] - s.stepsBase;
  const longestEnded = meter[2];
  const longest = Math.max(longestEnded, ...s.samples.map((x) => x.stepMs || 0));
  if (longest >= thresholdMs * 0.5) {
    return { kind: 'step', text: `one operation's step held the loop: ${secs(longest)} without a pause (the stack shows where)` };
  }
  if (ended >= 2) {
    return { kind: 'load', text: `load: ${ended} operation steps ran one after another in this turn of the loop, the longest ${Math.round(longest)} ms - no one step held it` };
  }
  return { kind: 'unknown', text: 'no operation\'s step was seen running (code outside an operation, or a step after a wait the operations don\'t record)' };
}

function sample(done) {
  const session = new inspector.Session();
  let finished = false;
  const finish = (frames, error) => {
    if (finished) return;
    finished = true;
    try { session.disconnect(); } catch (e) { /* already gone */ }
    done(frames, error);
  };
  try {
    session.connectToMainThread();
  } catch (e) {
    done(null, e.message);
    return;
  }
  session.post('Runtime.evaluate', { expression: stackExpression, returnByValue: true, silent: true }, (err, res) => {
    if (err) {
      finish(null, err.message);
    } else if (res.exceptionDetails || !res.result || !Array.isArray(res.result.value)) {
      finish(null, 'the stack could not be read: ' + ((res.exceptionDetails && res.exceptionDetails.text) || 'no value'));
    } else {
      finish(res.result.value, null);
    }
  });
  // a sample that never lands (a garbage collection that doesn't end): give up on this one
  setTimeout(() => finish(null, 'no answer from the main thread'), sampleTimeoutMs);
}

function write(text) {
  try {
    fs.appendFileSync(stall.file, text);
  } catch (e) {
    fs.writeSync(2, 'stall watchdog: unable to write ' + stall.file + ': ' + e.message + '\n');
  }
}

setInterval(() => {
  if (busy) return;
  const now = Date.now();
  const last = Number(Atomics.load(beat, 0));
  const blocked = now - last;
  if (blocked < thresholdMs) {
    if (stall) {
      write('\n' + new Date(now).toISOString() + ' the event loop is running again, ' + Math.round(blocked / 1000) + 's after the heartbeat\n');
      let proc = null;
      const end = readProcState(process.pid);
      if (stall.procBase && end) {
        // the thread's state as last seen during the stall (it is running again now)
        const seen = stall.procPrev || stall.procBase;
        proc = describeProcState(stall.procBase, Object.assign({}, end, { state: seen.state, wchan: seen.wchan }));
        write('over the stall: ' + proc + '\n');
      }
      const verdict = verdictOf(stall);
      if (verdict) write('verdict: ' + verdict.text + '\n');
      parentPort.postMessage({ since: stall.since, until: now, samples: stall.samples, file: stall.file, proc, verdict });
      stall = null;
    }
    return;
  }
  if (!stall) {
    const stamp = new Date(last).toISOString().replace(/[:.]/g, '-');
    const procBase = readProcState(process.pid);
    stall = { since: last, samples: [], file: path.join(dir, 'stall-' + label + '-' + stamp + '.txt'), next: now, procBase, procPrev: procBase, procLines: 0, procNext: now + PROC_EVERY_MS,
      stepsBase: meter ? meter[1] : 0 };
    // the longest step from here on (slice-meter.js)
    if (meter) meter[2] = 0;
    write('The event loop of process ' + process.pid + ' (' + label + ') has not run since ' + new Date(last).toISOString() + '\n');
  } else if (stall.procPrev && stall.procLines < MAX_PROC_LINES && now >= stall.procNext) {
    stall.procNext = now + PROC_EVERY_MS;
    // what the kernel says, each second of the stall
    const cur = readProcState(process.pid);
    if (cur) {
      write(new Date(now).toISOString() + ' ' + describeProcState(stall.procPrev, cur) + '\n');
      stall.procPrev = cur;
      stall.procLines++;
    }
  }
  if (stall.samples.length >= maxSamples || now < stall.next) return;
  busy = true;
  sample((frames, error) => {
    busy = false;
    const at = Date.now();
    stall.next = at + thresholdMs;
    const lastBeat = Number(Atomics.load(beat, 0));
    const s = { at, blockedMs: at - lastBeat, frames, error, stepMs: stepAge(at, lastBeat) };
    stall.samples.push(s);
    write('\n' + new Date(at).toISOString() + ' blocked ' + Math.round(s.blockedMs / 1000) + 's' +
      (s.stepMs != null ? ', in an operation\'s step of ' + secs(s.stepMs) : '') +
      (frames ? ':\n  at ' + frames.join('\n  at ') : ': no stack (' + error + ')') + '\n');
  });
}, CHECK_MS);
