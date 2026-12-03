/**
 * The sqlite-v2 importers take the classic importers' options (tx/importers/sqlite-v2/cli-options.js):
 * -v, --version and -y, --yes, with their earlier names (--loinc-version, --overwrite...) still
 * working, hidden. An existing destination without -y is asked about, or refused with no one to ask.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Command } = require('commander');
const inquirer = require('inquirer');
const { addCommonOptions, resolveCommonOptions, importAction } = require('../../tx/importers/sqlite-v2/cli-options');

const VERSION = { arg: 'version', help: 'e.g. 2.83', oldFlag: 'loinc-version', required: true };

// parse args as tx-import <module> import would, and resolve the common options
async function run(args, version = VERSION) {
  let result;
  const program = new Command().exitOverride();
  addCommonOptions(program.command('import')
    .requiredOption('-s, --source <dir>', 'source')
    .requiredOption('-d, --dest <file>', 'dest'), version)
    .exitOverride()
    .action(async (o) => {
      result = await resolveCommonOptions(o, version);
    });
  await program.parseAsync(['import', ...args], { from: 'user' });
  return result;
}

describe('sqlite-v2 importer options', () => {
  let dir;
  let dest;
  let tty;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v2-cli-'));
    dest = path.join(dir, 'loinc.db');
    tty = process.stdin.isTTY;
  });
  afterEach(() => {
    process.stdin.isTTY = tty;
    jest.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('-v and --version give the version; the earlier name still works', async () => {
    expect((await run(['-s', dir, '-d', dest, '-v', '2.83'])).version).toBe('2.83');
    expect((await run(['-s', dir, '-d', dest, '--version', '2.83'])).version).toBe('2.83');
    expect((await run(['-s', dir, '-d', dest, '--loinc-version', '2.83'])).version).toBe('2.83');
  });

  test('a required version that is missing is an error that says how to give it', async () => {
    await expect(run(['-s', dir, '-d', dest])).rejects.toThrow('-v, --version <version> is required (e.g. 2.83)');
  });

  test('an importer that takes no version has no -v', async () => {
    await expect(run(['-s', dir, '-d', dest, '-v', 'x'], null)).rejects.toThrow(/unknown option '-v'/);
    expect((await run(['-s', dir, '-d', dest], null)).version).toBeUndefined();
  });

  test('a destination that isn\'t there needs nothing; -y, --yes or --overwrite replace one that is', async () => {
    expect((await run(['-s', dir, '-d', dest, '-v', '1'])).overwrite).toBe(false);
    fs.writeFileSync(dest, 'x');
    expect((await run(['-s', dir, '-d', dest, '-v', '1', '-y'])).overwrite).toBe(true);
    expect((await run(['-s', dir, '-d', dest, '-v', '1', '--yes'])).overwrite).toBe(true);
    expect((await run(['-s', dir, '-d', dest, '-v', '1', '--overwrite'])).overwrite).toBe(true);
  });

  test('an existing destination without -y is asked about, or refused with no one to ask', async () => {
    fs.writeFileSync(dest, 'x');
    process.stdin.isTTY = false;
    await expect(run(['-s', dir, '-d', dest, '-v', '1'])).rejects.toThrow('use -y, --yes to replace it');
    process.stdin.isTTY = true;
    const prompt = jest.spyOn(inquirer, 'prompt').mockResolvedValueOnce({ replace: true }).mockResolvedValueOnce({ replace: false });
    expect((await run(['-s', dir, '-d', dest, '-v', '1'])).overwrite).toBe(true);
    await expect(run(['-s', dir, '-d', dest, '-v', '1'])).rejects.toThrow('Import cancelled');
    expect(prompt).toHaveBeenCalledTimes(2);
  });

  test('a failure is reported as the classic importers do, with exit code 1, not thrown', async () => {
    const logged = [];
    const module = { getName: () => 'loinc-v2', logError: (m) => logged.push(m) };
    const exitCode = process.exitCode;
    const stack = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await importAction(module, async () => { throw new Error('required LOINC file missing'); })({});
      expect(logged).toEqual(['loinc-v2 import failed: required LOINC file missing']);
      expect(process.exitCode).toBe(1);
      expect(stack).not.toHaveBeenCalled();
      await importAction(module, async () => { throw new Error('x'); })({ verbose: true });
      expect(stack).toHaveBeenCalledTimes(1);
    } finally {
      process.exitCode = exitCode;
    }
  });

  test('--verbose shows the stack wherever it is on the command line (tx-import has a --verbose of its own)', async () => {
    const module = { getName: () => 'loinc-v2', logError: () => {} };
    const exitCode = process.exitCode;
    const stack = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      for (const args of [['loinc-v2', 'import', '-d', 'x.db', '--verbose'], ['--verbose', 'loinc-v2', 'import', '-d', 'x.db']]) {
        stack.mockClear();
        const program = new Command().exitOverride().option('--verbose', 'enable verbose logging');
        addCommonOptions(program.command('loinc-v2').command('import').option('-d, --dest <file>'))
          .action(importAction(module, async () => { throw new Error('required LOINC file missing'); }));
        await program.parseAsync(args, { from: 'user' });
        expect(stack).toHaveBeenCalledTimes(1);
      }
    } finally {
      process.exitCode = exitCode;
    }
  });

  test('the help shows -v, --version and -y, --yes, not the earlier names', () => {
    const program = new Command();
    const cmd = addCommonOptions(program.command('import'), VERSION);
    const help = cmd.helpInformation();
    expect(help).toContain('-v, --version <version>');
    expect(help).toContain('-y, --yes');
    expect(help).toContain('--verbose');
    expect(help).not.toContain('--loinc-version');
    expect(help).not.toContain('--overwrite');
  });
});
