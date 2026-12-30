'use strict';
// ValueSet.compose includes / filters and ECL -> IR (see evaluate.js for the node list).
//
// A filter is understood when a row of the file's filter table names it (README.md "filter"); the
// row says what it reads (the concept hierarchy, a catalog property, the display, designations, the
// status) and how its values match. What only an algorithm can do (SNOMED CT ECL and expressions)
// is the file's grammar (`term.grammar`: the rules snomed.js supplies). Two error kinds:
//   FilterError  - the request is wrong for this system (the message is what upstream reports)
//   Unsupported  - the engine cannot do it; the caller hands the request back to expand.js

const { ECLLexer, ECLParser } = require('../../sct/ecl');
const { requiredLiterals } = require('./regex-literals');
const { Unsupported } = require('./evaluate');
const { KIND } = require('../store');

// an ECL wild: term: main's matcher (cs-snomed.js wildTermMatcher), linear with no regex
const { wildTermMatcher } = require('../../sct/ecl');
const regexUtilities = require('../../../library/utils/regex-utilities');

/**
 * A filter no filter row understands (README.md "filter"): FILTER_NOT_UNDERSTOOD, 422 (the
 * provider translates it, provider.js filterError)
 */
function notUnderstood(prop, op, value) {
  return new FilterError(`The filter "${prop} ${op} ${value}" is not understood or supported`, { notUnderstood: [prop, op, value] });
}

/** whether a supplement-layer filter selects codes the supplement lists (supplement-filters.js) */
function isEnumerableLayer(n) {
  return n.op !== 'not-in' && !(n.op === 'exists' && String(n.value).toLowerCase() === 'false');
}

class FilterError extends Error {
  constructor(message, extra = {}) {
    super(message);
    Object.assign(this, extra);
    this.filterError = true;
  }
}

/**
 * A reference set whose members are descriptions (a language relation) where concepts are wanted:
 * `^ R` (main's text, cs-snomed.js) and `concept in R`. invalid: the request is wrong (400)
 */
function descriptionMembers(code, what) {
  return new FilterError(`The members of reference set ${code} are descriptions, not concepts, so ${what} cannot be evaluated for it`, { invalid: true });
}

function splitList(v) {
  return String(v).split(',').map((s) => s.trim()).filter(Boolean);
}

function uniqSorted(ids) {
  return Array.from(new Set(ids)).sort((a, b) => a - b);
}

// how many concepts X may be for X AND ^ R {{ M ... }} to read R's rows about them alone
const MEMBER_FILTER_SUBJECTS = 1000;

/**
 * The `column = "string"` member filters that SQL can choose rows by (store.refsetMemberRows
 * fieldEquals): on a string column other than the target, with values that SQL compares as the
 * filter does (ASCII, not looking like a number: a value stored as a number compares as text in the
 * filter, not in SQL). The filters still test the rows SQL returns
 */
function stringEquals(S, rid, filters) {
  const out = [];
  if (typeof S.refsetFieldIndex !== 'function') return out;
  for (const fl of filters) {
    if (fl.valueType !== 'string' || fl.operator !== '=' || !Array.isArray(fl.values) || !fl.values.length) continue;
    if (!fl.values.every((v) => typeof v === 'string' && /^[\x20-\x7e]*$/.test(v) && !/^\s*[-+.]?\d/.test(v))) continue;
    const col = S.refsetFieldIndex(rid, fl.field);
    if (!col || col.type !== 's') continue;
    out.push({ index: col.index, values: fl.values });
  }
  return out;
}

// the characters whose order (String.localeCompare, the filters' comparison) is SQLite's (the
// bytes'): '.' before the digits before the capital letters. Not so for '_', lower case and others
const RANGE_CHARS = /^[A-Z0-9.]+$/;

/**
 * The `column < "string"` (<=, >, >=) member filters that SQL can choose rows by
 * (store.refsetMemberRows fieldRanges): on a string column other than the target, with a value of
 * capital letters, digits and '.', which SQL orders as the filter does. SQL returns the rows whose
 * value is such text in range, and every row with any other value (for the filter to decide).
 * tx.fhir.org, 2026-12: ^ 447562003 {{ M mapTarget >= "I50", mapTarget < "I51" }} read and decoded
 * the whole ICD-10 map for each term of an expression: 1.6 s each, 10.6 s for one with 46
 */
function stringRanges(S, rid, filters) {
  const out = [];
  if (typeof S.refsetFieldIndex !== 'function') return out;
  for (const fl of filters) {
    if (fl.valueType !== 'string' || !['<', '<=', '>', '>='].includes(fl.operator) || !Array.isArray(fl.values) || !fl.values.length) continue;
    const v = fl.values[0];
    if (typeof v !== 'string' || !RANGE_CHARS.test(v)) continue;
    const col = S.refsetFieldIndex(rid, fl.field);
    if (!col || col.type !== 's') continue;
    out.push({ index: col.index, op: fl.operator, value: v });
  }
  return out;
}

/**
 * The `column op #number` member filters SQL can choose rows by (store.refsetMemberRows
 * fieldNumbers): on a numeric column; SQL returns the rows whose value is a number that passes,
 * and every row whose value is anything else but null (text: the filter decides). tx.fhir.org,
 * 2026-12: ^ 447562003 {{ M mapGroup = #2 }} read and decoded the whole ICD-10 map, 1-4.4 s
 */
function numericFields(S, rid, filters) {
  const out = [];
  if (typeof S.refsetFieldIndex !== 'function') return out;
  for (const fl of filters) {
    if (fl.valueType !== 'numeric' || !['=', '!=', '<', '<=', '>', '>='].includes(fl.operator)) continue;
    const v = Number(fl.value);
    if (!Number.isFinite(v)) continue;
    const col = S.refsetFieldIndex(rid, fl.field);
    if (!col || col.type !== 'i') continue;
    out.push({ index: col.index, op: fl.operator, value: v });
  }
  return out;
}

class Compiler {
  /**
   * @param {object} term { store, grammar (the grammar's filter rules, or none), layers: [{store, ...}] }
   * @param {object} [opts] { stats }
   */
  constructor(term, opts = {}) {
    this.term = term;
    this.store = term.store;
    this.grammar = term.grammar || {};
    this.stats = opts.stats || null;
    // then_link rows over an ordered list property in the list's order (implicitValueSets enumerate)
    this.listOrder = !!opts.listOrder;
    this.codeMap = new Map(); // codes resolved while compiling this request (one statement for all)
    // a property's stored values, read once while compiling this request (propValues), and
    // literalKeys' indexes of them. An `in` list compiles a value at a time (rowFilter), and each
    // value read every stored value again: 1,093 values of LOINC EXAMPLE_UNITS, 1,093 reads of
    // 1,093 rows, 220 ms unbroken; a property with 100,000 values would be minutes
    this.valuesMemo = new Map();
    this.keyIndexes = new Map();
    // the request's ECL time budget (ecl-budget.js), when there is a request
    this.eclBudget = term.eclBudget || null;
  }

  /** over the request's ECL time? (compiling is synchronous, so it checks for itself) */
  eclCheck(place) {
    if (this.eclBudget) this.eclBudget.check(place);
  }

  // ---- codes -------------------------------------------------------------------------------

  ids(codes) {
    const miss = codes.filter((c) => c != null && !this.codeMap.has(String(c)));
    if (miss.length) for (const [c, id] of this.store.resolveCodes(miss, this.stats, { identifiers: true })) this.codeMap.set(c, id);
    const out = new Map();
    for (const c of codes) if (c != null) out.set(c, this.codeMap.get(String(c)) ?? null);
    return out;
  }

  id(code) {
    // through the request's code map: a member filter tests one code per row
    const c = String(code).trim();
    return this.ids([c]).get(c);
  }

  /** concept ids for a filter value: the code, or the targets with that display where the filter row says so (value_as_display) */
  valueIds(v, asDisplay = false) {
    const id = this.id(v);
    if (id != null) return [id];
    return asDisplay ? this.store.displayIdsNoCase(v) : [];
  }

  // ---- compose -------------------------------------------------------------------------------

  /** prefetch every code a set of includes mentions, in one statement */
  prefetch(incs) {
    const want = new Set();
    for (const inc of incs) {
      for (const c of inc.concept || []) want.add(c.code);
      for (const f of inc.filter || []) {
        if (f.value == null || f.op === 'regex' || f.property === 'constraint' || f.property === 'expression') continue;
        for (const v of splitList(f.value)) want.add(v);
      }
    }
    if (want.size) this.ids([...want]);
  }

  selection(includes, excludes, activeOnly) {
    this.prefetch([...includes, ...excludes]);
    return {
      includes: includes.map((inc, i) => this.include(inc, 'ValueSet.compose.include[' + i + ']')),
      excludes: excludes.map((inc) => this.include(inc, 'ValueSet.compose.exclude')),
      activeOnly: !!activeOnly
    };
  }

