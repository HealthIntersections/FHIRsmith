/**
 * The command-line options the sqlite-v2 importers share with the classic ones (the "Common
 * Import Options" in tx/importers/readme.md): -v, --version for the release's version, -y, --yes
 * to replace an existing destination without asking, and --verbose for the stack of an error.
 * Without -y, an existing destination is asked about, as the classic importers do (and refused
 * when there is no one to ask). Their earlier names still work, hidden: --loinc-version,
 * --rxnorm-version, --snomed-version and --overwrite. (tx-import's own version is
 * -V, --cli-version, so --version reaches the importer)
 */
const fs = require('fs');
const { Option } = require('commander');
const inquirer = require('inquirer');

/**
 * Adds -v, --version (with the importer's earlier name for it, hidden) and -y, --yes (with
 * --overwrite, hidden) to an import command
 * @param {import('commander').Command} cmd
 * @param {Object} [version] - none for an importer that takes the version from its source
 * @param {string} version.arg - the value's name in the help, e.g. 'version' or 'MMDDYYYY'
 * @param {string} version.help - what it is, e.g. 'e.g. 2.83'
 * @param {string} version.oldFlag - the earlier long name, e.g. 'loinc-version'
 * @returns {import('commander').Command} cmd
 */
function addCommonOptions(cmd, version) {
  if (version) {
    cmd.option(`-v, --version <${version.arg}>`, version.help);
    cmd.addOption(new Option(`--${version.oldFlag} <${version.arg}>`).hideHelp());
  }
  cmd.option('-y, --yes', 'replace an existing destination without asking');
  cmd.addOption(new Option('--overwrite').hideHelp());
  cmd.option('--verbose', 'show the stack trace of an error');
  return cmd;
}

/**
 * The import command's action, reporting a failure as the classic importers do: "<name> import
 * failed: <message>" (the stack too with --verbose), and exit code 1 - not an uncaught rejection
 * @param {Object} module - the importer module (BaseTerminologyModule)
 * @param {function(Object): Promise<void>} fn - the action
 * @returns {function(Object): Promise<void>}
 */
function importAction(module, fn) {
  return async (o, cmd) => {
    try {
      await fn(o);
    } catch (error) {
      module.logError(`${module.getName()} import failed: ${error.message}`);
      if (verboseOf(o, cmd)) {
        console.error(error.stack);
      }
      process.exitCode = 1;
    }
  };
}

/**
 * Whether --verbose was given. tx-import has a --verbose of its own, and commander gives a flag
 * to the program wherever it appears on the command line, so the import command's own options
 * never have it: it's in the options with the globals
 * @param {Object} o - the import command's parsed options
 * @param {Object} [cmd] - the import command (commander passes it after the options)
 * @returns {boolean}
 */
function verboseOf(o, cmd) {
  if (o && o.verbose) {
    return true;
  }
  return !!(cmd && typeof cmd.optsWithGlobals === 'function' && cmd.optsWithGlobals().verbose);
}

/**
 * The version and overwrite settings from the parsed options, asking about an existing
 * destination when neither -y nor --overwrite was given
 * @param {Object} o - the parsed options (with dest)
 * @param {Object} [version] - as for addCommonOptions, with required: true when there is no default
 * @returns {Promise<{version: string|undefined, overwrite: boolean}>}
 */
async function resolveCommonOptions(o, version) {
  let value;
  if (version) {
    const oldKey = version.oldFlag.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
    value = o.version !== undefined ? o.version : o[oldKey];
    if (version.required && (value === undefined || value === '')) {
      throw new Error(`-v, --version <${version.arg}> is required (${version.help})`);
    }
  }
  let overwrite = !!(o.yes || o.overwrite);
  if (!overwrite && o.dest && fs.existsSync(o.dest)) {
    if (!process.stdin.isTTY) {
      throw new Error(`${o.dest} exists: use -y, --yes to replace it`);
    }
    const { replace } = await inquirer.prompt([{ type: 'confirm', name: 'replace', message: `${o.dest} exists. Replace it?`, default: false }]);
    if (!replace) {
      throw new Error('Import cancelled: the destination exists');
    }
    overwrite = true;
  }
  return { version: value, overwrite };
}

module.exports = { addCommonOptions, resolveCommonOptions, importAction };
