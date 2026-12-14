// The terminology import command line: options common to every importer

const { Command } = require('commander');
const inquirer = require('inquirer');

jest.mock('../../tx/importers/tx-import-settings', () => ({
  getConfigManager: () => ({
    generateDefaults: () => ({}),
    getRecentSources: () => []
  })
}));

const { BaseTerminologyModule } = require('../../tx/importers/tx-import-base');
const { TerminologyImportCLI } = require('../../tx/importers/tx-import');

test('terminology --version reaches the import action', async () => {
  const cli = Object.create(TerminologyImportCLI.prototype);
  cli.program = new Command();
  cli.setupMainProgram();
  const action = jest.fn();
  cli.program.command('loinc').command('import')
    .option('-v, --version <version>')
    .action(action);
  await cli.program.parseAsync(['loinc', 'import', '--version', 'LOINC-2.78'], { from: 'user' });
  expect(action.mock.calls[0][0].version).toBe('LOINC-2.78');
  expect(cli.program.options.find(option => option.long === '--cli-version').short).toBe('-V');
});

test('tx-import snomed / loinc / rxnorm point at the -v2 commands', async () => {
  const cli = Object.create(TerminologyImportCLI.prototype);
  cli.program = new Command();
  cli.modules = new Map([['snomed-v2', {}], ['loinc-v2', {}], ['rxnorm-v2', {}]]);
  cli.setupMainProgram();
  cli.registerRenamedCommands();
  const said = [];
  const log = jest.spyOn(require('../../tx/importers/terminal'), 'log').mockImplementation((m) => said.push(String(m)));
  const exitCode = process.exitCode;
  try {
    for (const name of ['snomed', 'loinc', 'rxnorm']) {
      await cli.program.parseAsync([name, 'import', '--source', 'x'], { from: 'user' });
      expect(said.pop()).toContain(`tx-import ${name} is gone: use tx-import ${name}-v2`);
      expect(process.exitCode).toBe(1);
    }
  } finally {
    process.exitCode = exitCode;
    log.mockRestore();
  }
});

test('--yes skips overwrite and verbosity prompts with explicit paths', async () => {
  const prompt = jest.spyOn(inquirer, 'prompt').mockImplementation(async questions => {
    expect(questions.filter(q => !q.when || q.when({}))).toEqual([]);
    return {};
  });
  try {
    const module = new BaseTerminologyModule();
    module.getName = () => 'loinc';
    const config = await module.gatherCommonConfig({ source: __dirname, dest: __filename, yes: true });
    expect(config.source).toBe(__dirname);
    expect(config.overwrite).toBe(true);
  } finally {
    prompt.mockRestore();
  }
});
