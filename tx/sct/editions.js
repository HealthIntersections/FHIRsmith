/**
 * The SNOMED CT editions FHIRsmith knows by name - the one table, used for the provider's
 * description and name (cs-snomed.js) and for the edition named in unknown-code messages
 * (SCTVersion in workers/worker.js). Keyed by the edition's module id, as it appears in a
 * version URI: http://snomed.info/sct/[module]/version/[date]
 *
 * name - human readable edition name
 * code - short code used in the provider name ("SCT US")
 *
 * (The importer and the registry keep their own tables: those carry import settings and
 * registry codes, not display names.)
 */
const EDITIONS = {
  '900000000000207008': { name: 'International Edition', code: 'Intl' },
  // The terminology-ecosystem test distribution, published under xsct - see the
  // tx-ecosystem IG, which requires a server claiming the snomed mode to load it.
  '31000003106': { name: 'Test Edition', code: 'Test' },
  '449081005': { name: 'International Spanish Edition', code: 'es' },
  '11000221109': { name: 'Argentinian Edition', code: 'AR-es' },
  '32506021000036107': { name: 'Australian Edition (with drug extension)', code: 'AU+' },
  '11000234105': { name: 'Austrian Edition', code: 'AT' },
  '11000172109': { name: 'Belgian Edition', code: 'BE' },
  '20621000087109': { name: 'Canadian English Edition', code: 'CA-en' },
  '20611000087101': { name: 'Canadian Canadian French Edition', code: 'CA-fr' },
  '554471000005108': { name: 'Danish Edition', code: 'DK' },
  '11000279109': { name: 'Czech Edition', code: 'CZ' },
  '11000181102': { name: 'Estonian Edition', code: 'ET' },
  '11000229106': { name: 'Finnish Edition', code: 'FI' },
  '11000274103': { name: 'German Edition', code: 'DE' },
  '1121000189102': { name: 'Indian Edition', code: 'IN' },
  '827022005': { name: 'IPS Terminology', code: 'IPS' },
  '11000220105': { name: 'Irish Edition', code: 'IE' },
  '11000146104': { name: 'Netherlands Edition', code: 'NL' },
  '21000210109': { name: 'New Zealand Edition', code: 'NZ' },
  '51000202101': { name: 'Norwegian Edition', code: 'NO' },
  '11000267109': { name: 'Republic of Korea Edition (South Korea)', code: 'KR' },
  '900000001000122104': { name: 'Spanish National Edition', code: 'ES-es' },
  '45991000052106': { name: 'Swedish Edition', code: 'SE' },
  '2011000195101': { name: 'Swiss Edition', code: 'CH' },
  '83821000000107': { name: 'UK Edition', code: 'UK' },
  '999000021000000109': { name: 'UK Clinical Edition', code: 'UK-Clinical' },
  '5631000179106': { name: 'Uruguay Edition', code: 'UY' },
  '731000124108': { name: 'US Edition', code: 'US' },
  '11000339101': { name: 'Uzbekistan Edition', code: 'UZ' },
  '21000325107': { name: 'Chilean Edition', code: 'CL' },
  '5991000124107': { name: 'US Edition (with ICD-10-CM maps)', code: 'US+' },
  '11010000107' : { name: 'LOINC Module', code: 'LOINC' }
};

/**
 * @param {string} edition - edition module id
 * @returns {string|null} the edition's name, or null if it isn't a known edition
 */
function editionName(edition) {
  const e = EDITIONS[edition];
  return e ? e.name : null;
}

/**
 * @param {string} edition - edition module id
 * @returns {string|null} the edition's short code, or null if it isn't a known edition
 */
function editionCode(edition) {
  const e = EDITIONS[edition];
  return e ? e.code : null;
}

/**
 * The editions snomed.info can resolve an edition-specific concept link for: the same list as
 * SnomedUtilities.getEditionFromVersion in org.hl7.fhir.core. A code from any other edition
 * links to http://snomed.info/id/<code>. Also the editions offered when an edition is chosen
 * (the IPS module's national profiles), in this order.
 */
