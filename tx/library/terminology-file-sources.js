'use strict';
// The tx library's source types (the word before the : in a librarySource line) that name a
// sqlite-v2 terminology file. Kept apart from tx/library.js so that code which only reads the
// library file (mappings/server-files.js, the config check) doesn't load the terminology server to
// know them - and outside tx/sqlite-v2, which a library with no such source never loads
// (tests/tx/library-sqlite-v2.test.js).

// source type -> the code system the file must hold (null: any)
const SQLITE_V2_SYSTEMS = Object.freeze({
  'sqlite-v2': null,
  'snomed-v2': 'http://snomed.info/sct',
  'loinc-v2': 'http://loinc.org',
  'rxnorm-v2': 'http://www.nlm.nih.gov/research/umls/rxnorm',
  'ndc-v2': 'http://hl7.org/fhir/sid/ndc',
  'unii-v2': 'http://fdasis.nlm.nih.gov',
  'cpt-v2': 'http://www.ama-assn.org/go/cpt',
  'omop-v2': 'https://fhir-terminology.ohdsi.org'
});

// SNOMED CT, LOINC, RxNorm and OMOP are served only from sqlite-v2 files: their plain names are the
// same source types as the -v2 ones
const SQLITE_V2_ALIASES = Object.freeze({ snomed: 'snomed-v2', loinc: 'loinc-v2', rxnorm: 'rxnorm-v2', omop: 'omop-v2' });

// the tx-import command that makes a file of each aliased type
const SQLITE_V2_IMPORT_COMMANDS = Object.freeze({ 'snomed-v2': 'tx-import snomed-v2', 'loinc-v2': 'tx-import loinc-v2', 'rxnorm-v2': 'tx-import rxnorm-v2',
  'omop-v2': 'tx-import omop-v2' });

/** the sqlite-v2 source type a library source type stands for (itself, or what it is an alias of), or null */
function sqliteV2SourceType(type) {
  if (Object.prototype.hasOwnProperty.call(SQLITE_V2_ALIASES, type)) {
    return SQLITE_V2_ALIASES[type];
  }
  return Object.prototype.hasOwnProperty.call(SQLITE_V2_SYSTEMS, type) ? type : null;
}

/**
 * What to do about a file that isn't a sqlite-v2 terminology file, where one is expected: for
 * SNOMED CT, LOINC, RxNorm and OMOP it is usually a file in the classic format (a SNOMED CT .cache, a
 * LOINC, RxNorm or OMOP database), which this server no longer reads - their source types now take
 * sqlite-v2 files only
 * @param {string} type - the source type, as written or what it is an alias of
 * @returns {string} '' for a type with no classic format
 */
function classicFileHint(type) {
  const command = SQLITE_V2_IMPORT_COMMANDS[sqliteV2SourceType(type)];
  if (!command) {
    return '';
  }
  const classic = sqliteV2SourceType(type) === 'omop-v2'
    ? 'a classic OMOP database, as servers before 1.2.2 read them'
    : 'a SNOMED CT .cache, or a LOINC or RxNorm database, as servers before 0.18 read them';
  return `It may be a file in the classic format (${classic}), which is no longer read: ` +
    `import the release again with ${command} (tx/importers/readme.md), and name the new file in the library`;
}

/**
 * The type of a library source (`type[!|?]:details`) and its marker: `!` the default version of its
 * code system, `?` used only when a request names its version (tx/README.md). The library, the
 * configuration check and the mappings module all read sources through this.
 * @param {string} source - the whole source, or the part before its ':'
 * @returns {{type: string, details: string, isDefault: boolean, namedOnly: boolean, bothMarkers: boolean}}
 *   bothMarkers: the type ends with two markers (`!?`), which is an error
 */
function parseSourceType(source) {
  const colon = source.indexOf(':');
  let type = colon < 0 ? source : source.substring(0, colon);
  const details = colon < 0 ? '' : source.substring(colon + 1);
  const marker = type.endsWith('!') || type.endsWith('?') ? type.substring(type.length - 1) : '';
  if (marker) {
    type = type.substring(0, type.length - 1);
  }
  const bothMarkers = type.endsWith('!') || type.endsWith('?');
  return { type, details, isDefault: marker === '!', namedOnly: marker === '?', bothMarkers };
}

/** whether an error opening a file as a sqlite-v2 terminology file says it isn't one at all */
function isNotV2FileError(e) {
  return !!e && (e.notV2File === true || e.code === 'SQLITE_NOTADB');
}

module.exports = { classicFileHint, isNotV2FileError, parseSourceType, SQLITE_V2_SYSTEMS, SQLITE_V2_ALIASES, SQLITE_V2_IMPORT_COMMANDS, sqliteV2SourceType };
