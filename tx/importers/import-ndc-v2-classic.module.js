'use strict';

// FHIRsmith classic NDC db (import-ndc.module.js, served by tx/cs/cs-ndc.js) -> a terminology file.
//
// The file answers what cs-ndc.js answers on the same db. What is read, and how it maps:
//   NDCVersion     the version: the newest row, YYYY-MM-DD written YYYYMMDD (cs-ndc.js
//                  ndcVersionName); release_date is the date.
//   NDCProducts    concepts, in NDCKey order; display `<TradeName> [<Suffix>] (product)`.
//   NDCPackages    concepts after the products, in NDCKey order; display `<TradeName> [<Suffix>],
//                  <Description> (package)`, white space collapsed. Each package's Code11 is an
//                  identifier of the scheme `code11`: resolves 2 (an 11-digit code in its own right,
//                  answered as written) for the package the code means when several packages share
//                  it (Active, then LastSeen newest, then NDCKey: cs-ndc.js's preference), resolves 0
//                  for the others. code11's alias_literals report a code read that way as
//                  code-type `11-digit` with synonym the 10-digit code.
//   Literals       what cs-ndc.js's $lookup lists, under its names: code-type (`product`,
//                  `10-digit`), description (the display), synonym (a package's 11-digit code,
//                  where the code means that package), product (a package's product code), type,
//                  active (`true` / `false`), trade-name, dose-form, route, company (the lookup
//                  tables' names), category, generic; for a package its product's values. `kind`
//                  (`product` / `package`) is for the filter only.
//   NDCProperties  literals by Name: a product's own rows; a package's own rows, then its product's
//                  rows of the names it has none of (cs-ndc.js). literal.seq is the value's place
//                  among the concept's values of the name, in rowid order; a value a concept has
//                  more than once under a name (pharm_class) is each time in the next group_id.
// The reading: concept status from `active` (`false`: inactive); the stored order is products then
// packages by NDCKey (cs-ndc.js's filter and iterator order); $lookup ranks give cs-ndc.js's order
// (the fixed properties, then a package's own NDCProperties names, then the product's, each block in
// the order the rows were written); a name a package and a product both have takes the package's
// rank on a package that has rows of it (compatibility.lookupRankWhenConceptHas, `when` the
// internal literal `package:<name>`, which holds a package's own values of such a name); on a
// package that has none, its product's values keep the product's rank. No expansion_rank: an
// expansion that asks for `*` lists them in the $lookup order, as cs-ndc.js. Each concept has one
// item, its display (en, preferred): cs-ndc.js's one designation.
// The filters are cs-ndc.js's: inactive, kind, category (= and in), code-type.

const fs = require('fs');
const { addCommonOptions, resolveCommonOptions, importAction } = require('./sqlite-v2/cli-options');
const Database = require('../../library/sql/better-sqlite3');
const { BaseTerminologyModule } = require('./tx-import-base');
const { TerminologyBuilder } = require('./sqlite-v2/builder');

const NDC = 'http://hl7.org/fhir/sid/ndc';
// the properties cs-ndc.js reports from the product and package rows, in its $lookup order
// (code-type, then a package's synonym, description, product; then the rest)
const FIXED = ['code-type', 'synonym', 'description', 'product', 'type', 'active', 'trade-name', 'dose-form', 'route',
  'company', 'category', 'generic'];
// where the NDCProperties names start ranking: a package's own names, then its product's
const PACKAGE_RANK = 20;
const PRODUCT_RANK = 30;
// cs-ndc.js NDC_CODE11_PREFERENCE: the package an 11-digit code means
const CODE11_PREFERENCE = 'Active DESC, LastSeen DESC, NDCKey';

/** the version as cs-ndc.js reports it (YYYY-MM-DD as YYYYMMDD) */
function ndcVersionName(version) {
  const s = String(version);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.replace(/-/g, '') : s;
}

