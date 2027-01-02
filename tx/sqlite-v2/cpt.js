'use strict';
// The grammar `cpt` (README.md "Grammar"), as "Using CPT with HL7 Standards"
// (https://terminology.hl7.org/CPT.html) describes the code system. The file has the codes and the
// modifiers (tx/importers/cpt-v2-common.js); this adds:
//
// Expressions: a code may be a 5-character code followed by `:`-separated codes, each a modifier
// or another 5-character code (`23040:52:LT`, `45378:43200:51`). A modifier is about the
// 5-character code before it. Which expressions are valid is the rule set below (checkExpression),
// taken from the CPT code book's guidance on modifiers; the page does not state it. An expression's
// display is its parts' displays joined by ` | `; it is inactive when a part is; its kind is
// `expression`.
//
// Filters: `kind` reads the stored kind, and `expression` (no concept: an open selection);
// `mod-*` = true reads the property, = false is every other concept; `code in` takes ranges
// (`20100-69990, 92920`: a range is alphabetical, over the codes as long as its ends);
// `modified =` (`true`: no concept, an open selection; `false`: every concept). An expression is a
// member of a filtered include when each of its filters admits expressions (admitsExpressions).
// Everything about plain codes is the generic reader's.

const { SqliteV2Provider, SqliteV2Factory } = require('./provider');
const { uniqSorted } = require('./engine/compile');
const { CodeSystem } = require('../library/codesystem');
const { statementForSystem } = require('../library/client-statements');

const CODE_KINDS = new Set(['cat-I', 'cat-II', 'cat-III', 'pla', 'amaaa']);
const FLAGS = ['mod-cat-I-and-III', 'mod-cat-II', 'mod-aps', 'mod-hou'];

// modifier 63 (procedure on an infant under 4 kg): the codes it may be used with outside 20100 - 69990
const MODIFIER_63_CODES = new Set(['92920', '92928', '92953', '92960', '92986', '92987', '92990', '92997', '92998',
  '93312', '93313', '93314', '93315', '93316', '93317', '93318', '93452', '93505',
  '93563', '93564', '93568', '93569', '93573', '93574', '93575', '93580', '93581',
  '93582', '93590', '93591', '93592', '93593', '93594', '93595', '93596', '93597',
  '93598', '93615', '93616']);
// modifier 92 (alternative laboratory platform testing): the codes it may be used with
const MODIFIER_92_CODES = new Set(['86701', '86702', '86703', '87389']);
// modifiers of which a code takes at most one (and a code takes any modifier at most once: #546)
const EXCLUSIVE = [['25', '57', '59'], ['52', '53', '73', '74'], ['76', '77', '78', '79'], ['93', '95']];

/** a part of an expression: its concept (a V2Concept), kind and the mod-* properties it has */
class CptPart {
  constructor(concept, kind, flags) {
    this.concept = concept;
    this.code = concept.code;
    this.kind = kind;
    this.flags = flags;
    this.isCode = CODE_KINDS.has(kind);
  }
}

/** a valid expression: the code as written and its parts; the first is the focus */
class CptExpression {
  constructor(code, parts) {
    this.code = code;
    this.parts = parts;
    this.focus = parts[0].concept;
  }
}

/**
 * The rules an expression follows, as messages (none: it is valid). A modifier is checked against
 * the 5-character code it follows
 * @param {CptPart[]} parts
 * @returns {string[]}
 */
function checkExpression(parts) {
  const errors = [];
  if (!parts[0].isCode) return [`The modifier ${parts[0].code} cannot start an expression: an expression starts with a 5-character CPT code`];
  let code = parts[0];
  let modifiers = [];
  const exclusive = () => {
    for (const group of EXCLUSIVE) {
      // (each once: a modifier used twice is said to be repeated, below)
      const used = [...new Set(modifiers.filter((m) => group.includes(m.code)).map((m) => m.code))];
      if (used.length > 1) errors.push(`There can only be one modifier in the set ${group.join(', ')} but found ${used.join(', ')}`);
    }
  };
  for (const m of parts.slice(1)) {
    if (m.isCode) {
      exclusive();
      code = m;
      modifiers = [];
      continue;
    }
    if (modifiers.some((x) => x.code === m.code)) {
      errors.push(`The modifier ${m.code} is used more than once with the code ${code.code}`);
    }
    modifiers.push(m);
    if (m.flags.has('mod-cat-II') && code.kind !== 'cat-II') {
      errors.push(`The modifier ${m.code} is a Category II modifier that can only be used with Category II codes`);
    }
    // (the ranges are of Category I codes, which are all digits: a code of another kind with a
    // letter at the end can fall between their ends alphabetically, 0042T between 00100 and 01999)
    if (m.flags.has('mod-aps') && !(code.kind === 'cat-I' && code.code >= '00100' && code.code <= '01999')) {
      errors.push(`The modifier ${m.code} is a physical status modifier that can only be used with codes in the range 00100 - 01999`);
    }
    if ((m.code === '50' || m.code === '51') && code.kind === 'cat-II') {
      errors.push(`The modifier ${m.code} cannot be used with Category II codes`);
    }
    if (m.code === '63' && !(code.kind === 'cat-I' && code.code >= '20100' && code.code <= '69990') && !MODIFIER_63_CODES.has(code.code)) {
      errors.push(`The modifier ${m.code} cannot be used with the code ${code.code}`);
    }
    if (m.code === '92' && !MODIFIER_92_CODES.has(code.code)) {
      errors.push(`The modifier ${m.code} cannot be used with the code ${code.code}`);
    }
  }
  exclusive();
  return errors;
}

