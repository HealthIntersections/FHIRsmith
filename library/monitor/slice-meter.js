'use strict';

/**
 * What the stall watchdog (stall-watchdog.js) needs from the operations to tell a step that holds
 * the event loop from a busy server: when the step under way began, and how many steps ended (and
 * the longest of them) - written by OperationContext where it pauses, read by the watchdog's
 * worker thread from shared memory.
 *
 * An operation pauses every 10 ms of its own work, but the operations that paused in one turn of
 * the loop all run again in the next, one after the other. With many in flight (a burst of 495
 * type-ahead searches in 30 s, tx.fhir.org, 2026-12) the loop goes a second without turning though
 * no step is long: load, not a step to fix. The stall files didn't say which.
 *
 * Slots: [0] Date.now() when the step under way began (0: none); [1] steps ended; [2] the longest
 * step ended, ms; [3] the time of the steps ended, ms; [4] garbage collection, ms; [5] the longest
 * collection, ms; [6] collections - those written by the watchdog's observer on the main thread
 * (gcSeen); [7]-[10] slots 1, 3, 4 and 6 as they were at the last heartbeat (atBeat), where a stall
 * starts. The heartbeat also sets 2 and 5 to 0, unless [11] says the watchdog is reporting a stall
 * (it sets it, and clears it when it's done). Steps and collections have to account for a stall for
 * the watchdog to say what it was: one they don't (a sample on an empty stack, page faults) is native
 * code or the kernel.
 *
 * A step can't span a heartbeat (it holds the loop, and the heartbeat is a timer), so the watchdog
 * takes a step that began before the last heartbeat to be over: one whose end isn't recorded (an
 * operation's last step, or a step after some other wait) isn't taken for the one running.
 */

const buffer = new SharedArrayBuffer(12 * 8);
const slots = new Float64Array(buffer);

/** a step begins: an operation starts, or runs again after a pause */
function stepBegan(now = Date.now()) {
  slots[0] = now;
}

/** the step under way ends: the operation pauses */
function stepEnded(now = Date.now()) {
  const began = slots[0];
  if (began > 0) {
    slots[1] += 1;
    slots[3] += now - began;
    if (now - began > slots[2]) {
      slots[2] = now - began;
    }
  }
  slots[0] = 0;
}

/** a garbage collection took ms (its entry, from a PerformanceObserver, comes after it) */
function gcSeen(ms) {
  slots[4] += ms;
  slots[6] += 1;
  if (ms > slots[5]) {
    slots[5] = ms;
  }
}

/** the heartbeat (on the main thread): the counts where a stall would start */
function atBeat() {
  slots[7] = slots[1];
  slots[8] = slots[3];
  slots[9] = slots[4];
  slots[10] = slots[6];
  if (!slots[11]) {
    slots[2] = 0;
    slots[5] = 0;
  }
}

module.exports = { buffer, stepBegan, stepEnded, gcSeen, atBeat };
