//
// The tx module's caches: the text index store, the cache registry, and the caches page
//
// - prepareTextIndexes: the text indexes of the code systems and supplements loaded as the
//   server starts, kept in SQLite between runs (library/text-index-store.js)
// - registerCaches: every cache the module keeps, in a CacheRegistry, and the memory guard
//   told how to empty them (the client caches last)
// - buildCachesPage: the /caches page - what each cache holds, and (for the server's
//   administrators) emptying them
//

const path = require('path');
const escape = require('escape-html');
const { CacheRegistry } = require('./cache-registry');
const { TextIndexStore } = require('./library/text-index-store');
const { SupplementTextIndex } = require('./library/supplement-text-index');
const { libraryFilterMemos } = require('./library/filter-memo');
const { setCache: sqliteV2Sets } = require('./sqlite-v2/set-cache');
const { keptResults: sqliteV2EclResults } = require('./sqlite-v2/sct-main-ecl');
const sqliteV2Settings = require('./sqlite-v2/settings').settings;
const { storesOpen: sqliteV2Stores } = require('./sqlite-v2/store');
const { hasMemoryTextIndex, dropMemoryTextIndex } = require('./cs/cs-cs');
const { ResourceCache } = require('./operation-context');
const regexUtilities = require('../library/utils/regex-utilities');
const memoryGuard = require('../library/monitor/memory-guard');

const TEXT_INDEX_FILE = path.join('text-indexes', 'text-indexes.db');

/**
 * Each CodeSystem resource the endpoints hold (each object once)
 * @param {Object[]} endpoints - TXModule.endpoints
 * @returns {Object[]}
 */
function loadedCodeSystems(endpoints) {
  const seen = new Set();
  for (const endpoint of endpoints) {
    const map = endpoint.provider && endpoint.provider.codeSystems;
    if (!map) {
      continue;
    }
    for (const cs of map.values()) {
      if (cs && cs.jsonObj && typeof cs.getAllConcepts === 'function') {
        seen.add(cs);
      }
    }
  }
  return [...seen];
}

/**
 * Each value set provider (each once): the library's and the endpoints'
 */
function valueSetProviders(library, endpoints) {
  const seen = new Set(library && library.valueSetProviders ? library.valueSetProviders : []);
  for (const endpoint of endpoints) {
    for (const vsp of (endpoint.provider && endpoint.provider.valueSetProviders) || []) {
      seen.add(vsp);
    }
  }
  return [...seen];
}

/**
 * Whether the text index store is used, and where it is (modules.tx.textIndexStore): false for
 * not used, true for the usual file, or the file to use (a path, relative to the terminology
 * cache folder unless absolute). The store belongs to one server: each start deletes the
 * indexes it didn't use, so two servers (or a server and the tests) sharing one file build and
 * delete each other's indexes, and deleting is slow. When the configuration doesn't say, the
 * FHIRSMITH_TEXT_INDEX_STORE environment variable does ("false" or "off": not used; anything
 * else: the file), and without that it is used
 * @param {boolean|string|undefined} configured
 * @param {string|undefined} env
 * @returns {boolean|string}
 */
function textIndexStoreSetting(configured, env) {
  let value = configured;
  if (value === undefined || value === null) {
    value = typeof env === 'string' && env.trim() !== '' ? env.trim() : true;
  }
  if (typeof value === 'string') {
    const lower = value.toLowerCase();
    if (lower === 'false' || lower === 'off') {
      return false;
    }
    if (lower === 'true' || lower === 'on') {
      return true;
    }
    return value;
  }
  return value !== false;
}

/**
 * Open the text index store and find or build the index of every code system and supplement the
 * endpoints loaded; then (unless read only) delete the indexes nothing uses any more. If the
 * store can't be opened, the indexes are built in memory as they are needed, as before
 * @param {Object} tx - the TXModule
 * @returns {Promise<TextIndexStore|null>}
 */