  include(inc, path = null) {
    if (inc.valueSet && inc.valueSet.length) throw new Unsupported('valueset-import');
    if (inc.otherVersion) {
      // another version of this system (an exclude): compiled on that file, evaluated there and
      // translated into this file's ids by code (tx/sqlite-v2/store.js translateFrom)
      const other = inc.provider && inc.provider.store;
      if (!other || other.system !== this.store.system) throw new Unsupported('other-version', inc.version);
      const oc = new Compiler({ store: other, grammar: inc.provider.grammarRules, eclBudget: this.eclBudget }, { stats: this.stats });
      oc.prefetch([inc]);
      const parts = oc.include({ ...inc, otherVersion: false }, path);
      return { parts: parts.parts.map((p) => ({ node: { t: 'xlate', from: other, node: p.node, label: 'from ' + other.version }, order: null })) };
    }
    if (inc.imports && inc.imports.length) {
      // value set imports resolved by expand.js: each is a set; an include is their
      // intersection with its own concepts/filters (FHIR include semantics)
      const items = inc.imports.map((c) => this.importNode(c));
      if (inc.system && ((inc.filter && inc.filter.length) || (inc.concept && inc.concept.length))) {
        const own = this.include({ ...inc, imports: undefined }, path);
        items.push(own.parts.length === 1 ? own.parts[0].node : { t: 'or', items: own.parts.map((p) => p.node) });
      }
      return { parts: [{ node: items.length === 1 ? items[0] : { t: 'and', items }, order: null }] };
    }
    const parts = [];
    if (!(inc.concept && inc.concept.length) && !(inc.filter && inc.filter.length)) {
      // an include of the whole code system: refused as too costly (expansionLimits.wholeSystem),
      // empty (compatibility.wholeSystemIncludeEmpty), its listed concepts, or its active ones
      // (compatibility.wholeSystemIncludeActiveOnly)
      const S = this.store;
      if (S.expansionLimits.wholeSystem === 'refuse') {
        // (the provider answers with its typed too-costly issue: CODESYSTEM_TOO_LARGE_TO_ITERATE)
        throw new FilterError(`the code system ${S.system} is not expanded as a whole`, { wholeSystemRefused: true });
      }
      if (S.compat.wholeSystemIncludeEmpty) parts.push({ node: { t: 'empty' }, order: null });
      else {
        const all = this.domain({ t: 'all', whole: true });
        parts.push({ node: S.compat.wholeSystemIncludeActiveOnly ? { t: 'and', items: [all, { t: 'active' }], whole: true } : all, order: null });
      }
      return { parts };
    }
    if (inc.concept && inc.concept.length) {
      const codes = inc.concept.map((c) => c.code);
      const m = this.ids(codes);
      const order = [];
      for (const c of codes) if (m.get(c) != null) order.push(m.get(c));
      parts.push({ node: { t: 'ids', ids: uniqSorted(order) }, order });
    }
    if (inc.filter && inc.filter.length) {
      const items = inc.filter.map((f) => this.filter(f.property, f.op, f.value));
      const node = items.length === 1 ? items[0] : { t: 'and', items };
      let order = null;
      if (items.every((n) => n.t === 'layer')) {
        const driver = items.find(isEnumerableLayer);
        if (!driver) {
          // not-in / exists = false select codes by what the supplement doesn't say, so cannot
          // drive an expansion on their own (expand.js #supplementFilterConcepts)
          const f = inc.filter[0];
          throw new FilterError(`The filter "${f.property} ${f.op} ${f.value}" is not understood or supported`, {
            notUnderstood: [f.property, f.op, f.value],
            supplementNotEnumerable: true,
            filterPath: path ? path + '.filter' : null
          });
        }
        if (driver.layer && driver.layer.conceptOrder) order = driver.layer.conceptOrder;
      }
      // upstream adds an include's concepts and its filters separately (expand.js includeCodes)
      parts.push({ node: this.domain(node), order });
    }
    return { parts };
  }

  /** the concepts a filter can select at all: the listed ones (not unlisted: README.md "Concept status") */
  domain(node) {
    const u = this.store.readingValues('unlisted');
    if (!u.length) return node;
    const listed = { t: 'listed' };
    return node.t === 'all' ? { ...listed, whole: !!node.whole } : { t: 'and', items: [node, listed] };
  }

  /** an imported value set's compose as one node: its includes minus its excludes */
  importNode(c) {
    this.prefetch([...(c.include || []), ...(c.exclude || [])]);
    const flat = (list) => list.flatMap((inc) => this.include(inc).parts.map((p) => p.node));
    const inc = flat(c.include || []);
    const exc = flat(c.exclude || []);
    let node = inc.length === 1 ? inc[0] : { t: 'or', items: inc };
    if (exc.length) node = { t: 'minus', a: node, b: exc.length === 1 ? exc[0] : { t: 'or', items: exc } };
    if (c.inactive === false) node = { t: 'and', items: [node, { t: 'active' }] };
    return node;
  }

  // ---- filters ---------------------------------------------------------------------------

  /**
   * A filter as a request names it (README.md "filter"): the filter row that understands its name
   * and operator. No row: a property only a supplement in use defines (a supplement layer), else
   * FILTER_NOT_UNDERSTOOD.
   */
  filter(prop, op, value) {
    const node = this._filter(prop, op, value);
    // a regex filter this file understands, whose value isn't a valid regex: INVALID_REGEX (422),
    // as main's providers (cs-api.js compileFilterRegex), here rather than when the regex is first
    // used, which some reads leave to evaluation (evaluate.js compileRe). A filter that isn't
    // understood is that, whatever its value
    if (op === 'regex') {
      try {
        regexUtilities.compile('^(?:' + value + ')$');
      } catch (e) {
        throw new FilterError(`The regex '${value}' is not valid: ${e.message}`, { invalidRegex: [String(value), e.message] });
      }
    }
    return node;
  }

  _filter(prop, op, value) {
    const hits = this.store.filterRows(prop, op);
    const nu = () => notUnderstood(this.grammar.filterName ? this.grammar.filterName(this, prop) : prop, op, value);
    if (!hits.length) {
      const n = this.term.layers ? this.term.layers.filterNode(this, prop, op, value) : null;
      if (n) return n;
      // (a grammar may name the filter otherwise in the message: SNOMED CT reports code as concept)
      throw nu();
    }
    if (hits.length === 1) return this.rowFilter(hits[0].row, hits[0].capture, prop, op, value);
    // rows told apart by value_prefix (RxNorm CUI: and AUI:): each value is read by the row whose
    // prefix it has; `in` is the union over the values, `not-in` its complement
    const listOp = op === 'in' || op === 'not-in';
    const vals = listOp ? splitList(value) : value == null || String(value) === '' ? [] : [String(value)];
    if (!vals.length) throw nu();
    const groups = new Map();
    for (const v of vals) {
      const h = hits.find((x) => v.startsWith(x.row.prefix));
      if (!h) throw nu();
      if (!groups.has(h)) groups.set(h, []);
      groups.get(h).push(v);
    }
    if (!listOp) return this.rowFilter(hits.find((h) => groups.has(h)).row, null, prop, op, vals[0]);
    const items = [...groups].map(([h, vs]) => this.rowFilter(h.row, h.capture, prop, 'in', vs.join(',')));
    const node = items.length === 1 ? items[0] : { t: 'or', items };
    return op === 'not-in' ? { t: 'minus', a: { t: 'all' }, b: node } : node;
  }

  /** the selection of one filter row (README.md "What a row reads") */
  rowFilter(row, capture, prop, op, value) {
    const S = this.store;
    const nu = () => notUnderstood(this.grammar.filterName ? this.grammar.filterName(this, prop) : prop, op, value);
    // the values (README.md "filter": values)
    let vals;
    if (op === 'in' || op === 'not-in') {
      vals = splitList(value);
      if (!vals.length) throw nu();
    } else {
      if (value == null || String(value) === '') throw nu();
      vals = [String(value)];
    }
    if (op === 'exists' && vals[0] !== 'true' && vals[0] !== 'false') throw nu();
    // (allowed values are the values of the other operators: exists takes true or false)
    if (op !== 'exists' && Array.isArray(row.allowed) && !vals.every((v) => row.allowed.includes(v))) throw nu();
    if (op !== 'exists' && row.allowed === 'codes') {
      const m = this.ids(vals);
      if (!vals.every((v) => m.get(v.trim()) != null)) throw nu();
    }
    // (exists takes true or false: the prefix is for the values of the other operators)
    if (row.prefix != null && op !== 'exists') {
      if (!vals.every((v) => v.startsWith(row.prefix))) throw nu();
      vals = vals.map((v) => v.substring(row.prefix.length));
    }
    // the grammar's checks of a value (README.md "grammar"): it may give the values as the row reads them
    if (this.grammar.checkValues) vals = this.grammar.checkValues(this, row, op, vals, capture) || vals;
    // the union over the row's reads, for one value; `in` the union over the values, `not-in` its complement
    const one = (v) => {
      // (not-in: the complement of the `in` selection, below)
      const selOp = op === 'not-in' ? 'in' : op;
      const items = row.reads.map((x) => this.readSelection(row, x === '{1}' ? capture : x, x === '{1}', selOp, v, prop));
      return items.length === 1 ? items[0] : { t: 'or', items };
    };
    const listOp = op === 'in' || op === 'not-in';
    let node;
    if (listOp && !this._selectsLists(row)) {
      const items = vals.map(one);
      node = items.length === 1 ? items[0] : { t: 'or', items };
    } else node = one(listOp ? vals.join(',') : vals[0]);
    if (op === 'not-in') node = { t: 'minus', a: { t: 'all' }, b: node };
    // where_literal: every named literal value also holds (exact)
    if (row.where) {
      const where = Object.entries(row.where).map(([k, v]) => ({ t: 'set', kind: KIND.prop, pid: S.catalog.get(k).id, value: v }));
      node = { t: 'and', items: [node, ...where] };
    }
    // then_link P: the targets of P's links from what was read (an ordered list property: by
    // list, in the order of the lists, each in its link.seq order)
    if (row.then) {
      const of = node;
      // (README.md "What a row reads", then_link: a row that reads only `concept` (LOINC LIST = LL...)
      // lists its selection in the order of any other selection, as cs-loinc.js (ORDER BY TargetKey:
      // the stored rank); the other then_link rows (answers-for) in the order of the lists; an
      // implicit value set's `enumerate` in the list's order: this.listOrder)
      const listOrder = row.then.ordered && (this.listOrder || (op === '=' && !(row.reads.length === 1 && row.reads[0] === 'concept')));
      node = { t: 'propOf', pids: pidsOf(row.then), sources: of, ...(listOrder ? { order: 'lists', of } : {}) };
    }
    return node;
  }

