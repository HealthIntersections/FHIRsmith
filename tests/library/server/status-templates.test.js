const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadStatusTemplates, TEMPLATES, PARTIALS } = require('../../../library/server/status-templates');

const HTML = path.join(__dirname, '../../../tx/html');

describe('status templates', () => {
  let dir;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'status-templates-'));
    for (const name of [...TEMPLATES, ...PARTIALS]) {
      fs.copyFileSync(path.join(HTML, `${name}.liquid`), path.join(dir, `${name}.liquid`));
    }
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('every template server.js renders is loaded', () => {
    const server = fs.readFileSync(path.join(__dirname, '../../../server.js'), 'utf8');
    const rendered = new Set(['cluster-home-metrics', 'cluster-dash-metrics']);
    let at = 0;
    for (;;) {
      at = server.indexOf("liquid.renderFile('", at);
      if (at < 0) break;
      at += "liquid.renderFile('".length;
      rendered.add(server.substring(at, server.indexOf("'", at)));
    }
    expect([...rendered].sort()).toEqual([...TEMPLATES].sort());
  });

  // an upgrade (npm install -g) empties the package folder under the running server
  test('renders with the folder gone', async () => {
    const liquid = loadStatusTemplates(dir);
    fs.rmSync(dir, { recursive: true, force: true });
    const line = await liquid.renderFile('status-line', { line: { items: [], problems: [] }, level: 2 });
    expect(line).toContain('id="fs-status-line-title"');
    const tasks = await liquid.renderFile('status-tasks', { tasks: { working: [], failed: [], idle: [] }, level: 2 });
    expect(typeof tasks).toBe('string');
    // the graphs render a partial
    for (const name of ['cluster-home-metrics', 'cluster-dash-metrics']) {
      const html = await liquid.renderFile(name, { metricsJson: '{}', level: 3, legend: false });
      expect(html).toContain('<script');
    }
  });

  test('a missing template stops the load', () => {
    fs.rmSync(path.join(dir, 'status-line.liquid'));
    expect(() => loadStatusTemplates(dir)).toThrow(/status-line/);
  });
});
