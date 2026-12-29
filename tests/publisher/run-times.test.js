const PublisherModule = require('../../publisher/publisher');

describe('publisher task run times', () => {
  let mod;
  const now = Date.parse('2026-12-29T12:00:00Z');

  beforeEach(() => {
    mod = new PublisherModule({ addTask: () => {}, countRequest: () => {} });
  });

  // the text of the Draft and Publish cells
  const cells = task => mod.renderRunTimeCells(task, now).split('</td>').slice(0, 2).map(c => c.replace(/<[^>]+>/g, ''));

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
    expect(cells(task)).toEqual(['09:09', '39:25']);
  });

  test('a draft build that failed is timed to the failure, and has no publication', () => {
    const task = { status: 'failed', building_at: '2026-12-28 04:11:03', failed_at: '2026-12-28 04:12:15' };
    expect(mod.taskRunTimes(task, now)).toEqual({ draft: { ms: 72000, running: false }, publication: null });
    expect(cells(task)).toEqual(['01:12', '—']);
  });

  test('a publication that failed is timed to the failure, and the draft to its approval wait', () => {
    const task = {
      status: 'failed',
      building_at: '2026-12-28 16:49:59', waiting_approval_at: '2026-12-28 16:59:23',
      publishing_at: '2026-12-28 18:32:07', failed_at: '2026-12-28 18:32:15'
    };
    expect(cells(task)).toEqual(['09:24', '00:08']);
  });

  test('the wait for approval is in neither run', () => {
    const task = { status: 'waiting for approval', building_at: '2026-12-29 01:00:00', waiting_approval_at: '2026-12-29 01:10:00' };
    expect(mod.taskRunTimes(task, now)).toEqual({ draft: { ms: 600000, running: false }, publication: null });
  });

  test('a run in progress is timed to now and says so', () => {
    const building = { status: 'building', building_at: '2026-12-29 11:58:30' };
    expect(cells(building)).toEqual(['01:30…', '—']);

    const publishing = {
      status: 'publishing', building_at: '2026-12-29 09:00:00', waiting_approval_at: '2026-12-29 09:10:00',
      publishing_at: '2026-12-29 10:45:00'
    };
    expect(cells(publishing)).toEqual(['10:00', '75:00…']);
  });

  test('a queued task has no times', () => {
    expect(mod.taskRunTimes({ status: 'queued', queued_at: '2026-12-29 11:00:00' }, now)).toEqual({ draft: null, publication: null });
    expect(cells({ status: 'queued' })).toEqual(['—', '—']);
  });

  test('a stale failed_at on a task that then completed is ignored', () => {
    const task = {
      status: 'complete',
      building_at: '2026-12-28 07:00:00', waiting_approval_at: '2026-12-28 07:10:00',
      publishing_at: '2026-12-28 08:00:00', failed_at: '2026-12-28 08:05:00', completed_at: '2026-12-28 08:30:00'
    };
    expect(cells(task)).toEqual(['10:00', '30:00']);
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

  test('formats as mm:ss, with no hours', () => {
    expect(mod.formatRunTime(400)).toBe('00:00');
    expect(mod.formatRunTime(45000)).toBe('00:45');
    expect(mod.formatRunTime(59600)).toBe('01:00');
    expect(mod.formatRunTime(3599000)).toBe('59:59');
    expect(mod.formatRunTime(3780000)).toBe('63:00');
  });

  test('the two run times are two cells that do not wrap', () => {
    const html = mod.renderRunTimeCells({ status: 'building', building_at: '2026-12-29 11:58:30' }, now);
    expect(html).toBe('<td class="text-nowrap">01:30…</td><td class="text-nowrap"><span class="text-muted">—</span></td>');
  });

  test('the package cell is package#version in plain text on one line, without the task id', () => {
    const html = mod.renderPackageCell({ id: 197, npm_package_id: 'hl7.terminology', version: '7.6.0' });
    expect(html).toBe('<td class="text-nowrap">hl7.terminology#7.6.0</td>');
    expect(html).not.toContain('197');
    expect(mod.renderPackageCell({ id: 1, npm_package_id: '<b>x</b>', version: '"1"' })).toBe('<td class="text-nowrap">&lt;b&gt;x&lt;/b&gt;#&quot;1&quot;</td>');
  });

  test('the user is the login name, cut at an @', () => {
    expect(mod.taskLogin({ created_by_label: 'Marc Duteau (marc)' })).toBe('marc');
    expect(mod.taskLogin({ created_by_label: 'Grahame Grieve (grahameg@gmail.com)' })).toBe('grahameg');
    // a name with brackets of its own: the login is the last pair
    expect(mod.taskLogin({ created_by_label: 'Pat (Patricia) Smith (pat@example.org)' })).toBe('pat');
    // tasks from before the label was recorded: the old users table
    expect(mod.taskLogin({ created_by_label: null, user_login: 'old@example.org', user_name: 'Old User' })).toBe('old');
    expect(mod.taskLogin({ created_by_label: null, user_name: 'Old User' })).toBe('Old User');
    // a label that isn't Name (login) is shown as it is, and an @ at the start isn't cut to nothing
    expect(mod.taskLogin({ created_by_label: 'someone' })).toBe('someone');
    expect(mod.taskLogin({ created_by_label: 'X (@handle)' })).toBe('@handle');
    expect(mod.taskLogin({})).toBe('');
  });

  test('the user cell shows the short login, with what was recorded as the tooltip', () => {
    const html = mod.renderUserCell({ created_by_label: 'Grahame Grieve (grahameg@gmail.com)', user_name: 'Grahame Grieve (grahameg@gmail.com)' });
    expect(html).toBe('<td class="text-nowrap" title="Grahame Grieve (grahameg@gmail.com)">grahameg</td>');
    expect(mod.renderUserCell({ created_by_label: '<i>N</i> (<b>l</b>)', user_name: '<i>N</i> (<b>l</b>)' })).not.toContain('<b>');
    expect(mod.renderUserCell({})).toContain('—');
  });

  test('queued is the day, dd-mm-yy, with the full time as the tooltip', () => {
    // midday UTC is the same day in every time zone from -11 to +11
    const html = mod.renderQueuedCell({ queued_at: '2026-01-05 12:00:00' });
    expect(html).toMatch(/^<td class="text-nowrap" title="[^"<>]+">05-01-26<\/td>$/);
    expect(mod.renderQueuedCell({ queued_at: null })).toContain('—');
  });
});
