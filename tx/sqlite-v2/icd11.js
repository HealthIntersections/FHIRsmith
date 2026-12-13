'use strict';
// The grammar `icd11` (README.md "Grammar"): postcoordinated expressions (1A00&XN8P1,
// NA00.2&XK8G/PG50, ICF's d5409.qp3). Parsing, binding to axes, the normal form and the validation
// issues are upstream's (tx/cs/icd11-expressions.js parseExpression, plainCodeIssues), run over this
// file: the grammar reads the axes a code declares from the record relation `postcoordinationAxis`
// (fields axis, axisCode, required, allowMultiple, valueSet; seq the axis's place) and the roots of
// an axis's permitted values from `postcoordinationRoot` (target the root, field axisSeq), a value
// being permitted when it is a root or one of its descendants. A part of an expression is a concept
// code or an identifier the file accepts as a code; its classification-code form is its alias of the
// scheme with alias_parameter. What an expression answers ($lookup's stem and postcoordination
// entries, its display from its parts' displays) is upstream's cs-icd11.js, as code here. No filter
// selects an expression, and the filters' selections are closed. Everything about plain codes is the
// generic reader's, but a plain code's postcoordination axes in $lookup with
// post-coordination-metadata, and its validation issues (a required axis left empty).

const { SqliteV2Provider, SqliteV2Factory, V2Concept } = require('./provider');
const { ICD11Expression, parseExpression, plainCodeIssues, axisLabel, SCHEMA_NS } = require('../cs/icd11-expressions');
const { CodeSystem } = require('../library/codesystem');
const { KIND } = require('./store');

/** the record relations the grammar reads, and the fields it reads of each */
const AXES = { relation: 'postcoordinationAxis', fields: ['axis', 'axisCode', 'required', 'allowMultiple', 'valueSet'] };
const ROOTS = { relation: 'postcoordinationRoot', fields: ['axisSeq'], target: 'root' };
const ALLOW_MULTIPLE_CS = `${SCHEMA_NS}/allowMultipleValues`;

/** a part of an expression, as upstream's parser reads one (ICD11Concept's fields) */
class Icd11Part {
  constructor(v2, shortCode) {
    this.v2 = v2;
    this.id = v2.id;
    this.entityId = v2.code;
    this.code = shortCode;
  }
  get canonicalCode() { return this.entityId; }
}

/** the positions of a record relation's fields (non-target fields, in schema order), or a reason it lacks one */
function fieldPositions(d, spec) {
  const fields = d.fields || [];
  const own = fields.filter((f) => !f.target);
  const pos = {};
  for (const name of spec.fields) {
    const i = own.findIndex((f) => f.name === name);
    if (i < 0) return { missing: name };
    pos[name] = i;
  }
  if (spec.target && !fields.some((f) => f.target && f.name === spec.target)) return { missing: spec.target };
  return { pos };
}

class Icd11V2Provider extends SqliteV2Provider {
  // ---- expressions -------------------------------------------------------------------------

  /** the postcoordination axes of a concept, as upstream's expression parser reads them */
  _axesOf(conceptId, axisById = null) {
    const g = this.f.icd11;
    return this.store.recordRowsOf(g.axes.id, conceptId).map((r) => {
      const f = r.fields;
      const axis = {
        id: `${conceptId}/${r.seq}`, concept: conceptId, seq: r.seq, axis: f[g.axesPos.axis], axis_name: f[g.axesPos.axisCode],
        required: Number(f[g.axesPos.required]) ? 1 : 0, allow_multiple: f[g.axesPos.allowMultiple] ?? null, value_set_uri: f[g.axesPos.valueSet] ?? null
      };
      if (axisById) axisById.set(axis.id, axis);
      return axis;
    });
  }

