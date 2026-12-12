//
// Pages of an expansion, sliced from the first rows of it (the expansion cache keeps them)
//

/**
 * How many rows of an expansion are expanded, and kept, when a client asks for a page past the
 * first (offset > 0): later pages within them are slices, not expansions of their own. Each page
 * was expanded from scratch, filter and all: a client paging through a large expansion (the IG
 * Publisher, count=1000) paid for the whole of it on every page. Page 1 alone (a type-ahead
 * search) never keeps anything
 */
const PAGE_ROWS = 10000;

// (tests change them: pages off, to compare with; fewer rows)
const pageSettings = { enabled: true, rows: PAGE_ROWS };

/**
 * Whether an expansion can be sliced into pages: a flat list of codes (no hierarchy), with its
 * offset and count parameters where ValueSetExpander puts them, and the whole expansion (whole)
 * @param {Object} vs - an expanded ValueSet (JSON)
 * @returns {boolean}
 */
function sliceable(vs) {
  const exp = vs && vs.expansion;
  if (!exp || !Array.isArray(exp.parameter)) {
    return false;
  }
  const contains = exp.contains || [];
  if (contains.some(c => Array.isArray(c.contains) && c.contains.length > 0)) {
    return false;
  }
  return exp.parameter.some(p => p.name === 'offset') && exp.parameter.some(p => p.name === 'count');
}

const EXPANSION_ISSUE = 'http://hl7.org/fhir/StructureDefinition/expansion-issue';

/**
 * Whether the rows are the whole expansion: fewer than were asked for, all of them counted in its
 * total, and nothing said about them. Only then is every page a slice of them: what an expansion
 * says about itself (a cap on how many codes are listed, the total) is about the window asked for,
 * and a page of a larger expansion, or one with something to say, is expanded on its own
 * @param {Object} vs - the rows (an expanded ValueSet: offset 0, count rows)
 * @param {number} rows - how many rows were asked for
 * @returns {boolean}
 */
function whole(vs, rows) {
  const exp = vs.expansion;
  const n = (exp.contains || []).length;
  return n < rows && exp.total === n && !vs.contained
    && !(exp.extension || []).some(e => e.url === EXPANSION_ISSUE);
}

/**
 * The page (offset, count) of the rows: the same expansion, with its contains sliced and its offset
 * and count parameters those of the page. The rows aren't changed (they're kept in the cache)
 * @param {Object} vs
 * @param {number} offset
 * @param {number} count
 * @returns {Object}
 */
function slicePage(vs, offset, count) {
  const exp = vs.expansion;
  const page = { ...exp };
  page.parameter = exp.parameter.map(p => {
    if (p.name === 'offset') {
      return { ...p, valueInteger: offset };
    }
    if (p.name === 'count') {
      return { ...p, valueInteger: count };
    }
    return p;
  });
  page.offset = offset;
  const contains = (exp.contains || []).slice(offset, offset + count);
  if (contains.length > 0) {
    page.contains = contains;
  } else {
    delete page.contains;
  }
  return { ...vs, expansion: page };
}

// The keys of expansions that weren't whole (or failed): their later pages are expanded on their
// own at once, rather than trying again (a client paging through 50,000 codes would otherwise pay
// for 10,000 rows on every page). The most recent MAX_UNSLICED are remembered
const MAX_UNSLICED = 10000;
const unsliced = new Set();

/** Remember that the expansion with this key isn't sliced into pages */
function noteUnsliced(key) {
  unsliced.delete(key);
  unsliced.add(key);
  if (unsliced.size > MAX_UNSLICED) {
    unsliced.delete(unsliced.values().next().value);
  }
}

/** Whether the expansion with this key was found not to be sliced into pages */
function isUnsliced(key) {
  return unsliced.has(key);
}

module.exports = { PAGE_ROWS, MAX_UNSLICED, pageSettings, sliceable, whole, slicePage, noteUnsliced, isUnsliced };
