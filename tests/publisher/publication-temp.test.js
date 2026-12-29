const fs = require('fs');
const os = require('os');
const path = require('path');

const PublisherModule = require('../../publisher/publisher');

describe('publisher publication working copies', () => {
  let tmp;
  let mod;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-pubtemp-'));
    mod = new PublisherModule({ addTask: () => {}, countRequest: () => {} });
    mod.config = {};
    mod.messages = [];
    mod.logTaskMessage = async (taskId, level, message) => {
      mod.messages.push({ level, message });
    };
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  test('the publisher is told to make its working copies in the task directory', () => {
    const taskDir = path.join(tmp, 'task-1');
    const tempDir = mod.publicationTempDir(taskDir);
    expect(path.dirname(tempDir)).toBe(taskDir);

    const args = mod.goPublishArgs('/p/publisher.jar', '/p/draft', '/web', '/p/ig-registry', '/p/history', '/p/templates', '/zips', tempDir);
    expect(args[args.indexOf('-temp') + 1]).toBe(tempDir);
    expect(args[args.indexOf('-registry') + 1]).toBe(path.join('/p/ig-registry', 'fhir-ig-list.json'));
    expect(args.slice(0, 4)).toEqual(['-jar', '-Xmx20000m', '/p/publisher.jar', '-go-publish']);
  });

  test('removes the working copies and nothing else in the task directory', async () => {
    const taskDir = path.join(tmp, 'task-1');
    const tempDir = mod.publicationTempDir(taskDir);
    fs.mkdirSync(path.join(tempDir, 'ig-builds', 'hl7.terminology#7.6.0', 'output'), { recursive: true });
    fs.writeFileSync(path.join(tempDir, 'ig-builds', 'hl7.terminology#7.6.0', 'output', 'package.tgz'), 'x');
    fs.mkdirSync(path.join(tempDir, 'web-root', 'run-20261229'), { recursive: true });
    fs.mkdirSync(path.join(taskDir, 'draft'));
    fs.writeFileSync(path.join(taskDir, 'publication.log'), 'log');

    await mod.removePublicationTemp(1, tempDir);

    expect(fs.existsSync(tempDir)).toBe(false);
    expect(fs.readdirSync(taskDir).sort()).toEqual(['draft', 'publication.log']);
    expect(mod.messages).toEqual([{ level: 'info', message: expect.stringContaining(tempDir) }]);
  });

  test('a folder that was never made is not an error', async () => {
    await mod.removePublicationTemp(1, path.join(tmp, 'task-2', 'publish-temp'));
    expect(mod.messages.map(m => m.level)).toEqual(['info']);
  });

  test('a failure to remove is a warning, not a failed publication', async () => {
    const tempDir = path.join(tmp, 'task-3', 'publish-temp');
    const rm = jest.spyOn(fs.promises, 'rm').mockRejectedValue(new Error('EBUSY: resource busy'));
    try {
      await expect(mod.removePublicationTemp(1, tempDir)).resolves.toBeUndefined();
    } finally {
      rm.mockRestore();
    }
    expect(mod.messages).toHaveLength(1);
    expect(mod.messages[0].level).toBe('warn');
    expect(mod.messages[0].message).toContain('EBUSY');
    expect(mod.messages[0].message).toContain(tempDir);
  });
});