async function prepareTextIndexes(tx) {
  const setting = textIndexStoreSetting(tx.config.textIndexStore, process.env.FHIRSMITH_TEXT_INDEX_STORE);
  if (setting === false) {
    tx.log.info('Text indexes are built in memory as they are needed: the text index store is not used (textIndexStore)');
    return null;
  }
  const file = path.resolve(tx.library.cacheFolder, typeof setting === 'string' ? setting : TEXT_INDEX_FILE);
  const readOnly = tx.config.clusterRole === 'tx-worker';
  let store;
  try {
    store = new TextIndexStore(file, { readOnly, log: tx.log }).open();
  } catch (e) {
    tx.log.warn(`Text indexes are built in memory as they are needed: unable to open ${file}: ${e.message}`);
    return null;
  }
  const items = [];
  for (const cs of loadedCodeSystems(tx.endpoints)) {
    if (cs.jsonObj.content === 'supplement') {
      items.push({
        object: cs, kind: 'supplement', url: cs.url, version: cs.version,
        lang: SupplementTextIndex.indexLanguage(cs, 'en'), size: SupplementTextIndex.sizeOf(cs),
        fill: sink => SupplementTextIndex.fill(cs, 'en', sink)
      });
    } else {
      const csLang = cs.langCode()?.toString() || 'en';
      items.push({
        object: cs, kind: 'cs', url: cs.url, version: cs.version, lang: csLang, size: cs.getAllConcepts().length,
        fill: sink => TextIndexStore.fillCodeSystem(cs.getAllConcepts(), csLang, sink)
      });
    }
  }
  const start = Date.now();
  tx.log.info(`Text indexes: looking for ${items.length} code systems and supplements in ${file}${readOnly ? ' (read only)' : ''}`);
  try {
    const result = await store.prepare(items);
    const dropped = store.finish();
    const s = store.summary();
    tx.log.info(`Text indexes ready in ${((Date.now() - start) / 1000).toFixed(1)} s: ${result.objects} code systems and supplements use ` +
      `${result.kept + result.built} indexes (${result.kept} from earlier runs, ${result.built} built now; ${dropped} no longer used deleted); ` +
      `${s.indexes} indexes, ${s.names} names, ${(s.bytes / 1024 / 1024).toFixed(1)} MB`);
  } catch (e) {
    tx.log.error(`Text indexes: ${e.message} - those not ready are built in memory as they are needed`);
  }
  return store;
}

/**
 * Register every cache the module keeps, and tell the memory guard how to empty those of the
 * endpoints and the process (the client caches last)
 * @param {Object} tx - the TXModule
 * @returns {CacheRegistry}
 */
