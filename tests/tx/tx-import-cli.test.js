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
