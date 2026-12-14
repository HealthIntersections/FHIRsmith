'use strict';
// The grammar `cpt` (README.md "Grammar"): a code may be a base code followed by `:`-separated
// modifier codes (`<code>:<modifier>:<modifier>`). Which combinations are valid is the rule set of
// upstream's CPT provider (tx/cs/cs-cpt.js #validateExpression), which this grammar runs through
// that provider's own locate(), handing it the parts as CPTConcepts made from this file (each
// part's literals as its properties, its named items in id order as its designations). The filter
// that reads `grammar` is `modified =`: `true` selects no concept and leaves an expansion open,
// `false` every concept; a valid expression is in a filtered include only when every filter of the
// include is `modified = true`. Everything about plain codes is the generic reader's.

const { SqliteV2Provider, SqliteV2Factory } = require('./provider');
const { CPTServices, CPTConcept } = require('../cs/cs-cpt');

/** a valid expression: the code as written, its base concept and its modifiers (V2Concepts) */
class CptExpression {
  constructor(code, focus, modifiers) {
    this.code = code;
    this.focus = focus;
    this.modifiers = modifiers;
  }
}

/** the code is written as an expression of the grammar */
const isExpression = (code) => typeof code === 'string' && code.includes(':');

/** a filter of the grammar that selects expressions: modified = true */
const selectsExpressions = (f) => f.prop === 'modified' && f.op === '=' && String(f.value) === 'true';

class CptV2Provider extends SqliteV2Provider {
  async _locate(code, prefetched = null) {
    if (!isExpression(code)) return super._locate(code, prefetched);
    return this._locateExpression(String(code));
  }

  /** an expression, validated by upstream's rules over the parts as this file has them */
  async _locateExpression(code) {
    const parts = code.split(':');
    const S = this.store;
    let rows = S.rowsForCodes([...new Set(parts.filter(Boolean))], this._stats());
    // upstream stops at the first part it doesn't have (its message names that part): only the parts
    // before it are read
    const missing = parts.findIndex((x) => !rows.has(x));
    if (missing >= 0) {
      const before = new Set(parts.slice(0, missing));
      rows = new Map([...rows].filter(([c]) => before.has(c)));
    }
    if (this.opContext) this.opContext.deadCheck('sqlite-v2:cpt-expression');
    const ids = [...rows.values()].map((r) => r.concept_id);
    const literals = ids.length ? S.literalsOf(ids, true, this._stats()) : [];
    const items = ids.length ? S.designationRows(ids, this._stats()) : new Map();
    const literalsOf = new Map();
    for (const l of literals) {
      if (!literalsOf.has(l.c)) literalsOf.set(l.c, []);
      literalsOf.get(l.c).push(l);
    }
    const conceptMap = new Map();
    for (const [c, r] of rows) {
      const cc = new CPTConcept(c, false);
      for (const l of literalsOf.get(r.concept_id) || []) cc.addProperty(S.propsById.get(l.p).code, String(l.v));
      const its = [...(items.get(r.concept_id) || [])].filter((d) => d.use).sort((a, b) => a.id - b.id);
      for (const d of its) cc.addDesignation(d.use.code, d.term);
      conceptMap.set(c, cc);
    }
    const svc = new CPTServices(this.opContext, [], null, { _version: this.version(), conceptMap, conceptList: [], baseList: [], modifierList: [] });
    const r = await svc.locate(code);
    if (!r.context) return { context: null, message: r.message };
    const concept = (c) => {
      const row = rows.get(c.code);
      const v = this._concept(row.concept_id, row);
      v.cpt = c;
      return v;
    };
    return { context: new CptExpression(r.context.expression(), concept(r.context.focus), r.context.modifiers.map(concept)), message: null };
  }

  async _ensure(context) {
    if (context instanceof CptExpression) return context;
    return super._ensure(context);
  }

  async code(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? c.code : super.code(c);
  }

  async display(context) {
    const c = await this._ensure(context);
    if (!(c instanceof CptExpression)) return super.display(c);
    // an expression has no text of its own
    return this._displayFromSupplements(c.code) || '';
  }

  async definition(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? null : super.definition(c);
  }

  async isAbstract(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? false : super.isAbstract(c);
  }

  async isInactive(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? false : super.isInactive(c);
  }

  async isDeprecated(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? false : super.isDeprecated(c);
  }

  async getStatus(context) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? null : super.getStatus(c);
  }

  async _designations(context, displays, significantOnly) {
    const c = await this._ensure(context);
    // an expression has no designations
    if (c instanceof CptExpression) return;
    return super._designations(c, displays, significantOnly);
  }

  /**
   * $lookup of an expression (cs-cpt.js extendLookup): the copyright, the base code's lookup, then
   * per modifier its code and its first designation (`modifier`, `modifier-definition`). The base
   * code's notSelectable is not the expression's: the lookup reports the expression's own (never
   * abstract) after everything the provider lists
   */
  async _extendLookup(context, props, params) {
    const c = await this._ensure(context);
    if (!(c instanceof CptExpression)) return super._extendLookup(c, props, params);
    if (this.store.copyright != null) this._addStringProperty(params, 'property', 'copyright', this.store.copyright);
    const before = params.length;
    await super._extendLookup(c.focus, props, params);
    for (let i = params.length - 1; i >= before; i--) {
      const p = params[i];
      if (p.name === 'property' && (p.part || []).some((x) => x.name === 'code' && x.valueCode === 'notSelectable')) params.splice(i, 1);
    }
    for (const m of c.modifiers) {
      this._addStringProperty(params, 'property', 'modifier', m.code);
      if (m.cpt && m.cpt.designations.length) this._addStringProperty(params, 'property', 'modifier-definition', m.cpt.designations[0].value);
    }
  }

  async properties(context, names) {
    const c = await this._ensure(context);
    return c instanceof CptExpression ? [] : super.properties(c, names);
  }

  /** an expression is in a filter set when every filter of it is modified = true */
  _expressionMember(set) {
    const specs = set.specs || [];
    return specs.length > 0 && specs.every(selectsExpressions);
  }

  async _filterLocate(prep, set, code) {
    if (!isExpression(code)) return super._filterLocate(prep, set, code);
    // only an open filter (modified = true) admits expressions; closed filters do not parse them (#486)
    if (!this._expressionMember(set)) return null;
    const r = await this.locate(code);
    if (!r.context) return r.message;
    return r.context;
  }

  async filterCheck(prep, set, concept) {
    if (concept instanceof CptExpression) return this._expressionMember(set);
    return super.filterCheck(prep, set, concept);
  }

  /** a filtered include is open when a filter of it is modified = true (it admits expressions) */
  async filtersNotClosed(prep) {
    return (prep.specs || []).some(selectsExpressions);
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

/** the grammar's filter rules (engine/compile.js term.grammar): the filter that reads `grammar` */
const CPT_RULES = Object.freeze({
  filter(c, prop, op, value) {
    // modified = true: no concept (expressions only); false: every concept
    if (prop === 'modified' && op === '=') return String(value) === 'true' ? { t: 'empty' } : { t: 'all' };
    return null;
  },
});

class CptV2Factory extends SqliteV2Factory {
  static grammar = 'cpt';
  static grammarRules = CPT_RULES;

  async build(opContext, supplements) {
    this.recordUse();
    return new CptV2Provider(opContext, supplements, this);
  }
}

module.exports = { CptV2Factory, CptV2Provider, CptExpression, CPT_RULES };