function registerCaches(tx) {
  const registry = new CacheRegistry();
  const endpoints = tx.endpoints;
  const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

  // ---- the endpoints' caches
  let budgetShown = false;
  for (const e of endpoints) {
    const ec = e.expansionCache;
    const showBudget = !budgetShown;
    budgetShown = true;
    registry.add({
      name: 'Expansion cache', scope: e.path, kind: 'cache',
      count: () => ec.cache.size,
      held: () => ec.codeCount(),
      heldUnit: 'codes',
      detail: () => `${ec.codeCount()} codes` + (showBudget ? `; all endpoints together: ${ec.budget.total} of ${ec.budget.maxCodes} codes` : ''),
      limit: `${ec.maxSize} entries, min ${ec.minCacheTimeMs} ms; a budget of codes shared by every endpoint (expansionCacheSize, expansionCacheMinMs, expansionCacheMaxCodes)`,
      clear: () => { ec.clearAll(); return null; }
    });
    const rc = e.resourceCache;
    const shared = rc.constructor !== ResourceCache;
    registry.add({
      name: shared ? 'Client caches (cache-ids, shared, on disk)' : 'Client caches (cache-ids)', scope: e.path, kind: 'client',
      count: () => rc.size(),
      held: () => rc.conceptCount(),
      heldUnit: 'concepts',
      detail: () => `${rc.conceptCount()} concepts` + (shared ? '; in a SQLite file the processes share: not this process\'s memory' : ''),
      limit: `${rc.maxConceptsPerCache} concepts a cache, ${rc.maxTotalConcepts} in all; idle ones dropped after ${tx.config.cacheTimeout || 30} min`,
      // the shared cache is the other processes' too, and isn't held in memory
      clear: shared ? null : () => { rc.clearAll(); return null; }
    });
  }

  // ---- the process's caches
  const xml = require('./xml/xml-base').FhirXmlBase.fragmentCache;
  if (xml) {
    registry.add({
      name: 'XML (and JSON) of large arrays', scope: 'process', kind: 'cache',
      count: () => xml.size,
      held: () => Math.round(xml.bytes / 1024 / 1024 * 10) / 10,
      heldUnit: 'MB',
      detail: () => `${mb(xml.bytes)} of text`,
      limit: `${mb(xml.budgetBytes)} (xmlCacheMB)`,
      clear: () => xml.clear()
    });
  }
  if (tx.rawUploadCache) {
    const ruc = tx.rawUploadCache;
    registry.add({
      name: 'Uploaded inline resources (Parameters)', scope: 'process', kind: 'cache',
      count: () => ruc.size,
      held: () => Math.round(ruc.bytes / 1024 / 1024 * 10) / 10,
      heldUnit: 'MB',
      detail: () => `${mb(ruc.bytes)} of raw JSON (~2.1x on heap); used ${ruc.hits} times, parsed ${ruc.misses}`,
      limit: `${mb(ruc.budgetBytes)} of raw JSON (~${mb(ruc.budgetBytes * 2.1)} on heap) (rawUploadCacheMB)`,
      clear: () => ruc.clear()
    });
  }
  registry.add({
    name: 'Stored sets read (sqlite-v2 code systems)', scope: 'process', kind: 'cache',
    count: () => sqliteV2Sets.size,
    held: () => Math.round(sqliteV2Sets.bytes / 1024 / 1024 * 10) / 10,
    heldUnit: 'MB',
    detail: () => `${mb(sqliteV2Sets.bytes)} (as stored, and their entries); used ${sqliteV2Sets.stats.hits} times, read ${sqliteV2Sets.stats.misses}`,
    limit: `${sqliteV2Settings.setCacheMB} MB (tx/sqlite-v2/settings.js)`,
    clear: () => {
      sqliteV2Sets.clear();
      return null;
    }
  });
  // what the sqlite-v2 files' stores keep in memory besides their sets: the indexes SNOMED CT's
  // {{ + HISTORY }} supplements are answered from (one for each history reference set of a
  // file, built when first used and kept), and, only for a file built before the mapping index
  // (mapping_system_code), an index of its mappings for each target system translated to
  const historyStats = () => sqliteV2Stores().map(s => s.historyIndexStats());
  registry.add({
    name: 'SNOMED CT history indexes (ECL history supplements)', scope: 'process', kind: 'cache',
    count: () => historyStats().reduce((n, s) => n + s.count, 0),
    held: () => Math.round(historyStats().reduce((n, s) => n + s.bytes, 0) / 1024 / 1024 * 10) / 10,
    heldUnit: 'MB',
    detail: () => {
      const files = sqliteV2Stores().filter(s => s.historyIndexStats().count > 0).map(s => path.basename(s.file));
      return files.length ? `for ${[...new Set(files)].join(', ')}; each is built again when next needed` : null;
    },
    limit: 'one for each history reference set of each file; no limit',
    clear: () => sqliteV2Stores().reduce((n, s) => n + s.dropHistoryIndexes(), 0)
  });
  const mappingStats = () => sqliteV2Stores().map(s => s.mappingIndexStats());
  registry.add({
    name: 'Mapping indexes (terminology files without the mapping index)', scope: 'process', kind: 'cache',
    count: () => mappingStats().reduce((n, s) => n + s.count, 0),
    held: () => mappingStats().reduce((n, s) => n + s.entries, 0),
    heldUnit: 'ids and codes',
    detail: () => {
      const files = sqliteV2Stores().filter(s => s.mappingIndexStats().count > 0).map(s => path.basename(s.file));
      return files.length ? `for ${[...new Set(files)].join(', ')}: re-import these with tx-import, and they need no index in memory` : null;
    },
    limit: 'one for each target system of each file, of at most 200,000 mappings',
    clear: () => {
      for (const s of sqliteV2Stores()) {
        s.dropMappingIndexes();
      }
      return null;
    }
  });
  if (tx.metadataHandler) {
    const mh = tx.metadataHandler;
    registry.add({
      name: 'Capability statements (/metadata)', scope: 'process', kind: 'cache',
      count: () => mh.cacheStats().statements,
      held: () => Math.round(mh.cacheStats().bytes / 1024 * 10) / 10,
      heldUnit: 'KB',
      detail: () => {
        const s = mh.cacheStats();
        return `${s.responses} responses made from them (one for each format asked for)`;
      },
      limit: 'a CapabilityStatement and a TerminologyCapabilities for each endpoint',
      clear: () => {
        const { bytes } = mh.cacheStats();
        mh.clearCache();
        return bytes;
      }
    });
  }
  for (const vsp of valueSetProviders(tx.library, endpoints)) {
    if (typeof vsp._recentValueSets === 'function') {
      const label = typeof vsp.sourcePackage === 'function' ? vsp.sourcePackage() : 'VSAC';
      registry.add({
        name: `Recently read value sets (${label})`, scope: 'process', kind: 'cache',
        count: () => (vsp._recent ? vsp._recent.size : 0),
        held: () => (vsp._recent ? Math.round(vsp._recent.bytes / 1024 / 1024 * 10) / 10 : 0),
        heldUnit: 'MB',
        detail: () => (vsp._recent ? `${mb(vsp._recent.bytes)} of stored JSON (parsed, they take several times that)` : null),
        limit: `${vsp.valueSetCacheMB} MB of stored JSON (valueSetCacheMB)`,
        clear: () => {
          if (vsp._recent) {
            vsp._recent.clear();
          }
          return null;
        }
      });
    }
  }
  if (tx.ecosystemResolver) {
    const er = tx.ecosystemResolver;
    registry.add({
      name: 'What the ecosystem registry and servers said', scope: 'process', kind: 'cache',
      count: () => er.cacheCount(),
      detail: () => Object.entries(er.cacheSizes()).map(([n, v]) => `${n} ${v}`).join(', '),
      limit: 'answers 10,000, each of the others 1,000; each good for an hour, and kept (and refreshed) while used',
      id: 'ecosystem',
      list: () => ({ columns: ['Cache', 'Key', 'Age (s)', 'What it says'], rows: er.cacheEntries() }),
      clear: () => { er.clearCaches(); return null; }
    });
  }
  if (tx.languages && tx.languages.parsed instanceof Map) {
    const langs = tx.languages;
    registry.add({
      name: 'Parsed language tags', scope: 'process', kind: 'cache',
      count: () => langs.parsed.size,
      detail: () => {
        const tags = new Set([...langs.parsed.keys()].map(k => k.substring(k.indexOf(':') + 1)));
        const folded = new Set([...tags].map(t => t.toLowerCase()));
        return `${tags.size} different tags (${folded.size} ignoring case); a tag parsed with different options is kept for each`;
      },
      id: 'language-tags',
      list: () => ({
        columns: ['Tag', 'Options', 'Parsed as'],
        rows: [...langs.parsed.entries()].map(([k, lang]) => {
          const i = k.indexOf(':');
          const opts = k.substring(0, i);
          return [k.substring(i + 1), [opts.includes('i') ? 'case insensitive' : '', opts.includes('c') ? 'combinations checked' : ''].filter(x => x).join(', '),
            lang && typeof lang.toString === 'function' ? lang.toString() : ''];
        })
      }),
      limit: `${langs.maxParsed} (languageTagCacheSize)`,
      clear: () => { langs.parsed.clear(); return null; }
    });
  }
  registry.add({
    name: 'Compiled regular expressions', scope: 'process', kind: 'cache',
    count: () => regexUtilities._cache.size,
    limit: '1000',
    clear: () => { regexUtilities._cache.clear(); return null; }
  });
  if (tx.usageTracker) {
    const ut = tx.usageTracker;
    registry.add({
      name: 'Usage tracker (the usage-count expansion property)', scope: 'process', kind: 'cache',
      count: () => ut.codes,
      detail: () => (ut.enabled ? `${ut.map.size} code systems; counted from the value sets at startup, then from valid $validate-code codings - kept`
        : 'off: nothing uses the counts yet (usage-count is 0)'),
      limit: `${ut.maxCodes} codes`
    });
  }

  // ---- built as it is used, and kept with what was loaded as the server started
  registry.add({
    name: 'Filter results on package value sets', scope: 'process', kind: 'cache',
    count: () => libraryFilterMemos.size,
    held: () => libraryFilterMemos.total,
    heldUnit: 'concepts',
    detail: () => `${libraryFilterMemos.total} concepts: one result for each filter, for each code system version (and, for SNOMED CT display regexes, language) it was resolved against`,
    limit: `${libraryFilterMemos.maxConcepts} concepts (filterMemoMaxConcepts); on client value sets, they count against the client cache`,
    clear: () => { libraryFilterMemos.clear(); return null; }
  });
  registry.add({
    name: 'ECL results (SNOMED CT)', scope: 'process', kind: 'cache',
    count: () => sqliteV2EclResults.size,
    held: () => sqliteV2EclResults.total,
    heldUnit: 'concepts',
    detail: () => `${sqliteV2EclResults.total} concepts: what each ECL expression the sqlite-v2 engine hands to main's ECL evaluated to, for each file; used ${sqliteV2EclResults.hits} times`,
    limit: `${sqliteV2EclResults.maxConcepts} concepts (eclCacheMaxConcepts)`,
    clear: () => { sqliteV2EclResults.clear(); return null; }
  });
  registry.add({
    name: 'Text indexes in memory (code systems)', scope: 'process', kind: 'content',
    count: () => loadedCodeSystems(endpoints).filter(cs => hasMemoryTextIndex(cs)).length,
    detail: () => 'those not in the text index store',
    limit: 'the code systems loaded',
    clear: () => {
      for (const cs of loadedCodeSystems(endpoints)) {
        dropMemoryTextIndex(cs);
      }
      return null;
    }
  });
  registry.add({
    name: 'Text indexes in memory (supplements)', scope: 'process', kind: 'content',
    count: () => SupplementTextIndex.memoryCount(loadedCodeSystems(endpoints)),
    detail: () => 'those not in the text index store',
    limit: 'the supplements loaded',
    clear: () => {
      SupplementTextIndex.clearMemory(loadedCodeSystems(endpoints));
      return null;
    }
  });
  if (tx.textIndexStore) {
    const store = tx.textIndexStore;
    registry.add({
      name: 'Text index store (SQLite, kept between runs)', scope: 'process', kind: 'content',
      count: () => store.summary().indexes,
      detail: () => {
        const s = store.summary();
        return `${s.names} names, ${mb(s.bytes)} on disk (built at startup${store.readOnly ? ' by the master' : ''}: not memory, and not emptied)`;
      },
      limit: 'the code systems and supplements loaded at startup'
    });
  }

  // the memory guard empties the caches of the endpoints and the process, the client caches last
  for (const c of registry.caches) {
    if (!c.clear || c.kind === 'content') {
      continue;
    }
    memoryGuard.addReliever(`${c.name} (${c.scope})`, () => {
      if (c.count() === 0) {
        return 0;
      }
      const freed = c.clear();
      return typeof freed === 'number' && freed > 0 ? freed : null;
    }, { last: c.kind === 'client' });
  }
  return registry;
}