  /** rows whose reads take the whole value list at once (concept in X,Y: one rule over the list) */
  _selectsLists(row) {
    return row.reads.length === 1 && row.reads[0] === 'concept';
  }

  /**
   * What one element of a row's reads selects for a value (an array for `in` / `not-in` on a
   * concept row): README.md "What a row reads"
   * @param {boolean} captured the element is `{1}`: x is the captured text, a property code
   */
  readSelection(row, x, captured, op, v, prop) {
    const S = this.store;
    const nu = () => notUnderstood(prop, op, Array.isArray(v) ? v.join(',') : v);
    if (captured) {
      const d = x != null ? S.catalog.get(x) : null;
      if (!d || !['link', 'literal', 'both', 'union', 'identifier'].includes(d.shape) || d.internal) {
        return op === 'exists' && String(v).toLowerCase() === 'false' ? { t: 'all' } : { t: 'empty' };
      }
      return this.propertyRead(row, d, op, v, prop);
    }
    switch (x) {
      case 'concept': return this.conceptFilter(op, v, prop);
      case 'inactive':
        if (op !== '=' || (v !== 'true' && v !== 'false')) throw nu();
        return v === 'true' ? { t: 'inactive' } : { t: 'active' };
      case 'display':
        return this.displayFilter(op, v, prop);
      case 'designations': {
        if (op !== 'regex') throw nu();
        // some active designation whose use has role fsn or synonym, in the request's text-search language
        const lits = this.store.hasFts ? requiredLiterals(v) : [];
        const lang = (this.term && this.term.lang) || 'en';
        const uses = [...S.uses.values()].filter((u) => u.role === 'fsn' || u.role === 'synonym').map((u) => u.code);
        return { t: 'desigRegex', re: String(v), lang, uses, ...(lits.length ? { lits } : {}), label: `display (${lang}) ~ /${v}/` };
      }
      case 'grammar': {
        const n = this.grammar.filter ? this.grammar.filter(this, prop, op, v) : null;
        if (!n) throw nu();
        return n;
      }
      default: {
        const d = S.catalog.get(x);
        return this.propertyRead(row, d, op, v, prop);
      }
    }
  }

  /** a filter row's read of a catalog property (link, union, inverse, both, literal, identifier) */
  propertyRead(row, d, op, v, prop) {
    const S = this.store;
    const nu = () => notUnderstood(prop, op, v);
    if (d.kind === 'identifier') {
      // = / in: the subjects of the identifiers with the value (of every member, for a union)
      if (op === '=' || op === 'in') {
        const vals = op === 'in' ? splitList(v) : [String(v)];
        return { t: 'ids', ids: S.subjectsOfIdentifiers(d, vals), label: `${d.code} ${op} ${vals.join(',')}` };
      }
      if (op !== 'exists' || d.shape !== 'identifier') throw nu();
      const has = { t: 'ids', ids: S.subjectsOfScheme(d), label: `${d.code} exists` };
      return v === 'true' ? has : { t: 'minus', a: { t: 'all' }, b: has };
    }
    if (!['link', 'literal', 'both', 'union'].includes(d.shape)) throw nu();
    // a closure source (LOINC ancestor): its pairs are the descendants sets
    if (S.closure != null && d.id === S.closure && (op === '=' || op === 'in')) {
      const id = this.id(v);
      return id == null ? { t: 'empty' } : { t: 'set', kind: KIND.descendants, pid: 0, value: id };
    }
    return this.propertyFilter(d, op, v, row);
  }

  /** display = / in / regex (the concept's display) */
  displayFilter(op, value, prop = 'display') {
    if (op === 'regex') {
      // literals every match contains: candidates from the trigram index before RE2 runs (evaluate.js)
      const lits = this.store.hasFts ? requiredLiterals(value) : [];
      return lits.length ? { t: 'text', field: 'display', re: value, lits } : { t: 'text', field: 'display', re: value };
    }
    if (op === '=' || op === 'in') {
      const vals = Array.isArray(value) ? value : [String(value)];
      const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return { t: 'text', field: 'display', re: '^(?:' + vals.map(esc).join('|') + ')$' };
    }
    throw notUnderstood(prop, op, value);
  }

  /**
   * concept in X,Y,...: a concept that defines a record relation (catalog relations: a reference
   * set) contributes its members, none when it has none; any other concept itself. A language
   * relation's members are items (descriptions), which no concept set holds: refused (a grammar
   * may report it as its own, nonConceptRefSet: SNOMED CT's 422 SNOMED_REFSET_NOT_CONCEPTS, as
   * cs-snomed.js; otherwise 400 invalid), not answered as an empty set or as the concept itself
   */
  conceptIn(ids, op = 'in') {
    const S = this.store;
    const items = [];
    const plain = [];
    for (const id of ids) {
      if (!(S.relations && S.relations.has(id))) plain.push(id);
      else if (S.isDescriptionRefset(id)) {
        const code = S.codesOf([id])[0] || String(id);
        throw new FilterError(`The members of reference set ${code} aren't concepts, so concept ${op} can't be evaluated for it`,
          { invalid: true, nonConceptRefSet: code, filterText: `concept ${op}` });
      }
      else items.push({ t: 'set', kind: KIND.refset, pid: 0, value: id });
    }
    if (plain.length) items.push({ t: 'ids', ids: plain });
    return items.length === 1 ? items[0] : items.length ? { t: 'or', items } : { t: 'ids', ids: [] };
  }

  conceptFilter(op, value, prop = 'concept') {
    const S = this.store;
    if (op === 'in' || op === 'not-in') {
      const vals = splitList(value);
      const m = this.ids(vals);
      const unknown = vals.filter((v) => m.get(v) == null);
      // a concept the file does not have: the grammar may make it an error (SNOMED CT)
      if (unknown.length && this.grammar.unknownConcept) this.grammar.unknownConcept(this, op, unknown[0]);
      const ordered = [...new Set(vals.map((v) => m.get(v)).filter((x) => x != null))];
      const ids = uniqSorted(ordered);
      const n = this.conceptIn(ids, op);
      if (op === 'in' && n.t === 'ids' && ordered.length > 1) n.order = ordered;
      return op === 'in' ? n : { t: 'minus', a: { t: 'all' }, b: n };
    }
    if (op === 'regex') return { t: 'text', field: 'code', re: value };
    if (op === 'exists') throw notUnderstood(prop, op, value);
    const id = this.id(value);
    if (id == null) {
      if (this.grammar.unknownConcept) return this.grammar.unknownConcept(this, op, value);
      return { t: 'empty', why: 'unknown code ' + value };
    }
    const desc = { t: 'set', kind: KIND.descendants, pid: 0, value: id };
    switch (op) {
      case '=': return { t: 'ids', ids: [id] };
      case 'is-a': return { t: 'self', id, of: desc };
      case 'descendent-of': return desc;
      case 'is-not-a': return { t: 'minus', a: { t: 'all' }, b: { t: 'self', id, of: desc } };
      case 'generalizes': return { t: 'anc', id, self: !S.compat.generalizesLeavesOutFocus };
      case 'child-of': return S.hierarchy ? { t: 'set', kind: KIND.prop, pid: S.hierarchy.id, value: id } : { t: 'empty' };
      case 'descendent-leaf': return { t: 'and', items: [desc, { t: 'leaf' }] };
      default: throw notUnderstood(prop, op, value);
    }
  }

