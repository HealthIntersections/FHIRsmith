'use strict';

// CPT -> a terminology file, served by the sqlite-v2 reader with the grammar `cpt`
// (tx/sqlite-v2/cpt.js): everything after reading the source, shared by the importer that reads
// an AMA release (import-cpt-v2.module.js) and the one that reads a classic CPT db
// (import-cpt-v2-classic.module.js). The file follows "Using CPT with HL7 Standards"
// (https://terminology.hl7.org/CPT.html), with these additions where the page says nothing:
//   kind `mod-hcpcs`   a HCPCS Level II modifier (the page's `mod` excludes them and gives them no
//                      kind; they are valid in expressions, and in the AMA's modifier file)
//   designation uses   the descriptor types, in USE_SYSTEM: medium, short, consumer, clinician
//                      (the long descriptor is the display). The Spanish consumer descriptor is
//                      `consumer` in language es
//   filters `modifier` and `modified`  not on the page: `modified = false` is how a value set of
//                      codes is closed to expressions, and THO's CPT value sets use both
//
// A concept, as the importers hand it over (in the order the system lists them):
//   { code, kind, active (default true), display, definition (a modifier's description),
//     flags: [the mod-* properties that are true], designations: [{ use, language, text }] }
// and where each fact goes:
//   concept        code, active, display (a code: its long descriptor; a modifier: its name)
//   literal        kind (one per concept); the flags (value 'true', only where true); `modifier`
//                  'true' / 'false' on every concept, which only the filter `modifier` reads
//   item           a designation per descriptor, with its use and language; the definition
//   reading        `inactive`: true for a concept the AMA has deleted
// A fragment (the importers' option) is the same file with only FRAGMENT_CODES, and content
// `fragment`: the few codes HL7 may publish, for servers without a CPT licence and for tests.
// The reading: expansions limited to 1000 codes (the HL7 licence), a version asked for by its
// year matches an update of it (2027 matches 2027-1), $lookup lists the copyright.

const CPT = 'http://www.ama-assn.org/go/cpt';
const USE_SYSTEM = 'http://terminology.hl7.org/CodeSystem/cpt-descriptor-type';
const CONCEPT_PROPERTIES = 'http://hl7.org/fhir/concept-properties';

/** the kinds of a 5-character code, and of a modifier */
const CODE_KINDS = ['cat-I', 'cat-II', 'cat-III', 'pla', 'amaaa'];
const MODIFIER_KINDS = ['mod', 'mod-hcpcs'];

/** the modifier properties of the page, and what each says */
const MODIFIER_FLAGS = new Map([
  ['mod-cat-I-and-III', 'True if the code is a 2-character CPT modifier code for use with Category I and Category III CPT codes (does not include HCPCS Level II modifiers)'],
  ['mod-cat-II', 'True if the code is a 2-character CPT modifier code for use with Category II CPT codes'],
  ['mod-aps', 'True if the code is a 2-character CPT Anesthesia Physical Status modifier code for use with CPT anesthesia codes'],
  ['mod-hou', 'True if the code is a 2-character CPT modifier code approved for hospital outpatient use'],
]);

/** the descriptor types that are designations */
const USES = new Map([
  ['medium', 'Medium descriptor'],
  ['short', 'Short descriptor'],
  ['consumer', 'Consumer friendly descriptor'],
  ['clinician', 'Clinician descriptor'],
]);

/**
 * The codes of a fragment: the ones the public CPT fragment has always had (tx/data/cpt-fragment.db).
 * What may be published is a matter of HL7's agreement with the AMA: do not add to it without that
 */
const FRAGMENT_CODES = ['99202', '99203', '99252', '0001A', '25', '95', 'P1', '1P', 'F1'];

const isDigit = (ch) => ch >= '0' && ch <= '9';
const isUpper = (ch) => ch >= 'A' && ch <= 'Z';