function text(v) {
  if (v == null) return '';
  return v instanceof Uint8Array ? Buffer.from(v).toString('utf8') : String(v);
}

function productDisplay(r) {
  const trade = r.TradeName || '', suffix = r.Suffix || '';
  return (suffix ? `${trade} ${suffix} (product)` : `${trade} (product)`).trim();
}

function packageDisplay(r) {
  let d = r.TradeName || '';
  if (r.Suffix) d += ` ${r.Suffix}`;
  if (r.Description) d += `, ${r.Description}`;
  return (d + ' (package)').replace(/\s+/g, ' ').trim();
}

/**
 * The ranks of the NDCProperties names of one block (a package's own, or a product's): the order
 * the rows were written in, from each concept's sequence of names (consecutive names are an edge),
 * topologically, ties by first appearance. Returns {order: [names], against: edge rows the order
 * contradicts (a cycle)}
 */
function blockOrder(names, edges) {
  const indeg = new Map(names.map((n) => [n, 0]));
  const out = new Map(names.map((n) => [n, []]));
  for (const k of edges.keys()) {
    const [a, b] = k.split('\t');
    out.get(a).push(b);
    indeg.set(b, indeg.get(b) + 1);
  }
  const order = [];
  const done = new Set();
  while (order.length < names.length) {
    // the first-seen name with no unplaced predecessor, else (a cycle) the first-seen unplaced one
    let next = names.find((n) => !done.has(n) && indeg.get(n) === 0);
    if (next === undefined) next = names.find((n) => !done.has(n));
    done.add(next);
    order.push(next);
    for (const b of out.get(next)) indeg.set(b, indeg.get(b) - 1);
  }
  const place = new Map(order.map((n, i) => [n, i]));
  let against = 0;
  for (const [k, c] of edges) {
    const [a, b] = k.split('\t');
    if (place.get(a) > place.get(b)) against += c;
  }
  return { order, against };
}

