'use strict';
// The grammar `snomed` (meta grammar; README.md "grammar"): SNOMED CT expressions and ECL, the
// filters that read the grammar (constraint, expressions) and its value checks, editions and their
// versions, the display ranking from displayContexts (language reference sets and dialects), the
// MRCM typing of concrete values, and the implicit value sets of `?fhir_vs` and the implicit maps an
// edition's content defines (edition translations, alternate identifiers). Everything else (the
// properties $lookup lists, filters, status, orders, the association maps of meta implicitMaps) is
// the generic reader's, from the file. Semantics follow tx/cs/cs-snomed.js.

const { SqliteV2Provider, SqliteV2Factory } = require('./provider');
const { FilterError, Unsupported } = require('./engine/compile');
const { KIND } = require('./store');
const { Issue } = require('../library/operation-outcome');
const { ECLLexer, ECLParser } = require('../sct/ecl');
const { ConceptMap } = require('../library/conceptmap');
const N = require('./implicit-map-names');
const { statementForSystem } = require('../library/client-statements');
const { editionName, snomedCodeLink, noteLoadedRelease, heldReleaseVersion, sctCatalogName } = require('../sct/editions');
const { formatDateMMDDYYYY } = require('../../library/utils/utilities');

const SCT = 'http://snomed.info/sct';
const FSN = '900000000000003001';
const SYNONYM = '900000000000013009';
const PREFERRED = '900000000000548007';
/**
 * An identifier scheme whose values are codes of another system (catalog value_system): {system,
 * property (its reported name)}, or null
 */
function schemeOf(store, code) {
  const d = store.catalog.get(String(code));
  return d && d.shape === 'identifier' && d.valueSystem ? { system: d.valueSystem, property: d.name } : null;
}
// whether props names this property explicitly (property=* does not count)
const askedFor = (props, name) => !!props && props.some((p) => p && String(p).toLowerCase() === name.toLowerCase());
// cs-snomed.js stringToIdOrZero: a code is a concept id when BigInt() reads it as a number other
// than 0 (digits with spaces or leading zeros, but also +22298006 or 0x1543d96); anything else is
// an expression. The id as stored, or null
const sctIdOf = (code) => {
  const s = String(code);
  if (!s.trim()) return null;
  try {
    const n = BigInt(s);
    return n === 0n ? null : n.toString();
  } catch {
    return null;
  }
};
const isConceptId = (code) => sctIdOf(code) != null;
// numeric SCTID comparison: shorter decimal string is smaller, then lexical
const cmpSctid = (a, b) => (a.length !== b.length ? a.length - b.length : a < b ? -1 : a > b ? 1 : 0);
const DIGITS_RE = /^\d+$/;
const sctUseCoding = (u) => ({ system: SCT, code: u.code, display: u.display });
// post-coordinated expressions and the edition / identifier translations: sct-native.js, over
// this file (stored normal forms, MRCM from the file)
const native = require('./sct-native');
const E = require('../sct/expressions');
const { cannotDetermineSubsumption } = require('../cs/cs-api');
const { DesignationUse } = require('../library/designations');
const { LANGUAGE_REFSET_DIALECTS } = require('../sct/snomed-services');

/** an expression located natively */
class NativeExprContext {
  constructor(source, expression) {
    this.source = source;
    this.code = source;
    this.expression = expression;
  }
  isComplex() { return this.expression.isComplex(); }
  getReference() { return this.expression.concepts[0].reference; }
}

class SnomedV2Provider extends SqliteV2Provider {
  name() { return `SNOMED CT ${editionName(this.f.edition()) || 'Unknown Edition'}`; }
  clientStatement() { return statementForSystem(SCT); }
  isNotClosed() { return true; }
  hasMultiHierarchy() { return true; }

  hasAnyDisplays(languages) {
    const langs = this._ensureLanguages(languages);
    if (this._hasAnySupplementDisplays(langs)) return true;
    return langs.isEnglishOrNothing();
  }

  normaliseCode(code) {
    // as BigInt(code) (sctIdOf)
    const id = sctIdOf(code);
    return id != null ? id : String(code).trim();
  }

  /** a concept id as stored: an expression, or an id with spaces or leading zeros, goes through locate() */
  _plainListedCode(code) { return typeof code === 'string' && /^[1-9]\d*$/.test(code); }

  /** native expression services for this request */
  _native() {
    if (!this._nativeSvc) {
      this._nativeSvc = new native.NativeExpressionServices(this.store, {
        compilerFor: () => { const c = this._compiler(); c.engineFor = () => this.engine; return c; },
        opContext: this.opContext,
        mainEclPins: this._mainEclPins()
      });
    }
    return this._nativeSvc;
  }

  async _locate(code, prefetched = null) {
    if (code == null || code === '') return { context: null, message: 'Empty code' };
    if (!isConceptId(code)) return this._nativeLocate(String(code));
    const r = await super._locate(code, prefetched);
    if (r.context) r.context.code = r.context.row ? r.context.row.code : r.context.code;
    return r;
  }

  /**
   * Each designation's acceptability as [[refset id, acceptability id], ...] (d.accs). The
   * designations come with their rank and not their acceptability (store.designationRows); the
   * dialect rules below need to know which language reference set prefers which term, so the
   * concept's acceptability rows are read here, in one statement, for the concepts that have two
   * preferred terms in one language or an edition with more than one display reference set.
   */
  _needAcceptability(c) {
    if (c.accsRead) return;
    c.accsRead = true;
    if (!this.store.hasAcceptability || c.desigs.every((d) => d.acc != null)) {
      for (const d of c.desigs) d.accs = d.acc || [];
      return;
    }
    const by = this.store.acceptabilityOfConcept(c.id);
    for (const d of c.desigs) d.accs = by.get(d.id) || [];
  }

  _designationRowOpts() { return { withExternalId: true }; }