const KIND_NAMES = {
  cache: 'Endpoint and process caches',
  content: 'Kept with loaded content',
  client: 'Client caches'
};

const gb = (b) => (b == null ? '-' : (b / 1024 / 1024 / 1024).toFixed(2) + ' GB');
const num = (v) => (v == null ? '-' : Number(v).toLocaleString('en-US'));

/**
 * One process's caches, in full: each cache with its entries, detail and limit
 */
/**
 * A cache's name, linked to its entries when it lists them
 */
function cacheName(r) {
  return r.id ? `<a href="caches?show=${encodeURIComponent(r.id)}">${escape(r.name)}</a>` : escape(r.name);
}

function processTables(report) {
  let html = '';
  for (const kind of ['cache', 'content', 'client']) {
    const rows = report.filter(r => r.kind === kind);
    if (rows.length === 0) {
      continue;
    }
    html += `<h4>${escape(KIND_NAMES[kind])}</h4>\n`;
    html += '<table class="grid"><tr><th>Cache</th><th>Scope</th><th>Entries</th><th>Holds</th><th>Detail</th><th>Limit</th></tr>\n';
    for (const r of rows) {
      html += `<tr><td>${cacheName(r)}${r.clearable ? '' : ' <i>(not emptied)</i>'}</td><td>${escape(r.scope)}</td>` +
        `<td style="text-align: right">${num(r.entries)}</td><td style="text-align: right">${r.heldUnit && r.held != null ? `${num(r.held)} ${escape(r.heldUnit)}` : ''}</td>` +
        `<td>${escape(r.detail || '')}</td><td>${escape(r.limit || '')}</td></tr>\n`;
    }
    html += '</table>\n';
  }
  return html;
}

