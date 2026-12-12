// library/server/daily-report.js
// A daily markdown report on the server, emailed at midnight (local time) - or, if the
// server was down at midnight, as soon as it comes up afterwards. It's only sent when
// there's a way to send it: the top-level "email" block (see library/utils/mailer.js) and
// someone to send it to:
//
//   "dailyReport": {
//     "enabled": true,          // default true; the report still needs "email" and "to"
//     "to": ["ops@example.org"]
//   }
//
// The report is:
//  - a paragraph on the server's own stability since the last report: how much of the
//    time it was up, restarts, and any upgrade (from the run history ServerStats keeps)
//  - under the launcher (cluster.js), a paragraph on the cluster: processes that exited or
//    were recycled and how long they were unavailable, and what the launcher refused or
//    abandoned itself (library/cluster/cluster-events.js)
//  - a paragraph from each running module that has something to say. A module takes part
//    by having `dailyReport({since, now})` return markdown (a string, or a promise of one);
//    an empty return means no paragraph. By default modules have nothing to say
//  - a paragraph on the system: version, Node and OS, how long this run has been up, the
//    log files and the free disk space they're drawing on
//
// When each report was sent is kept in [data]/daily-report.json, which is how a restart
// knows whether last midnight's report is still owed, and what period the next one covers.

const fs = require('fs');
const os = require('os');
const path = require('path');
const folders = require('./folder-setup');
const { blockSummary } = require('./block-monitor');
// the module the server's own counts are under (stats.js SERVER_MODULE)
const SERVER_MODULE = '(server)';

const DAY_MS = 24 * 60 * 60 * 1000;
// headings for the modules' paragraphs; a module not listed is headed by its key
const MODULE_TITLES = {
  auth: 'Users and logins',
  tx: 'Terminology server',
  registry: 'Terminology server registry',
  packages: 'Packages',
  rest: 'FHIR REST',
  xig: 'XIG',
  shl: 'SMART Health Links',
  ips: 'IPS',
  testing: 'Testing',
  tester: 'Tester',
  publisher: 'Publisher',
  vcl: 'VCL',
  token: 'Tokens',
  extTracker: 'Extension tracker',
  folder: 'Folders'
};
const STATE_FILE = 'daily-report.json';
const TASK_NAME = 'daily report';

function pad(n) {
  return String(n).padStart(2, '0');
}