/** @param {object} cfg { source (classic .db), dest, version (default: NDCVersion), overwrite, log } */
async function importNdcV2FromClassic(cfg) {
  const log = cfg.log || console.log;
  if (!fs.existsSync(cfg.source)) throw new Error(`classic NDC db not found: ${cfg.source}`);
  const src = new Database(cfg.source, { readonly: true, fileMustExist: true });
  let b = null;
  try {
    const tables = new Set(src.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name));
    for (const t of ['NDCProducts', 'NDCPackages', 'NDCProductTypes', 'NDCOrganizations', 'NDCDoseForms', 'NDCRoutes', 'NDCVersion']) {
      if (!tables.has(t)) throw new Error(`not a classic NDC db (no ${t} table): ${cfg.source}`);
    }
    const hasProperties = tables.has('NDCProperties');
    const stored = src.prepare('SELECT Version FROM NDCVersion ORDER BY Version DESC LIMIT 1').pluck().get();
    const classicVersion = stored == null ? null : ndcVersionName(stored);
    const version = cfg.version || classicVersion;
    if (!version) throw new Error('no version: pass one (the classic NDCVersion is empty)');
    if (cfg.version && classicVersion && cfg.version !== classicVersion) {
      throw new Error(`version ${cfg.version} given, but the classic db says ${classicVersion}`);
    }
    const releaseDate = /^\d{8}$/.test(version) ? `${version.slice(0, 4)}-${version.slice(4, 6)}-${version.slice(6, 8)}` : null;
    const lookup = (table) => new Map(src.prepare(`SELECT NDCKey k, Name v FROM ${table}`).raw().all());
    const names = { type: lookup('NDCProductTypes'), company: lookup('NDCOrganizations'), doseForm: lookup('NDCDoseForms'), route: lookup('NDCRoutes') };

    b = new TerminologyBuilder(cfg.dest, { overwrite: cfg.overwrite, log, importer: 'ndc-v2-classic' });
    b.addSource(cfg.source);
    b.codeSystem({
      uri: NDC, version, name: 'NDC Codes', title: 'National Drug Code (NDC) Directory',
      description: 'National Drug Code (NDC) Directory', releaseDate, caseSensitive: true, defaultLanguage: 'en',
      resource: { resourceType: 'CodeSystem', id: 'x-ndc', url: NDC, version, status: 'active', content: 'complete' },
    });
    const lit = (code, spec = {}) => b.property({ code, shape: 'literal', fhirType: 'string', ...spec });
    const P = {};
    FIXED.forEach((code, i) => { P[code] = lit(code, { lookupRank: i + 1 }); });
    P.kind = lit('kind', { lookup: 'never', expansion: 'never' });
    const code11 = b.property({ code: 'code11', shape: 'identifier', lookup: 'never', expansion: 'never',
      aliasLiterals: { 'code-type': '11-digit', synonym: '{code}' } });
    const extra = new Map();                     // NDCProperties name -> property id
    const extraProp = (name) => {
      let id = extra.get(name);
      if (id === undefined) extra.set(name, id = lit(name));
      return id;
    };
    const packageOwn = new Map();                // name -> internal `package:<name>` property id
    const ownProp = (name) => {
      let id = packageOwn.get(name);
      if (id === undefined) packageOwn.set(name, id = lit(`package:${name}`, { internal: true }));
      return id;
    };
    // the order the NDCProperties rows were written in, per block: names in first appearance, edges
    const block = [{ names: [], seen: new Set(), edges: new Map() }, { names: [], seen: new Set(), edges: new Map() }];
    const noteSequence = (isPackage, seq) => {
      const k = block[isPackage];
      for (let i = 0; i < seq.length; i++) {
        if (!k.seen.has(seq[i])) { k.seen.add(seq[i]); k.names.push(seq[i]); }
        if (i > 0) { const e = seq[i - 1] + '\t' + seq[i]; k.edges.set(e, (k.edges.get(e) || 0) + 1); }
      }
    };
    // a concept's NDCProperties rows: [[name, value], ...] -> literals with seq per name; a value
    // repeated under a name (cs-ndc.js lists each row) goes in the next group, so the rows stay apart
    const writeExtras = (c, rows) => {
      const seqOf = new Map(), repeats = new Map();
      for (const [name, value] of rows) {
        const s = seqOf.get(name) || 0;
        seqOf.set(name, s + 1);
        const k = name + '\t' + value, group = repeats.get(k) || 0;
        repeats.set(k, group + 1);
        if (group) stats.repeatedValues++;
        b.literal(c, extraProp(name), value, { seq: s, group });
      }
    };
    // a block's distinct names in row order (each name once, where it first appears)
    const sequence = (rows) => { const s = []; for (const [n] of rows) if (s[s.length - 1] !== n) s.push(n); return s; };
    const props = hasProperties
      ? src.prepare('SELECT Name, Value FROM NDCProperties WHERE IsPackage = ? AND NDCKey = ? ORDER BY rowid').raw() : null;
    const propsOf = (isPackage, key) => (props ? props.all(isPackage, key).map(([n, v]) => [n, text(v).trim()]).filter(([, v]) => v) : []);
    const common = (c, r) => {
      b.literal(c, P.type, names.type.get(r.Type));
      b.literal(c, P.active, r.Active === 1 ? 'true' : 'false');
      b.literal(c, P['trade-name'], r.TradeName);
      b.literal(c, P['dose-form'], names.doseForm.get(r.DoseForm));
      b.literal(c, P.route, names.route.get(r.Route));
      b.literal(c, P.company, names.company.get(r.Company));
      b.literal(c, P.category, r.Category);
      b.literal(c, P.generic, text(r.Generics));
    };
    const stats = { products: 0, packages: 0, code11Shared: 0, code11NotMeant: 0, propertyRows: 0, productRowsOnPackages: 0, repeatedValues: 0 };

    let place = 0;                               // the stored order: products, then packages, by NDCKey
    const productCode = new Map();               // product NDCKey -> code
    await b.stage('read NDCProducts', async () => {
      for (const r of src.prepare(`SELECT NDCKey, Code, Active, Type, TradeName, Suffix, DoseForm, Route, Company, Category, Generics
          FROM NDCProducts ORDER BY NDCKey`).iterate()) {
        const display = productDisplay(r);
        const c = b.concept(r.Code, { active: r.Active === 1, display, sortKey: place++ });
        productCode.set(r.NDCKey, r.Code);
        b.literal(c, P['code-type'], 'product');
        b.literal(c, P.description, display);
        common(c, r);
        b.literal(c, P.kind, 'product');
        const own = propsOf(0, r.NDCKey);
        noteSequence(0, sequence(own));
        writeExtras(c, own);
        stats.propertyRows += own.length;
        b.item(c, { language: 'en', text: display, preferred: true });
        stats.products++;
      }
      return stats.products;
    });

    await b.stage('read NDCPackages', async () => {
      // the package each shared 11-digit code means
      const meant = new Map(src.prepare(`SELECT Code11, NDCKey FROM NDCPackages WHERE Code11 IN
          (SELECT Code11 FROM NDCPackages GROUP BY Code11 HAVING count(*) > 1) ORDER BY Code11, ${CODE11_PREFERENCE}`).raw().all().reverse());
      stats.code11Shared = meant.size;
      for (const r of src.prepare(`SELECT pkg.NDCKey, pkg.ProductKey, pkg.Code, pkg.Code11, pkg.Active, pkg.Description,
            p.TradeName, p.Suffix, p.Type, p.DoseForm, p.Route, p.Company, p.Category, p.Generics
          FROM NDCPackages pkg JOIN NDCProducts p ON p.NDCKey = pkg.ProductKey ORDER BY pkg.NDCKey`).iterate()) {
        const display = packageDisplay(r);
        const c = b.concept(r.Code, { active: r.Active === 1, display, sortKey: place++ });
        const means = r.Code11 && (!meant.has(r.Code11) || meant.get(r.Code11) === r.NDCKey);
        b.literal(c, P['code-type'], '10-digit');
        if (means) b.literal(c, P.synonym, r.Code11);
        b.literal(c, P.description, display);
        b.literal(c, P.product, productCode.get(r.ProductKey));
        common(c, r);
        b.literal(c, P.kind, 'package');
        if (r.Code11) {
          b.identifier(code11, r.Code11, c, { resolves: means ? 2 : 0 });
          if (!means) stats.code11NotMeant++;
        }
        const own = propsOf(1, r.NDCKey);
        noteSequence(1, sequence(own));
        // a name its product's rows have too: the package's own values, kept apart (internal), for
        // the rank of the name on a package that has them
        for (const [n, v] of own) if (block[0].seen.has(n)) b.literal(c, ownProp(n), v);
        const have = new Set(own.map(([n]) => n));
        const inherited = propsOf(0, r.ProductKey).filter(([n]) => !have.has(n));
        writeExtras(c, own.concat(inherited));
        stats.propertyRows += own.length;
        stats.productRowsOnPackages += inherited.length;
        b.item(c, { language: 'en', text: display, preferred: true });
        stats.packages++;
      }
      return stats.packages;
    });

    // $lookup ranks of the NDCProperties names: a package's own block, then the product's
    const pkgOrder = blockOrder(block[1].names, block[1].edges);
    const prodOrder = blockOrder(block[0].names, block[0].edges);
    stats.propertyOrderConflicts = pkgOrder.against + prodOrder.against;
    const productBase = Math.max(PRODUCT_RANK, PACKAGE_RANK + pkgOrder.order.length);
    const rankOf = new Map();
    pkgOrder.order.forEach((n, i) => rankOf.set(n, PACKAGE_RANK + i));
    const rows = [];
    const compat = [];
    prodOrder.order.forEach((n, i) => {
      if (rankOf.has(n)) compat.push({ property: n, rank: rankOf.get(n), when: `package:${n}` });
      rankOf.set(n, productBase + i);
    });
    for (const [n, r] of rankOf) rows.push({ code: n, lookupRank: r });
    b.reading({
      meta: {
        conceptStatus: [{ property: 'active', values: { false: ['inactive'] } }],
        order: { expansion: ['stored'], literals: ['property-id', 'stored', 'value'] },
        version: { match: 'prefix' },
        ...(compat.length ? { compatibility: { lookupRankWhenConceptHas: compat } } : {}),
      },
      rows,
      filters: [
        { code: 'inactive', operators: ['='], reads: 'inactive', allowedValues: ['true', 'false'] },
        { code: 'kind', operators: ['='], reads: 'kind', allowedValues: ['product', 'package'], valueCase: 'exact' },
        { code: 'category', operators: ['=', 'in'], reads: 'category', valueCase: 'exact' },
        { code: 'code-type', operators: ['='], reads: 'code-type', allowedValues: ['10-digit', '11-digit', 'product'], valueCase: 'exact' },
      ],
    });
    // the stored order (rank, ids) and the whole-system walk: the order the concepts arrived in
    b.setMeta('derived-by-importer', [{ table: 'ix_order', name: 'walk' }, { table: 'ix_order', name: 'rank' }, { table: 'ix_order', name: 'ids' }]);
    b.deriveIndexes((db, { n, idOf }) => writeStoredOrder(db, n, idOf));
    return b.finish(stats);
  } catch (e) {
    // the stage and build files go; an existing destination is left as it was
    if (b) b.abort();
    throw e;
  } finally {
    src.close();
  }
}

