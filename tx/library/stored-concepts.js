'use strict';
//
// A value set include or exclude whose concept list a value-set provider keeps in a store (a
// database, say) rather than in memory. The provider puts a handle on the include under
// STORED_CONCEPTS:
//
//   { count: number, lookup(code) => the listed concepts with this code, in list order }
//
// The handle is per include (and per exclude), since a compose may have several for one system.
// lookup may return a promise. The include's `concept` must still give the whole list when it is
// read (typically a getter that reads it on first use), for code that needs every entry; code
// that asks about one code uses the handle and doesn't read the list. An ordinary include, with
// `concept` an array and no handle, behaves as always.
//
// What the provider promises:
//
// - lookup(code) returns the entries whose code is exactly `code`, as the in-memory path finds
//   them (cc.code === code): case included, whether or not the code system is case-sensitive.
//   listedConcepts keeps only exact matches of whatever lookup returns, so a lookup that also
//   matches other spellings (a NOCASE column, say) can't change the answer; one that misses an
//   exact match would. For a code system that isn't case-sensitive, $validate-code then asks
//   again with the code as the code system has it, and failing that, looks for the code in any
//   case (#434): with lookupAnyCase(code) if the handle has it (the entries whose code equals
//   `code` ignoring case), or else by reading the whole list.
// - No listed concept carries a modifierExtension. For an ordinary include, $validate-code
//   refuses the value set when any listed concept has one (422, VALUESET_MODIFIER_EXTENSION_UNKNOWN,
//   at ValueSet.compose.include[i].concept[j], or exclude[i]), before it checks the code, whatever
//   the code. It doesn't read a stored list to look, so a provider leaves such an include as an
//   ordinary array (no handle), and the validator refuses it as always. ($expand reads the whole
//   list, and refuses such an entry when it reaches it, either way.)
//
// The whole list is read in two cases: when the code isn't listed as given, and the code system
// has another form of it (classificationCode() - ICD-11's short code and entity id), each listed
// code is located and compared, as for an ordinary include; and when the code system isn't
// case-sensitive and the handle has no lookupAnyCase (above).
//

const STORED_CONCEPTS = Symbol.for('fhirsmith.storedConcepts');

/** the include's stored-list handle, or null for an ordinary include */
function storedList(cset) {
  return (cset && cset[STORED_CONCEPTS]) || null;
}

/** whether the include lists concepts (as `!!cset.concept`), without reading a stored list */
function hasConcepts(cset) {
  return !!storedList(cset) || !!cset.concept;
}

//
// An ordinary list (an array in memory) is searched for a code. One search reads the whole list
// - 0.7 ms for the 137,159 codes of one value set tx.fhir.org is sent - and validating a code
// made several. So a list that keeps being asked gets an index, code -> its entries in list
// order: 0.06 us a lookup, but 14 ms to build for that list, which is some twenty searches of
// it. A list is searched as it comes, then, until it has been asked INDEX_AFTER times, and
// indexed after that: a value set sent with one request and validated against once never pays
// for an index, and one that is kept (the library's, a cached one) or asked about many codes
// at once ($batch-validate-code) pays for it once. The index is kept against the array (a
// WeakMap: it goes when the value set does), and made again if the array's length changes.
// Value sets aren't changed once they are loaded; a list whose entries are replaced in place
// must not be asked here.
//
const INDEX_AFTER = 16;
const listIndexes = new WeakMap();

function listState(list) {
  let state = listIndexes.get(list);
  if (!state || state.length !== list.length) {
    state = { length: list.length, asked: 0, exact: null, askedAnyCase: 0, anyCase: null, noModifiers: false };
    listIndexes.set(list, state);
  }
  return state;
}

function indexBy(list, keyOf) {
  const index = new Map();
  for (const cc of list) {
    const key = keyOf(cc);
    if (key === undefined) {
      continue;
    }
    const entries = index.get(key);
    if (entries) {
      entries.push(cc);
    } else {
      index.set(key, [cc]);
    }
  }
  return index;
}

const lowerCode = cc => (typeof cc.code === 'string' ? cc.code.toLowerCase() : undefined);

/**
 * The entries of an ordinary list (an array of concepts) with exactly this code, in list order.
 * The array returned may be the index's own: it is not to be changed
 * @param {Object[]} list
 * @param {string} code
 * @param {boolean} [many] - the list is about to be asked for many codes (a page of an
 *   expansion): index it now
 * @returns {Object[]}
 */
function listedIn(list, code, many = false) {
  if (!Array.isArray(list) || list.length === 0) {
    return [];
  }
  const state = listState(list);
  if (!state.exact && (many || ++state.asked > INDEX_AFTER)) {
    state.exact = indexBy(list, cc => cc.code);
  }
  return state.exact ? (state.exact.get(code) || []) : list.filter(cc => cc.code === code);
}

/** as listedIn, for the code in any case */
function listedInAnyCase(list, code) {
  if (!Array.isArray(list) || list.length === 0 || typeof code !== 'string') {
    return [];
  }
  const lower = code.toLowerCase();
  const state = listState(list);
  if (!state.anyCase && ++state.askedAnyCase > INDEX_AFTER) {
    state.anyCase = indexBy(list, lowerCode);
  }
  return state.anyCase ? (state.anyCase.get(lower) || []) : list.filter(cc => lowerCode(cc) === lower);
}

/**
 * Whether every entry of an ordinary list has been checked for modifier extensions, and none
 * has one (noModifierExtensions says so, once the check has been made): the check reads every
 * entry, and $validate-code made it on each request
 * @param {Object[]} list
 * @returns {boolean}
 */
function knownNoModifierExtensions(list) {
  return Array.isArray(list) && list.length > 0 && listState(list).noModifiers;
}

/** every entry of the list has been checked, and none has a modifier extension */
function noModifierExtensions(list) {
  if (Array.isArray(list) && list.length > 0) {
    listState(list).noModifiers = true;
  }
}

/**
 * The concepts the include lists with exactly this code, in list order: asked of a stored list,
 * found in an ordinary one
 * @returns {Promise<Object[]>}
 */
async function listedConcepts(cset, code) {
  const stored = storedList(cset);
  if (!stored) {
    return listedIn(cset.concept, code);
  }
  return ((await stored.lookup(code)) || []).filter(cc => cc.code === code);
}

/**
 * The concepts the include lists with this code in any case, in list order (a code system that
 * isn't case-sensitive: #434): asked of a stored list that can (lookupAnyCase), else found in
 * the whole list
 * @returns {Promise<Object[]>}
 */
async function listedConceptsAnyCase(cset, code) {
  const stored = storedList(cset);
  if (!stored) {
    return listedInAnyCase(cset.concept, code);
  }
  const found = stored.lookupAnyCase ? ((await stored.lookupAnyCase(code)) || []) : (cset.concept || []);
  const lower = code.toLowerCase();
  return found.filter(cc => typeof cc.code === 'string' && cc.code.toLowerCase() === lower);
}

module.exports = { STORED_CONCEPTS, INDEX_AFTER, storedList, hasConcepts, listedConcepts, listedConceptsAnyCase, listedIn, listedInAnyCase,
  knownNoModifierExtensions, noModifierExtensions };