  /**
   * A filter on a catalog entry, by its access path:
   *   inverse (reverses): the targets of the reversed properties from the values' concepts (of a
   *     hierarchy property: their parents); exists, the inverse row's has-property set where the
   *     file has one;
   *   union (members): the union of its members' sets;
   *   node-valued (link): the prop set of each value's concept;
   *   'both' (links and literals): a value that is a code is a node, otherwise a literal;
   *   literal: the prop sets of the stored values that match (labels, search prefixes).
   */
  propertyFilter(p, op, value, row = null) {
    if (p.reverses) return this.inverseFilter(p, op, value, row);
    const pids = pidsOf(p);
    const asDisplay = !!(row && row.asDisplay);
    const exact = !!(row && row.exactCase);
    switch (op) {
      case '=':
      case 'in':
      case 'not-in': {
        const vals = op === '=' ? [String(value)] : splitList(value);
        let node;
        if (p.kind === 'concept') {
          node = this.nodeSets(pids, uniqSorted(vals.flatMap((v) => this.valueIds(v, asDisplay))));
        } else if (p.shape === 'both') {
          node = this.bothValues(p, vals);
        } else if (op === '=' && ['integer', 'decimal', 'dateTime'].includes(p.type) && /^(eq|ne|gt|lt|ge|le|sa|eb|ap)./.test(String(value))) {
          // R5 CodeSystem 4.8.15.1: FHIR search prefixes on integer, decimal and dateTime properties
          node = litSets(p.id, this.propValues(p.id).filter((r) => searchPrefixMatch(p.type, String(value), r.value)).map((r) => r.value));
        } else {
          node = litSets(p.id, this.literalKeys(p, vals, exact, asDisplay));
        }
        return op === 'not-in' ? { t: 'minus', a: { t: 'all' }, b: node } : node;
      }
      case 'exists': {
        const v = String(value).toLowerCase();
        if (v !== 'true' && v !== 'false') throw notUnderstood(p.code, op, value);
        const items = pids.map((pid) => ({ t: 'set', kind: KIND.hasProp, pid, value: 0 }));
        const n = items.length === 1 ? items[0] : items.length ? { t: 'or', items } : { t: 'empty' };
        return v === 'false' ? { t: 'minus', a: { t: 'all' }, b: n } : n;
      }
      case 'regex':
        if (p.kind === 'concept') {
          // regex over the target's display: match the target keys, then their sources
          return { t: 'propIn', pids, values: { t: 'text', field: 'display', re: value } };
        }
        {
          // the stored values; the labels instead where the property has value_label rows
          const labels = this.store.valueLabels(p);
          if (labels) {
            const re = regexUtilities.compile('^(?:' + value + ')$');
            const keys = new Set(Object.keys(labels).filter((k) => re.test(String(labels[k]))));
            return litSets(p.id, this.propValues(p.id).map((r) => r.value).filter((x) => keys.has(String(x))));
          }
        }
        return { t: 'litMatch', pid: p.id, re: value };
      default:
        throw notUnderstood(p.code, op, value);
    }
  }

  /** the concepts with a node value in ids of one of the properties pids (prop sets) */
  nodeSets(pids, ids, vk = 0) {
    if (!pids.length || !ids.length) return { t: 'empty' };
    if (ids.length === 1) {
      const items = pids.map((pid) => ({ t: 'set', kind: KIND.prop, pid, value: ids[0], ...(vk ? { vk } : {}) }));
      return items.length === 1 ? items[0] : { t: 'or', items };
    }
    return { t: 'propIn', pids, values: { t: 'ids', ids }, ...(vk ? { vk } : {}) };
  }