  /**
   * As cs-snomed.js designations(): English dialects. Where the International edition's US and GB
   * English reference sets prefer different terms, both are preferred synonyms in language 'en'.
   * The one preferred in the edition's display reference set stands for the language (and is the
   * display); the other is reported under its dialect's tag (en-GB), so that a request for that
   * dialect gets it.
   */
  async _designations(context, displays, significantOnly = false) {
    const c = await this._ensure(context);
    if (!c) return;
    if (!c.desigs && c.displayOnly && !this._displayOnlyNeedsDialects() && !this._supplementCanConflictDisplayOnly(c.code)) {
      this._displayOnly(c, displays);
      return;
    }
    this._needDesigs(c);
    // cs-snomed.js reads a concept's descriptions in ascending description SCTID order (the cache
    // sorts all descriptions — including text definitions — by SCTID before indexing). An RF2
    // import inserts sct2_Description before sct2_TextDefinition (and language files in file order),
    // so sort by external_id (SCTID) when present to match cs-snomed.js across $expand and $lookup.
    let desigs = c._sctDesigs;
    if (desigs === undefined) {
      const raw = c.desigs;
      if (raw.length > 1) {
        let allNumeric = true;
        let sorted = true;
        for (let i = 0; i < raw.length; i++) {
          const s = raw[i].sctid;
          if (s == null || !DIGITS_RE.test(s)) { allNumeric = false; break; }
          if (sorted && i > 0) {
            const cmp = cmpSctid(raw[i - 1].sctid, s);
            if (cmp > 0 || (cmp === 0 && raw[i - 1].id > raw[i].id)) sorted = false;
          }
        }
        desigs = allNumeric && !sorted
          ? raw.slice().sort((a, b) => cmpSctid(a.sctid, b.sctid) || (a.id - b.id))
          : raw;
      } else {
        desigs = raw;
      }
      c._sctDesigs = desigs;
    }
    const refsets = this.f.displayRefsetIds();
    const preferred = this.f.preferredId();
    const isPreferredIn = (d, ids) => !!d.acc && d.acc.some(([r, v]) => v === preferred && (!ids || ids.includes(r)));
    // the rank the builder derived (0 preferred in a display refset, 1 in another, 2 not); from the
    // acceptability where an item has none
    const rankOf = (d) => (d.rank != null ? d.rank : (!d.use || d.use.code !== SYNONYM ? 2 : isPreferredIn(d, refsets) ? 0 : isPreferredIn(d, null) ? 1 : 2));
    // the active preferred synonyms; which reference set prefers which matters when a language
    // has two of them, or the edition has more than one display reference set to choose between
    const prefs = [];
    let dupLang = false;
    let firstLang = null;
    let langSet = null;
    for (let i = 0; i < desigs.length; i++) {
      const d = desigs[i];
      if (d.active && d.use && d.use.code === SYNONYM && rankOf(d) <= 1) {
        prefs.push(d);
        if (!dupLang) {
          if (prefs.length === 1) {
            firstLang = d.language;
          } else if (prefs.length === 2) {
            if (d.language === firstLang) dupLang = true;
          } else {
            if (!langSet) {
              langSet = new Set([firstLang, prefs[1].language]);
            }
            if (langSet.has(d.language)) dupLang = true;
            else langSet.add(d.language);
          }
        }
      }
    }
    const dialects = this.f.dialectRefsets();
    const detailed = refsets.length > 1 || dupLang;
    if (detailed) this._needAcceptability(c);
    const prefersIn = (d, refset) => d.accs.some(([r, v]) => r === refset && v === preferred);
    // the position of the first display reference set that prefers the designation (cs-snomed.js _displayRefsetRank)
    const displayRank = (d) => {
      if (!detailed) return rankOf(d) === 0 ? 0 : Infinity;
      const i = refsets.findIndex((r) => prefersIn(d, r));
      return i < 0 ? Infinity : i;
    };
    // the dialects a designation is the preferred term of (cs-snomed.js _preferredDialects)
    const dialectsOf = (d) => (detailed ? dialects.filter((x) => x.lang === d.language && prefersIn(d, x.id)).map((x) => x.tag) : []);
    if (significantOnly) {
      // the display's tag: the dialect of the display reference set that chose it, or else the
      // language of the term (cs-snomed.js getDisplayNameEx, with its fallbacks: a synonym
      // preferred in any reference set, the FSN, the first active description)
      const tagOf = (d, x) => (x && x.lang === d.language ? x.tag : d.language === 'en' ? 'en-US' : d.language);
      let tag = null;
      for (let i = 0; i < refsets.length && !tag; i++) {
        const d = prefs.find((x) => (detailed ? prefersIn(x, refsets[i]) : rankOf(x) === 0));
        if (d) tag = tagOf(d, dialects.find((e) => e.id === refsets[i]));
      }
      if (!tag) {
        const live = desigs.filter((d) => d.active);
        const d = prefs[0] || live.find((x) => x.use && x.use.code === FSN) || live[0];
        if (d) tag = tagOf(d, null);
      }
      displays.addDesignation(true, 'active', tag || 'en-US', null, c.row.display || '');
      const seenFsn = new Set();
      for (const d of desigs) {
        if (!d.active || !d.use) continue;
        if (d.use.code === FSN && !seenFsn.has(d.language)) {
          seenFsn.add(d.language);
          displays.addDesignation(false, 'active', d.language, this._useOf(d, sctUseCoding), d.term);
        }
      }
      // per language, the preferred synonym the display reference sets put first; then each
      // other dialect's preferred term, under the dialect's tag, where it is a different term
      const prefSyns = new Map();
      const dialectSyns = new Map();
      for (const d of prefs) {
        const rank = displayRank(d);
        const cur = prefSyns.get(d.language);
        if (!cur || rank < cur.rank) prefSyns.set(d.language, { d, rank });
        for (const t of dialectsOf(d)) if (!dialectSyns.has(t)) dialectSyns.set(t, d);
      }
      for (const { d } of prefSyns.values()) displays.addDesignation(false, 'active', d.language, this._useOf(d, sctUseCoding), d.term);
      for (const [t, d] of dialectSyns) {
        if (d.term !== prefSyns.get(d.language).d.term) displays.addDesignation(false, 'active', t, this._useOf(d, sctUseCoding), d.term);
      }
    } else {
      // each designation ranked once, not in every comparison: preferred in a display reference
      // set (in their order), then preferred in another, then the rest
      const other = refsets.length;
      const fine = (d) => {
        const r = rankOf(d);
        if (r !== 0) return other + r - 1;
        const dr = displayRank(d);
        return dr < other ? dr : 0;
      };
      const list = new Array(desigs.length);
      for (let i = 0; i < desigs.length; i++) {
        const d = desigs[i];
        list[i] = { d, i, r: fine(d) };
      }
      if (list.length > 1) list.sort((a, b) => (a.r - b.r) || (a.i - b.i));
      // the first preferred synonym of a language stands for it; another is reported in its dialect
      const languageTerms = detailed ? new Map() : null;
      for (let i = 0; i < list.length; i++) {
        const { d, r } = list[i];
        let language = d.language;
        if (detailed && d.active && r <= other) {
          const tags = dialectsOf(d);
          const taken = languageTerms.get(language);
          if (!taken) languageTerms.set(language, tags);
          else language = tags.find((t) => !taken.includes(t)) || language;
        }
        displays.addDesignation(false, d.active ? 'active' : 'inactive', language, this._useOf(d, sctUseCoding), d.term);
      }
    }
    this._listSupplementDesignations(c.code, displays);
  }

  /**
   * A page read for its displays only (an English-or-default request) shows the edition's display.
   * That answers en-US only when the edition's display reference set is US English: an edition
   * whose display is another dialect's (the UK editions: GB English) reads the designations for
   * a request that names en-US, to find the US preferred term.
   */
  _displayOnlyNeedsDialects() {
    const d = this.f.displayDialect();
    if (!d || d === 'en-US') return false;
    const langs = this.opContext && this.opContext.langs;
    return !!langs && (langs.languages || []).some((l) => l.code && l.code !== '*' && l.code !== d.split('-')[0]);
  }

