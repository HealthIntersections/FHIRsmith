// The pages nginx shows while the server isn't answering (library/server/unavailable-pages.js):
// written by the server (down once listening, restarting as it shuts down), and by
// node server.js --unavailable=upgrading for an upgrade script

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { renderPages, writePages, updatePages, runUnavailable, wantsUnavailable, STATES } = require('../../library/server/unavailable-pages');

const ABOUT = { hostName: 'tx.example.org', administratorEmail: 'admin@example.org', version: '9.9.9', now: new Date('2026-12-12T01:02:03.456Z') };

describe('renderPages', () => {
  test.each([
    ['down', 'tx.example.org isn\'t working at the moment', 'let the administrator know'],
    ['restarting', 'tx.example.org is restarting', 'a minute or two'],
    ['upgrading', 'tx.example.org is being upgraded', 'back soon']
  ])('%s', (state, title, detail) => {
    const { html, json } = renderPages(state, ABOUT);
    expect(html).toContain(`<title>${title.replace('\'', '&#39;')}</title>`);
    expect(html).toContain(detail);
    expect(html).toContain('mailto:admin@example.org');
    expect(html).toContain('2026-12-12 01:02:03 UTC');
    expect(html).toContain('FHIRsmith 9.9.9');
    expect(html).toContain('<meta name="robots" content="noindex">');
    const oo = JSON.parse(json);
    expect(oo.resourceType).toBe('OperationOutcome');
    expect(oo.issue).toHaveLength(1);
    expect(oo.issue[0]).toMatchObject({ severity: 'error', code: 'transient', diagnostics: 'Since 2026-12-12 01:02:03 UTC' });
    expect(oo.issue[0].details.text).toContain(title);
    expect(oo.issue[0].details.text).toContain('The administrator is admin@example.org.');
  });

  test('with nothing configured: no name, no administrator', () => {
    const { html, json } = renderPages('down', {});
    expect(html).toContain('This server isn&#39;t working at the moment');
    expect(html).not.toContain('mailto:');
    expect(JSON.parse(json).issue[0].details.text).not.toContain('administrator is');
  });

  test('what goes in the page is escaped', () => {
    const { html } = renderPages('down', { hostName: '<script>x</script>', administratorEmail: 'a"b@example.org' });
    expect(html).not.toContain('<script>x');
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(html).toContain('a&quot;b@example.org');
  });

  test('an unknown state', () => {
    expect(() => renderPages('sleeping', ABOUT)).toThrow(/down, restarting, upgrading/);
  });
});

describe('writing them', () => {
  let dir;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-unavailable-'));
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('both files, replacing what was there, in a folder that is made if need be', () => {
    const into = path.join(dir, 'pages');
    writePages(into, 'restarting', ABOUT);
    expect(fs.readFileSync(path.join(into, 'unavailable.html'), 'utf8')).toContain('is restarting');
    writePages(into, 'upgrading', ABOUT);
    expect(fs.readFileSync(path.join(into, 'unavailable.html'), 'utf8')).toContain('is being upgraded');
    expect(JSON.parse(fs.readFileSync(path.join(into, 'unavailable.json'), 'utf8')).issue[0].details.text).toContain('is being upgraded');
    // nothing left over from writing them
    expect(fs.readdirSync(into).sort()).toEqual(['unavailable.html', 'unavailable.json']);
  });

  test('updatePages: nothing without server.unavailablePages; a folder it can\'t write is logged, not thrown', () => {
    const log = { warn: jest.fn() };
    expect(updatePages({}, 'down', '1', log)).toBe(false);
    expect(updatePages({ server: { unavailablePages: path.join(dir, 'p') }, hostName: 'h' }, 'down', '1', log)).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'p', 'unavailable.html'), 'utf8')).toContain('h isn&#39;t working');
    const file = path.join(dir, 'a-file');
    fs.writeFileSync(file, '');
    expect(updatePages({ server: { unavailablePages: path.join(file, 'p') } }, 'down', '1', log)).toBe(false);
    expect(log.warn).toHaveBeenCalledWith(expect.stringContaining('server.unavailablePages'));
  });

  test('runUnavailable: the state named, or a usage message', () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    const logs = jest.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const config = { server: { unavailablePages: dir }, hostName: 'tx.example.org' };
      expect(wantsUnavailable(['--unavailable=upgrading'])).toBe(true);
      expect(wantsUnavailable(['--check'])).toBe(false);
      expect(runUnavailable(['--unavailable=upgrading'], config, '1.2.3')).toBe(0);
      expect(fs.readFileSync(path.join(dir, 'unavailable.html'), 'utf8')).toContain('is being upgraded');
      expect(runUnavailable(['--unavailable', 'restarting'], config, '1.2.3')).toBe(0);
      expect(fs.readFileSync(path.join(dir, 'unavailable.html'), 'utf8')).toContain('is restarting');
      expect(runUnavailable(['--unavailable=asleep'], config, '1')).toBe(2);
      expect(runUnavailable(['--unavailable'], config, '1')).toBe(2);
      expect(runUnavailable(['--unavailable=down'], {}, '1')).toBe(1);
      expect(errors.mock.calls.map(c => c[0]).join('\n')).toContain(STATES.join('|'));
    } finally {
      errors.mockRestore();
      logs.mockRestore();
    }
  });
});