  /** what upstream's parser reads: a code as a part, a code's axes, whether a value is permitted on an axis */
  _expressionContext() {
    const S = this.store;
    const g = this.f.icd11;
    const st = this._stats();
    const axisById = new Map();
    const axesOf = (conceptId) => this._axesOf(conceptId, axisById)
      // in binding preference: required axes first, then definition order
      .sort((a, b) => (b.required - a.required) || (a.seq - b.seq));
    const permitted = (axisId, valueId) => {
      const axis = axisById.get(axisId);
      if (!axis) return false;
      for (const r of S.recordRowsOf(g.roots.id, axis.concept)) {
        if (r.target == null || Number(r.fields[g.rootsPos.axisSeq]) !== axis.seq) continue;
        if (r.target === valueId || S.getSet(KIND.descendants, 0, r.target, st).has(valueId)) return true;
      }
      return false;
    };
    return {
      resolve: async (text) => this._part(text),
      // upstream's parser asks two questions of its database, as SQL over its tables: the axes of a
      // code (pc_scale) and whether a value is under a root of an axis (pc_scale_entity)
      all: async (sql, params) => {
        if (/\bFROM pc_scale\b/.test(sql)) return axesOf(params[0]);
        throw new Error('icd11 grammar: an unexpected query of the expression parser');
      },
      get: async (sql, params) => {
        if (/\bpc_scale_entity\b/.test(sql)) return permitted(params[0], params[1]) ? { ok: 1 } : undefined;
        throw new Error('icd11 grammar: an unexpected query of the expression parser');
      },
      translate: (msgId, params) => this.opContext.i18n.translate(msgId, this.opContext.langs, params),
    };
  }

  /** a code (a concept code, or an identifier accepted as a code) as a part of an expression, or null */
  async _part(text) {
    const S = this.store;
    const n = this.normaliseCode(text);
    let row = S.rowForCode(n, this._stats());
    if (!row && S.hasCodeIdentifiers) row = S.identifierAsCode(n, this._stats());
    if (!row) return null;
    const c = this._concept(row.concept_id, row);
    return new Icd11Part(c, await this.classificationCode(c));
  }

  async _locate(code, prefetched = null) {
    const r = await super._locate(code, prefetched);
    if (r.context || typeof code !== 'string' || !/[&/.]/.test(code)) return r;
    // not a code as written: a postcoordinated expression? (null: it does not resolve; an Issue is
    // thrown when it resolves but is wrong: a qualifier on no axis of the code it qualifies)
    const expr = await parseExpression(this._expressionContext(), code);
    return expr ? { context: expr, message: null } : r;
  }

  /** a listed code with the grammar's separators may be an expression: the usual path locates it */
  _plainListedCode(code) { return super._plainListedCode(code) && !/[&/.]/.test(code); }

  async _ensure(context) {
    if (context instanceof ICD11Expression) return context;
    return super._ensure(context);
  }

  async code(context) {
    const c = await this._ensure(context);
    return c instanceof ICD11Expression ? c.canonicalCode : super.code(c);
  }

  async classificationCode(context) {
    const c = await this._ensure(context);
    return c instanceof ICD11Expression ? (c.classificationCode || null) : super.classificationCode(c);
  }

  /** an expression written with entity ids only (in any order) is reported with its classification-code form */
  async reportedClassificationCode(context, code) {
    const c = await this._ensure(context);
    if (!(c instanceof ICD11Expression)) return super.reportedClassificationCode(c, code);
    return c.tokens.every((t) => t.text === t.concept.canonicalCode) ? this.classificationCode(c) : null;
  }

  /** an expression's issues; a plain code's: a required axis is left empty */
  async codeIssues(context, code) {
    const c = await this._ensure(context);
    if (c instanceof ICD11Expression) return c.issues;
    if (!(c instanceof V2Concept) || c.alias) return [];
    return plainCodeIssues(this._expressionContext(), new Icd11Part(c, null), code || c.code);
  }

  /** the display of a part: the concept's display (in a requested language where the file gives one) */
  async _title(part) {
    const c = await this._ensure(part.v2);
    return c ? this._displayOf(c).term || null : null;
  }

  /**
   * An expression's display (cs-icd11.js #expressionDisplay): the members as written, each value in
   * brackets after its code. Its language is the language of its parts' displays where they all
   * have one and the same; else (parts in different languages, or a supplement's display, whose
   * language is not known) the display designation's (_displayLanguageOf)
   * @returns {{text: string, language: string}}
   */
  async _expressionDisplayOf(expr) {
    const languages = new Set();
    const title = async (token) => {
      const c = await this._ensure(token.concept.v2);
      const got = c ? this._displayOf(c) : { term: '', language: null };
      if (!got.term) return token.text;
      languages.add(got.language);
      return got.term;
    };
    const parts = [];
    for (const m of expr.members) {
      let text = await title(m.head);
      for (const t of m.tail) text += ` [${await title(t)}]`;
      parts.push(text);
    }
    const [only] = languages;
    return { text: parts.join(' / '), language: languages.size === 1 && only ? only : this._displayLanguageOf(null) };
  }