/** a CPT code: four digits and a digit or capital letter (99202, 0001F, 0042T, 0001U, 0002M) */
function isCode(s) {
  if (typeof s !== 'string' || s.length !== 5) return false;
  for (let i = 0; i < 4; i++) if (!isDigit(s[i])) return false;
  return isDigit(s[4]) || isUpper(s[4]);
}

/** a modifier code: two characters, digits or capital letters (25, P1, 1P, LT) */
function isModifierCode(s) {
  return typeof s === 'string' && s.length === 2 && [...s].every((ch) => isDigit(ch) || isUpper(ch));
}

/** a code's last character, when it is a letter -> its kind */
const LETTER_KINDS = new Map([['F', 'cat-II'], ['T', 'cat-III'], ['U', 'pla'], ['M', 'amaaa'],
  // the immunization administration codes (0001A), all deleted by now: the page has no pattern for
  // them; they were Category I codes
  ['A', 'cat-I']]);

/** the kind of a 5-character code, or undefined for a letter the page (and this) has no kind for */
function kindOfCode(code) {
  return isDigit(code[4]) ? 'cat-I' : LETTER_KINDS.get(code[4]);
}

/**
 * The version, checked: YYYY for the annual release, YYYY-N for its update N (the page's "Version")
 * @returns {number} the release year
 */
function checkVersion(version) {
  const s = String(version || '');
  const year = s.substring(0, 4);
  const ok = year.length === 4 && [...year].every(isDigit)
    && (s.length === 4 || (s.length === 6 && s[4] === '-' && s[5] >= '1' && s[5] <= '9'));
  if (!ok) throw new Error(`"${s}" is not a CPT version: YYYY for the annual release (2027), YYYY-N for an update of it (2027-1)`);
  return Number(year);
}

/**
 * The copyright statement of the page, for a release: CPT YYYY is published, and copyright, the
 * year before (the 2027 files say "1983-2026")
 */
function copyrightOf(releaseYear) {
  return `This material contains content from CPT® Copyright ${releaseYear - 1} American Medical Association. All rights reserved. AMA and CPT are registered trademarks of the American Medical Association.`;
}

/**
 * Writes the CPT code system into a builder and finishes it
 * @param {TerminologyBuilder} b - a new builder (sources already added)
 * @param {string} version - the CPT version (YYYY or YYYY-N)
 * @param {Iterable<object>} concepts - the concepts, as described above
 * @param {object} [extra] - importer stats to keep with the ones counted here
 * @param {object} [options] - { fragment: only FRAGMENT_CODES are written, and the content is `fragment`,
 *   warn: told which of them the source does not have }
 * @returns the builder's summary
 */