/** 2026-10-22 for the local date of `time` */
function localDate(time) {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 2026-10-22 14:05 local */
function localDateTime(time) {
  const d = new Date(time);
  return `${localDate(time)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** The next local midnight after `now` */
function nextMidnight(now) {
  const d = new Date(now);
  d.setHours(24, 0, 0, 0);
  return d.getTime();
}

/** "2d 3h 15m" - to the minute, which is all a daily report needs */
function formatSpan(ms) {
  const minutes = Math.round(Math.max(0, ms) / 60000);
  if (minutes < 1) {
    return 'less than a minute';
  }
  const parts = [];
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (mins || parts.length === 0) parts.push(`${mins}m`);
  return parts.join(' ');
}

/** "24 hours", "3 days" - for the report title; rounded, since it's a description of the period */
function describeSpan(ms) {
  const hours = Math.round(ms / 3600000);
  if (hours < 48) {
    return plural(Math.max(1, hours), 'hour');
  }
  return plural(Math.round(hours / 24), 'day');
}

/** "once", "twice", "3 times" */
function times(n) {
  return n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

class DailyReport {

  /**
   * @param config - the "dailyReport" block
   * @param deps - {log, stats, modules, mailer, npmAudit, version, serverId, stateFile, cluster}
   *   modules is the server's {name: instance} map; npmAudit the server's NpmAudit (optional);
   *   version the server's version; serverId the name the report goes out under (config.hostName);
   *   cluster true for the master under the launcher (the cluster paragraph is always there)
   */
  constructor(config, deps) {
    this.config = config || {};
    this.log = deps.log || console;
    this.stats = deps.stats;
    this.modules = deps.modules || {};
    this.mailer = deps.mailer;
    this.npmAudit = deps.npmAudit || null;
    this.version = deps.version;
    this.serverId = deps.serverId || os.hostname();
    this.cluster = Boolean(deps.cluster);
    this.stateFile = deps.stateFile || folders.filePath(STATE_FILE);
    this.timer = null;
    this.running = false;
  }

  /**
   * Whether reports will go out: turned on, somewhere to send them, and a
   * way to send them.
   */
  get enabled() {
    const to = this.config.to;
    const hasRecipient = Array.isArray(to) ? to.length > 0 : Boolean(to);
    return this.config.enabled !== false && hasRecipient && Boolean(this.mailer && this.mailer.configured());
  }

  /**
   * Say in the log why reports won't be sent, if they won't; then send the
   * one owed from last midnight if the server was down for it, and set the
   * timer for the next.
   */
  start(now = Date.now()) {
    if (this.config.enabled === false) {
      return;
    }
    if (!this.enabled) {
      const why = !(this.mailer && this.mailer.configured()) ? 'no "email" block in the configuration' : 'no "dailyReport.to" recipients';
      this.log.info(`Daily report: not sent (${why})`);
      return;
    }
    if (this.stats) {
      this.stats.addTask(TASK_NAME, 'daily');
    }
    const state = this.readState();
    // owed if a midnight has passed since the last report went out (a server
    // that has never reported waits for its first midnight)
    if (state.sentAt && localDate(state.sentAt) !== localDate(now)) {
      this.log.info('Daily report: the server was down at midnight, sending it now');
      void this.run(now);
    }
    this.schedule(now);
  }

  schedule(now = Date.now()) {
    const delay = Math.max(1000, nextMidnight(now) - now);
    this.timer = setTimeout(() => {
      this.timer = null;
      // run() handles its own errors, so the promise never rejects
      void this.run().finally(() => this.schedule());
    }, delay);
    if (this.timer.unref) {
      this.timer.unref();
    }
  }

  stop() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  readState() {
    try {
      if (fs.existsSync(this.stateFile)) {
        return JSON.parse(fs.readFileSync(this.stateFile, 'utf8')) || {};
      }
    } catch (e) {
      this.log.warn(`Daily report: unable to read ${this.stateFile}: ${e.message}`);
    }
    return {};
  }

  writeState(state) {
    try {
      fs.mkdirSync(path.dirname(this.stateFile), {recursive: true});
      fs.writeFileSync(this.stateFile, JSON.stringify(state, null, 2));
    } catch (e) {
      this.log.error(`Daily report: unable to write ${this.stateFile}: ${e.message}`);
    }
  }

  /**
   * Build and send the report covering the time since the last one (or the
   * last day, for a first report). Never throws.
   */
  async run(now = Date.now()) {
    if (this.running) {
      return false;
    }
    this.running = true;
    try {
      const state = this.readState();
      const since = state.sentAt || (now - DAY_MS);
      if (this.stats) {
        this.stats.task(TASK_NAME, 'Building');
        if (typeof this.stats.flushNow === 'function') {
          // so the modules' counts run right up to now
          this.stats.flushNow(now);
        }
      }
      const text = await this.build(since, now);
      await this.mailer.send({to: this.config.to, subject: this.subject(), text: text});
      this.writeState({sentAt: now, date: localDate(now)});
      if (this.stats) {
        this.stats.taskDone(TASK_NAME, `Sent ${localDateTime(now)}`);
      }
      return true;
    } catch (e) {
      this.log.error(`Daily report: not sent: ${e.message}`);
      if (this.stats) {
        this.stats.taskError(TASK_NAME, `Not sent: ${e.message}`);
      }
      return false;
    } finally {
      this.running = false;
    }
  }

  subject() {
    return `${this.serverId} daily report`;
  }

  /**
   * The report as markdown, for the period since .. now.
   */
  async build(since, now = Date.now()) {
    const parts = [];
    parts.push(`# ${this.serverId} daily report for ${localDateTime(now)} covering the last ${describeSpan(now - since)}`);
    parts.push('## Stability');
    parts.push(this.stabilityParagraph(since, now));
    const cluster = this.clusterParagraph(since, now);
    if (cluster) {
      parts.push('## Cluster');
      parts.push(cluster);
    }
    for (const [name, module] of Object.entries(this.modules)) {
      // let other requests run between the modules' reports: one module's report is often
      // synchronous (its database's queries), and one after another they held the server for
      // seconds at midnight (npm.fhir.org, 2026-11)
      await new Promise(resolve => setImmediate(resolve));
      const t0 = Date.now();
      const text = await this.moduleParagraph(name, module, since, now);
      if (Date.now() - t0 > 500) {
        this.log.info(`Daily report: the ${name} module's report took ${Date.now() - t0}ms`);
      }
      if (text) {
        parts.push(`## ${MODULE_TITLES[name] || name}`);
        parts.push(text);
      }
    }
    parts.push('## System');
    parts.push(this.systemParagraph(now));
    const tasks = this.tasksParagraph(now);
    if (tasks) {
      parts.push('## Background tasks');
      parts.push(tasks);
    }
    return parts.join('\n\n') + '\n';
  }

  /**
   * How much of the period the server was running, restarts, and upgrades -
   * from the run history. Each run counts from its start to its last
   * heartbeat (every minute), so a crash shows as down from about when it
   * happened.
   */
  stabilityParagraph(since, now) {
    const runs = this.stats ? this.stats.runHistory(since, now) : null;
    if (!runs) {
      const blocks = this.blocksSentence(since, now);
      return 'No run history is available (the statistics database is not in use), so the uptime over the period is unknown.' +
        (blocks ? ' ' + blocks : '');
    }
    const period = now - since;
    let running = 0;
    const restarts = [];
    const upgrades = [];
    let previous = null;
    for (const run of runs) {
      const from = Math.max(run.started, since);
      const to = Math.min(run.lastSeen, now);
      if (to > from) {
        running += to - from;
      }
      if (run.started >= since) {
        restarts.push(run);
      }
      // (the runs include the one before the period, and any still running when it began: an
      // upgrade is in the period only if the new version started in it)
      if (previous && run.started >= since && run.version && previous.version && run.version !== previous.version) {
        upgrades.push({from: previous.version, to: run.version, at: run.started});
      }
      previous = run;
    }
    const percent = period > 0 ? Math.min(100, (running * 100) / period) : 100;
    const pct = percent >= 100 ? '100' : (Math.floor(percent * 10) / 10).toFixed(1);
    const sentences = [];
    sentences.push(`${this.serverId} was up for ${formatSpan(running)} of the ${formatSpan(now - since)} since the last report (${pct}%).`);
    if (restarts.length === 0) {
      sentences.push('It ran without interruption.');
    } else {
      const when = restarts.map(r => localDateTime(r.started)).join(', ');
      sentences.push(`It ${restarts.length === 1 ? 'started' : 'started ' + plural(restarts.length, 'time')} during the period (${when}).`);
    }
    // the gap before a restart is the downtime; name the worst one if there is one
    let worst = null;
    for (let i = 1; i < runs.length; i++) {
      const gapStart = Math.max(runs[i - 1].lastSeen, since);
      const gap = runs[i].started - gapStart;
      if (gap > 0 && (!worst || gap > worst.length)) {
        worst = {length: gap, at: gapStart};
      }
    }
    if (worst && worst.length >= 60 * 1000) {
      sentences.push(`The longest outage was ${formatSpan(worst.length)}, from ${localDateTime(worst.at)}.`);
    }
    for (const u of upgrades) {
      sentences.push(`It was upgraded from v${u.from} to v${u.to} at ${localDateTime(u.at)}.`);
    }
    if (upgrades.length === 0) {
      sentences.push(`It was not upgraded (v${this.version}).`);
    }
    const blocks = this.blocksSentence(since, now);
    if (blocks) {
      sentences.push(blocks);
    }
    return sentences.join(' ');
  }

  /**
   * How often the event loop was held for 2, 5 and 10 seconds or more (library/server/block-monitor.js);
   * each one is in the log with the requests that were in flight
   */
  blocksSentence(since, now) {
    if (!this.stats || typeof this.stats.countsSince !== 'function') {
      return null;
    }
    const counts = this.stats.countsSince(since, now, SERVER_MODULE);
    const {over2, over5, over10} = blockSummary(counts);
    const partial = counts.persisted ? '' : ' (this run only: the statistics database is not in use)';
    if (over2 === 0) {
      return `The event loop was never blocked for 2 seconds or more${partial}.`;
    }
    const longer = over5 === 0 ? 'none of them for 5 seconds or more'
      : `${over5} of them for 5 seconds or more, ${over10 === 0 ? 'none' : over10} for 10 seconds or more`;
    return `The event loop was blocked for 2 seconds or more ${times(over2)} (${longer})${partial}; ` +
      'each is in the log ("Event loop blocked"), with the requests that were in flight.';
  }

  /**
   * Under the launcher: what it saw (library/cluster/cluster-events.js) - processes that exited or
   * were recycled, how long each was unavailable, and what it answered itself. Null for a
   * single server (no role, and no events recorded).
   */
  clusterParagraph(since, now) {
    const events = this.stats && typeof this.stats.clusterEventsSince === 'function' ? this.stats.clusterEventsSince(since, now) : null;
    if (!this.cluster && !(events && events.length > 0)) {
      return null;
    }
    if (!events) {
      return 'No record of the launcher\'s events is available (the statistics database is not in use).';
    }
    const sum = (rows) => rows.reduce((n, r) => n + r.count, 0);
    const of = (kind, process) => events.filter(e => e.kind === kind && (process === undefined || e.process === process));
    const sentences = [];
    const started = of('launcher-started');
    if (started.length > 0) {
      sentences.push(`The launcher started ${times(started.length)} (${started.map(e => localDateTime(e.time)).join(', ')}).`);
    }

    const names = [...new Set(events.filter(e => e.process).map(e => e.process))]
      .sort((a, b) => (a === 'master' ? -1 : b === 'master' ? 1 : a.localeCompare(b)));
    const lines = [];
    for (const name of names) {
      const said = [];
      const exited = of('exited', name);
      if (exited.length > 0) {
        const how = new Map();
        for (const e of exited) {
          const d = e.detail == null ? 'unknown' : /^-?\d+$/.test(e.detail) ? `exit code ${e.detail}` : e.detail;
          how.set(d, (how.get(d) || 0) + 1);
        }
        said.push(`exited ${times(exited.length)} (${[...how].map(([d, n]) => n > 1 ? `${n} × ${d}` : d).join(', ')})`);
      }
      const recycled = of('recycled', name);
      if (recycled.length > 0) {
        said.push(`was recycled ${times(recycled.length)} (the last because ${recycled[recycled.length - 1].detail || 'of its memory'})`);
      }
      const down = of('ready', name).reduce((n, e) => n + e.ms, 0);
      if (down > 0) {
        said.push(`was unavailable for ${formatSpan(down)} in all`);
      }
      const timedOut = sum(of('upstream-timeout', name));
      if (timedOut > 0) {
        said.push(`did not begin ${plural(timedOut, 'response')} in time (504)`);
      }
      const failedRows = of('upstream-failed', name);
      const failed = sum(failedRows);
      if (failed > 0) {
        // how the requests failed (ECONNRESET, EPIPE...), most first; rows from before that was kept have none
        const how = new Map();
        for (const r of failedRows) {
          if (r.detail) {
            how.set(r.detail, (how.get(r.detail) || 0) + r.count);
          }
        }
        const ways = [...how].sort((a, b) => b[1] - a[1]).map(([d, n]) => `${n} ${d}`);
        said.push(`failed to answer ${plural(failed, 'request')} (502${ways.length > 0 ? `: ${ways.join(', ')}` : ''})`);
      }
      const gone = sum(of('client-gone', name));
      if (gone > 0) {
        said.push(`had ${plural(gone, 'request')} whose client went before the answer began (not counted as failures)`);
      }
      // (rows from before starting and restarting were told apart have no detail: restarting)
      const lostRows = of('lost-to-restart', name);
      const starting = sum(lostRows.filter(r => r.detail === 'starting'));
      const restarting = sum(lostRows.filter(r => r.detail !== 'starting'));
      if (starting > 0) {
        said.push(`was still starting when ${plural(starting, 'request')} came for a cache-id it had issued before the server restarted`);
      }
      if (restarting > 0) {
        said.push(`was restarting when ${plural(restarting, 'request')} came for a cache-id it had issued`);
      }
      if (said.length > 0) {
        lines.push(`- ${name}: ${said.join('; ')}`);
      }
    }
    if (of('exited').length === 0 && of('recycled').length === 0) {
      sentences.push('No process exited or was recycled.');
    }

    const refused = [
      [sum(of('refused-busy')), 'because no process was free in time'],
      [sum(of('refused-not-ready')), 'because no process was ready'],
      [sum(of('refused-stopping')), 'while it was stopping']
    ].filter(([n]) => n > 0);
    if (refused.length > 0) {
      const total = refused.reduce((n, [c]) => n + c, 0);
      sentences.push(`The launcher refused ${plural(total, 'request')} itself (503): ${refused.map(([n, why]) => `${n} ${why}`).join(', ')}.`);
    } else {
      sentences.push('The launcher refused no requests itself.');
    }
    const cut = sum(of('write-timeout'));
    if (cut > 0) {
      sentences.push(`It closed ${plural(cut, 'connection')} whose client took none of a response in time (writeTimeoutSeconds).`);
    }
    const text = sentences.join(' ');
    return lines.length > 0 ? `${text}\n\n${lines.join('\n')}` : text;
  }

  /**
   * A module's paragraph, if it has one. A module that throws gets a line
   * saying so rather than taking the report down.
   */
  async moduleParagraph(name, module, since, now) {
    if (!module || typeof module.dailyReport !== 'function') {
      return null;
    }
    try {
      const text = await module.dailyReport({since: since, now: now});
      return typeof text === 'string' && text.trim() ? text.trim() : null;
    } catch (e) {
      this.log.error(`Daily report: the ${name} module's report failed: ${e.message}`);
      return `The ${name} module's report failed: ${e.message}`;
    }
  }

  /**
   * Version, platform, how long this run has been up, and the log files and
   * the disk they're on.
   */
  systemParagraph(now) {
    // one line each; the two trailing spaces are markdown's line break
    const lines = [];
    lines.push(`Versions: FHIRsmith = v${this.version}. Node = ${process.version} (${os.type()} ${os.release()}, ${os.arch()})`);
    if (this.stats && typeof this.stats.startTime === 'number') {
      let up = `Uptime: This run = ${formatSpan(now - this.stats.startTime)}`;
      const overall = typeof this.stats.overallUptime === 'function' ? this.stats.overallUptime(now) : null;
      if (overall) {
        const pct = overall.percent >= 100 ? '100' : (Math.floor(overall.percent * 10) / 10).toFixed(1);
        up += `. All runs, ${pct}%`;
      }
      lines.push(up);
    }
    lines.push(`Space: ${this.logsText()}`);
    if (this.npmAudit && typeof this.npmAudit.reportText === 'function') {
      const audit = this.npmAudit.reportText();
      if (audit) {
        lines.push(`Audit: ${audit}`);
      }
    }
    return lines.join('  \n');
  }

  /**
   * The background tasks whose last run failed, if any - one line each. The
   * npm audit has its own sentence in the system paragraph, and this report's
   * own task is never in a failed state while it's being written.
   */
  tasksParagraph(now) {
    if (!this.stats || typeof this.stats.failedTasks !== 'function') {
      return null;
    }
    const failed = this.stats.failedTasks().filter(t => t.name !== 'npm audit' && t.name !== TASK_NAME);
    if (failed.length === 0) {
      return null;
    }
    const lines = failed.map(t => {
      const when = t.date ? ` (${formatSpan(now - t.date)} ago)` : '';
      return `- ${t.name}: the last run failed${when}: ${t.state}`;
    });
    return `${plural(failed.length, 'background task')} ${failed.length === 1 ? 'is' : 'are'} in a failed state:\n\n${lines.join('\n')}`;
  }

  logsText() {
    const logDir = folders.logsDir();
    try {
      const files = fs.readdirSync(logDir).filter(f => f.endsWith('.log'));
      let total = 0;
      for (const f of files) {
        total += fs.statSync(path.join(logDir, f)).size;
      }
      let disk = '';
      try {
        const fstats = fs.statfsSync(logDir);
        const free = fstats.bavail * fstats.bsize;
        const size = fstats.blocks * fstats.bsize;
        const freePct = size > 0 ? Math.round((free * 100) / size) : 0;
        disk = ` on a disk with ${formatBytes(free)} free of ${formatBytes(size)} (${freePct}% free)`;
      } catch {
        disk = ' on a disk whose free space could not be read';
      }
      return `${plural(files.length, 'log file')} totalling ${formatBytes(total)}${disk}.`;
    } catch (e) {
      return `the logs folder (${logDir}) could not be read: ${e.message}.`;
    }
  }
}

module.exports = DailyReport;
module.exports.nextMidnight = nextMidnight;
module.exports.localDate = localDate;
module.exports.formatSpan = formatSpan;
module.exports.describeSpan = describeSpan;
// for modules writing their paragraph: "3 packages", "1 package"
module.exports.plural = plural;
module.exports.localDateTime = localDateTime;
module.exports.formatBytes = formatBytes;