  /**
   * SNOMED CT stores English descriptions under 'en' and derives dialect tags (en-US, en-GB, ...)
   * from acceptability reference sets. The stored display matches the edition's display dialect
   * (`this.f.displayDialect()`) and base language; any other dialect or language requires reading
   * the concept's descriptions.
   */
  canUseDisplayOnly(languages) {
    if (this._supplementsPreventDisplayOnly(languages)) {
      return false;
    }
    const primary = this._primaryRequestedLanguage(languages);
    if (primary === false) {
      return false;
    }
    if (!primary || primary.code === '*') {
      return true;
    }
    const defLang = String(this._displayLanguageOf(null) || 'en').toLowerCase();
    const tag = String(primary.code).toLowerCase();
    if (tag === defLang) {
      return true;
    }
    const dialect = String(this.f.displayDialect() || '').toLowerCase();
    if (dialect && tag === dialect) {
      return true;
    }
    return false;
  }

  /** the generic properties, then the normal forms where asked for by name */
  async _extendLookup(context, props, params, txParams) {
    const c = await this._ensure(context);
    if (!c) return;
    await super._extendLookup(c, props, params, txParams);
    this._addNormalForms(c.id, null, props, params);
  }

  /**
   * A concrete value of an attribute: an integer where the attribute's MRCM range (reference set
   * 723562003) is int(...), else as its fhir_type
   */
  _literalValue(d, value) {
    if (d.attribute && d.type === 'decimal' && this._concreteIsInteger(d.code)) return { valueInteger: Math.round(Number(value)) };
    return super._literalValue(d, value);
  }

  /**
   * normalForm (with terms) and normalFormTerse (without), for a concept or an expression: only
   * when asked for by name (not by default, not by property=*), as main (#331)
   */
  _addNormalForms(id, expression, props, params) {
    const wantFull = askedFor(props, 'normalForm');
    const wantTerse = askedFor(props, 'normalFormTerse');
    if (!wantFull && !wantTerse) return;
    const svc = this._native();
    const nf = expression ? svc.normaliseExpression(expression) : svc.createNormalForm(id);
    if (wantFull) params.push({ name: 'property', part: [{ name: 'code', valueCode: 'normalForm' }, { name: 'value', valueString: svc.renderExpression(nf, E.SnomedServicesRenderOption.FillMissing) }] });
    if (wantTerse) params.push({ name: 'property', part: [{ name: 'code', valueCode: 'normalFormTerse' }, { name: 'value', valueString: svc.renderExpression(nf, E.SnomedServicesRenderOption.Minimal) }] });
  }

  /** whether a concrete attribute's MRCM range (refset 723562003) is an integer: int(...) */
  _concreteIsInteger(attrCode) {
    if (!this._intRanges) this._intRanges = new Map();
    if (this._intRanges.has(attrCode)) return this._intRanges.get(attrCode);
    const r = this._mrcmIsInteger(attrCode);
    this._intRanges.set(attrCode, r);
    return r;
  }