  async display(context) {
    const c = await this._ensure(context);
    return c instanceof ICD11Expression ? (await this._expressionDisplayOf(c)).text : super.display(c);
  }

  async definition(context) {
    const c = await this._ensure(context);
    return c instanceof ICD11Expression ? null : super.definition(c);
  }

  async isAbstract(context) {
    const c = await this._ensure(context);
    return c instanceof ICD11Expression ? false : super.isAbstract(c);
  }

  async isInactive(context) {
    const c = await this._ensure(context);
    return c instanceof ICD11Expression ? false : super.isInactive(c);
  }

  async isDeprecated(context) {
    const c = await this._ensure(context);
    return c instanceof ICD11Expression ? false : super.isDeprecated(c);
  }

  async getStatus(context) {
    const c = await this._ensure(context);
    return c instanceof ICD11Expression ? null : super.getStatus(c);
  }

  /** an expression has one designation: its display, in the language of its text */
  async _designations(context, displays, significantOnly) {
    const c = await this._ensure(context);
    if (!(c instanceof ICD11Expression)) return super._designations(c, displays, significantOnly);
    // labelled with the language its text is in, not the one asked for: a request for es of a file
    // whose parts' displays are English is answered in en, and the lookup warns there is no es display
    const { text, language } = await this._expressionDisplayOf(c);
    if (text) displays.addDesignation(true, 'active', language, CodeSystem.makeUseForDisplay(), text);
  }

  async properties(context, names) {
    const c = await this._ensure(context);
    if (!(c instanceof ICD11Expression)) return super.properties(c, names);
    const out = [{ code: 'code', valueCode: c.canonicalCode }];
    if (c.classificationCode) out.push({ code: 'classificationCode', valueCode: c.classificationCode });
    return out;
  }

  async iterator(context) {
    const c = await this._ensure(context);
    if (c instanceof ICD11Expression) return { ids: [], pos: 0, total: 0 };
    return super.iterator(c);
  }

  async subsumesTest(codeA, codeB) {
    const a = await this._ensure(codeA);
    const b = await this._ensure(codeB);
    // an expression has no place in the hierarchy
    if (a instanceof ICD11Expression || b instanceof ICD11Expression) return 'not-subsumed';
    return super.subsumesTest(a, b);
  }

  // ---- filters: no filter selects an expression, and the selections are closed ---------------

  /**
   * the grammar's reason for a located code that a filter does not select (cs-icd11.js filterCheck):
   * `'<code>' is not in the value set`, the code as the classification writes it (its alias of the
   * scheme with alias_parameter), else the concept's code; for an include of one filter (with more,
   * the general reason)
   */
  async _filterLocate(prep, set, code) {
    const r = await this.locate(code);
    if (r.context instanceof ICD11Expression) return `'${r.context.canonicalCode}' is not in the value set`;
    const found = await super._filterLocate(prep, set, code);
    if (found != null || !(r.context instanceof V2Concept) || (set.specs || []).length !== 1) return found;
    const scheme = this.store.aliasParameterScheme;
    const written = (scheme && this.store.aliasValuesOf(scheme, r.context.id)[0]) || r.context.code;
    return `'${written}' is not in the value set`;
  }

  async filterCheck(prep, set, concept) {
    if (concept instanceof ICD11Expression) return false;
    return super.filterCheck(prep, set, concept);
  }

  async filtersNotClosed() { return false; }

  // ---- $lookup ---------------------------------------------------------------------------------

