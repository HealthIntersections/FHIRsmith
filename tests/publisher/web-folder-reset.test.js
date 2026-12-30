const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const PublisherModule = require('../../publisher/publisher');

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error('git ' + args.join(' ') + ': ' + r.stderr);
  }
  return r.stdout;
}

describe('publisher web folder reset after a failed publication', () => {
  let tmp;
  let gitRoot;
  let mod;
  const task = { id: 1 };
  const website = () => ({ git_root: gitRoot, local_folder: gitRoot });

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-webreset-'));
    gitRoot = path.join(tmp, 'web');
    fs.mkdirSync(gitRoot);
    git(gitRoot, 'init', '-q');
    fs.writeFileSync(path.join(gitRoot, 'package-list.json'), '{"list":[]}');
    git(gitRoot, 'add', '.');
    git(gitRoot, '-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-q', '-m', 'initial');

    mod = new PublisherModule({ addTask: () => {}, countRequest: () => {} });
    mod.config = {};
    mod.logger = { warn: () => {}, info: () => {}, error: () => {} };
    mod.messages = [];
    mod.logTaskMessage = async (taskId, level, message) => {
      mod.messages.push({ level, message });
    };
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  // what go-publish leaves: a new version folder, and changes to files that were already there
  function publishInto() {
    fs.mkdirSync(path.join(gitRoot, '7.6.0'));
    fs.writeFileSync(path.join(gitRoot, '7.6.0', 'package.tgz'), 'tgz');
    fs.writeFileSync(path.join(gitRoot, 'package-list.json'), '{"list":[{"version":"7.6.0"}]}');
  }

  test('a failure after staging (the commit that had no author identity) leaves the web folder clean', async () => {
    const head = git(gitRoot, 'rev-parse', 'HEAD');

    await expect(mod.withWebFolderReset(task, website(), async () => {
      publishInto();
      git(gitRoot, 'add', '.');
      throw new Error('Committing web folder changes failed with code 128: Author identity unknown');
    })).rejects.toThrow('Author identity unknown');

    expect(git(gitRoot, 'status', '--porcelain')).toBe('');
    expect(fs.existsSync(path.join(gitRoot, '7.6.0'))).toBe(false);
    expect(fs.readFileSync(path.join(gitRoot, 'package-list.json'), 'utf8')).toBe('{"list":[]}');
    expect(git(gitRoot, 'rev-parse', 'HEAD')).toBe(head);
    // which is what lets the next publication start: this is the command that failed for the next task
    git(gitRoot, 'update-index', '--refresh');
    git(gitRoot, 'diff-index', '--quiet', '--cached', 'HEAD');
  });

  test('a failure before staging (the publisher itself failing) removes what it wrote', async () => {
    await expect(mod.withWebFolderReset(task, website(), async () => {
      publishInto();
      throw new Error('IG Publisher go-publish failed with exit code: 1');
    })).rejects.toThrow('exit code: 1');

    expect(git(gitRoot, 'status', '--porcelain')).toBe('');
    expect(fs.existsSync(path.join(gitRoot, '7.6.0'))).toBe(false);
  });

  test('a publication that works is left alone, and its result returned', async () => {
    const result = await mod.withWebFolderReset(task, website(), async () => {
      publishInto();
      return 'done';
    });

    expect(result).toBe('done');
    expect(fs.existsSync(path.join(gitRoot, '7.6.0', 'package.tgz'))).toBe(true);
    expect(mod.messages.filter(m => m.message.includes('Resetting'))).toEqual([]);
  });

  test('if the reset itself fails, the original failure is still the one reported', async () => {
    const site = { git_root: path.join(tmp, 'not-there'), local_folder: gitRoot };

    await expect(mod.withWebFolderReset(task, site, async () => {
      throw new Error('the real problem');
    })).rejects.toThrow('the real problem');

    const errors = mod.messages.filter(m => m.level === 'error').map(m => m.message);
    expect(errors.some(m => m.includes('must be cleaned up by hand'))).toBe(true);
  });
});
