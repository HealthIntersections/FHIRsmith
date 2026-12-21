'use strict';
// sqlite-v2 terminology files: provider registration entry point.
//
// A library source line `sqlite-v2:<file>` (any code system), `snomed-v2:<file>`, `loinc-v2:<file>`,
// `rxnorm-v2:<file>`, `ndc-v2:<file>`, `unii-v2:<file>`, `cpt-v2:<file>` or `omop-v2:<file>` loads one file
// (Library.loadSqliteV2). Without such a line nothing here, nor roaring, is loaded.

const Database = require('../../library/sql/better-sqlite3');
const { SqliteV2Factory } = require('./provider');
const { SnomedV2Factory } = require('./snomed');
const { CptV2Factory } = require('./cpt');
const { Icd11V2Factory } = require('./icd11');
const { checkFormat } = require('./store');
const { readMeta, writtenBy } = require('./meta');

/**
 * The code grammars this server implements, by name (meta grammar): the factory that
 * serves a file whose codes have it. A file without a grammar has plain codes (SqliteV2Factory); a
 * grammar not here refuses the file.
 */
const GRAMMARS = Object.freeze({
  // SNOMED CT expressions and ECL (snomed.js)
  snomed: SnomedV2Factory,
  // codes with modifiers (cpt.js)
  cpt: CptV2Factory,
  // ICD-11 postcoordinated expressions (icd11.js)
  icd11: Icd11V2Factory,
});

/** the factory class for a grammar; throws for a grammar this server does not implement */
function factoryForGrammar(grammar, file) {
  if (grammar == null) return SqliteV2Factory;
  if (Object.prototype.hasOwnProperty.call(GRAMMARS, grammar)) return GRAMMARS[grammar];
  throw new Error(`${file}: its codes are in the grammar ${grammar} (meta grammar), which this server does not implement`);
}

/** a factory for the file, chosen by the grammar it says its codes have */
async function loadSqliteV2Factory(i18n, file, opts = {}) {
  const db = new Database(file, { readonly: true, fileMustExist: true });
  let grammar;
  try {
    checkFormat(db, file);
    // the revision first (a file written before fhir-reading names its grammar elsewhere)
    readMeta(db.prepare("SELECT key, value FROM main.meta WHERE key NOT LIKE 'provenance.%'").raw().all(), file, { writtenBy: writtenBy(db) });
    grammar = JSON.parse(db.prepare("SELECT value FROM main.meta WHERE key = 'grammar'").pluck().get() || 'null');
  } finally {
    db.close();
  }
  const Factory = factoryForGrammar(grammar, file);
  const factory = new Factory(i18n, file, opts);
  await factory.load();
  return factory;
}

module.exports = { loadSqliteV2Factory, factoryForGrammar, GRAMMARS };