  /**
   * $lookup (cs-icd11.js extendLookup): an expression's code, classificationCode, stem and
   * postcoordination entries; a plain code's properties, then with post-coordination-metadata its
   * axes, unvalued
   */
  async _extendLookup(context, props, params, txParams) {
    const c = await this._ensure(context);
    const meta = !!(txParams && txParams.postCoordinationMetadata);
    if (c instanceof ICD11Expression) {
      if (this._hasProp(props, 'code', true)) this._addCodeProperty(params, 'property', 'code', c.canonicalCode);
      if (c.classificationCode && this._hasProp(props, 'classificationCode', true)) this._addCodeProperty(params, 'property', 'classificationCode', c.classificationCode);
      const root = c.stems[0];
      if (this._hasProp(props, 'stem', true)) {
        params.push({ name: 'property', part: [{ name: 'code', valueCode: 'stem' }, { name: 'value', valueCoding: await this._coding(root.stem.concept) }] });
      }
      if (this._hasProp(props, 'postcoordination', true)) {
        for (const part of await this._postcoordination(c, root, true, meta)) params.push({ name: 'property', part });
      }
      return;
    }
    await super._extendLookup(c, props, params, txParams);
    if (meta && c instanceof V2Concept && this._hasProp(props, 'postcoordination', true)) {
      const axes = this._axesOf(c.id).sort((a, b) => a.seq - b.seq);
      for (const axis of axes) params.push({ name: 'property', part: this._axisEntry(axis, true) });
    }
  }

  /** a part as a Coding of this system, with its display */
  async _coding(part) {
    const c = { system: this.system(), code: part.canonicalCode };
    const label = await this._title(part);
    if (label) c.display = label;
    return c;
  }

  /** the postcoordination entries of a code of an expression (cs-icd11.js #postcoordination) */
  async _postcoordination(expr, st, isRoot, meta) {
    const pos = (t) => expr.tokens.indexOf(t);
    const out = [];
    for (const axis of [...st.axes].sort((a, b) => a.seq - b.seq)) {
      const values = st.bindings.filter((b) => b.axis === axis).map((b) => b.token).sort((a, b) => pos(a) - pos(b));
      if (!meta && values.length === 0) continue;
      const part = this._axisEntry(axis, meta);
      for (const t of values) part.push(await this._valuePart(expr, t, meta));
      out.push(part);
    }
    if (isRoot) {
      // `/` members on no axis of the root still qualify it
      const loose = expr.tokens.filter((t) => t.sep === '/' && !t.axis);
      if (loose.length) {
        const part = [{ name: 'code', valueCode: 'postcoordination' }];
        for (const t of loose) part.push(await this._valuePart(expr, t, meta));
        out.push(part);
      }
    }
    return out;
  }

  /** the start of a postcoordination entry: the axis, and with the metadata its rules (cs-icd11.js #axisEntry) */
  _axisEntry(axis, meta) {
    const sub = (code, value) => ({ name: 'subproperty', part: [{ name: 'code', valueCode: code }, { name: 'value', ...value }] });
    const part = [{ name: 'code', valueCode: 'postcoordination' },
      sub('axis', { valueCoding: { system: SCHEMA_NS, code: axis.axis_name, display: axisLabel(axis.axis_name) } })];
    if (!meta) return part;
    part.push(sub('required', { valueBoolean: !!axis.required }));
    if (axis.allow_multiple) part.push(sub('allowMultipleValues', { valueCoding: { system: ALLOW_MULTIPLE_CS, code: axis.allow_multiple } }));
    if (axis.value_set_uri) part.push(sub('valueSet', { valueString: axis.value_set_uri }));
    return part;
  }

  /** one value subproperty; a `/` member carries its own axes inside it (cs-icd11.js #valuePart) */
  async _valuePart(expr, token, meta) {
    const part = [{ name: 'code', valueCode: 'value' }, { name: 'value', valueCoding: await this._coding(token.concept) }];
    const member = token.sep === '/' ? expr.stems.find((st) => st.stem === token) : null;
    if (member) for (const p of await this._postcoordination(expr, member, false, meta)) part.push({ name: 'subproperty', part: p });
    return { name: 'subproperty', part };
  }
}

class Icd11V2Factory extends SqliteV2Factory {
  static grammar = 'icd11';

  async load() {
    await super.load();
    // the record relations the grammar reads, with the fields it reads: a file without them is refused
    const S = this.store;
    const rel = (spec) => {
      const d = S.catalog.get(spec.relation);
      if (!d || d.shape !== 'record') throw new Error(`${this.file}: the grammar icd11 reads the record relation ${spec.relation}, which the file does not have`);
      const r = fieldPositions(d, spec);
      if (r.missing) throw new Error(`${this.file}: the grammar icd11 reads the field ${r.missing} of ${spec.relation}, which the relation does not have`);
      return { d, pos: r.pos };
    };
    try {
      const axes = rel(AXES);
      const roots = rel(ROOTS);
      this.icd11 = { axes: axes.d, axesPos: axes.pos, roots: roots.d, rootsPos: roots.pos };
    } catch (e) {
      S.close();
      throw e;
    }
  }