const SNOMED_LINKABLE_EDITIONS = new Set([
  '900000000000207008', // International
  '449081005', // International Spanish
  '11000221109', // Argentinian
  '32506021000036107', // Australian (with drug extension)
  '11000234105', // Austrian
  '11000172109', // Belgian
  '20621000087109', // Canadian English
  '20611000087101', // Canadian Canadian French
  '21000325107', // Chilean
  '11000279109', // Czech
  '554471000005108', // Danish
  '11000181102', // Estonian
  '11000229106', // Finnish
  '11000274103', // German
  '1121000189102', // Indian
  '11000220105', // Irish
  '11000146104', // Netherlands
  '21000210109', // New Zealand
  '51000202101', // Norwegian
  '11000267109', // Republic of Korea (South Korea)
  '900000001000122104', // Spanish National
  '45991000052106', // Swedish
  '2011000195101', // Swiss
  '83821000000107', // UK
  '999000021000000109', // UK Clinical
  '5631000179106', // Uruguay
  '731000124108', // US
  '5991000124107', // US (with ICD-10-CM maps)
  '11010000107', // LOINC module
  '827022005' // IPS Terminology
]);

/**
 * The link a page gives a SNOMED CT code (the same links as SnomedUtilities.getSctLink in
 * org.hl7.fhir.core): a concept links to snomed.info, which redirects to a browser - in its
 * edition when that is one snomed.info knows (SNOMED_LINKABLE_EDITIONS), otherwise without an
 * edition. Anything that isn't a concept id (an expression) links to the browser's home page.
 * Both engines use it (cs-snomed.js, sqlite-v2/snomed.js).
 * @param {string|null} code - the concept id; null for an expression that isn't one concept
 * @param {string} versionUri - the edition's version (http://snomed.info/sct/<edition>/version/<date>)
 * @returns {string}
 */
function snomedCodeLink(code, versionUri) {
  if (!code || !/^\d+$/.test(code)) {
    return 'https://browser.ihtsdotools.org/';
  }
  const m = /^http:\/\/snomed\.info\/sct\/(\d+)/.exec(versionUri || '');
  if (m && SNOMED_LINKABLE_EDITIONS.has(m[1])) {
    return `http://snomed.info/sct/${m[1]}/id/${code}`;
  }
  return `http://snomed.info/id/${code}`;
}

// the SNOMED CT releases this server has loaded (version URIs, with the module id and date:
// http://snomed.info/sct/<module>/version/<date>), from either engine
const LOADED_RELEASES = new Set();

function releaseKey(versionUri) {
  const m = /^http:\/\/snomed\.info\/x?sct\/(\d+)\/version\/(\d{8})$/.exec(versionUri || '');
  return m ? `${m[1]}/${m[2]}` : null;
}

/** A SNOMED CT release has been loaded (cs-snomed.js and sqlite-v2/snomed.js call this on load). */
function noteLoadedRelease(versionUri) {
  const k = releaseKey(versionUri);
  if (k) {
    LOADED_RELEASES.add(k);
  }
}

/**
 * The version a translation into an edition reports: the release the source edition depends
 * on, if this server holds that release; otherwise just the edition - a server must not hand
 * out codes of a release it does not hold (nothing it says about them could be checked here).
 * @param {string} moduleId - the target edition's module
 * @param {string|null} effectiveTime - the release the source depends on (yyyymmdd), if stated
 * @returns {string} http://snomed.info/sct/<module>[/version/<date>]
 */
function heldReleaseVersion(moduleId, effectiveTime) {
  if (effectiveTime && LOADED_RELEASES.has(`${moduleId}/${effectiveTime}`)) {
    return `http://snomed.info/sct/${moduleId}/version/${effectiveTime}`;
  }
  return `http://snomed.info/sct/${moduleId}`;
}

/**
 * The catalog name of a SNOMED CT release: 'SCT Test Set' for a
 * test edition (an xsct version URI), else 'SCT ' and the edition's code from EDITIONS ('SCT
 * Unknown Edition' when the table doesn't have it). The reader works it out when it loads a file,
 * so an edition added to EDITIONS is named without a re-import.
 * @param {string} version - the version URI
 * @param {string} edition - the edition's module id
 */
function sctCatalogName(version, edition) {
  return String(version || '').includes('xsct') ? 'SCT Test Set' : `SCT ${editionCode(edition) || 'Unknown Edition'}`;
}

module.exports = {
  EDITIONS,
  sctCatalogName,
  noteLoadedRelease,
  heldReleaseVersion,
  SNOMED_LINKABLE_EDITIONS,
  editionName,
  editionCode,
  snomedCodeLink
};