/** ix_order rank / ids / walk: concept handle order (arrival = products then packages, by NDCKey) */
function writeStoredOrder(db, n, idOf) {
  const { writeOrderArray, writeActiveOrder } = require('./sqlite-v2/indexes');
  const rank = new Uint32Array(n + 1), ids = new Uint32Array(n + 1);
  const walk = new Uint32Array(n);
  for (let i = 0; i < n; i++) { rank[idOf[i]] = i; ids[i] = idOf[i]; walk[i] = idOf[i]; }
  walk.reached = n;
  db.exec('BEGIN');
  db.prepare("DELETE FROM main.ix_order WHERE name IN ('rank', 'ids', 'walk')").run();
  const ins = db.prepare('INSERT INTO main.ix_order VALUES (?, ?, ?)');
  writeOrderArray(db, 'rank', rank, ins);
  writeOrderArray(db, 'ids', ids, ins);
  writeOrderArray(db, 'walk', walk, ins);
  writeActiveOrder(db);
  db.exec('COMMIT');
}

class NdcV2ClassicModule extends BaseTerminologyModule {
  getName() { return 'ndc-v2-classic'; }
  getDescription() { return 'FHIRsmith classic NDC db -> SQLite terminology file (sqlite-v2 provider)'; }
  getSupportedFormats() { return ['sqlite']; }

  registerCommands(cmd) {
    const version = { arg: 'version', help: 'checked against the classic NDCVersion (default: its version, as YYYYMMDD)', oldFlag: 'ndc-version' };
    addCommonOptions(cmd.command('import')
      .description('Convert a classic FHIRsmith NDC .db into a terminology file')
      .requiredOption('-s, --source <file>', 'classic NDC .db (made by tx-import ndc)')
      .requiredOption('-d, --dest <file>', 'destination .db'), version)
      .action(importAction(this, async (o) => {
        const c = await resolveCommonOptions(o, version);
        const s = await importNdcV2FromClassic({ source: o.source, dest: o.dest, version: c.version,
          overwrite: c.overwrite, log: (m) => this.logInfo(m) });
        this.logSuccess(`${s.concepts.toLocaleString()} concepts -> ${o.dest}`);
      }));
  }
}

module.exports = { NdcV2ClassicModule, importNdcV2FromClassic };