async function writeCptTerminology(b, version, concepts, extra = {}, options = {}) {
  const copyright = copyrightOf(checkVersion(version));
  const content = options.fragment ? 'fragment' : 'complete';
  const wanted = options.fragment ? new Set(FRAGMENT_CODES) : null;
  b.codeSystem({ uri: CPT, version, name: 'CPT', title: 'Current Procedural Terminology (CPT®)', defaultLanguage: 'en', caseSensitive: true, compositional: true, content,
    resource: { resourceType: 'CodeSystem', id: 'x-cpt' + version, url: CPT, version, name: 'CPT', title: 'Current Procedural Terminology (CPT®)',
      status: 'active', publisher: 'American Medical Association', content, copyright } });
  const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'code', display: 'The type or category the code belongs to', lookupRank: 0 });
  const flags = new Map();
  let rank = 1;
  for (const [code, display] of MODIFIER_FLAGS) flags.set(code, b.property({ code, shape: 'literal', fhirType: 'boolean', display, lookupRank: rank++ }));
  b.property({ code: 'inactive', shape: 'reading', fhirType: 'boolean', uri: `${CONCEPT_PROPERTIES}#inactive`, lookupRank: rank++,
    display: 'True if the code has been identified by the CPT Editorial Panel as no longer intended for use' });
  const modifier = b.property({ code: 'modifier', shape: 'literal', fhirType: 'string', lookup: 'never', expansion: 'never' });
  const stats = { ...extra, fragment: !!options.fragment, concepts: 0, codes: 0, modifiers: 0, inactive: 0, designations: 0 };

  await b.stage('write concepts', async () => {
    for (const r of concepts) {
      if (wanted && !wanted.delete(r.code)) continue;
      const isModifier = MODIFIER_KINDS.includes(r.kind);
      if (!isModifier && !CODE_KINDS.includes(r.kind)) throw new Error(`${r.code}: no such kind as ${r.kind}`);
      if (isModifier ? !isModifierCode(r.code) : !isCode(r.code)) throw new Error(`${r.code} is not a CPT ${isModifier ? 'modifier' : 'code'}`);
      if (!r.display) throw new Error(`${r.code} has no display`);
      const active = r.active !== false;
      // sortKey: the row's place, so concept ids keep the given order
      const c = b.concept(r.code, { display: r.display, active, sortKey: stats.concepts });
      b.literal(c, kind, r.kind);
      b.literal(c, modifier, isModifier ? 'true' : 'false');
      for (const f of r.flags || []) {
        if (!flags.has(f)) throw new Error(`${r.code}: no such modifier property as ${f}`);
        b.literal(c, flags.get(f), 'true');
      }
      if (r.definition) b.item(c, { kind: 1, language: 'en', text: r.definition, preferred: true });
      for (const d of r.designations || []) {
        if (!USES.has(d.use)) throw new Error(`${r.code}: no such descriptor type as ${d.use}`);
        b.item(c, { language: d.language || 'en', use: { system: USE_SYSTEM, code: d.use, display: USES.get(d.use) }, text: d.text });
        stats.designations++;
      }
      stats.concepts++;
      if (isModifier) stats.modifiers++; else stats.codes++;
      if (!active) stats.inactive++;
    }
    if (wanted && wanted.size && options.warn) options.warn(`The source does not have these codes of the fragment: ${[...wanted].join(', ')}`);
    return stats.concepts;
  });

  const bool = ['true', 'false'];
  b.reading({
    meta: {
      order: { literals: ['stored'] },
      expansionLimits: { maxCodes: 1000 },
      version: { match: 'prefix', partial: '-' },
      grammar: 'cpt',
      compatibility: { lookupListsCopyright: true },
    },
    filters: [
      { code: 'kind', operators: ['=', 'in', 'not-in'], reads: ['kind', 'grammar'], valueCase: 'exact',
        allowedValues: [...CODE_KINDS, ...MODIFIER_KINDS, 'expression'],
        description: 'Select one or more kinds of code: cat-I, cat-II, cat-III, pla, amaaa, mod, mod-hcpcs, expression' },
      ...[...MODIFIER_FLAGS.keys()].map((code) => ({ code, operators: ['='], reads: 'grammar', allowedValues: bool,
        description: MODIFIER_FLAGS.get(code).replace('True if', 'Whether') + ', or not' })),
      { code: 'code', operators: ['in'], reads: 'grammar',
        description: 'A series of ranges separated by commas: a single code, or a range of codes (in alphabetical order, of codes as long as its ends) e.g. 20100-69990, 92920, 92926-92928' },
      { code: 'modifier', operators: ['='], reads: 'modifier', allowedValues: bool, description: 'Whether the code is a modifier (CPT or HCPCS Level II), or not' },
      { code: 'modified', operators: ['='], reads: 'grammar', allowedValues: bool,
        description: 'Whether the code is an expression (true), or a code as the CPT code set defines it (false)' },
    ],
  });
  return b.finish(stats);
}

module.exports = { CPT, USE_SYSTEM, FRAGMENT_CODES, CODE_KINDS, MODIFIER_KINDS, MODIFIER_FLAGS, USES, isCode, isModifierCode, kindOfCode, checkVersion, copyrightOf, writeCptTerminology };