describe('node server.js --unavailable=upgrading', () => {
  test('writes the pages from the data directory\'s config.json, and exits without starting', () => {
    const data = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-unavailable-data-'));
    try {
      const pages = path.join(data, 'pages');
      fs.writeFileSync(path.join(data, 'config.json'), JSON.stringify({
        hostName: 'tx.example.org', server: { port: 0, administratorEmail: 'admin@example.org', unavailablePages: pages }, modules: {}
      }));
      const run = spawnSync(process.execPath, [path.join(__dirname, '..', '..', 'server.js'), '--unavailable=upgrading'],
        { env: { ...process.env, FHIRSMITH_DATA_DIR: data }, encoding: 'utf8', timeout: 60000 });
      expect(run.status).toBe(0);
      expect(run.stdout).toContain(`Wrote the 'upgrading' pages to ${pages}`);
      const html = fs.readFileSync(path.join(pages, 'unavailable.html'), 'utf8');
      expect(html).toContain('tx.example.org is being upgraded');
      expect(html).toContain(`FHIRsmith ${require('../../package.json').version}`);
    } finally {
      fs.rmSync(data, { recursive: true, force: true });
    }
  });
});

describe('the server', () => {
  test('writes down once it is listening, and restarting as it shuts down', async () => {
    const { spawn } = require('child_process');
    const data = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-unavailable-server-'));
    const pages = path.join(data, 'pages');
    const html = () => {
      try {
        return fs.readFileSync(path.join(pages, 'unavailable.html'), 'utf8');
      } catch {
        return '';
      }
    };
    const until = async (test, ms) => {
      for (const end = Date.now() + ms; Date.now() < end;) {
        if (test()) {
          return true;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return false;
    };
    fs.writeFileSync(path.join(data, 'config.json'), JSON.stringify({
      hostName: 'tx.example.org', server: { port: 0, administratorEmail: 'admin@example.org', unavailablePages: pages }, modules: {}
    }));
    const child = spawn(process.execPath, [path.join(__dirname, '..', '..', 'server.js')],
      { env: { ...process.env, FHIRSMITH_DATA_DIR: data }, stdio: 'ignore' });
    const exited = new Promise(resolve => child.on('exit', resolve));
    try {
      expect(await until(() => html().includes('isn&#39;t working at the moment'), 30000)).toBe(true);
      child.kill('SIGTERM');
      await exited;
      expect(html()).toContain('tx.example.org is restarting');
    } finally {
      child.kill('SIGKILL');
      fs.rmSync(data, { recursive: true, force: true });
    }
  }, 60000);
});