/**
 * The content of the caches page
 * @param {Object} opts
 * @param {Object} opts.answer - library/cluster/cluster-caches.js ask(): {cluster, note, results: [{code, name, role,
 *   result: TXModule.localCaches(), or error}]}
 * @param {string|null} opts.message - the outcome of an action, in words (or null)
 * @param {boolean} opts.isAdmin - whether the request is from one of the server's administrators (library/security/auth)
 * @param {string} [opts.csrf] - the session's CSRF token, for the form
 * @param {string} [opts.loginUrl] - where to log in
 * @returns {string} HTML
 */
function buildCachesPage({ answer, message, isAdmin, csrf = '', loginUrl = '/auth/login' }) {
  const procs = answer.results;
  const label = (p) => (p.result ? p.result.process : `${p.name || p.code}`);
  const several = procs.length > 1;
  let html = '<h2>Caches</h2>\n';
  html += `<p>What the terminology server keeps as it is used, ${answer.cluster ? `in each of its ${procs.length} processes` : 'in this process'}.` +
    (answer.note ? ` ${escape(answer.note)}.` : '') + '</p>\n';
  if (message) {
    html += `<p><strong>${escape(message)}</strong></p>\n`;
  }

  // the processes, and their memory
  const acted = procs.some(p => p.result && p.result.memory.before != null);
  html += '<table class="grid"><tr><th>Process</th><th>RSS</th>' + (acted ? '<th>RSS before</th><th>Emptied (entries)</th>' : '') +
    '<th>JS heap used</th><th>JS heap</th><th>Outside the heap</th></tr>\n';
  for (const p of procs) {
    if (!p.result) {
      html += `<tr><td>${escape(label(p))}</td><td colspan="${acted ? 6 : 4}">${escape(p.error || 'no answer')}</td></tr>\n`;
      continue;
    }
    const m = p.result.memory;
    const emptied = p.result.cleared ? p.result.cleared.reduce((t, c) => t + (c.entries || 0), 0) : null;
    html += `<tr><td>${escape(label(p))}</td><td>${gb(m.rss)}</td>` + (acted ? `<td>${gb(m.before)}</td><td style="text-align: right">${num(emptied)}</td>` : '') +
      `<td>${gb(m.heapUsed)}</td><td>${gb(m.heapTotal)}</td><td>${gb(m.external)}</td></tr>\n`;
  }
  html += '</table>\n';

  // each cache, with its entries in each process (and the total)
  const answered = procs.filter(p => p.result);
  if (several && answered.length > 0) {
    const rows = new Map(); // kind|name|scope -> {kind, name, scope, clearable, counts: Map(process index -> entries)}
    answered.forEach((p, i) => {
      for (const r of p.result.report) {
        const key = `${r.kind}|${r.name}|${r.scope}`;
        if (!rows.has(key)) {
          rows.set(key, { kind: r.kind, name: r.name, scope: r.scope, clearable: r.clearable, id: r.id, counts: new Map(), held: new Map(), heldUnit: null });
        }
        rows.get(key).counts.set(i, r.entries);
        if (r.held != null && r.heldUnit) {
          rows.get(key).held.set(i, r.held);
          rows.get(key).heldUnit = r.heldUnit;
        }
      }
    });
    for (const kind of ['cache', 'content', 'client']) {
      const list = [...rows.values()].filter(r => r.kind === kind);
      if (list.length === 0) {
        continue;
      }
      html += `<h3>${escape(KIND_NAMES[kind])}</h3>\n`;
      html += '<table class="grid"><tr><th>Cache</th><th>Scope</th>' +
        answered.map(p => `<th>${escape(p.code || label(p))}</th>`).join('') + '<th>Total</th></tr>\n';
      for (const r of list) {
        let total = 0;
        let totalHeld = 0;
        // how much it holds (codes, concepts, MB), under the entries
        const held = (v) => (r.heldUnit && v != null ? `<br/><small>${num(v)} ${escape(r.heldUnit)}</small>` : '');
        const cells = answered.map((p, i) => {
          const v = r.counts.get(i);
          total += v || 0;
          totalHeld += r.held.get(i) || 0;
          return `<td style="text-align: right">${num(v)}${held(r.held.get(i))}</td>`;
        }).join('');
        html += `<tr><td>${cacheName(r)}${r.clearable ? '' : ' <i>(not emptied)</i>'}</td><td>${escape(r.scope)}</td>${cells}` +
          `<td style="text-align: right"><strong>${num(total)}</strong>${held(r.heldUnit ? Math.round(totalHeld * 10) / 10 : null)}</td></tr>\n`;
      }
      html += '</table>\n';
    }
    html += '<h3>Each process</h3>\n';
    for (const p of answered) {
      html += `<details><summary>${escape(label(p))}</summary>\n${processTables(p.result.report)}</details>\n`;
    }
  } else if (answered.length === 1) {
    html += processTables(answered[0].result.report);
  }

  html += '<h3>Empty the caches</h3>\n';
  if (!isAdmin) {
    html += `<p>The server's administrators can empty the caches: <a href="${escape(loginUrl)}">log in</a>.</p>\n`;
  } else {
    html += '<p>Everything emptied is built again as it is needed: the server is slower for a while. ' +
      'Emptying the client caches as well makes every client start its cache again. ' +
      (answer.cluster ? 'Every process empties its caches. ' : '') +
      'A full garbage collection follows, so RSS shows what was let go.</p>\n' +
      '<form method="POST">\n' +
      `<input type="hidden" name="_csrf" value="${escape(csrf)}">\n` +
      '<button type="submit" name="action" value="unload">Empty all but the client caches</button>\n' +
      '<button type="submit" name="action" value="unload-all">Empty all the caches, client caches too</button>\n' +
      '</form>\n';
  }
  return html;
}

