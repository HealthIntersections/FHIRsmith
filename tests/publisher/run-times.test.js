const PublisherModule = require('../../publisher/publisher');

describe('publisher task run times', () => {
  let mod;
  const now = Date.parse('2026-12-29T12:00:00Z');

  beforeEach(() => {
    mod = new PublisherModule({ addTask: () => {}, countRequest: () => {} });
  });

  test('a completed task has both runs', () => {
    const task = {
      status: 'complete',
      building_at: '2026-12-28 07:10:38', waiting_approval_at: '2026-12-28 07:19:47',
      publishing_at: '2026-12-28 07:38:55', completed_at: '2026-12-28 08:18:20'
    };
    expect(mod.taskRunTimes(task, now)).toEqual({
      draft: { ms: (9 * 60 + 9) * 1000, running: false },
      publication: { ms: (39 * 60 + 25) * 1000, running: false }
    });
    expect(mod.renderRunTimes(task, now)).toBe('Draft: 9m 9s<br>Publish: 39m 25s');
  });

  test('a draft build that failed is timed to the failure, and has no publication', () => {
    const task = { status: 'failed', building_at: '2026-12-28 04:11:03', failed_at: '2026-12-28 04:12:15' };
    expect(mod.taskRunTimes(task, now)).toEqual({ draft: { ms: 72000, running: false }, publication: null });
    expect(mod.renderRunTimes(task, now)).toBe('Draft: 1m 12s');
  });

  test('a publication that failed is timed to the failure, and the draft to its approval wait', () => {
    const task = {
      status: 'failed',
      building_at: '2026-12-28 16:49:59', waiting_approval_at: '2026-12-28 16:59:23',
      publishing_at: '2026-12-28 18:32:07', failed_at: '2026-12-28 18:32:15'
    };
    expect(mod.renderRunTimes(task, now)).toBe('Draft: 9m 24s<br>Publish: 8s');
  });

  test('the wait for approval is in neither run', () => {
    const task = { status: 'waiting for approval', building_at: '2026-12-29 01:00:00', waiting_approval_at: '2026-12-29 01:10:00' };
    expect(mod.taskRunTimes(task, now)).toEqual({ draft: { ms: 600000, running: false }, publication: null });
  });

  test('a run in progress is timed to now and says so', () => {
    const building = { status: 'building', building_at: '2026-12-29 11:58:30' };
    expect(mod.renderRunTimes(building, now)).toBe('Draft: 1m 30s (running)');

    const publishing = {
      status: 'publishing', building_at: '2026-12-29 09:00:00', waiting_approval_at: '2026-12-29 09:10:00',
      publishing_at: '2026-12-29 10:45:00'
    };
    expect(mod.renderRunTimes(publishing, now)).toBe('Draft: 10m 0s<br>Publish: 1h 15m (running)');
  });

  test('a queued task has no times', () => {
    expect(mod.taskRunTimes({ status: 'queued', queued_at: '2026-12-29 11:00:00' }, now)).toEqual({ draft: null, publication: null });
    expect(mod.renderRunTimes({ status: 'queued' }, now)).toContain('—');
  });

  test('a stale failed_at on a task that then completed is ignored', () => {
    const task = {
      status: 'complete',
      building_at: '2026-12-28 07:00:00', waiting_approval_at: '2026-12-28 07:10:00',
      publishing_at: '2026-12-28 08:00:00', failed_at: '2026-12-28 08:05:00', completed_at: '2026-12-28 08:30:00'
    };
    expect(mod.renderRunTimes(task, now)).toBe('Draft: 10m 0s<br>Publish: 30m 0s');
  });

  test('timestamps are read as UTC, and ones that make no sense give no time', () => {
    expect(mod.taskTime('2026-12-28 07:10:38')).toBe(Date.parse('2026-12-28T07:10:38Z'));
    expect(mod.taskTime('2026-12-28T07:10:38.000Z')).toBe(Date.parse('2026-12-28T07:10:38Z'));
    expect(mod.taskTime(null)).toBeNull();
    expect(mod.taskTime('rubbish')).toBeNull();
    // an end before its start
    const task = { status: 'failed', building_at: '2026-12-28 07:10:00', failed_at: '2026-12-28 07:00:00' };
    expect(mod.taskRunTimes(task, now).draft).toBeNull();
  });

  test('formats seconds, minutes and hours', () => {
    expect(mod.formatRunTime(400)).toBe('0s');
    expect(mod.formatRunTime(45000)).toBe('45s');
    expect(mod.formatRunTime(59600)).toBe('1m 0s');
    expect(mod.formatRunTime(3599000)).toBe('59m 59s');
    expect(mod.formatRunTime(3780000)).toBe('1h 3m');
  });
});