  _mrcmIsInteger(attrCode) {
    const S = this.store;
    const rs = S.idOf('723562003');
    const a = S.idOf(attrCode);
    if (rs == null || a == null) return false;
    const r = S.refsetMemberRows(rs, a)[0];
    return !!r && /^\s*int\(/i.test(JSON.parse(r.fields || '[]')[0] || '');
  }

  async subsumesTest(codeA, codeB) {
    if (!isConceptId(codeA) || !isConceptId(codeB)) return this._nativeSubsumes(codeA, codeB);
    return super.subsumesTest(codeA, codeB);
  }

  // ---- native post-coordination -----------------------------------------------------------

  async _nativeLocate(code) {
    const svc = this._native();
    try {
      const exp = new E.SnomedExpressionParser().parse(code);
      await svc.checkExpression(exp); // async in main since 1.0.5 (the MRCM range check runs ECL)
      if (exp.isSimple() && !exp.concepts[0].literal && exp.status !== E.SnomedExpressionStatus.SubsumedBy) {
        // a single concept (with its term, or ===, say): the concept itself. Not <<< X, which is
        // a subtype of X, not X: its normal form keeps the <<<
        return super._locate(exp.concepts[0].code);
      }
      // an expression is SNOMED CT content too (its concepts, and their displays): the statement
      this._noteContent();
      return { context: new NativeExprContext(code, exp), message: null };
    } catch (e) {
      return { context: null, message: `Not a valid expression: ${e.message}` };
    }
  }

  async _nativeSubsumes(codeA, codeB) {
    const svc = this._native();
    try {
      const a = new E.SnomedExpressionParser(svc.conceptList).parse(codeA);
      const b = new E.SnomedExpressionParser(svc.conceptList).parse(codeB);
      if (a.isSimple() && b.isSimple()) {
        const ra = a.concepts[0].reference;
        const rb = b.concepts[0].reference;
        if (ra === rb) return 'equivalent';
        if (svc.subsumes(ra, rb)) return 'subsumes';
        if (svc.subsumes(rb, ra)) return 'subsumed-by';
        return 'not-subsumed';
      }
      const b1 = svc.expressionSubsumes(a, b);
      const b2 = svc.expressionSubsumes(b, a);
      if (b1 && b2) return 'equivalent';
      if (b1) return 'subsumes';
      if (b2) return 'subsumed-by';
      throw cannotDetermineSubsumption('Unable to determine the subsumption relationship between '
        + `'${codeA}' and '${codeB}': at least one is a postcoordinated expression and no `
        + 'relationship follows from comparing their normal forms. Establishing that there '
        + 'is no relationship would require classification, which this server does not do, '
        + 'so no outcome is returned rather than one that may be wrong');
    } catch (error) {
      if (error.statusCode) throw error;
      throw new Error(`Error in subsumption test: ${error.message}`);
    }
  }

  /** an expression's membership of a filter set, natively (as main decides it) */
  async _nativeMember(set, ctxt) {
    const svc = this._native();
    const specs = set.specs || [];
    for (const f of specs) {
      if (f.prop === 'expressions' && f.op === '=') {
        if (String(f.value) === 'false' && ctxt.isComplex()) return false;
        continue;
      }
      if (f.prop === 'constraint' && f.op === '=' && ctxt.isComplex()) {
        let ast;
        try { ast = new ECLParser(new ECLLexer(String(f.value)).tokenize()).parse(); } catch (e) { return false; }
        if (!(await svc.exprSatisfiesAsync(ctxt.expression, ast))) return false;
        continue;
      }
      // any other filter: its focus concept is tested (as main does)
      const node = await this._compiled(() => this._compiler().filter(f.prop, f.op, f.value));
      if (!(await this.engine.containsAsync(node, ctxt.getReference(), this._trace, this._pause()))) return false;
    }
    return true;
  }

  async _nativeLookup(ctxt, props, params, txParams) {
    if (ctxt.expression.concepts.length === 1) {
      const r = await super._locate(ctxt.expression.concepts[0].code);
      if (r.context) await super._extendLookup(r.context, props, params, txParams);
    }
    this._addNormalForms(null, ctxt.expression, props, params);
    const svc = this._native();
    // the refinement's attributes asked for, as for a concept's (all of them when no property is
    // asked for)
    const add = async (refinement) => {
      if (!this._hasProp(props, refinement.name.code, true)) return;
      const cv = svc.concreteValueOf(refinement.value);
      if (cv) {
        let val;
        if (cv.string !== null) {
          val = { valueString: cv.string };
        } else {
          const dec = refinement.value.concepts[0].decimal;
          const constraint = svc.mrcmAttributeRanges().get(refinement.name.reference);
          const range = constraint ? svc.parseConcreteRange(constraint) : null;
          const type = range && (range.type === 'dec' || range.type === 'int') ? range.type : (dec.includes('.') ? 'dec' : 'int');
          val = type === 'int' && Number.isInteger(cv.number) ? { valueInteger: cv.number } : { valueDecimal: cv.number };
        }
        params.push({
          name: 'property',
          part: [
            { name: 'code', valueCode: refinement.name.code },
            { name: 'value', ...val },
            { name: 'code-display', valueString: svc.getDisplayName(refinement.name.code) }
          ]
        });
        return;
      }
      const value = new NativeExprContext('', refinement.value);
      const c0 = refinement.value.concepts[0];
      const code = value.isComplex() ? svc.renderExpression(refinement.value, E.SnomedServicesRenderOption.Minimal) : c0.code;
      const description = value.isComplex() ? svc.renderExpression(refinement.value, E.SnomedServicesRenderOption.FillMissing) : (c0.reference !== E.NO_REFERENCE ? svc.getDisplayName(c0.reference) : null);
      const p = this._addCodeProperty(params, 'property', refinement.name.code, code, null, description || null);
      p.part.push({ name: 'code-display', valueString: svc.getDisplayName(refinement.name.code) });
    };
    for (const r of ctxt.expression.refinements) await add(r);
    for (const g of ctxt.expression.refinementGroups) for (const r of g.refinements) await add(r);
  }

  /** translation by alternate identifier (e.g. the LOINC Extension's LOINC codes), both ways */
  async _nativeByIdentifier(map, coding, target) {
    const { schemes } = map.jsonObj.identifierMap;
    const targetSystem = target ? target.split('|')[0] : null;
    const S = this.store;
    const out = [];
    if (coding.system === SCT) {
      const id = S.idOf(this.normaliseCode(coding.code));
      if (id == null) return [];
      for (const r of S.alternateIdsOf(id)) {
        const scheme = schemeOf(this.store, r.scheme);
        if (scheme && schemes.includes(r.scheme) && (!targetSystem || targetSystem === scheme.system)) {
          out.push({ map: map.vurl, system: scheme.system, code: r.identifier, relationship: 'equivalent' });
        }
      }
    } else if (!targetSystem || targetSystem === SCT) {
      for (const schemeId of schemes) {
        const scheme = schemeOf(this.store, schemeId);
        if (!scheme || scheme.system !== coding.system) continue;
        const sid = S.idOf(schemeId);
        if (sid == null) continue;
        for (const code of S.codesByAlternateId(sid, coding.code)) {
          out.push({ map: map.vurl, system: SCT, version: this.version(), code, display: await this.display(code), relationship: 'equivalent' });
        }
      }
    }
    return out;
  }

  /** translation to an edition this one depends on, from the definitions (as main does it) */
  async _nativeToEdition(map, coding) {
    const ed = map.jsonObj.editionTranslation;
    const svc = this._native();
    const S = this.store;
    const src = S.idOf(this.normaliseCode(coding.code));
    if (src == null) return [];
    const inTarget = (id) => ed.modules.has(svc.moduleOf(id));
    const name = (id) => svc.getDisplayName(id);
    const mk = (code, display, relationship) => ({ map: map.vurl, system: SCT, version: ed.version, code, display, relationship });
    const named = (id) => `${svc.getConceptId(id)} |${name(id)}|`;
    if (inTarget(src)) return [mk(svc.getConceptId(src), name(src), 'equivalent')];
    if (!svc.isActive(src)) {
      const out = [];
      for (const [refset, relationship] of [['900000000000527005', 'equivalent'], ['900000000000526001', 'equivalent'],
        ['900000000000523009', 'related-to'], ['900000000000530003', 'related-to']]) {
        const rid = S.idOf(refset);
        if (rid == null) continue;
        for (const fields of S.refsetRows(rid, src)) {
          const t = fields.length ? S.idOf(String(fields[0])) : null;
          if (t != null && inTarget(t)) out.push(mk(svc.getConceptId(t), name(t), relationship));
        }
      }
      return out;
    }
    if (!svc.isPrimitive(src)) {
      const nf = svc.createNormalForm(src);
      const used = [];
      const walk = (e) => {
        for (const c of e.concepts) if (c.reference != null && c.reference !== E.NO_REFERENCE) used.push(c.reference);
        for (const r of [...e.refinements, ...e.refinementGroups.flatMap((g) => g.refinements)]) {
          if (r.name && r.name.reference != null && r.name.reference !== E.NO_REFERENCE) used.push(r.name.reference);
          if (r.value) walk(r.value);
        }
      };
      walk(nf);
      if (used.every(inTarget)) {
        // a concept of the target edition with the same normal form (lowest id, as main's index)
        const rendered = svc.renderExpression(nf, E.SnomedServicesRenderOption.Minimal);
        const same = S.conceptsWithNormalForm(rendered)
          .filter((r) => r.concept_id !== src && inTarget(r.concept_id)).sort((a, b) => (BigInt(a.code) < BigInt(b.code) ? -1 : 1))[0];
        if (same) return [mk(same.code, name(same.concept_id), 'equivalent')];
        const out = svc.ungroupNeverGroupedRefinements(nf);
        return [mk(svc.renderExpression(out, E.SnomedServicesRenderOption.Minimal), svc.renderExpression(out, E.SnomedServicesRenderOption.FillMissing), 'equivalent')];
      }
    }
    // proximal ancestors in the target edition
    const result = [];
    const seen = new Set();
    const todo = [...svc.getConceptParents(src)];
    while (todo.length) {
      const p = todo.shift();
      if (seen.has(p)) continue;
      seen.add(p);
      if (inTarget(p)) result.push(p); else todo.push(...svc.getConceptParents(p));
    }
    const ancestors = result.filter((a) => !result.some((b) => b !== a && svc.subsumes(a, b)));
    if (!ancestors.length) return [];
    const root = S.idOf(native.ROOT);
    const depth = (a) => (a === root ? 0 : svc.getConceptParents(a).includes(root) ? 1 : 2);
    const useful = ancestors.filter((a) => depth(a) >= 2);
    if (!useful.length) {
      const list = ancestors.map(named);
      const msgId = list.length === 1 ? 'TRANSLATE_SCT_EDITION_TOP_LEVEL_ONE' : 'TRANSLATE_SCT_EDITION_TOP_LEVEL_MANY';
      return [{ message: this.opContext.i18n.translate(msgId, this.opContext.langs, [editionName(ed.moduleId) || 'Unknown Edition', named(src), list.join(', ')]) }];
    }
    return useful.map((a) => mk(svc.getConceptId(a), name(a), 'source-is-narrower-than-target'));
  }

  /** the key an extension-codes supplement uses for an expression: as given, else its minimal form */
  _nativeExtKey(ctxt) {
    if (ctxt.source && this._extensionCodeDisplay(ctxt.source)) return ctxt.source;
    return this._native().renderExpression(ctxt.expression, E.SnomedServicesRenderOption.Minimal);
  }

  /** a native expression context's own answers */
  _nativeAnswer(m, ctxt, rest) {
    const svc = this._native();
    switch (m) {
      case 'code': return ctxt.isComplex() || ctxt.expression.status === E.SnomedExpressionStatus.SubsumedBy
        ? svc.renderExpression(ctxt.expression, E.SnomedServicesRenderOption.Minimal) : ctxt.source;
      case 'display': {
        const sup = this._displayFromSupplements(ctxt.source);
        if (sup) return sup;
        const ext = this._extensionCodeDisplay(this._nativeExtKey(ctxt));
        if (ext) return ext;
        return svc.renderExpression(ctxt.expression, E.SnomedServicesRenderOption.FillMissing);
      }
      case 'designations': {
        const displays = rest[0];
        // an extension-codes supplement's display first (the preferred one), then the generated one
        if (displays) this._listSupplementDesignations(this._nativeExtKey(ctxt), displays, true);
        const d = svc.renderExpression(ctxt.expression, E.SnomedServicesRenderOption.FillMissing);
        if (d && displays) displays.addDesignation(true, 'active', 'en-US', DesignationUse.PREFERRED, d);
        return null;
      }
      case 'extendLookup': return this._nativeLookup(ctxt, rest[0], rest[1], rest[2]);
      case 'isAbstract': case 'isInactive': case 'isDeprecated': return false;
      case 'properties': return [];
      case 'expansionCode': return rest[0];
      default: return null;
    }
  }

  async _filterLocate(prep, set, code) {
    if (code != null && !isConceptId(code)) {
      const r = await this._nativeLocate(String(code));
      if (!r.context) return r.message;
      if (!(r.context instanceof NativeExprContext)) return super._filterLocate(prep, set, r.context.code);
      return (await this._nativeMember(set, r.context)) ? r.context : null;
    }
    return super._filterLocate(prep, set, code);
  }

  async filterCheck(prep, set, concept) {
    if (concept instanceof NativeExprContext) return this._nativeMember(set, concept);
    return super.filterCheck(prep, set, concept);
  }

  async _subsumesTest(codeA, codeB) {
    const a = await this.locate(codeA);
    const b = await this.locate(codeB);
    if (!a.context) throw new Error(a.message || `Unknown code ${codeA}`);
    if (!b.context) throw new Error(b.message || `Unknown code ${codeB}`);
    return super._subsumesTest(a.context, b.context);
  }

  async doesFilter(prop, op, value) {
    // constraint = <ecl> is always a supported SNOMED filter (cs-snomed.js doesFilter);
    // syntax/unknown-concept errors are reported as 400 INVALID_ECL when filter() runs.
    if (prop === 'constraint' && op === '=') return true;
    return super.doesFilter(prop, op, value);
  }

  /** ECL failures are reported as upstream does: INVALID_ECL / UNSUPPORTED_ECL, 400 */
  filterError(e, prop, op, value) {
    if (prop === 'constraint' && op === '=' && (e.unsupported || e.eclSyntax || e.eclUnknown || e.filterError)) {
      const id = e.eclSyntax || e.eclUnknown || /is not known/.test(e.message) ? 'INVALID_ECL' : 'UNSUPPORTED_ECL';
      return new Issue('error', 'invalid', null, id, this.opContext.i18n.translate(id, this.opContext.langs, [value, e.message]), 'vs-invalid').handleAsOO(400);
    }
    // concept is-a / in / ... naming a concept the edition does not have: the request is invalid
    // (400, as an unknown concept in ECL is: tx-ecosystem snomed-expand-ecl-unknown-concept), not a 500
    if (e.unknownConcept) return new Issue('error', 'invalid', null, null, e.message, 'vs-invalid').handleAsOO(400);
    // concept in a reference set whose members aren't concepts (a language reference set): as
    // cs-snomed.js, 422
    if (e.nonConceptRefSet) {
      return new Issue('error', 'invalid', null, 'SNOMED_REFSET_NOT_CONCEPTS',
        this.opContext.i18n.translate('SNOMED_REFSET_NOT_CONCEPTS', this.opContext.langs, [e.nonConceptRefSet, e.filterText || 'concept in']), 'vs-invalid').handleAsOO(422);
    }
    // a value that should be a concept id and isn't an SCTID at all: as cs-snomed.js
    if (e.badConceptId) {
      return new Issue('error', 'invalid', null, 'VALUESET_BAD_FILTER_VALUE_CODE',
        this.opContext.i18n.translate('VALUESET_BAD_FILTER_VALUE_CODE', this.opContext.langs, [prop, value]), 'vs-invalid').handleAsOO(422);
    }
    // a value that should be true or false and isn't (expressions)
    if (e.badBoolean) {
      return new Issue('error', 'invalid', null, 'VALUESET_BAD_FILTER_VALUE_BOOLEAN',
        this.opContext.i18n.translate('VALUESET_BAD_FILTER_VALUE_BOOLEAN', this.opContext.langs, [prop, value]), 'vs-invalid').handleAsOO(422);
    }
    return super.filterError(e);
  }

  /**
   * cs-api filterConceptCodes, as cs-snomed.js: as for any code system, the concept a concept
   * filter selects by (each of an `in` list); and the concept a moduleId filter names, and the
   * attribute and (for an attribute whose values are concepts) the value of an attribute filter.
   * A value that isn't an SCTID names no code: the filter fails on it
   */
  filterConceptCodes(prop, op, value) {
    if (op === '=' && prop !== 'concept' && prop !== 'code' && sctId(value)) {
      if (prop === 'moduleId') return [value];
      if (sctId(prop)) {
        const p = this.store.props.get(String(prop).trim());
        return p && p.kind !== 'concept' ? [prop] : [prop, value];
      }
    }
    // (so a concept filter's value that isn't an SCTID isn't reported as an unknown code: the
    // filter is refused, VALUESET_BAD_FILTER_VALUE_CODE. Not `in`: its value is a reference set,
    // which the filter checks itself)
    if (op !== 'in' && !sctId(value)) return [];
    return super.filterConceptCodes(prop, op, value);
  }

  async getTranslations(map, coding, target, reverse) {
    let native = null;
    if (map && map.jsonObj.identifierMap) native = await this._nativeByIdentifier(map, coding, target);
    else if (map && map.jsonObj.editionTranslation) native = reverse ? [] : await this._nativeToEdition(map, coding);
    else return super.getTranslations(map, coding, target, reverse);
    // (SNOMED CT content: the statement, as for its other maps, #546)
    if (native.some((t) => t.code)) this._noteContent();
    return native;
  }
}

const LOADED = new Set();

/** a SNOMED CT concept id as a filter value: 6-18 digits */
function sctId(v) {
  return /^\s*\d{6,18}\s*$/.test(String(v));
}

/**
 * The grammar's filter rules (README.md "grammar"), used by the compiler (engine/compile.js
 * term.grammar): the filters that read `grammar` (constraint: ECL; expressions), the value check
 * (a concept or attribute value is 6-18 digits: otherwise VALUESET_BAD_FILTER_VALUE_CODE, 422, as
 * cs-snomed.js), an unknown concept
 * on a concept row is an error, and ECL the engine does not evaluate is handed to main's ECL
 */
const SNOMED_RULES = Object.freeze({
  /**
   * the name a not-understood filter is reported under: a name whose filter rows read only the
   * concept is reported as `concept` (cs-snomed.js #filterProperty: code is concept)
   */
  filterName(c, name) {
    const rows = c.store.filters.filter((f) => f.code === name);
    return rows.length && rows.every((f) => f.reads.length === 1 && f.reads[0] === 'concept') ? 'concept' : name;
  },
  checkValues(c, row, op, vals, capture) {
    if (op === 'in' || op === 'not-in' || op === 'regex' || op === 'exists') return;
    // a read's values are concepts when it reads the concept, or a property the file gives as
    // node-valued (catalog kind 'concept'); `{1}` reads the property the filter name captured (an
    // attribute id): one the file doesn't have is taken as concept-valued, as cs-snomed.js takes
    // any attribute it can't show to be concrete. A concrete attribute (literal values, or links
    // and literals) takes a number or a string, matched as a literal, written as ECL writes a
    // number (#4000) or bare (4000)
    const kindOf = (code) => (code != null ? (c.store.catalog.get(String(code).trim()) || {}).kind : undefined);
    const concrete = row.reads.includes('{1}') && kindOf(capture) !== undefined && kindOf(capture) !== 'concept';
    const nodeValued = row.reads.some((x) => (x === 'concept' || (x === '{1}' ? !concrete : kindOf(x) === 'concept')));
    if (nodeValued) {
      for (const v of vals) if (!sctId(v)) throw new FilterError(`Invalid concept ID: ${v}`, { badConceptId: true });
      return;
    }
    if (concrete) return vals.map((v) => String(v).trim().replace(/^#/, ''));
  },
  unknownConcept(c, op, value) {
    throw new FilterError(`The SNOMED CT Concept ${value} is not known`, { unknownConcept: value });
  },
  filter(c, prop, op, value) {
    if (prop === 'constraint' && op === '=') return c.ecl(value);
    // expressions = true: expressions are allowed as well (an expansion still lists only concepts; an
    // expression's membership is decided natively over this file, see _nativeMember)
    // (true or false, as written: any other value is refused, VALUESET_BAD_FILTER_VALUE_BOOLEAN)
    if (prop === 'expressions' && op === '=') {
      if (value !== 'true' && value !== 'false') throw new FilterError(`Invalid boolean: ${value}`, { badBoolean: true });
      return value === 'true' ? { t: 'all', expressionsTrue: true } : { t: 'all', expressionsFalse: true };
    }
    return null;
  },
  /** ECL the engine refuses: evaluated by main's ECL (cs-snomed.js) over this file, as ids */
  eclFallback(c, text) {
    const M = require('./sct-main-ecl');
    const kept = M.mainEclResult(c.store, text, c.term && c.term.mainEcl);
    if (kept === undefined) throw new M.NeedsMainEcl(c.store, text);
    if (kept.err) {
      const err = kept.err;
      const msg = err && err.message ? err.message : String(err);
      if ((err && err.eclInvalid) || /is not known/.test(msg)) throw new FilterError(msg, { eclUnknown: true });
      throw new Unsupported('ecl-feature', msg);
    }
    // mainEcl: what the node is, for its key (evaluate.js key: not its ids, which can be 100,000s,
    // written out again for each node above it)
    const node = { t: 'ids', ids: kept.bm.toArray(), mainEcl: String(text), label: 'ECL (main) ' + text.slice(0, 60) };
    if (kept.order) node.order = kept.order;
    return node;
  },
});

class SnomedV2Factory extends SqliteV2Factory {
  static grammar = 'snomed';
  static grammarRules = SNOMED_RULES;
  static implicitValueSetGrammars = ['fhir_vs'];

  clientStatement() { return statementForSystem(SCT); }

  edition() { return this.store.cs.edition; }

  /**
   * The catalog name, from the edition table as it is now (editions.js sctCatalogName), not the one
   * the importer wrote into the file: an edition added to the table is named without a re-import
   */
  name() { return sctCatalogName(this.version(), this.edition()); }

  nameBase() { return 'SCT'; }

  /**
   * The `snomed` grammar's code links, as cs-snomed.js gives them (editions.js snomedCodeLink): a
   * concept to snomed.info, in its edition when snomed.info knows it; an expression that is more
   * than one concept to the browser's home page. A context is a concept (V2Concept) or an
   * expression (NativeExprContext).
   */
  codeLink(context) {
    if (!context) {
      return undefined;
    }
    if (context.expression) {
      return snomedCodeLink(context.isComplex() ? null : context.expression.concepts[0].code, this.version());
    }
    return context.code ? snomedCodeLink(String(context.code), this.version()) : undefined;
  }

  describeVersion(version) {
    const m = String(version).match(/^http:\/\/snomed\.info\/sct\/(\d+)(?:\/version\/(\d{8}))?$/);
    if (!m) return version;
    const ed = editionName(m[1]);
    if (!m[2]) return ed;
    return ed + ' ' + formatDateMMDDYYYY(m[2].substring(4, 6) + m[2].substring(6, 8) + m[2].substring(0, 4));
  }

  isMyEdition(version) {
    const mine = this.version();
    return version === mine || mine.startsWith(version + '/version/');
  }

  idOfCode(code) { return this.store.idOf(code); }

  preferredId() { return this._preferredId; }

  displayRefsetIds() { return this._displayRefsets; }

  /** the dialect language reference sets this file has: [{id, lang, tag}] (cs-snomed.js LANGUAGE_REFSET_DIALECTS) */
  dialectRefsets() { return this._dialectRefsets; }

  /** the dialect (en-GB) of the edition's first display reference set, or null when it is not a known dialect's */
  displayDialect() { return this._displayDialect; }

  /** another loaded version of this edition is later than this one */
  laterVersionLoaded() {
    const mine = this.version();
    for (const f of LOADED) {
      if (f !== this && f.edition() === this.edition() && f.version() > mine) return true;
    }
    return false;
  }

  async load() {
    await super.load();
    LOADED.add(this); // the SNOMED files this server loaded (load-time data, for edition-only URLs)
    noteLoadedRelease(this.version());
    // data read at load (no caches): the acceptability and display refset ids
    this._preferredId = this.store.idOf(PREFERRED);
    this._displayRefsets = [].concat(this.store.displayRefsets || [])
      .map((c) => this.store.idOf(String(c))).filter((x) => x != null);
    this._dialectRefsets = LANGUAGE_REFSET_DIALECTS
      .map((d) => ({ id: this.store.idOf(String(d.refset)), lang: d.lang, tag: d.tag })).filter((d) => d.id != null);
    const first = this._dialectRefsets.find((d) => d.id === this._displayRefsets[0]);
    this._displayDialect = first ? first.tag : null;
  }

  async build(opContext, supplements) {
    this.recordUse();
    return new SnomedV2Provider(opContext, supplements, this);
  }

  async close() {
    LOADED.delete(this);
    await super.close();
  }

  /**
   * Whether url is an implicit value set of this edition, and in which form (as main's
   * cs-snomed.js, #331; the provider chooses the version with library/implicit-valuesets.js):
   *   generic - http://snomed.info/sct?fhir_vs...              (any edition)
   *   edition - http://snomed.info/sct/<edition>?fhir_vs...    (this edition, no version given)
   *   version - http://snomed.info/sct/<edition>/version/<date>?fhir_vs... (this version)
   * The edition and version forms are also recognised under this version's own base
   * (http://snomed.info/xsct/... for the test edition).
   * @returns {{form: string, query: string}|null}
   */
  implicitValueSetForm(url) {
    if (!url || !this.store) return null;
    const q = url.indexOf('?fhir_vs');
    if (q < 0) return null;
    const head = url.substring(0, q);
    const query = url.substring(q);
    if (query !== '?fhir_vs' && !query.startsWith('?fhir_vs=')) return null;
    const mine = this.version();
    const edition = this.edition();
    const m = /\/version\/(\d{8})$/.exec(mine);
    const editionBases = new Set([`${SCT}/${edition}`, this.getPartialVersion()]);
    const versionBases = new Set([mine, m ? `${SCT}/${edition}/version/${m[1]}` : mine]);
    if (head === SCT) return { form: 'generic', query };
    if (editionBases.has(head)) return { form: 'edition', query };
    if (versionBases.has(head)) return { form: 'version', query };
    return null;
  }

  /** the grammar's implicit value sets: meta implicitValueSets {"grammar": "fhir_vs"} */
  async grammarValueSet(name, url, version) {
    if (name !== 'fhir_vs') return null;
    if (!url.startsWith('http://snomed.info/')) return null;
    if (version != null && !this.version().startsWith(version)) return null;
    const form = this.implicitValueSetForm(url);
    if (!form) return null;
    // an edition-only URL means the latest loaded version of that edition, as a version
    // parameter naming only the edition does; other versions decline
    if (form.form === 'edition' && this.laterVersionLoaded()) return null;
    const now = new Date().toISOString();
    const vs = this._knownValueSet(url, form.query, now);
    // a URL that names this edition (http://snomed.info/sct/<module>[/version/<date>]?fhir_vs...)
    // expands against this edition, not the server's default one
    if (vs && form.form !== 'generic') for (const inc of vs.compose.include) inc.version = this.version();
    return vs;
  }

  _knownValueSet(url, id, now) {
    const base = { resourceType: 'ValueSet', url, status: 'active', date: now };
    if (id === '?fhir_vs') {
      return { ...base, name: 'ALLSNOMEDCT', title: 'SNOMED CT Reference Set (All of SNOMED CT)', description: 'SNOMED CT Reference Set (All of SNOMED CT)', compose: { include: [{ system: SCT }] } };
    }
    if (id === '?fhir_vs=refset') {
      const ids = new Set(this.store.refsetIds());
      for (const cid of this.store.languageRefsetIds()) ids.add(cid);
      if ((this.store.moduleDependencies || []).length) {
        const md = this.store.idOf('900000000000534007');
        if (md != null) ids.add(md);
      }
      const codes = this.store.codesOf([...ids]).sort();
      return { ...base, name: 'SNOMEDCTReferenceSetList', title: 'SNOMED CT Reference Set List', description: 'Reference Sets defined in this SNOMED-CT version', compose: { include: [{ system: SCT, concept: codes.map((code) => ({ code })) }] } };
    }
    if (id.startsWith('?fhir_vs=refset/')) {
      const code = id.substring(16);
      const cid = this.store.idOf(code);
      if (cid == null || !this.store.getSet(KIND.refset, 0, cid).size) return null;
      const row = this.store.conceptRows([cid]).get(cid);
      return { ...base, name: 'SNOMEDCTRefSet' + code, title: 'SNOMED CT Reference Set ' + code, description: row.display, compose: { include: [{ system: SCT, filter: [{ property: 'concept', op: 'in', value: code }] }] } };
    }
    if (id.startsWith('?fhir_vs=isa/')) {
      const code = id.substring(13);
      const cid = this.store.idOf(code);
      if (cid == null) return null;
      const row = this.store.conceptRows([cid]).get(cid);
      return { ...base, name: 'SNOMEDCTConcept' + code, title: 'SNOMED CT Concept ' + code + ' and descendants', description: 'All Snomed CT concepts for ' + row.display, compose: { include: [{ system: SCT, filter: [{ property: 'concept', op: 'is-a', value: code }] }] } };
    }
    if (id.startsWith('?fhir_vs=ecl/')) {
      let ecl = id.substring(13);
      try {
        ecl = decodeURIComponent(ecl);
      } catch (e) {
        // not encoded (or not validly): use it as it stands (as cs-snomed.js)
      }
      if (!ecl.trim()) return null;
      return { ...base, name: 'SNOMEDCTECL', title: 'SNOMED CT ECL ' + ecl, description: 'SNOMED CT concepts matching ' + ecl, compose: { include: [{ system: SCT, filter: [{ property: 'constraint', op: '=', value: ecl }] }] } };
    }
    return null;
  }

  /**
   * The implicit maps main defines from an edition's content: to an edition it depends on
   * (?fhir_cm=edition/<module>), and those of a module's alternate identifiers (?fhir_cm=<module>,
   * e.g. LOINC codes), computed from this file; the maps point back here.
   */
  hasImplicitConceptMaps(source, targetBase) {
    return !!targetBase && (source === SCT || targetBase === SCT);
  }

  async findImplicitConceptMaps(conceptMaps, source, sourceVersion, dest) {
    if (!dest) return;
    return this._nativeImplicitMaps(conceptMaps, source, sourceVersion, dest);
  }

  // ---- implicit maps defined by content, natively --------------------------------------

  /** the module this edition is published under (from its version URI) */
  _editionModuleCode() {
    const m = /^http:\/\/snomed\.info\/x?sct\/(\d+)/.exec(this.version());
    return m ? m[1] : null;
  }

  /** module -> [{module, targetEffectiveTime}] (meta moduleDependencies) */
  _moduleDeps(code) {
    return (this.store.moduleDependencies || []).filter((r) => r[0] === code).map((r) => ({ module: r[1], sourceEffectiveTime: r[2], targetEffectiveTime: r[3] }));
  }

  _editionDependency(targetEdition) {
    const m = /^http:\/\/snomed\.info\/x?sct\/(\d+)(?:\/version\/(\d{8}))?$/.exec(targetEdition || '');
    const mine = this._editionModuleCode();
    if (!m || !mine || this.store.idOf(m[1]) == null) return null;
    for (const d of this._moduleDeps(mine)) {
      if (d.module === m[1] && (!m[2] || m[2] === d.targetEffectiveTime)) {
        const modules = new Set();
        const todo = [m[1]];
        while (todo.length) {
          const x = todo.pop();
          if (modules.has(x)) continue;
          modules.add(x);
          for (const dd of this._moduleDeps(x)) todo.push(dd.module);
        }
        const ids = new Set([...modules].map((c) => this.store.idOf(c)).filter((x) => x != null));
        // the release depended on, if this server holds it; else just the edition
        const version = heldReleaseVersion(m[1], d.targetEffectiveTime);
        return { moduleId: m[1], version, modules: ids };
      }
    }
    return null;
  }

  _editionTranslationMap(dep) {
    const target = editionName(dep.moduleId) || 'Unknown Edition';
    return new ConceptMap({
      resourceType: 'ConceptMap', internalSource: this, editionTranslation: dep,
      url: `${this.version()}?fhir_cm=edition/${dep.moduleId}`,
      name: `SNOMED CT ${this.describeVersion(this.version())} to ${target} Concept Map`,
      description: `The translation implied by the concept definitions of the edition ${this.version()} to the ${target} that it depends on`,
      status: 'active', group: [{ source: SCT, target: SCT }]
    });
  }

  /** modules carrying alternate identifiers, with their schemes: module code -> Set of scheme codes */
  _identifierModules() {
    if (this._cachedIdentifierModules !== undefined) return this._cachedIdentifierModules;
    const S = this.store;
    const mp = S.props.get('moduleId');
    const out = new Map();
    if (!mp) {
      this._cachedIdentifierModules = out;
      return out;
    }
    const rows = S.identifierModules(mp.id);
    for (const r of rows) { if (!out.has(r.module)) out.set(r.module, new Set()); out.get(r.module).add(r.scheme); }
    this._cachedIdentifierModules = out;
    return out;
  }

  _identifierMap(moduleId, mods) {
    const schemes = [...((mods || this._identifierModules()).get(moduleId) || [])].filter((x) => schemeOf(this.store, x));
    if (!schemes.length) return null;
    const systems = schemes.map((x) => schemeOf(this.store, x).system);
    const mid = this.store.idOf(moduleId);
    const moduleName = mid != null ? (this.store.conceptRows([mid]).get(mid).display || moduleId) : moduleId;
    return new ConceptMap({
      resourceType: 'ConceptMap', internalSource: this, identifierMap: { module: moduleId, schemes },
      url: N.identifierUrl(this.version(), moduleId), name: N.identifierName(moduleName),
      title: N.identifierTitle(moduleName, systems),
      description: N.identifierDescription(this.version(), moduleId, moduleName, systems),
      status: 'active',
      group: [...systems.map((x) => ({ source: SCT, target: x })), ...systems.map((x) => ({ source: x, target: SCT }))]
    });
  }

  async _nativeImplicitMaps(conceptMaps, source, sourceVersion, dest) {
    const bar = dest.indexOf('|');
    const destSystem = bar < 0 ? dest : dest.substring(0, bar);
    const destVersion = bar < 0 ? null : dest.substring(bar + 1);
    const fromMe = source === SCT && sourceVersion && this.isMyEdition(sourceVersion);
    const toMe = destSystem === SCT && destVersion && this.isMyEdition(destVersion);
    const ident = fromMe ? destSystem : toMe ? source : null;
    if (ident && this.store.hasAlternateIds()) {
      const mods = this._identifierModules();
      for (const [moduleId, schemes] of mods) {
        if ([...schemes].some((x) => schemeOf(this.store, x) && schemeOf(this.store, x).system === ident)) {
          const cm = this._identifierMap(moduleId, mods);
          if (cm && !conceptMaps.some((m) => m.url === cm.url)) conceptMaps.push(cm);
        }
      }
    }
    if (!fromMe || destSystem !== SCT || !destVersion) return;
    const dep = this._editionDependency(destVersion);
    if (dep) {
      const cm = this._editionTranslationMap(dep);
      if (!conceptMaps.some((m) => m.url === cm.url)) conceptMaps.push(cm);
    }
  }

  async findImplicitConceptMap(url, version) {
    if (version && version !== this.version()) return null;
    if (url && url.includes('?fhir_cm=') && !url.startsWith(SCT + '?fhir_cm=')) {
      const q = url.indexOf('?fhir_cm=');
      if (!this.isMyEdition(url.substring(0, q))) return null;
      const id = url.substring(q + '?fhir_cm='.length);
      if (id.startsWith('edition/')) {
        const dep = this._editionDependency(`http://snomed.info/sct/${id.substring('edition/'.length)}`);
        return dep ? this._editionTranslationMap(dep) : null;
      }
      return this._identifierMap(id);
    }
    return super.findImplicitConceptMap(url, version);
  }

  webSource() { return this.version(); }
}


// An expression context is answered natively. A single concept written <<< X (the only simple
// expression _nativeLocate keeps as an expression) is the concept X for everything but
// its code (cs-snomed.js answers it as a concept that is not complex): its display, designations,
// status and properties are X's. Its code and $lookup (which adds the normal forms) stay native,
// and an expression has no classificationCode (cs-api.js, as cs-snomed.js).
const NATIVE_ALWAYS = new Set(['code', 'extendLookup', 'expansionCode', 'classificationCode', 'reportedClassificationCode']);
for (const m of ['code', 'display', 'definition', 'isAbstract', 'isInactive', 'isDeprecated', 'getStatus', 'itemWeight',
  'parent', 'designations', 'extensions', 'properties', 'incompleteValidationMessage', 'extendLookup', 'expansionCode',
  'classificationCode', 'reportedClassificationCode']) {
  const own = SnomedV2Provider.prototype[m];
  const answer = async function (ctxt, rest) {
    if (NATIVE_ALWAYS.has(m) || ctxt.isComplex() || ctxt.expression.concepts[0].literal) return this._nativeAnswer(m, ctxt, rest);
    if (m === 'display') {
      const sup = this._displayFromSupplements(ctxt.source);
      if (sup) return sup;
    }
    if (!ctxt.concept) {
      const r = await SqliteV2Provider.prototype._locate.call(this, ctxt.expression.concepts[0].code);
      if (!r.context) throw new Error(r.message || `Unknown code ${ctxt.expression.concepts[0].code}`);
      ctxt.concept = r.context;
    }
    return own.call(this, ctxt.concept, ...rest);
  };
  SnomedV2Provider.prototype[m] = async function (context, ...rest) {
    if (context instanceof NativeExprContext) return answer.call(this, context, rest);
    if (typeof context === 'string' && context !== '' && !isConceptId(context)) {
      const r = await this._nativeLocate(context);
      if (!r.context) throw new Error(r.message);
      if (r.context instanceof NativeExprContext) return answer.call(this, r.context, rest);
      return own.call(this, r.context, ...rest);
    }
    return own.call(this, context, ...rest);
  };
}

module.exports = { SnomedV2Provider, SnomedV2Factory, NativeExprContext };