/**
 * The page of one cache's entries, in each process
 * @param {Object} opts
 * @param {Object} opts.answer - library/cluster/cluster-caches.js ask('list', id): each result {process, list}
 * @returns {string} HTML
 */
function buildCacheListPage({ answer }) {
  const procs = answer.results;
  const first = procs.find(p => p.result && p.result.list);
  let html = `<p><a href="caches">All the caches</a></p>\n`;
  if (!first) {
    return html + '<h2>Caches</h2>\n<p>There is no such cache, or it doesn\'t list what it holds.</p>\n';
  }
  html += `<h2>${escape(first.result.list.name)}</h2>\n`;
  html += `<p>What it holds, ${answer.cluster ? `in each of the ${procs.length} processes` : 'in this process'}, most recently used last.` +
    (answer.note ? ` ${escape(answer.note)}.` : '') + '</p>\n';
  for (const p of procs) {
    const label = p.result ? p.result.process : (p.name || p.code);
    if (procs.length > 1) {
      html += `<h3>${escape(label)}</h3>\n`;
    }
    if (!p.result || !p.result.list) {
      html += `<p>${escape(p.error || 'no answer')}</p>\n`;
      continue;
    }
    const list = p.result.list;
    html += `<p>${num(list.total)} entries` + (list.rows.length < list.total ? `; the ${num(list.rows.length)} most recently used shown` : '') + '</p>\n';
    html += '<table class="grid"><tr>' + list.columns.map(c => `<th>${escape(c)}</th>`).join('') + '</tr>\n';
    for (const row of list.rows) {
      html += '<tr>' + row.map(v => `<td>${escape(v == null ? '' : String(v))}</td>`).join('') + '</tr>\n';
    }
    html += '</table>\n';
  }
  return html;
}

module.exports = { prepareTextIndexes, textIndexStoreSetting, registerCaches, buildCachesPage, buildCacheListPage, loadedCodeSystems, TEXT_INDEX_FILE };