  /**
   * Values of a property with links and literals (shape 'both'): a value that is a
   * code of this file is a node (the link sets); otherwise, and for a #n or quoted value, a
   * literal (the stored values it matches, numbers as numbers)
   */
  bothValues(p, vals) {
    const items = [];
    const lits = [];
    for (const v of vals) {
      const lit = /^#|^"/.test(v);
      const id = lit ? null : this.id(v);
      if (id != null) items.push({ t: 'set', kind: KIND.prop, pid: p.id, value: id, vk: 1 });
      else lits.push(lit ? v.replace(/^#/, '').replace(/^"(.*)"$/, '$1') : v);
    }
    if (lits.length) {
      // the keys a value names: its text, or (a number) its number - looked up, not a scan of every
      // key for each value (rowFilter compiles an `in` list a value at a time)
      const keys = this.propValues(p.id, 2);
      const mk = p.id + ':both';
      let ix = this.keyIndexes.get(mk);
      if (!ix) {
        ix = { byText: new Map(), byNumber: new Map() };
        keys.forEach((r, i) => {
          const t = String(r.value);
          if (!ix.byText.has(t)) ix.byText.set(t, []);
          ix.byText.get(t).push(i);
          if (typeof r.value === 'number') {
            if (!ix.byNumber.has(r.value)) ix.byNumber.set(r.value, []);
            ix.byNumber.get(r.value).push(i);
          }
        });
        this.keyIndexes.set(mk, ix);
      }
      const { byText, byNumber } = ix;
      for (const v of lits) {
        const n = Number(v);
        const at = new Set([...(byText.get(v) || []), ...(Number.isNaN(n) ? [] : byNumber.get(n) || [])]);
        for (const i of [...at].sort((x, y) => x - y)) items.push({ t: 'set', kind: KIND.prop, pid: p.id, value: keys[i].value, vk: 2 });
      }
    }
    return items.length === 0 ? { t: 'empty' } : items.length === 1 ? items[0] : { t: 'or', items };
  }

  /** P' op X where P' reverses P: the targets of P from X's concepts (of a hierarchy: X's parents) */
  inverseFilter(p, op, value, row = null) {
    const rev = p.reverses;
    const hier = rev.filter((q) => q.isHierarchy);
    const other = rev.filter((q) => !q.isHierarchy).map((q) => q.id);
    const of = (sources) => {
      const items = hier.map(() => ({ t: 'hier', dir: 'parents', self: false, of: sources }));
      if (other.length) items.push({ t: 'propOf', pids: other, sources });
      return items.length === 1 ? items[0] : items.length ? { t: 'or', items } : { t: 'empty' };
    };
    switch (op) {
      case '=':
      case 'in':
      case 'not-in': {
        const vals = op === '=' ? [String(value)] : splitList(value);
        const node = of({ t: 'ids', ids: uniqSorted(vals.flatMap((v) => this.valueIds(v, !!(row && row.asDisplay)))) });
        return op === 'not-in' ? { t: 'minus', a: { t: 'all' }, b: node } : node;
      }
      case 'exists': {
        const v = String(value).toLowerCase();
        if (v !== 'true' && v !== 'false') throw notUnderstood(p.code, op, value);
        // the inverse row's has-property set (the reversed properties' targets), where the file has one
        const n = p.id != null ? { t: 'set', kind: KIND.hasProp, pid: p.id, value: 0 } : of({ t: 'all' });
        return v === 'false' ? { t: 'minus', a: { t: 'all' }, b: n } : n;
      }
      case 'regex': return of({ t: 'text', field: 'display', re: value });
      default: throw notUnderstood(p.code, op, value);
    }
  }

  /**
   * literal filter values -> the stored keys they match: ignoring case (Unicode simple folding),
   * or exactly (filter.value_case exact); with value_as_display, a value may be a value label
   * (ignoring case)
   */
  literalKeys(p, vals, exact = false, asDisplay = false) {
    const fold = (x) => String(x).toLowerCase();
    const index = this.keyIndex(p, exact);
    const labels = asDisplay ? this.labelIndex(p) : null;
    const out = new Set();
    for (const v of vals) {
      const want = [v];
      if (labels) for (const k of labels.get(fold(v)) || []) want.push(k);
      // (a value's keys in stored order, as the scan of every key found them)
      const hits = new Set();
      for (const w of want) for (const x of index.get(exact ? String(w) : fold(w)) || []) hits.add(x);
      if (hits.size > 1) for (const x of index.order.filter((y) => hits.has(y))) out.add(x);
      else for (const x of hits) out.add(x);
    }
    return [...out];
  }

  /** the stored values of a property (store.propValues), read once in this request */
  propValues(pid, vk = 0) {
    const k = pid + ':' + vk;
    let r = this.valuesMemo.get(k);
    if (!r) {
      r = this.store.propValues(pid, this.stats, vk);
      this.valuesMemo.set(k, r);
    }
    return r;
  }

  /** a property's stored values by their text (exact) or their lower-case text: literalKeys */
  keyIndex(p, exact) {
    const k = p.id + ':' + (exact ? 'x' : 'f');
    let m = this.keyIndexes.get(k);
    if (!m) {
      m = new Map();
      m.order = [];
      for (const r of this.propValues(p.id)) {
        const t = exact ? String(r.value) : String(r.value).toLowerCase();
        let a = m.get(t);
        if (!a) m.set(t, a = []);
        a.push(r.value);
        m.order.push(r.value);
      }
      this.keyIndexes.set(k, m);
    }
    return m;
  }

  /** a property's value labels by their lower-case text: the keys they label */
  labelIndex(p) {
    const k = p.id + ':labels';
    let m = this.keyIndexes.get(k);
    if (m === undefined) {
      const labels = this.store.valueLabels(p);
      m = labels ? new Map() : null;
      if (labels) {
        for (const [key, d] of Object.entries(labels)) {
          const t = String(d).toLowerCase();
          let a = m.get(t);
          if (!a) m.set(t, a = []);
          a.push(key);
        }
      }
      this.keyIndexes.set(k, m);
    }
    return m;
  }

  // ---- ECL -----------------------------------------------------------------------------------

  ecl(text) {
    let ast, tokens;
    try {
      tokens = new ECLLexer(text).tokenize();
      ast = new ECLParser(tokens).parse();
    } catch (e) {
      throw new FilterError(e.message, { eclSyntax: true });
    }
    const budget = this.eclBudget;
    if (budget) budget.begin(text);
    const outerSrc = this._eclSrc;
    const outerDepth = this._eclDepth;
    this._eclSrc = { text: String(text), tokens };
    this._eclDepth = 0;
    try {
      const pre = new Set();
      collectIds(ast, pre);
      if (pre.size) this.ids([...pre]);
      const node = this.eclNode(ast);
      // what an ECL expression compiled to: its evaluation counts as ECL time too (Evaluator.matG);
      // not enumerable, so not in the node's key
      if (node && typeof node === 'object' && !Object.isFrozen(node) && !node.eclText) {
        Object.defineProperty(node, 'eclText', { value: String(text), enumerable: false });
      }
      return node;
    } catch (e) {
      // a feature the engine does not evaluate: the grammar may hand the expression on (SNOMED CT:
      // main's ECL over this file); otherwise the error stands. (Not when it is main's ECL that
      // refused a part of it, mainEclFailed: it would refuse the whole)
      if (e.unsupported && !e.mainEclFailed && this.grammar.eclFallback) return this.grammar.eclFallback(this, text, e);
      throw e;
    } finally {
      this._eclSrc = outerSrc;
      this._eclDepth = outerDepth;
      if (budget) budget.end();
    }
  }

  /**
   * An expression constraint as a node. One the engine does not evaluate (Unsupported) inside a
   * larger expression is handed on by itself, where the grammar hands ECL on (eclFallback: main's
   * ECL), and the rest stays with the engine: the smallest expression that holds the feature, as
   * the text it was read from (eclSourceOf). The whole expression went, for one feature anywhere in
   * it: `(<< 404684003 {{ term = "heart" }}) AND (< 404684003 : { [1..1] 363698007 = << 39057004 })`
   * took 4.3 s in main's ECL, which reads each concept's descriptions, where the engine's
   * description filter takes milliseconds. The expression as a whole (the outermost node) is left
   * to ecl(), which hands on the text as it was given
   */
  eclNode(n) {
    this.eclCheck('compiling ECL');
    const depth = this._eclDepth || 0;
    this._eclDepth = depth + 1;
    try {
      return this._eclNode(n);
    } catch (e) {
      const sub = depth > 0 && e && e.unsupported && !e.mainEclFailed && this.grammar.eclFallback ? this.eclSourceOf(n) : null;
      if (sub == null) throw e;
      try {
        return this.grammar.eclFallback(this, sub, e);
      } catch (x) {
        // main's ECL refused it too: that is the answer for every expression it is part of
        if (x && x.unsupported) x.mainEclFailed = true;
        throw x;
      }
    } finally {
      this._eclDepth = depth;
    }
  }

  /** the text an expression node was read from (the parser's span of tokens: ecl.js), or null */
  eclSourceOf(n) {
    const src = this._eclSrc;
    const span = n && n.span;
    if (!src || !Array.isArray(span) || !(span[1] > span[0])) return null;
    const last = src.tokens[Math.min(span[1], src.tokens.length) - 1];
    if (!last || typeof last.end !== 'number') return null;
    const start = span[0] > 0 ? src.tokens[span[0] - 1].end : 0;
    const text = src.text.slice(start, last.end).trim();
    return text || null;
  }

  /** the text of a refined expression's refinement (what follows its colon), or null */
  eclRefinementSource(n) {
    const src = this._eclSrc;
    const span = n && n.span;
    const base = n && n.base && n.base.span;
    if (!src || !Array.isArray(span) || !Array.isArray(base)) return null;
    const colon = src.tokens[base[1]];
    const last = src.tokens[Math.min(span[1], src.tokens.length) - 1];
    if (!colon || colon.type !== 'COLON' || !last || !(span[1] - 1 > base[1])) return null;
    const text = src.text.slice(colon.end, last.end).trim();
    return text || null;
  }

  _eclNode(n) {
    switch (n.type) {
      case 'SubExpressionConstraint': return this.eclSub(n);
      case 'CompoundExpressionConstraint': {
        if (n.operator === 'Conjunction') {
          // X AND ^ R {{ M ... }}, X a few concepts: R's rows about X alone are read
          const restricted = this.eclConjunctionWithMemberFilter(n);
          if (restricted) return restricted;
        }
        const l = this.eclNode(n.left);
        const r = this.eclNode(n.right);
        // eclOrder: the order cs-snomed.js lists the result in (engine.js _eclOrdered)
        if (n.operator === 'Conjunction') return { t: 'and', items: [l, r], eclOrder: 'conj' };
        if (n.operator === 'Disjunction') return { t: 'or', items: [l, r], eclOrder: 'disj' };
        return { t: 'minus', a: l, b: r, eclOrder: 'minus' };
      }
      case 'RefinedExpressionConstraint': {
        const base = this.eclNode(n.base);
        let refinement;
        try {
          refinement = this.eclRefinement(n.refinement);
        } catch (e) {
          // a refinement the engine does not evaluate, of a base that is more than a concept with
          // an operator (a filter, an expression in brackets, ^): X : R is X AND (* : R), so only
          // `* : R` is handed on, and the base stays with the engine.
          // `<< 404684003 {{ term = "..." }} : { [1..1] ... }` went whole: 3.7 s, nearly all of it
          // main's ECL reading the descriptions of every finding. (A plain base goes with its
          // refinement, as before: main's ECL tests the base's concepts only)
          const text = e && e.unsupported && !e.mainEclFailed && this.grammar.eclFallback && !plainFocus(n.base) ? this.eclRefinementSource(n) : null;
          if (text == null) throw e;
          try {
            refinement = this.grammar.eclFallback(this, '* : ' + text, e);
          } catch (x) {
            if (x && x.unsupported) x.mainEclFailed = true;
            throw x;
          }
        }
        return { t: 'and', items: [base, refinement], eclOrder: 'base' };
      }
      case 'DottedExpressionConstraint': {
        let cur = this.eclNode(n.base);
        for (const a of n.attributes) cur = { t: 'propOf', pids: this.eclAttrIds(a), sources: cur };
        return cur;
      }
      case 'ConceptReference': case 'Wildcard': case 'MemberOf':
        return this.eclSub({ type: 'SubExpressionConstraint', operator: null, focus: n });
      default:
        throw new Unsupported('ecl-feature', n.type);
    }
  }

  /**
   * X AND ^ R {{ M ... }} (or the other way round), where X compiles to a list of concepts no longer
   * than MEMBER_FILTER_SUBJECTS: the member filter is evaluated on R's rows about those concepts
   * only (read by subject), not on all of R's rows: the same answer, for a few rows read rather
   * than all of a map with 100,000s of rows (an expression ORing 50 of these, one per code mapped
   * to, held tx.fhir.org for 175 s, 2026-12). Null when the expression isn't like that
   */
  eclConjunctionWithMemberFilter(n) {
    const memberFilterOf = (x) => {
      // (brackets with nothing else in them are what they hold, as in eclSub)
      let f = x;
      while (f && f.type === 'SubExpressionConstraint' && !f.operator && !(f.filters && f.filters.length)) f = f.focus;
      return f && f.type === 'MemberOf' && !f.fields && f.memberFilters && f.memberFilters.length
        && f.refSet.type === 'ConceptReference' ? f : null;
    };
    const rf = memberFilterOf(n.right);
    const lf = memberFilterOf(n.left);
    if (!rf === !lf) return null;
    const mf = rf || lf;
    const other = this.eclNode(rf ? n.left : n.right);
    if (other.t !== 'ids' || other.ids.length > MEMBER_FILTER_SUBJECTS) {
      const filtered = this.eclMemberFilter(this.eclConcept(mf.refSet.conceptId), mf.refSet.conceptId, mf.memberFilters);
      return rf ? { t: 'and', items: [other, filtered], eclOrder: 'conj' } : { t: 'and', items: [filtered, other], eclOrder: 'conj' };
    }
    const subjects = [...new Set(other.ids)].sort((a, b) => a - b);
    const filtered = this.eclMemberFilter(this.eclConcept(mf.refSet.conceptId), mf.refSet.conceptId, mf.memberFilters, { subjects });
    return rf ? { t: 'and', items: [other, filtered], eclOrder: 'conj' } : { t: 'and', items: [filtered, other], eclOrder: 'conj' };
  }

  eclConcept(code) {
    const id = this.id(code);
    if (id == null) throw new FilterError(`The SNOMED CT Concept ${code} is not known`, { eclUnknown: true });
    return id;
  }

  eclSub(n) {
    if (n.filters && n.filters.length) {
      // {{ C }} concept filters and {{ D }} description filters narrow; {{ + HISTORY }} adds
      let node = this.eclSub({ ...n, filters: undefined });
      const narrow = [];
      for (const fc of n.filters) if (fc.kind === 'C') narrow.push(...fc.filters.map((f) => this.eclConceptFilter(f)));
      for (const fc of n.filters) if (fc.kind === 'D') narrow.push(this.eclDescriptionFilter(fc.filters));
      if (narrow.length) node = { t: 'and', items: [node, ...narrow], eclOrder: 'base' };
      for (const fc of n.filters) if (fc.kind === '+') node = this.eclHistory(node, fc);
      for (const fc of n.filters) if (!['C', 'D', '+'].includes(fc.kind)) throw new Unsupported('ecl-feature', 'filter ' + fc.kind);
      return node;
    }
    // brackets with nothing else in them, (X), are X: `<< (*)` is `<< *` (every concept, not a
    // hierarchy probe of each), and `< (404684003)` reads the concept's descendants directly
    let f = n.focus;
    while (f.type === 'SubExpressionConstraint' && !f.operator && !(f.filters && f.filters.length)) f = f.focus;
    let base;
    let id = null;
    if (f.type === 'ConceptReference') {
      id = this.eclConcept(f.conceptId);
      base = { t: 'ids', ids: [id] };
    } else if (f.type === 'Wildcard') {
      base = { t: 'all' };
    } else if (f.type === 'MemberOf') {
      if (f.fields) throw new Unsupported('ecl-feature', 'member fields');
      // the reference set: one in brackets with nothing else, ^ (R), is R named (as main's ECL has it)
      let rs = f.refSet;
      while (rs.type === 'SubExpressionConstraint' && !rs.operator && !(rs.filters && rs.filters.length)) rs = rs.focus;
      if (f.memberFilters && f.memberFilters.length) {
        if (rs.type !== 'ConceptReference') throw new Unsupported('ecl-feature', 'member filter on a refset expression');
        if (this.store.isDescriptionRefset(this.eclConcept(rs.conceptId))) throw descriptionMembers(rs.conceptId, '^');
        return this.eclMemberFilter(this.eclConcept(rs.conceptId), rs.conceptId, f.memberFilters);
      }
      if (rs.type === 'ConceptReference') {
        const rid = this.eclConcept(rs.conceptId);
        // a reference set of descriptions (a language reference set, or any other whose rows are
        // about descriptions): it has no concept members (as main reports it)
        if (this.store.isDescriptionRefset(rid)) throw descriptionMembers(rs.conceptId, '^');
        base = { t: 'set', kind: KIND.refset, pid: 0, value: rid };
      } else if (rs.type === 'Wildcard') {
        // ^ *: the members of every reference set of concepts (it went to main's ECL, which made a
        // record of every member of every reference set: 0.7 s in one piece, 1.6 GB on the US edition)
        base = { t: 'refsetOf', of: { t: 'all' } };
      } else {
        base = { t: 'refsetOf', of: this.eclNode(rs) };
      }
    } else if (f.type === 'AltIdentifier') {
      throw new Unsupported('ecl-feature', 'alternate identifier');
    } else {
      base = this.eclNode(f);
    }
    const op = n.operator;
    if (!op) return base;
    if (f.type === 'Wildcard') {
      // over every concept (tx-ecosystem sct/ecl/*-of-any): "has a parent" is having an active is-a
      // link (stored as hasProp); "has a child" is an active concept that is not a leaf
      const hier = this.store.hierarchy;
      const hasParent = hier ? { t: 'set', kind: KIND.hasProp, pid: hier.id, value: 0 } : { t: 'empty' };
      const hasChild = { t: 'minus', a: { t: 'active' }, b: { t: 'leaf' } };
      switch (op) {
        case 'DESCENDANT_OR_SELF_OF': case 'CHILD_OR_SELF_OF': case 'ANCESTOR_OR_SELF_OF': case 'PARENT_OR_SELF_OF': return { t: 'all' };
        case 'DESCENDANT_OF': case 'CHILD_OF': return hasParent;
        case 'ANCESTOR_OF': case 'PARENT_OF': return hasChild;
        case 'TOP_OF_SET': return { t: 'minus', a: { t: 'all' }, b: hasParent };
        case 'BOTTOM_OF_SET': return { t: 'minus', a: { t: 'all' }, b: hasChild };
        default: throw new Unsupported('ecl-feature', op + ' *');
      }
    }
    if (id != null) {
      const desc = { t: 'set', kind: KIND.descendants, pid: 0, value: id };
      const hid = this.store.hierarchy ? this.store.hierarchy.id : null;
      switch (op) {
        case 'DESCENDANT_OF': return desc;
        case 'DESCENDANT_OR_SELF_OF': return { t: 'self', id, of: desc };
        case 'CHILD_OF': return hid == null ? { t: 'empty' } : { t: 'set', kind: KIND.prop, pid: hid, value: id };
        case 'CHILD_OR_SELF_OF': return hid == null ? { t: 'ids', ids: [id] } : { t: 'self', id, of: { t: 'set', kind: KIND.prop, pid: hid, value: id } };
        case 'ANCESTOR_OF': return { t: 'anc', id, self: false };
        case 'ANCESTOR_OR_SELF_OF': return { t: 'anc', id, self: true };
        case 'PARENT_OF': return { t: 'parents', id, self: false };
        case 'PARENT_OR_SELF_OF': return { t: 'parents', id, self: true };
        default: break;
      }
    }
    const map = {
      DESCENDANT_OF: ['desc', false], DESCENDANT_OR_SELF_OF: ['desc', true],
      CHILD_OF: ['children', false], CHILD_OR_SELF_OF: ['children', true],
      ANCESTOR_OF: ['anc', false], ANCESTOR_OR_SELF_OF: ['anc', true],
      PARENT_OF: ['parents', false], PARENT_OR_SELF_OF: ['parents', true],
      TOP_OF_SET: ['top', false], BOTTOM_OF_SET: ['bottom', false]
    };
    const m = map[op];
    if (!m) throw new Unsupported('ecl-feature', op);
    return { t: 'hier', dir: m[0], self: m[1], of: base };
  }

  /** {{ C field op value }} as a set */
  eclConceptFilter(f) {
    const S = this.store;
    const field = f.field.toLowerCase();
    const neg = f.operator === '!=';
    const not = (n) => (neg ? { t: 'minus', a: { t: 'all' }, b: n } : n);
    if (field === 'active') return (f.value === true) !== neg ? { t: 'active' } : { t: 'inactive' };
    // a concept filter field is the catalog row of that name (moduleId, definitionStatusId,
    // effectiveTime: not refinable)
    const row = [...S.props.values()].find((d) => d.code.toLowerCase() === field && !d.refinable);
    if (field === 'moduleid' || field === 'definitionstatusid') {
      if (!row) return { t: 'empty' };
      return not({ t: 'propIn', pids: [row.id], values: this.eclNode(f.value) });
    }
    if (field === 'definitionstatus') {
      const p = S.props.get('definitionStatusId');
      if (!p) return { t: 'empty' };
      const ids = (f.values || []).map((v) => this.id(v === 'primitive' ? '900000000000074008' : '900000000000073002')).filter((x) => x != null);
      return not({ t: 'propIn', pids: [p.id], values: { t: 'ids', ids } });
    }
    if (field === 'effectivetime') {
      const p = row;
      const vals = (f.values || []).map(String);
      const cmp = { '=': (x) => vals.includes(x), '!=': (x) => !vals.includes(x), '<': (x) => x < vals[0], '<=': (x) => x <= vals[0], '>': (x) => x > vals[0], '>=': (x) => x >= vals[0] }[f.operator];
      if (!p || !cmp) throw new Unsupported('ecl-feature', 'effectiveTime ' + f.operator);
      return litSets(p.id, this.propValues(p.id).filter((r) => cmp(String(r.value).replace(/-/g, ''))).map((r) => r.value));
    }
    throw new Unsupported('ecl-feature', 'concept filter ' + f.field);
  }

  /** {{ D ... }}: one description of the concept must satisfy every filter of the block */
  eclDescriptionFilter(filters) {
    const S = this.store;
    const prepared = filters.map((f) => {
      const field = f.field.toLowerCase();
      const out = { field, neg: f.operator === '!=' };
      if (f.valueType === 'term') out.matchers = f.values.map((v) => termMatcher(v));
      else if (field === 'language') out.values = f.values.map((v) => String(v).toLowerCase());
      else if (field === 'type') out.uses = f.values.map((t) => ({ syn: '900000000000013009', fsn: '900000000000003001', def: '900000000000550004' })[t]);
      else if (field === 'typeid') Object.assign(out, this.eclIdsNode(f.value, 'uses'));
      else if (field === 'dialect' || field === 'dialectid') {
        out.dialects = f.dialects.map((d) => ({
          // an expression's reference sets are evaluated with the filter (evaluate.js _descFilter)
          ...(d.alias ? { refsets: [this.id(DIALECT_ALIASES[d.alias] || '')].filter((x) => x != null) } : this.eclIdsNode(d.expression, 'refsets')),
          acceptability: d.acceptability ? d.acceptability.map((a) => this.id(a === 'preferred' ? '900000000000548007' : a === 'acceptable' ? '900000000000549004' : a)) : null
        }));
      } else if (field === 'active') out.value = f.value;
      else if (field === 'id') out.ids = f.values.map(String); // a description's own id (item external_id)
      else if (field === 'moduleid' || field === 'effectivetime') {
        throw new FilterError(`Unsupported ECL description filter ${f.field}: the edition files hold no description ${field === 'moduleid' ? 'modules' : 'effective times'}`);
      } else throw new Unsupported('ecl-feature', 'description filter ' + f.field);
      return out;
    });
    // words for a full-text pre-selection (match terms with words of >= 3 characters)
    const words = [];
    for (const f of prepared) {
      if (f.field === 'term' && !f.neg && f.matchers.length === 1 && f.matchers[0].words) words.push(...f.matchers[0].words.filter((w) => w.length >= 3));
    }
    // and, for any term filter (wild: too, and a list of terms), the pre-selection as a query: a
    // concept with a designation passing the block passes it (the first term filter that has one)
    // (a query a term: evaluate.js runs them with a pause between)
    let fts = null;
    for (const f of prepared) {
      if (!fts) fts = termFtsQueries(f);
    }
    void S;
    // descriptions named by id: their concepts are the candidates (item external_id)
    const byId = prepared.find((f) => f.field === 'id' && !f.neg);
    return { t: 'descFilter', filters: prepared, words, fts, ...(byId ? { ids: byId.ids } : {}), label: 'description filter' };
  }

  /**
   * An expression whose concepts a filter uses (a dialect's reference sets, a description type, a
   * history profile's associations), as { [name + 'Node']: the node it compiles to }, for the
   * evaluator to evaluate (it pauses: compiling doesn't), or {} for none
   */
  eclIdsNode(expr, name) {
    if (!expr) return {};
    return { [name + 'Node']: this.eclNode(expr) };
  }

  /** {{ + HISTORY-x }}: add the inactive concepts associated with members of the result */
  eclHistory(node, hs) {
    const PROFILES = { MIN: ['900000000000527005'], MOD: ['900000000000527005', '900000000000528000', '900000000000526001', '1186924009'] };
    // the association reference sets: listed, or a node the evaluator evaluates (evaluate.js history)
    if (hs.profile === 'EXPLICIT') {
      return hs.refsets ? { t: 'history', of: node, refsetsNode: this.eclNode(hs.refsets), eclOrder: 'history' }
        : { t: 'history', of: node, refsets: [], eclOrder: 'history' };
    }
    if (hs.profile === 'MAX' || !hs.profile) {
      const root = this.id('900000000000522004');
      return root == null ? { t: 'history', of: node, refsets: [], eclOrder: 'history' }
        : { t: 'history', of: node, refsetsNode: { t: 'set', kind: KIND.descendants, pid: 0, value: root }, eclOrder: 'history' };
    }
    const refsets = (PROFILES[hs.profile] || []).map((c) => this.id(c)).filter((x) => x != null);
    return { t: 'history', of: node, refsets, eclOrder: 'history' };
  }

  eclRefinement(r) {
    switch (r.type) {
      case 'Attribute': return this.eclAttribute(r);
      case 'AttributeSet': {
        const items = r.attributes.map((a) => this.eclRefinement(a));
        return items.length === 1 ? items[0] : { t: r.operator === 'OR' ? 'or' : 'and', items };
      }
      case 'AttributeGroup': return this.eclGroup(r);
      default: throw new Unsupported('ecl-feature', r.type);
    }
  }

  eclGroup(g) {
    const card = g.cardinality;
    const attrs = g.attributes;
    const simple = attrs.every((a) => a.type === 'Attribute' && !a.reverse && !a.cardinality && a.comparison && a.comparison.type === 'ExpressionComparison' && a.comparison.operator === 'EQUALS');
    if (!simple) throw new Unsupported('ecl-feature', 'group content');
    const parts = attrs.map((a) => ({ pids: this.eclAttrIds(a.name), values: this.eclNode(a.comparison.value) }));
    const node = parts.length === 1 ? { t: 'propIn', pids: parts[0].pids, values: parts[0].values } : { t: 'group', attrs: parts };
    if (!card || (card.min === 1 && card.max === '*')) return node;
    if (card.min === 0 && card.max === 0) return { t: 'minus', a: { t: 'all' }, b: node };
    // [m..n] { ... }: count the role groups that satisfy every attribute
    const g2 = { t: 'group', attrs: parts, min: card.min, max: card.max === '*' ? Infinity : card.max };
    return card.min === 0 ? { t: 'or', items: [g2, { t: 'minus', a: { t: 'all' }, b: node }] } : g2;
  }

  eclAttribute(a) {
    const c = a.comparison;
    const card = a.cardinality;
    const pids = this.eclAttrIds(a.name);
    let node;
    if (c.type === 'ExpressionComparison') {
      const value = this.eclNode(c.value);
      if (c.operator === 'EQUALS') {
        if (!a.reverse && value.t === 'all') {
          // attr = * : any value; the hasProp sets
          const items = pids.map((pid) => ({ t: 'set', kind: KIND.hasProp, pid, value: 0 }));
          node = items.length === 1 ? items[0] : { t: 'or', items };
          node.values = value;
        } else {
          node = a.reverse ? { t: 'propOf', pids, sources: value } : { t: 'propIn', pids, values: value };
          // a concept value of an attribute with links and literals: its link sets (value kind 1)
          if (!a.reverse && pids.some((pid) => (this.store.propsById.get(pid) || {}).shape === 'both')) node.vk = 1;
        }
      } else if (c.operator === 'NOT_EQUALS' && !a.reverse) {
        // has a value outside the set
        node = { t: 'propIn', pids, values: { t: 'minus', a: { t: 'all' }, b: value } };
      } else {
        throw new Unsupported('ecl-feature', 'attribute ' + c.operator);
      }
    } else if (c.type === 'NumericComparison' || c.type === 'StringComparison' || c.type === 'BooleanComparison') {
      node = this.eclConcrete(pids, c);
    } else {
      throw new Unsupported('ecl-feature', c.type);
    }
    if (!card || (card.min === 1 && card.max === '*')) return node;
    if (card.min === 0 && card.max === 0) return { t: 'minus', a: { t: 'all' }, b: node };
    if (card.min === 0 && card.max === '*') return { t: 'all' };
    if (c.type !== 'ExpressionComparison' || a.reverse) throw new Unsupported('ecl-feature', 'attribute cardinality on this comparison');
    // [m..n]: count the matching (group, value) occurrences on each candidate
    return { t: 'attrCard', pids, values: node.values, min: card.min, max: card.max === '*' ? Infinity : card.max, base: node };
  }

  eclConcrete(pids, c) {
    // concrete values: keys of the attribute's literal prop sets that satisfy the comparison
    const S = this.store;
    const items = [];
    for (const pid of pids) {
      const def = S.propsById.get(pid);
      if (!def) continue;
      const opName = c.operator;
      let test;
      // a value only compares with a value of its own type: a number with a number (#4000), a
      // string with a string ("4000" matches no numeric value)
      const isNum = (x) => typeof x === 'number' || (typeof x === 'string' && /^-?\d+(\.\d+)?$/.test(x) && def.type !== 'string');
      if (c.type === 'NumericComparison') {
        const v = Number(c.value);
        const cmp = { EQUALS: (x) => x === v, NOT_EQUALS: (x) => x !== v, GT: (x) => x > v, GTE: (x) => x >= v, LT: (x) => x < v, LTE: (x) => x <= v }[opName];
        test = cmp && ((x) => isNum(x) && cmp(Number(x)));
      } else if (c.type === 'BooleanComparison') {
        test = opName === 'EQUALS' ? (x) => String(x) === String(c.value ? 1 : 0) || String(x) === String(c.value) : (x) => !(String(x) === String(c.value ? 1 : 0) || String(x) === String(c.value));
      } else {
        // string values: exact, or match:/wild: as description terms are matched
        const tests = (c.values || []).map((v) => {
          if (typeof v === 'object' && v.kind) return termMatcher({ kind: v.kind === 'wild' ? 'wild' : 'match', value: v.value });
          const s = typeof v === 'object' ? v.value : v;
          return (x) => x === s;
        });
        const any = (x) => !isNum(x) && tests.some((t) => t(String(x)));
        test = opName === 'EQUALS' ? any : (x) => !isNum(x) && !tests.some((t) => t(String(x)));
      }
      if (!test) throw new Unsupported('ecl-feature', 'concrete ' + opName);
      const keys = this.propValues(pid).filter((r) => test(r.value)).map((r) => r.value);
      items.push(litSets(pid, keys));
    }
    if (!items.length) return { t: 'empty' };
    return items.length === 1 ? items[0] : { t: 'or', items };
  }

  /**
   * ^ X {{ M ... }}: the members whose row passes every member filter (refset_member rows: active
   * only, with effectiveTime and moduleId when the file has them, and the refset's own fields)
   */
  /**
   * ^ R {{ M ... }}: a member node (evaluate.js _member), which the evaluator reads R's rows for, a
   * piece at a time: compiling reads none (a map with 100,000s of rows, read for each term of an
   * expression while compiling, held tx.fhir.org for 175 s, 2026-12). Here the filters are checked
   * (the fields R has, their types, the operators) and prepared: an expression's value compiled to a
   * node; `column = "string"` filters SQL can choose rows by (stringEquals); `target = <expression>`
   * on the target column, whose concepts (when few) SQL can choose rows by. opts.subjects (sorted
   * concept ids: eclConjunctionWithMemberFilter): only their rows are read.
   */
  eclMemberFilter(rid, code, filters, opts = {}) {
    const S = this.store;
    const def = S.refsetDef(rid);
    const names = def ? def.names.map((n) => String(n).toLowerCase()) : [];
    const types = def ? def.types : [];
    const target = (S.refsetTargetField(rid) || '').toLowerCase();
    const OPS = new Set(['=', '!=', '<', '<=', '>', '>=']);
    const prepared = filters.map((fl) => {
      if (!OPS.has(fl.operator)) throw new Unsupported('ecl-feature', 'member filter operator ' + fl.operator);
      const field = String(fl.field).toLowerCase();
      const out = { field, op: fl.operator, valueType: fl.valueType };
      if (fl.value !== undefined && fl.valueType !== 'expression') out.value = fl.value;
      if (fl.values !== undefined) out.values = fl.values;
      if (fl.valueType === 'expression') out.node = this.eclNode(fl.value);
      if (field === 'active' || field === 'effectivetime' || field === 'moduleid') return out;
      const i = names.indexOf(field);
      if (i < 0) throw new FilterError(`Reference set ${code} has no field named ${fl.field}`);
      out.i = i;
      const t = types[i];
      if (fl.valueType === 'expression' && t !== 'c') throw new FilterError(`Reference set field ${fl.field} is not a concept field`);
      if (fl.valueType === 'numeric' && t !== 'i') throw new FilterError(`Reference set field ${fl.field} is not a numeric field`);
      // a concept column other than the target (its node ids in the fields): SQL can choose rows
      // by the expression's concepts, when they are few (evaluate.js _member, fieldNodes)
      if (fl.valueType === 'expression' && (fl.operator === '=' || fl.operator === '!=') && typeof S.refsetFieldIndex === 'function') {
        const col = S.refsetFieldIndex(rid, fl.field);
        if (col && col.type === 'c') out.fieldIndex = col.index;
      }
      // a node column compared as text (a string or boolean filter): its codes are looked up
      if (fl.valueType !== 'expression' && fl.valueType !== 'numeric') out.needCode = true;
      return out;
    });
    const node = { t: 'member', rid, filters: prepared, label: `^ ${code} {{ M ... }}` };
    // `target = <expression>` on the column held in record.target_id: SQL chooses the rows with
    // those targets, when they are few (evaluate.js)
    const onTarget = target ? prepared.findIndex((f) => f.field === target && f.op === '=' && f.valueType === 'expression') : -1;
    if (onTarget >= 0) node.targetFilter = onTarget;
    // `target != <expression>`: SQL leaves out the rows with those targets, when they are few
    const offTarget = target ? prepared.findIndex((f) => f.field === target && f.op === '!=' && f.valueType === 'expression') : -1;
    if (offTarget >= 0) node.targetNotFilter = offTarget;
    const fieldNumbers = numericFields(S, rid, filters);
    if (fieldNumbers.length) node.fieldNumbers = fieldNumbers;
    const fieldEquals = stringEquals(S, rid, filters);
    if (fieldEquals.length) node.fieldEquals = fieldEquals;
    const fieldRanges = stringRanges(S, rid, filters);
    if (fieldRanges.length) node.fieldRanges = fieldRanges;
    if (opts.subjects) node.subjects = opts.subjects;
    return node;
  }

  /**
   * attribute name expression -> property ids (attributes are concepts too): the catalog's
   * refinable rows by code; `*` the wildcard rows
   */
  eclAttrIds(name) {
    const S = this.store;
    if (name.type === 'ConceptReference') {
      const p = S.props.get(name.conceptId);
      if (p) return p.refinable ? [p.id] : [];
      this.eclConcept(name.conceptId);
      return [];
    }
    if (name.type === 'Wildcard') {
      // any attribute, is-a included: it is an attribute (a 246061005 |Attribute|) like the others,
      // in either direction, as cs-snomed.js has it
      return [...S.props.values()].filter((p) => p.wildcard || (p.isHierarchy && p.refinable)).map((p) => p.id);
    }
    if (name.type === 'SubExpressionConstraint' && name.focus.type === 'ConceptReference' && !name.filters) {
      const id = this.eclConcept(name.focus.conceptId);
      const op = name.operator;
      if (!op) return this.eclAttrIds(name.focus);
      if (op === 'DESCENDANT_OR_SELF_OF' || op === 'DESCENDANT_OF') {
        const d = S.getSet(KIND.descendants, 0, id, this.stats);
        // the refinable properties whose concept is one of them: the properties are asked (a few
        // hundred), not the descendants - `<< 138875005 = *` read the rows of every concept in the
        // edition here, while compiling, where nothing pauses (0.3 s for each compile of the
        // expression, and a request compiles it more than once)
        // is-a too, when it is one of them (it is a descendant of 246061005 |Attribute|)
        const out = new Set();
        const refinable = [...S.props.values()].filter((p) => p.refinable);
        const cids = this.ids(refinable.map((p) => p.code));
        for (const p of refinable) {
          const cid = cids.get(p.code);
          if (cid != null && (d.has(cid) || (op === 'DESCENDANT_OR_SELF_OF' && cid === id))) out.add(p.id);
        }
        if (op === 'DESCENDANT_OR_SELF_OF' && S.hierarchy && S.hierarchy.code === name.focus.conceptId) out.add(S.hierarchy.id);
        return [...out];
      }
    }
    throw new Unsupported('ecl-feature', 'attribute name expression');
  }
}

/** FHIR search prefix comparison of a stored literal against `eq5`, `ge2020-01-01`, ... */
function searchPrefixMatch(type, spec, stored) {
  const pre = spec.substring(0, 2);
  const raw = spec.substring(2);
  let a, b;
  if (type === 'dateTime') {
    // compare at the precision of the value given: digits only (YYYY[MM[DD[hh[mm[ss]]]]])
    b = raw.replace(/\D/g, '');
    a = String(stored).replace(/\D/g, '').substring(0, b.length);
  } else {
    a = Number(stored);
    b = Number(raw);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  }
  switch (pre) {
    case 'eq': case 'ap': return a === b || (typeof a === 'string' && a === b);
    case 'ne': return a !== b;
    case 'gt': case 'sa': return a > b;
    case 'lt': case 'eb': return a < b;
    case 'ge': return a >= b;
    case 'le': return a <= b;
    default: return false;
  }
}

/** the stored properties a catalog entry stands for: a union's members, else itself */
function pidsOf(p) {
  return p.members ? p.members.flatMap(pidsOf) : p.id != null ? [p.id] : [];
}

/** literal property = any of the stored keys: their prop sets (prefetched in one statement) */
// more values than this: one node for them all, which the evaluator loads a piece at a time
// (evaluate.js 'sets'). tx.fhir.org, 2026-12: (392259005 OR ...) : * > #100 compiled to an OR of a
// set for each of thousands of drug strengths, loaded at once before evaluating: 14 s, unbroken
const LIT_SETS_INLINE = 64;

function litSets(pid, keys) {
  if (!keys.length) return { t: 'empty' };
  if (keys.length > LIT_SETS_INLINE) return { t: 'sets', kind: KIND.prop, pid, values: keys };
  const items = keys.map((v) => ({ t: 'set', kind: KIND.prop, pid, value: v }));
  return items.length === 1 ? items[0] : { t: 'or', items };
}

const DIALECT_ALIASES = {
  'en-us': '900000000000509007', 'en-gb': '900000000000508004', 'en-au': '32570271000036106', 'en-ca': '19491000087109',
  'en-nz': '271000210107', 'en-ie': '21000220103', 'fr-ca': '20581000087109', 'fr-be': '21000172104', 'nl-be': '31000172101',
  'nl-nl': '31000146106', 'es-es': '448879004', 'sv-se': '46011000052107'
};

/** a description's words, as a match: term is tested against them */
function termWords(t) {
  return t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** ECL term matching: "match" = every word is a prefix of a word of the term; "wild" = whole-term pattern */
function termMatcher(v) {
  if (typeof v === 'string') v = { kind: 'match', value: v };
  if (v.kind === 'wild') {
    // as main's ECL wild: (cs-snomed.js): no regex, so no backtracking; a run of '*'s means one
    return wildTermMatcher(String(v.value));
  }
  const words = v.value.toLowerCase().split(/\s+/).filter(Boolean);
  // testWords: the test of a term already split into its words (termWords): a filter with many
  // terms splits each description once, not once for each of them (evaluate.js descMatches)
  const testWords = (tw) => words.every((w) => tw.some((x) => x.startsWith(w)));
  const m = (t) => testWords(termWords(t));
  m.testWords = testWords;
  m.termWords = termWords;
  m.words = words;
  m.pieces = words;
  return m;
}

/**
 * A description term filter's full-text pre-selection (the trigram index of the designations,
 * ix_text_item: every designation's text): an FTS query that every designation matching one of
 * its terms matches - one of the terms (OR), all of its pieces (AND): the literal text a matching
 * term contains (a match: term's words, a wild: term's text between the '*'s), of 3 characters or
 * more. null when a term has no such piece, or the filter is a !=. A character whose lower case
 * isn't one to one (ß, İ, µ) splits a piece into the runs either side of it, as the index folds case
 * its own way: a long term with one such character is still pre-selected on the rest of its text
 */
function termFtsQuery(f) {
  const queries = termFtsQueries(f);
  return queries ? queries.join(' OR ') : null;
}

/**
 * termFtsQuery as a query for each of the filter's terms: a concept with a designation a term
 * matches is in the answer of one of them. tx.fhir.org, 2026-12: one query ORing 18 terms held the
 * event loop for 1 s; a query a term costs the same in all, and each piece a tenth as long
 */
function termFtsQueries(f) {
  if (f.field !== 'term' || f.neg || !f.matchers || !f.matchers.length) return null;
  const safeChar = (c) => c.toUpperCase().toLowerCase() === c;
  const safeRuns = (p) => {
    const runs = [];
    let cur = [];
    for (const c of p) {
      if (safeChar(c)) {
        cur.push(c);
      } else {
        if (cur.length >= 3) runs.push(cur.join(''));
        cur = [];
      }
    }
    if (cur.length >= 3) runs.push(cur.join(''));
    return runs;
  };
  const terms = [];
  for (const m of f.matchers) {
    const pieces = (m.pieces || []).flatMap(safeRuns);
    if (!pieces.length) return null;
    terms.push('(' + pieces.map((p) => '"' + p.replace(/"/g, '""') + '"').join(' AND ') + ')');
  }
  return terms;
}

/** a refinement's base that is a concept or `*`, with or without an operator, and nothing else */
function plainFocus(n) {
  return !!n && n.type === 'SubExpressionConstraint' && !(n.filters && n.filters.length) && !!n.focus
    && (n.focus.type === 'ConceptReference' || n.focus.type === 'Wildcard');
}

function collectIds(n, out) {
  if (!n || typeof n !== 'object') return;
  if (n.type === 'ConceptReference' && n.conceptId) out.add(n.conceptId);
  for (const v of Object.values(n)) {
    if (Array.isArray(v)) v.forEach((x) => collectIds(x, out));
    else if (v && typeof v === 'object') collectIds(v, out);
  }
}

module.exports = { Compiler, FilterError, Unsupported, notUnderstood, isEnumerableLayer, splitList, uniqSorted, litSets, pidsOf, termFtsQuery };