/** the code is written as an expression of the grammar */
const isExpression = (code) => typeof code === 'string' && code.includes(':');

const listOf = (value) => String(value).split(',').map((v) => v.trim()).filter(Boolean);

/** a filter that an expression is a member of */
function admitsExpressions(f) {
  const value = String(f.value);
  if (f.prop === 'modified' && f.op === '=') return value === 'true';
  if (f.prop === 'kind') {
    if (f.op === '=') return value === 'expression';
    if (f.op === 'in') return listOf(value).includes('expression');
    if (f.op === 'not-in') return !listOf(value).includes('expression');
  }
  // every other filter is about the codes the code set defines: none admits an expression
  return false;
}

class CptV2Provider extends SqliteV2Provider {
  clientStatement() { return statementForSystem('http://www.ama-assn.org/go/cpt'); }

  _plainListedCode(code) { return super._plainListedCode(code) && !isExpression(code); }

  async _locate(code, prefetched = null) {
    if (!isExpression(code)) return super._locate(code, prefetched);
    return this._locateExpression(String(code));
  }

  /** an expression: its parts as this file has them, then the rules */
  async _locateExpression(code) {
    const codes = code.split(':');
    const S = this.store;
    const rows = S.rowsForCodes([...new Set(codes.filter(Boolean))], this._stats());
    const missing = codes.findIndex((x) => !rows.has(x));
    if (missing >= 0) {
      const x = codes[missing];
      if (!x) return { context: null, message: `The expression ${code} has an empty part: codes are separated by a single ':'` };
      return { context: null, message: missing === 0 ? `Base CPT Code '${x}' not found` : x.length === 2 ? `Modifier CPT code '${x}' not found` : `CPT code '${x}' not found` };
    }
    if (this.opContext) this.opContext.deadCheck('sqlite-v2:cpt-expression');
    const byId = new Map();
    for (const r of rows.values()) byId.set(r.concept_id, { kind: null, flags: new Set() });
    for (const l of S.literalsOf([...byId.keys()], true, this._stats())) {
      const name = S.propsById.get(l.p).code;
      if (name === 'kind') byId.get(l.c).kind = String(l.v);
      // (a boolean literal is stored as 1)
      else if (FLAGS.includes(name) && Number(l.v) === 1) byId.get(l.c).flags.add(name);
    }
    const parts = codes.map((x) => {
      const row = rows.get(x);
      const facts = byId.get(row.concept_id);
      return new CptPart(this._concept(row.concept_id, row, false), facts.kind, facts.flags);
    });
    const errors = checkExpression(parts);
    if (errors.length) return { context: null, message: errors.join(', ') };
    // (only a valid expression is CPT content handed out: #546)
    this._noteContent();
    return { context: new CptExpression(code, parts), message: null };
  }

  async _ensure(context) {
    if (context instanceof CptExpression) return context;
    return super._ensure(context);
  }

  async code(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? c.code : super.code(c);
  }

  /** an expression's display: its parts' displays, in order, joined by ` | ` */
  async display(context) {
    const c = await this._ensure(context);
    if (!(c instanceof CptExpression)) return super.display(c);
    const own = this._displayFromSupplements(c.code);
    if (own) return own;
    const texts = [];
    for (const p of c.parts) texts.push(await super.display(p.concept));
    return texts.join(' | ');
  }

  async definition(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? null : super.definition(c);
  }

  async isAbstract(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? false : super.isAbstract(c);
  }

  /** an expression is inactive when any of its parts is */
  async isInactive(context) {
    const c = await this._ensure(context);
    if (!(c instanceof CptExpression)) return super.isInactive(c);
    for (const p of c.parts) if (await super.isInactive(p.concept)) return true;
    return false;
  }

  async isDeprecated(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? false : super.isDeprecated(c);
  }

  async getStatus(context) {
    const c = await this._ensure(context);
    if (!(c instanceof CptExpression)) return super.getStatus(c);
    return (await this.isInactive(c)) ? 'inactive' : null;
  }

  async _designations(context, displays, significantOnly) {
    const c = await this._ensure(context);
    if (!(c instanceof CptExpression)) return super._designations(c, displays, significantOnly);
    // an expression's one designation is its display
    displays.addDesignation(true, (await this.isInactive(c)) ? 'inactive' : 'active', 'en', CodeSystem.makeUseForDisplay(), await this.display(c));
  }

