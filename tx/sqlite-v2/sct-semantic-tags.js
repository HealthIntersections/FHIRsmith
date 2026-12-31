'use strict';
// The semantic tags of SNOMED CT, derived from the editions this server holds.
//
// A fully specified name ends in a semantic tag in brackets: "Fever (finding)". SNOMED CT has no
// concept for a tag, and no list of them: they are whatever the fully specified names end in. A
// client that wants to tell a fully specified name from another term (the validator, which hints
// when a value set mixes the two) can't do that by the shape of the text, since plenty of other
// terms end in a bracket too ("Conductor (musical)"). So the tags are derived here, once for each
// file when it is loaded, and served as a code system the client can fetch once:
// http://hl7.org/fhir/tools/CodeSystem/snomed-semantic-tags, with a concept for each tag, and for
// each the editions and versions it was found in (the properties edition and version).

const SYSTEM = 'http://hl7.org/fhir/tools/CodeSystem/snomed-semantic-tags';
const SCT = 'http://snomed.info/sct';

// A tag has to end the fully specified names of at least this many active concepts. Old content
// (most of all in the UK edition) has fully specified names with no tag, that end in a bracket of
// their own: one of those is not a tag because a handful of names share it
const MIN_USES = 5;

/** letters, spaces and / - + only: "(regime/therapy)", but not "(& [gallbladder])" or "(16)" */
function looksLikeTag(text) {
  if (!text || text !== text.trim()) {
    return false;
  }
  let letters = 0;
  for (const ch of text) {
    if (ch === ' ' || ch === '/' || ch === '-' || ch === '+') {
      continue;
    }
    if (ch.toLowerCase() === ch.toUpperCase()) {
      return false; // a digit, a bracket, punctuation
    }
    letters++;
  }
  return letters > 1;
}

/** the tag a fully specified name ends in (without the brackets), or null */
function tagOf(fsn) {
  const t = fsn.trimEnd();
  if (!t.endsWith(')')) {
    return null;
  }
  const s = t.lastIndexOf('(');
  // (a tag follows the name: a name that is only a bracket has none)
  if (s < 1 || t[s - 1] !== ' ') {
    return null;
  }
  return t.substring(s + 1, t.length - 1);
}

/**
 * The semantic tags of a SNOMED CT file, with the number of active concepts whose (active) fully
 * specified name ends in each: [{tag, count}], most used first
 *
 * @param {Object} store - the sqlite-v2 store of the file
 * @returns {{tag: string, count: number}[]}
 */
function semanticTags(store) {
  const counts = new Map();
  const rows = store.db.prepare(
    "SELECT i.text FROM main.item i JOIN main.item_use u ON u.use_id = i.use_id JOIN main.concept c ON c.id = i.concept_id " +
    "WHERE u.role = 'fsn' AND i.kind = 0 AND i.active = 1 AND c.active = 1").pluck().iterate();
  for (const text of rows) {
    const tag = tagOf(text);
    if (tag !== null) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  const tags = [];
  for (const [tag, count] of counts) {
    if (count >= MIN_USES && looksLikeTag(tag)) {
      tags.push({ tag, count });
    }
  }
  tags.sort((a, b) => b.count - a.count || (a.tag < b.tag ? -1 : 1));
  return tags;
}

/** the edition of a SNOMED CT version uri: http://snomed.info/sct/{module} */
function editionOf(version) {
  const i = version ? version.indexOf('/version/') : -1;
  return i > 0 ? version.substring(0, i) : version;
}

/**
 * The code system of the tags of all the files: [{version, tags}] (version: the SNOMED CT version
 * uri of the file). null if there are none
 *
 * @param {{version: string, tags: {tag: string, count: number}[]}[]} files
 * @returns {Object|null} a CodeSystem resource (json)
 */
function semanticTagCodeSystem(files) {
  const byTag = new Map();
  for (const f of files) {
    for (const t of f.tags) {
      if (!byTag.has(t.tag)) {
        byTag.set(t.tag, { versions: [], editions: [] });
      }
      const e = byTag.get(t.tag);
      if (f.version && !e.versions.includes(f.version)) {
        e.versions.push(f.version);
      }
      const edition = editionOf(f.version);
      if (edition && !e.editions.includes(edition)) {
        e.editions.push(edition);
      }
    }
  }
  if (byTag.size === 0) {
    return null;
  }
  const concept = [...byTag.keys()].sort().map((tag) => ({
    code: tag,
    display: tag,
    property: [
      ...byTag.get(tag).editions.sort().map((e) => ({ code: 'edition', valueString: e })),
      ...byTag.get(tag).versions.sort().map((v) => ({ code: 'version', valueString: v }))
    ]
  }));
  return {
    resourceType: 'CodeSystem',
    id: 'snomed-semantic-tags',
    url: SYSTEM,
    name: 'SnomedSemanticTags',
    title: 'SNOMED CT semantic tags',
    status: 'active',
    experimental: false,
    publisher: 'FHIRsmith',
    description: 'The semantic tags that the fully specified names of SNOMED CT end in, as in "Fever (finding)", derived from ' +
      'the editions of SNOMED CT that this server holds. SNOMED CT does not define the tags as concepts; this list exists so that ' +
      'a client can tell a fully specified name from another term. A tag is listed if the fully specified names of at least ' +
      MIN_USES + ' active concepts end in it. The properties say which editions and versions each tag was found in',
    caseSensitive: true,
    content: 'complete',
    count: concept.length,
    property: [
      { code: 'edition', uri: SYSTEM + '#edition', description: 'A SNOMED CT edition the tag is used in (http://snomed.info/sct/{module})', type: 'string' },
      { code: 'version', uri: SYSTEM + '#version', description: 'A SNOMED CT version the tag is used in (http://snomed.info/sct/{module}/version/{date})', type: 'string' }
    ],
    concept
  };
}

module.exports = { SYSTEM, SCT, MIN_USES, tagOf, looksLikeTag, semanticTags, editionOf, semanticTagCodeSystem };