  async build(opContext, supplements) {
    this.recordUse();
    return new Icd11V2Provider(opContext, supplements, this);
  }

  /**
   * The file's implicit value sets, then the grammar's: the value set a postcoordinationAxis row
   * names in its field valueSet (a postcoordination scale), as upstream's cs-icd11.js
   * buildKnownValueSet makes it: one include per root of the axis (postcoordinationRoot rows whose
   * axisSeq is the axis's seq, in seq order), each `concept is-a <root>`; named after the system's
   * last path segment, the stem's code and the axis code, titled with the stem's classification code
   * (its alias of the scheme with alias_parameter), else its code
   */
  async buildKnownValueSet(url, version) {
    const vs = await super.buildKnownValueSet(url, version);
    if (vs || !url || (version && version !== this.version())) return vs;
    const S = this.store;
    if (!url.startsWith(`${S.system}/`) && !url.startsWith('http://id.who.int/')) return null;
    const g = this.icd11;
    const stemCode = url.startsWith(`${S.system}/`) && url.includes('/postcoordinationScale/')
      ? url.substring(S.system.length + 1, url.indexOf('/postcoordinationScale/')) : null;
    const stemId = stemCode != null ? S.idOf(stemCode) : null;
    let axis = null;
    if (stemId != null) {
      const r = S.recordRowsOf(g.axes.id, stemId).find((x) => x.fields[g.axesPos.valueSet] === url);
      if (r) axis = { subject: stemId, seq: r.seq, fields: r.fields };
    } else if (stemCode == null) {
      // a URL of another form under S.system or http://id.who.int/: cache non-standard scale URLs once
      if (!this._otherScales) {
        this._otherScales = new Map();
        const pattern = `${S.system}/%/postcoordinationScale/%`;
        for (const r of S.stmt(`SELECT subject_id, seq, fields FROM main.record WHERE relation_id = ? AND active = 1
          AND json_extract(fields, '$[${g.axesPos.valueSet}]') IS NOT NULL
          AND json_extract(fields, '$[${g.axesPos.valueSet}]') NOT LIKE ? ORDER BY subject_id, seq`).all(g.axes.id, pattern)) {
          const fields = JSON.parse(r.fields);
          const u = fields[g.axesPos.valueSet];
          if (u && !this._otherScales.has(u)) this._otherScales.set(u, { subject: r.subject_id, seq: r.seq, fields });
        }
      }
      axis = this._otherScales.get(url) || null;
    }
    if (!axis) return null;
    const stem = S.conceptRows([axis.subject]).get(axis.subject);
    if (!stem) return null;
    const axisName = axis.fields[g.axesPos.axisCode];
    const roots = S.recordRowsOf(g.roots.id, axis.subject).filter((r) => r.target != null && Number(r.fields[g.rootsPos.axisSeq]) === axis.seq);
    const rootCodes = S.conceptRows(roots.map((r) => r.target));
    const scheme = S.aliasParameterScheme;
    const label = (scheme && S.aliasValuesOf(scheme, axis.subject)[0]) || stem.code;
    const slug = `${S.system.split('/').pop()}-${stem.code}-${axisName}`.replace(/\//g, '-');
    return {
      resourceType: 'ValueSet',
      id: `icd11-${slug}`.slice(0, 64),
      url,
      version: this.version(),
      name: `ICD11_${slug.replace(/[^A-Za-z0-9_]/g, '_')}`,
      title: `${axisName} for ${label}`,
      status: 'active',
      experimental: false,
      date: this.version(),
      publisher: 'World Health Organization',
      description: `The values WHO permits on the ${axisName} postcoordination axis of ${label}.`,
      compose: {
        include: roots.filter((r) => rootCodes.has(r.target)).map((r) => ({
          system: S.system,
          version: this.version(),
          filter: [{ property: 'concept', op: 'is-a', value: rootCodes.get(r.target).code }],
        })),
      },
    };
  }
}

module.exports = { Icd11V2Factory, Icd11V2Provider };