  /**
   * $lookup of an expression: the copyright, kind `expression`, inactive when a part is, then each
   * part in order: a 5-character code as `code`, a modifier as `modifier`, each followed by its
   * display (`code-display`, `modifier-display`)
   */
  async _extendLookup(context, props, params) {
    const c = await this._ensure(context);
    if (!(c instanceof CptExpression)) return super._extendLookup(c, props, params);
    if (this.store.copyright != null) this._addStringProperty(params, 'property', 'copyright', this.store.copyright);
    this._addCodeProperty(params, 'property', 'kind', 'expression');
    if (await this.isInactive(c)) params.push({ name: 'property', part: [{ name: 'code', valueCode: 'inactive' }, { name: 'value', valueBoolean: true }] });
    for (const p of c.parts) {
      const name = p.isCode ? 'code' : 'modifier';
      this._addCodeProperty(params, 'property', name, p.code);
      this._addStringProperty(params, 'property', `${name}-display`, await super.display(p.concept));
    }
  }

  async properties(context, names) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? [] : super.properties(c, names);
  }

  /** an expression is in a filter set when every filter of it admits expressions */
  _expressionMember(set) {
    const specs = set.specs || [];
    return specs.length > 0 && specs.every(admitsExpressions);
  }

  async _filterLocate(prep, set, code) {
    if (!isExpression(code)) return super._filterLocate(prep, set, code);
    // only filters that admit expressions parse them (#486)
    if (!this._expressionMember(set)) return null;
    const r = await this.locate(code);
    if (!r.context) return r.message;
    return r.context;
  }

  async filterCheck(prep, set, concept) {
    if (concept instanceof CptExpression) return this._expressionMember(set);
    return super.filterCheck(prep, set, concept);
  }

  /** a filtered include is open when every filter of it admits expressions */
  async filtersNotClosed(prep) {
    const specs = prep.specs || [];
    return specs.length > 0 && specs.every(admitsExpressions);
  }

  /** the values of `code in` are ranges, not codes for the server to check before the filter is read */
  filterConceptCodes(prop, op, value) {
    return prop === 'code' ? [] : super.filterConceptCodes(prop, op, value);
  }

  async subsumesTest(codeA, codeB) {
    const a = await this._ensure(codeA);
    const b = await this._ensure(codeB);
    if (a instanceof CptExpression || b instanceof CptExpression) return 'not-subsumed';
    return super.subsumesTest(a, b);
  }

  async ancestorsOf(code) {
    if (isExpression(code)) return null;
    return super.ancestorsOf(code);
  }
}

/**
 * One item of `code in`: a code, or `<from>-<to>`. A range is alphabetical, over the codes as long
 * as its ends (so `20100-69990` holds no 2-character modifier); its ends need not be codes
 */
function codeRange(c, item) {
  const S = c.store;
  const ends = String(item).split('-').map((x) => x.trim());
  if (ends.length > 2 || ends.some((x) => !x) || (ends.length === 2 && (ends[0].length !== ends[1].length || ends[0] > ends[1]))) return null;
  const [from, to] = [ends[0], ends[ends.length - 1]];
  const q = S.stmt(`SELECT id FROM main.concept WHERE cs_id = ${S.csId} AND code >= ? AND code <= ? AND length(code) = ? ORDER BY id`);
  return { t: 'ids', ids: uniqSorted(q.all(from, to, from.length).map((r) => r.id)), label: `code in ${item}` };
}

/** the grammar's filter rules (engine/compile.js term.grammar): the filters that read `grammar` */
const CPT_RULES = Object.freeze({
  filter(c, prop, op, value) {
    // modified = true: no concept (expressions only); false: every concept
    if (prop === 'modified' && op === '=') return String(value) === 'true' ? { t: 'empty' } : { t: 'all' };
    // kind: the stored kinds are read by the row's other read; `expression` is no concept
    if (prop === 'kind') return { t: 'empty' };
    // mod-* = true: the concepts with the property; false: every other concept
    if (FLAGS.includes(prop) && op === '=') {
      const d = c.store.catalog.get(prop);
      const row = c.store.filterRows(prop, op)[0].row;
      // (the property is stored only where it is true)
      const has = d ? c.propertyRead(row, d, 'exists', 'true', prop) : { t: 'empty' };
      return String(value) === 'true' ? has : { t: 'minus', a: { t: 'all' }, b: has };
    }
    if (prop === 'code' && op === 'in') return codeRange(c, value);
    return null;
  },
});

class CptV2Factory extends SqliteV2Factory {
  static grammar = 'cpt';
  static grammarRules = CPT_RULES;

  clientStatement() { return statementForSystem('http://www.ama-assn.org/go/cpt'); }

  async build(opContext, supplements) {
    this.recordUse();
    return new CptV2Provider(opContext, supplements, this);
  }
}

module.exports = { CptV2Factory, CptV2Provider, CptExpression, CptPart, CPT_RULES, checkExpression, admitsExpressions };
