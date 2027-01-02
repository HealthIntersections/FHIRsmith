//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The mappings module's HTML: whole page contents (put in mappings-template.html by the module)
 * and the fragments the code system browser fetches (the search results on the left, a code's
 * details on the right). Everything from the database or a user is escaped here.
 *
 * @module tx/view/pages
 */

const escape = require('escape-html');
const { versionKey } = require('./cs-store');
const { EDITIONS } = require('../sct/editions');

// where the pages are: the mappings module's, unless they are made through at() (the view of a
// tx endpoint's content is under the endpoint). Every function here is synchronous, which is
// what lets at() set it for the length of a call
let BASE = '/mappings';
// on the asset links, so a browser fetches them again when they change (they are cached for an
// hour): the version, and a digest of the assets (a snapshot's change them without a new version)
const ASSET_VERSION = encodeURIComponent(require('../../package.json').version + '.' + assetsDigest());

function assetsDigest() {
  const path = require('path');
  const hash = require('crypto').createHash('sha256');
  const fs = require('fs');
  // these pages' assets, and the mappings module's (served together there), if this server has it
  for (const dir of [path.join(__dirname, 'assets'), path.join(__dirname, '..', '..', 'mappings', 'assets')]) {
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) {
      hash.update(f).update(fs.readFileSync(path.join(dir, f)));
    }
  }
  return hash.digest('hex').substring(0, 8);
}

/**
 * What a code system (a line) is called: its title. The edition (a SNOMED CT module id) only
 * when there is no title, with the URL: the titles say which edition it is
 */
function lineLabel(l) {
  const title = l.line_title || l.title;
  return title || `${l.uri}${l.edition ? ' edition ' + l.edition : ''}`;
}

function csUrl(lineId, params = {}) {
  const qs = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  return `${BASE}/cs/${lineId}${qs ? '?' + qs : ''}`;
}

/**
 * 'defined by X version': the code system version whose terminology file defined a map (read-only)
 * @param {{lineId: number, versionId: number, uri: string, edition: string, title: string|null, version: string}} d
 */
function definedByText(d) {
  return `defined by <a href="${escape(csUrl(d.lineId, { version: d.versionId }))}">${escape(lineLabel({ title: d.title, uri: d.uri, edition: d.edition }))}</a>` +
    ` <span class="mappings-hint">${escape(versionKey(d.version || ''))}</span>`;
}

/** What defined a map, from a row of ConceptMapStore.maps() or codeMappings() (defined_by_*), or null */
function rowDefinedBy(m) {
  return m.defined_by ? { lineId: m.defined_by_line, versionId: m.defined_by, uri: m.defined_by_uri, edition: m.defined_by_edition,
    title: m.defined_by_title, version: m.defined_by_version } : null;
}

function when(d) {
  if (!d) {
    return '';
  }
  const t = d instanceof Date ? d : new Date(d);
  return isNaN(t.getTime()) ? escape(String(d)) : escape(t.toISOString().replace('T', ' ').slice(0, 19));
}

/**
 * How the view of the tx server's content is (tx/view/view.js state): what it is doing while it
 * is being built, or what its last update did; and what couldn't be brought in
 */
function viewStatusPage(s, txServer) {
  let h = s.ready
    ? `<p>This is a view of the content of the terminology server at <code>${escape(txServer)}</code>: its code systems, value sets and concept maps. ` +
      `It was last brought up to date at ${when(s.finished)} (${Number(s.built).toLocaleString()} built, ${Number(s.dropped).toLocaleString()} dropped).</p>`
    : `<p><b>Indexing terminology content for use.</b> The code systems, value sets and concept maps of the terminology server at <code>${escape(txServer)}</code> are being indexed. ` +
      'This page shows the content once that is done.</p>';
  if (s.failed) {
    h += `<p class="text-danger">The view could not be brought up to date: ${escape(s.failed)}</p>`;
  }
  if (!s.ready || s.step !== 'Up to date') {
    h += `<p>${escape(s.step)}${s.total ? ` (${Number(s.done).toLocaleString()} of ${Number(s.total).toLocaleString()})` : ''}` +
      `${s.detail ? `<div class="mappings-hint">${escape(s.detail)}</div>` : ''}</p>`;
  }
  if (s.problems.length) {
    h += `<h3>Not in the view</h3><ul>${s.problems.map(p => `<li>${escape(p)}</li>`).join('')}</ul>`;
  }
  return h;
}

function csrfField(token) {
  return token ? `<input type="hidden" name="_csrf" value="${escape(token)}">` : '';
}

function badges(f) {
  const out = [];
  if (f.inactive) {
    out.push('<span class="label label-warning">inactive</span>');
  }
  if (f.deprecated) {
    out.push('<span class="label label-info">deprecated</span>');
  }
  if (f.not_selectable) {
    out.push('<span class="label label-default">not selectable</span>');
  }
  if (f.status && !['active', 'retired', 'deprecated'].includes(f.status)) {
    out.push(`<span class="label label-default">${escape(f.status)}</span>`);
  }
  return out.join(' ');
}

const VISIBILITY_LABELS = { public: 'Anyone', login: 'Logged in users', managers: 'Managers only' };

/** The code systems */
function homePage(lines, { canUpload, isManagerOf, valueSets = null, operations = null }) {
  // (the Manage column: only for someone who manages one of them)
  const manages = lines.some(l => isManagerOf(l.uri));
  let h = '<p>Code systems held across their versions: choose one to search and browse its codes.</p>';
  if (canUpload) {
    h += `<p><a class="btn btn-primary" href="${BASE}/upload">Upload a code system</a> <a class="btn btn-primary" href="${BASE}/files">Load a terminology file from the server</a> <a class="btn btn-default" href="${BASE}/tasks">Tasks</a></p>`;
  }
  if (!lines.length) {
    h += '<p><i>No code systems have been loaded yet.</i></p>';
  } else {
    h += `<table class="grid mappings-sortable" data-filter="code-systems"><tr><th>Code System</th><th>URL</th><th>Versions</th><th>Content</th><th>Codes</th><th>Maps from</th><th>Maps to</th><th>Maps both</th>${valueSets ? '<th>Value sets</th>' : ''}${operations ? '<th data-nosort></th>' : ''}${manages ? '<th data-nosort></th>' : ''}</tr>`;
    for (const l of lines) {
      h += `<tr data-filter-text="${escape(l.uri)}"><td><a href="${csUrl(l.line_id)}">${escape(l.title || l.uri)}</a></td><td>${contractedUrl(l.uri)}</td>` +
        `<td>${lineVersions(l).map(contractedVersion).join(', ')}</td><td>${escape(lineContent(l))}</td>` +
        (l.concept_count === null || l.concept_count === undefined ? '<td data-sort=""></td>' : `<td data-sort="${Number(l.concept_count)}">${Number(l.concept_count).toLocaleString()}</td>`) +
        mapCountCells(l) + (valueSets ? valueSetCountCell(l, valueSets.get(l.line_id) || null) : '') +
        // (where the tx endpoint has the code system, with the operations on it)
        (operations ? `<td>${operations.get(l.line_id) ? `<a href="${escape(operations.get(l.line_id))}">Operations</a>` : ''}</td>` : '') +
        (manages ? `<td>${isManagerOf(l.uri) ? `<a href="${BASE}/cs/${l.line_id}/settings">Manage</a>` : ''}</td>` : '') + '</tr>';
    }
    h += '</table>';
  }
  return h;
}

/**
 * How much of a code system is held (CodeSystem.content: complete, fragment, example...), as its
 * current version's resource says. A terminology file or a provider that lists its codes has no
 * resource to say so (or one made here that said not-present, before the provider was asked), and
 * has everything: complete
 */
function lineContent(l) {
  if (!l.current_version_id) {
    return '';
  }
  const content = typeof l.content === 'string' ? l.content : '';
  return !content || content === 'not-present' ? 'complete' : content;
}

/**
 * A button that copies a URL to the clipboard (assets/tables.js does it)
 * @param {string} url
 */
function copyButton(url) {
  return ` <button type="button" class="mappings-copy" data-copy="${escape(url)}" title="Copy the URL" aria-label="Copy the URL">` +
    '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M4 4V1.5h9.5V12H11v2.5H1.5V4H4zm1.5 0H11v6.5h1V3H5.5v1zM3 5.5V13h6.5V5.5H3z"/></svg></button>';
}

/** A code system's versions, the latest first (the home page); the current one when that is all there is to go on */
function lineVersions(l) {
  return Array.isArray(l.versions) && l.versions.length ? l.versions : (l.current_version ? [l.current_version] : []);
}

/**
 * How many value sets depend on a code system (the home page): the list of them. An edition of
 * SNOMED CT also says how many of them name a version of it: the rest name SNOMED CT without a
 * version, and so depend on every edition, meant for it or not
 * @param {Object} l - the line
 * @param {{total: number, named: number}|null} counts
 */
function valueSetCountCell(l, counts) {
  const n = counts ? counts.total : 0;
  return n ? `<td data-sort="${n}" title="Value sets that name this code system, or include a value set that does"><a href="${escape(vsUrl({ system: l.uri, edition: l.edition }))}">${n.toLocaleString()}</a>` +
    `${editionNamed(l, counts)}</td>` : '<td data-sort="0"></td>';
}

/** Of the value sets that depend on an edition of SNOMED CT, how many do so by a version of it (nothing for another code system) */
function editionNamed(l, counts) {
  if (!l.edition || !counts) {
    return '';
  }
  const named = Number(counts.named || 0);
  const title = 'Value sets that depend on a version of this edition; the rest name SNOMED CT without a version, which is any edition';
  return ` <span class="mappings-hint" title="${title}">(${named ? `<a href="${escape(vsUrl({ system: l.uri, edition: l.edition, named: 1 }))}">${named.toLocaleString()}</a>` : 'none'} by version)</span>`;
}

/**
 * How many concept maps go from a code system, to it, and both ways (the home page): a column
 * each, so the list sorts by any of them. A map that goes both ways is in all three. Each links
 * to the maps (both: to all of the code system's maps); nothing where there are none
 */
function mapCountCells(l) {
  const n = Number(l.map_count || 0);
  const from = Number(l.maps_from || 0);
  const to = Number(l.maps_to || 0);
  const both = Math.max(from + to - n, 0);
  const url = (side) => `${BASE}/maps?cs=${l.line_id}${side ? `&amp;side=${side}` : ''}`;
  const maps = (k) => `concept map${k === 1 ? '' : 's'}`;
  const cell = (k, side, title) => (k ? `<td data-sort="${k}"><a href="${url(side)}" title="${title}">${k.toLocaleString()}</a></td>` : '<td data-sort="0"></td>');
  return cell(from, 'source', `${from.toLocaleString()} ${maps(from)} from this code system`) +
    cell(to, 'target', `${to.toLocaleString()} ${maps(to)} to this code system`) +
    cell(both, null, `${both.toLocaleString()} ${maps(both)} both from and to this code system (in the other two counts as well): ${n.toLocaleString()} in all`);
}

/**
 * Well known URL beginnings, shown contracted in the code system and concept map lists (longest
 * first). One that doesn't end with / or = only stands for a whole path segment (http://hl7.org/fhir
 * is not the start of http://hl7.org/fhirpath)
 */
const URL_CONTRACTIONS = [
  ['https://www.humanservices.gov.au/organisations/health-professionals/enablers', 'AIR'],
  ['http://dicom.nema.org/medical/dicom/current/output/chtml/part16', 'DICOM'],
  ['https://www.cdc.gov/nhsn/cdaportal/terminology/codesystem', 'CDC'],
  ['http://fhir.org/packages/fhir.tx.support/CodeSystem', 'FHIR-TX'],
  ['http://ihe.net/fhir/ihe.formatcode.fhir/CodeSystem', 'IHE'],
  ['https://fhir-terminology.ohdsi.org/ConceptMap', 'OHDSI'],
  ['http://terminology.hl7.org/CodeSystem/', 'THO'],
  ['http://terminology.hl7.org/ConceptMap/', 'THO'],
  ['http://terminology.hl7.org/fhir/CodeSystem', 'THO'],
  ['http://hl7.org/fhir/us/core/CodeSystem', 'FHIR/US-core'],
  ['http://cts.nlm.nih.gov/fhir/ValueSet', 'VSAC'],
  ['http://phinvads.cdc.gov/fhir/ValueSet', 'CDC'],
  ['http://terminology.hl7.org/ValueSet', 'THO'],
  ['http://hl7.org/fhir/uv/ips/ValueSet', 'IPS'],
  ['https://www.cms.gov/Medicare/Coding', 'CMS'],
  ['http://www.cms.gov/Medicare/Coding', 'CMS'],
  ['http://snomed.info/sct?fhir_cm=', 'SCT'],
  ['http://hl7.org/fhir/CodeSystem', 'FHIR'],
  ['http://hl7.org/fhir/ConceptMap', 'FHIR'],
  ['http://hl7.org/fhir/ValueSet', 'FHIR'],
  ['https://www.cms.gov/Medicare', 'CMS'],
  ['http://loinc.org/cm/', 'LOINC'],
  ['http://snomed.info/sct', 'SCT'],
  ['http://id.who.int/icd', 'WHO/ICD'],
  ['http://hl7.org/fhir', 'FHIR'],
  ['http://loinc.org', 'LOINC']
];

/**
 * The beginnings of URLs a word stands for: those the lists show contracted to it ("vsac" or
 * "[VSAC]", any case), so a filter on what a list shows finds what it shows
 * @param {string} word
 * @returns {string[]}
 */
function contractionPrefixes(word) {
  let w = String(word || '').toLowerCase();
  if (w.startsWith('[') && w.endsWith(']')) {
    w = w.substring(1, w.length - 1);
  }
  return w ? URL_CONTRACTIONS.filter(([, label]) => label.toLowerCase() === w).map(([prefix]) => prefix) : [];
}

/** a SNOMED CT edition's version URI and ?fhir_cm= (a map an edition defines): its length, and the edition's short code */
function sctEditionMapPrefix(url) {
  const m = /^http:\/\/snomed\.info\/x?sct\/(\d{1,18})\/version\/\d{8}\?fhir_cm=/.exec(url);
  if (!m) {
    return null;
  }
  const e = EDITIONS[m[1]];
  return { length: m[0].length, label: `SCT/${e ? e.code.toLowerCase() : m[1]}` };
}

/**
 * A URL as a list shows it: a well known beginning contracted to [ABBR] (the whole URL in the
 * title), else as it is. HTML, escaped
 * @param {string} url
 */
function contractedUrl(url) {
  const u = String(url || '');
  let found = sctEditionMapPrefix(u);
  if (!found) {
    for (const [prefix, label] of URL_CONTRACTIONS) {
      const rest = u.substring(prefix.length);
      if (u.startsWith(prefix) && (prefix.endsWith('/') || prefix.endsWith('=') || !rest || '/?|#'.includes(rest[0]))) {
        found = { length: prefix.length, label };
        break;
      }
    }
  }
  if (!found) {
    return `<code>${escape(u)}</code>`;
  }
  return `<code title="${escape(u)}"><span class="mappings-abbr" title="${escape(u.substring(0, found.length))}">[${escape(found.label)}]</span>${escape(u.substring(found.length))}</code>`;
}

/**
 * A version as a list shows it: a SNOMED CT version URI as [<edition's short code>]/<date> (the
 * module when the edition isn't known; the whole URI in the title), else as it is. HTML, escaped
 * @param {string|null} version
 */
function contractedVersion(version) {
  const v = String(version || '');
  const m = /^http:\/\/snomed\.info\/x?sct\/(\d{1,18})\/version\/(\d{8})$/.exec(v);
  if (!m) {
    return escape(v);
  }
  const e = EDITIONS[m[1]];
  return `<span title="${escape(v)}"><span class="mappings-abbr">[${escape(e ? e.code.toLowerCase() : m[1])}]</span>/${m[2]}</span>`;
}

/**
 * A user's score, as a badge (nothing at 0)
 * @param {number} n
 * @param {{href?: string, nav?: boolean}} [options] - href: a link (their own, to what they scored for); nav: in the navbar
 */
function scoreBadge(n, { href = null, nav = false } = {}) {
  const score = Number(n) || 0;
  if (score <= 0) {
    return '';
  }
  const cls = `mappings-score${nav ? ' mappings-score-nav' : ''}`;
  const text = score.toLocaleString('en-US');
  return href ? `<a class="${cls}" href="${escape(href)}" title="Your score: what you scored for">${text}</a>`
    : `<span class="${cls}" title="Score">${text}</span>`;
}

/** A user's name (from withUserNames: userName, userScore), and their score */
function userLabel(r) {
  return `${escape(r.userName || r.user_login || '')}${r.userScore > 0 ? ' ' + scoreBadge(r.userScore) : ''}`;
}

/**
 * The user's own score page: the total, and what they scored for (scores.js history)
 * @param {string} name
 * @param {number} total
 * @param {Array} history
 * @param {{POINTS: Object, ACTION_LABELS: Object}} scoring - mappings/scores.js: what scores, and how much
 */
function scorePage(name, total, history, { POINTS, ACTION_LABELS }) {
  let h = `<p><b>${escape(name)}</b> ${scoreBadge(total) || '<span class="mappings-hint">no score yet</span>'}</p>` +
    `<p class="mappings-hint">Points come from: making a proposal (${POINTS.proposal}), commenting on a proposal (${POINTS.comment}), ` +
    `uploading a code system or concept map (${POINTS.upload}), and a proposal of yours being accepted by an editor (${POINTS.accepted}); ` +
    `an editor removing a comment of yours takes ${-POINTS.commentRemoved} away.</p>`;
  if (!history.length) {
    return h + '<p><i>Nothing has scored yet.</i></p>';
  }
  h += '<table class="grid mappings-sortable"><tr><th>When</th><th>What</th><th>About</th><th>Points</th></tr>';
  for (const e of history) {
    let about = escape(e.text || '');
    if (e.proposal_id) {
      about = `<a href="${BASE}/proposals/${Number(e.proposal_id)}">Proposal ${Number(e.proposal_id)}</a>${e.text ? ` <code>${escape(e.text)}</code>` : ''}`;
    } else if (e.task_id) {
      about = `<a href="${BASE}/tasks/${Number(e.task_id)}">${escape(e.text || `Task ${e.task_id}`)}</a>`;
    }
    h += `<tr><td>${when(e.at)}</td><td>${escape(ACTION_LABELS[e.action] || e.action)}</td><td>${about}</td><td data-sort="${Number(e.points)}">${Number(e.points) > 0 ? '+' : ''}${Number(e.points)}</td></tr>`;
  }
  return h + '</table>';
}

/** The concept maps */
/**
 * The code systems on one side of a map, in the list of maps: each one held here (and visible) by
 * its name, linked to it (a SNOMED CT edition each); any other by its URL, contracted
 * @param {Array<{uri: string, lines: Object[]}>} [systems]
 */
function mapSystemsCell(systems) {
  return (systems || []).map(s => (s.lines.length ?
    s.lines.map(l => `<a href="${csUrl(l.line_id)}" title="${escape(s.uri)}">${escape(lineLabel(l))}</a>`).join('<br>') :
    contractedUrl(s.uri))).join('<br>');
}

function mapsPage(maps, { canUpload, filter = null }) {
  let h = '<p>Concept maps between the code systems: choose one to see its groups and elements.</p>';
  if (canUpload) {
    h += `<p><a class="btn btn-primary" href="${BASE}/upload">Upload a concept map</a> <a class="btn btn-default" href="${BASE}/tasks">Tasks</a></p>`;
  }
  if (filter) {
    const l = filter.line;
    const dir = filter.side === 'source' ? 'from' : filter.side === 'target' ? 'to' : 'from or to';
    h += `<p class="mappings-filter">The concept maps ${dir} <a href="${csUrl(l.line_id)}">${escape(l.title || l.uri)}</a>` +
      `${l.edition ? ` <span class="mappings-hint">${escape(l.edition)}</span>` : ''} &middot; <a href="${BASE}/maps">all concept maps</a></p>`;
    if (!maps.length) {
      return h + '<p><i>None.</i></p>';
    }
  } else if (!maps.length) {
    return h + '<p><i>No concept maps have been loaded yet.</i></p>';
  }
  // (the map's URL is on its own page; here it is the name's tooltip, and what the filter also searches)
  h += '<table class="grid mappings-sortable" data-filter="concept-maps"><tr><th>Concept Map</th><th>Source</th><th>Target</th><th>Version</th><th>Status</th><th>Groups</th><th>Elements</th></tr>';
  for (const m of maps) {
    const by = rowDefinedBy(m);
    const uris = [...(m.sources || []), ...(m.targets || [])].map(s => s.uri);
    h += `<tr data-filter-text="${escape([m.url, ...new Set(uris)].join(' '))}"><td><a href="${BASE}/maps/${m.map_id}" title="${escape(m.url)}">${escape(m.title || m.name || m.url)}</a>${by ? `<div class="mappings-hint">${definedByText(by)}</div>` : ''}</td>` +
      `<td>${mapSystemsCell(m.sources)}</td><td>${mapSystemsCell(m.targets)}</td>` +
      `<td>${contractedVersion(m.version)}</td><td>${escape(m.status || '')}</td><td data-sort="${Number(m.group_count)}">${Number(m.group_count)}</td>` +
      `<td data-sort="${Number(m.element_count)}">${Number(m.element_count).toLocaleString()}</td></tr>`;
  }
  return h + '</table>';
}

function vsUrl(params = {}) {
  const qs = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 0)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  return `${BASE}/vs${qs ? '?' + qs : ''}`;
}

const vsLabel = (v) => v.title || v.name || v.url;

/**
 * A code system as a value set names it: the one held here by its name, linked to it; any other
 * (and SNOMED CT, held an edition at a time) by its URL, contracted
 * @param {string} uri
 * @param {Map<string, Object[]>} lines - the code systems held here that the user may see, by URL
 */
function systemLink(uri, lines, edition = '') {
  const all = (lines && lines.get(uri)) || [];
  // (an edition of SNOMED CT: that one, if it is here)
  const held = edition && all.some(l => l.edition === edition) ? all.filter(l => l.edition === edition) : all;
  return held.length === 1 ? `<a href="${csUrl(held[0].line_id)}" title="${escape(uri)}">${escape(lineLabel(held[0]))}</a>` : contractedUrl(uri);
}

/** Where the tx endpoint has a value set: its own page for it, with the operations on it */
function vsOperationsUrl(endpoint, v) {
  return endpoint && v.res_id ? `${endpoint}/ValueSet/${encodeURIComponent(v.res_id)}` : null;
}

// the most code systems a row of the list names
const LIST_SYSTEMS = 4;

/**
 * The value sets: a page of them, filtered by the server
 * @param {{total: number, offset: number, limit: number, rows: Object[]}} result - vs-store.js list
 * @param {Object} options
 * @param {string} options.q
 * @param {string} [options.system] - the code system the list is kept to those that depend on
 * @param {Object} [options.uses] - the value set the list is kept to those that depend on
 * @param {Object} [options.usedBy] - the value set the list is kept to those it depends on
 * @param {Map<string, Object[]>} options.lines
 * @param {string} [options.endpoint] - the tx endpoint's path
 */
function valueSetsPage(result, { q = '', system = '', edition = '', named = false, uses = null, usedBy = null, lines, endpoint = null }) {
  const params = { q, system, edition, named: named && edition ? 1 : '', uses: uses ? uses.vs_id : '', usedby: usedBy ? usedBy.vs_id : '' };
  let h = '<p>The value sets, each with the code systems it takes its codes from: choose one to see what it depends on and what depends on it.</p>';
  const filters = [];
  if (system) {
    filters.push(`depend on ${systemLink(system, lines, edition)} <span class="mappings-hint">name ${named && edition ? 'a version of this edition' : `it${edition ? ' (this edition, or no version of it)' : ''}`}, or include a value set that does</span>`);
  }
  if (uses) {
    filters.push(`depend on <a href="${BASE}/vs/${uses.vs_id}">${escape(vsLabel(uses))}</a> <span class="mappings-hint">include it, or a value set that does</span>`);
  }
  if (usedBy) {
    filters.push(`<a href="${BASE}/vs/${usedBy.vs_id}">${escape(vsLabel(usedBy))}</a> depends on <span class="mappings-hint">it includes them, or a value set it includes does</span>`);
  }
  if (filters.length) {
    h += `<p class="mappings-filter">The value sets that ${filters.join(' and that ')} &middot; <a href="${BASE}/vs">all value sets</a></p>`;
  }
  h += `<form class="mappings-table-filter" method="get" action="${BASE}/vs">` +
    ['system', 'edition', 'named', 'uses', 'usedby'].filter(k => params[k]).map(k => `<input type="hidden" name="${k}" value="${escape(String(params[k]))}">`).join('') +
    `<input type="search" name="q" class="form-control input-sm" placeholder="Filter: words of the name, title, URL or source; -word: without it" aria-label="Filter the list" value="${escape(q)}"> ` +
    '<button class="btn btn-default btn-sm" type="submit">Filter</button> ' +
    `<span class="mappings-hint">${Number(result.total).toLocaleString()} value set${result.total === 1 ? '' : 's'}</span></form>`;
  if (!result.rows.length) {
    return h + `<p><i>${q || filters.length ? 'None.' : 'No value sets have been loaded yet.'}</i></p>`;
  }
  h += '<table class="grid mappings-sortable"><tr><th>Value Set</th><th>URL</th><th>Version</th><th>Status</th><th>Source</th><th>Code systems</th><th>Used by</th><th data-nosort></th></tr>';
  for (const v of result.rows) {
    const shown = v.systems.slice(0, LIST_SYSTEMS).map(uri => systemLink(uri, lines));
    if (v.systems.length > LIST_SYSTEMS) {
      shown.push(`<span class="mappings-hint">and ${v.systems.length - LIST_SYSTEMS} more</span>`);
    }
    const ops = vsOperationsUrl(endpoint, v);
    const usedByCount = Number(v.used_by);
    h += `<tr><td><a href="${BASE}/vs/${v.vs_id}" title="${escape(v.url)}">${escape(vsLabel(v))}</a></td><td>${contractedUrl(v.url)}</td>` +
      `<td>${escape(v.version || '')}</td><td>${escape(v.status || '')}</td><td>${escape(v.source || '')}</td><td>${shown.join('<br>')}</td>` +
      (usedByCount ? `<td data-sort="${usedByCount}" title="Value sets that depend on this one"><a href="${escape(vsUrl({ uses: v.vs_id }))}">${usedByCount.toLocaleString()}</a></td>` : '<td data-sort="0"></td>') +
      `<td>${ops ? `<a href="${escape(ops)}">Operations</a>` : ''}</td></tr>`;
  }
  h += '</table>';
  const { total, offset, limit, rows } = result;
  if (offset > 0 || offset + rows.length < total) {
    const link = (o) => vsUrl({ ...params, offset: o });
    h += `<p class="mappings-hint">${(offset + 1).toLocaleString()} to ${(offset + rows.length).toLocaleString()} of ${Number(total).toLocaleString()}` +
      (offset > 0 ? ` &nbsp; <a href="${escape(link(Math.max(0, offset - limit)))}">previous</a>` : '') +
      (offset + rows.length < total ? ` &nbsp; <a href="${escape(link(offset + limit))}">next</a>` : '') + '</p>';
  }
  return h;
}

/**
 * A value set: what it is, what it depends on and what depends on it
 * @param {Object} vs - vs-store.js detail
 * @param {{lines: Map<string, Object[]>, endpoint?: string}} options
 */
function valueSetPage(vs, { lines, endpoint = null }) {
  const ops = vsOperationsUrl(endpoint, vs);
  let h = `<p><code>${escape(vs.url)}</code>${copyButton(vs.url)}${vs.version ? ` version ${escape(vs.version)}` : ''}${vs.status ? ` <span class="label label-default">${escape(vs.status)}</span>` : ''}` +
    (ops ? ` &nbsp; <a class="btn btn-primary btn-sm" href="${escape(ops)}">Definition, expansion and operations</a>` : '') + '</p>';
  const facts = [vs.publisher ? `Publisher: ${escape(vs.publisher)}` : '', vs.source ? `Source: ${escape(vs.source)}` : ''].filter(Boolean);
  if (facts.length) {
    h += `<p>${facts.join(' &middot; ')}</p>`;
  }
  if (vs.description) {
    h += `<p class="mappings-definition">${escape(vs.description)}</p>`;
  }
  const title = (text, n) => `<h4 class="mappings-maps-title">${text} <span class="mappings-count">${Number(n).toLocaleString()}</span></h4>`;
  h += title('Code systems', vs.systems.length);
  h += vs.systems.length ? '<ul class="mappings-rel-list">' + vs.systems.map(s => `<li>${systemLink(s.uri, lines)}` +
    `${s.versions && s.versions.length ? ` <span class="mappings-hint">version ${s.versions.map(contractedVersion).join(', ')}</span>` : ''}` +
    `${s.direct ? '' : ' <span class="mappings-hint">through a value set it includes</span>'}` +
    ` &middot; <a href="${escape(vsUrl({ system: s.uri }))}">value sets that depend on it</a></li>`).join('') + '</ul>' : '<p class="mappings-hint">None.</p>';
  h += title('Includes value sets', vs.imports.length);
  h += vs.imports.length ? '<ul class="mappings-rel-list">' + vs.imports.map(i => (i.held ?
    `<li><a href="${BASE}/vs/${i.held.vs_id}">${escape(vsLabel({ ...i.held, url: i.url }))}</a> ${contractedUrl(i.url)}</li>` :
    `<li>${contractedUrl(i.url)} <span class="mappings-hint">not on this server</span></li>`)).join('') + '</ul>' : '<p class="mappings-hint">None.</p>';
  if (vs.uses > vs.imports.filter(i => i.held).length) {
    h += `<p><a href="${escape(vsUrl({ usedby: vs.vs_id }))}">All ${Number(vs.uses).toLocaleString()} value sets it depends on</a> ` +
      '<span class="mappings-hint">those it includes, and those they include</span></p>';
  }
  h += title('Used by', vs.used_by);
  h += vs.used_by ? `<p><a href="${escape(vsUrl({ uses: vs.vs_id }))}">${vs.used_by === 1 ? 'The value set that depends' : `The ${Number(vs.used_by).toLocaleString()} value sets that depend`} on this one</a> ` +
    '<span class="mappings-hint">they include it, or a value set that does</span></p>' : '<p class="mappings-hint">No value set includes this one.</p>';
  if (vs.maps.length) {
    const SIDES = { source: 'from this value set', target: 'to this value set', both: 'from and to this value set' };
    h += title('Concept maps', vs.maps.length) + '<ul class="mappings-rel-list">' + vs.maps.map(m =>
      `<li><a href="${BASE}/maps/${m.map_id}" title="${escape(m.url)}">${escape(m.title || m.name || m.url)}</a> <span class="mappings-hint">${SIDES[m.side]}</span></li>`).join('') + '</ul>';
  }
  return h;
}


/** One side of a group's scope: each line, and the range of its versions */
function scopeText(uri, version, scope) {
  let h = `<code>${escape(uri || '')}</code>${version ? ` <span class="mappings-hint">${escape(versionKey(version))}</span>` : ''}`;
  if (!uri) {
    return '<i>none</i>';
  }
  if (!scope.length) {
    return h + ' <span class="label label-warning" title="Its codes are not checked">not held here</span>';
  }
  for (const s of scope) {
    const range = s.from_version && s.to_version ? `${versionKey(s.from_version)} to ${versionKey(s.to_version)}`
      : s.from_version ? `${versionKey(s.from_version)} onwards` : s.to_version ? `up to ${versionKey(s.to_version)}` : 'every version';
    h += `<br><a href="${csUrl(s.line_id)}">${escape(lineLabel(s))}</a>: ${escape(range)}`;
  }
  return h;
}

const RELATIONSHIP_LABELS = {
  'related-to': 'related to', equivalent: 'equivalent', 'source-is-narrower-than-target': 'narrower than',
  'source-is-broader-than-target': 'broader than', 'not-related-to': 'not related to'
};

/** A concept map: its groups (with their scopes), and a page of one group's elements */
function mapPage(map, groups, { group, elements, q, owners, ownerGroups = [], groupChoices = [], canDelete, csrf, canPropose = false, proposals = true,
  definedBy = null, readOnly = false, scopes = null }) {
  // the owners: users, then groups of users (one that is turned off gives its members nothing)
  const owned = owners.map(o => userLabel(o))
    .concat(ownerGroups.map(g => `the group ${escape(g.name)}${g.enabled ? '' : ' (turned off)'}`));
  let h = `<p><code>${escape(map.url)}</code>${copyButton(map.url)}${map.version ? ` version ${escape(map.version)}` : ''}${map.status ? ` <span class="label label-default">${escape(map.status)}</span>` : ''}` +
    `${owned.length ? ` &nbsp; owned by ${owned.join(', ')}` : ''}</p>`;
  if (readOnly) {
    // a terminology file's map: it changes only with that code system version
    const by = definedBy ? definedByText({ lineId: definedBy.line_id, versionId: definedBy.version_id, uri: definedBy.uri, edition: definedBy.edition,
      title: definedBy.line_title, version: definedBy.version }) : 'defined by a code system\'s terminology file';
    h += `<p class="mappings-defined-by"><span class="label label-default">read-only</span> ${by[0].toUpperCase()}${by.slice(1)}: ` +
      'it changes only with that version of the code system, and is deleted with it.</p>';
  }
  if (map.description) {
    h += `<p class="mappings-definition">${escape(map.description)}</p>`;
  }
  // the value sets the map is from and to (its scopes): each to its page, when it is here
  for (const s of scopes || []) {
    h += `<p class="mappings-scope">${escape(s.side)} value set: ` + (s.held ?
      `<a href="${BASE}/vs/${s.held.vs_id}">${escape(s.held.title || s.held.name || s.held.url)}</a> ${contractedUrl(s.canonical)}` :
      `${contractedUrl(s.canonical)} <span class="mappings-hint">not on this server</span>`) + '</p>';
  }
  h += '<table class="grid"><tr><th>Group</th><th>Source</th><th>Target</th><th>Elements</th><th>Unmapped</th></tr>';
  for (const g of groups) {
    const active = group && g.group_id === group.group_id;
    h += `<tr${active ? ' class="mappings-active"' : ''}><td><a href="${BASE}/maps/${map.map_id}?group=${g.group_id}">${Number(g.seq) + 1}</a></td>` +
      `<td>${scopeText(g.source_uri, g.source_version, g.scope.source)}</td><td>${scopeText(g.target_uri, g.target_version, g.scope.target)}</td>` +
      `<td>${Number(g.element_count).toLocaleString()}</td>` +
      `<td>${g.unmapped_mode ? escape(g.unmapped_mode + (g.unmapped_code ? ' ' + g.unmapped_code : '') + (g.unmapped_other_map ? ' ' + g.unmapped_other_map : '')) : ''}</td></tr>`;
  }
  h += '</table>';
  if (group && elements) {
    h += `<h3>Group ${Number(group.seq) + 1}` +
      (canPropose ? ` <button type="button" class="btn btn-xs mappings-btn mappings-propose" data-group="${group.group_id}">Propose a new mapping</button>` : '') +
      (proposals ? ` <a class="btn btn-xs mappings-btn" href="${BASE}/proposals?group=${group.group_id}">Proposals</a>` : '') + '</h3>' +
      `<form class="form-inline mappings-map-search" method="get" action="${BASE}/maps/${map.map_id}"><input type="hidden" name="group" value="${group.group_id}">` +
      `<input type="search" name="q" class="form-control input-sm" placeholder="Source code, or 3 letters of a display" value="${escape(q || '')}"> ` +
      '<button class="btn btn-default btn-sm" type="submit">Search</button></form>';
    const { total, offset, limit, rows } = elements;
    if (!rows.length) {
      h += `<p class="mappings-hint">${q ? `Nothing matches <b>${escape(q)}</b>.` : 'No elements.'}</p>`;
    } else {
      // the same cards as a code's maps (elementCard), without the map's name: this is the map
      const at = { lineId: null, code: null, version: null, versions: [], versionParam: '', canPropose };
      h += '<div class="mappings-map-cards">' + rows.map(e => elementCard(e, 'source', at, { head: false })).join('') + '</div>';
      const link = (o) => `${BASE}/maps/${map.map_id}?group=${group.group_id}${q ? '&q=' + encodeURIComponent(q) : ''}&offset=${o}`;
      h += `<p class="mappings-hint">${(offset + 1).toLocaleString()} to ${(offset + rows.length).toLocaleString()} of ${total.toLocaleString()}` +
        (offset > 0 ? ` &nbsp; <a href="${escape(link(Math.max(0, offset - limit)))}">previous</a>` : '') +
        (offset + rows.length < total ? ` &nbsp; <a href="${escape(link(offset + limit))}">next</a>` : '') + '</p>';
    }
  }
  if (canDelete) {
    h += '<h3>Owners</h3><p>The members of a group that owns the map are its owners too: they can delete it, manage its proposals, and see it whatever its visibility.</p>';
    for (const g of ownerGroups) {
      h += `<form method="post" action="${BASE}/maps/${map.map_id}/owners/groups/${Number(g.id)}/remove">${csrfField(csrf)}` +
        `<p>The group ${escape(g.name)}${g.enabled ? '' : ' (turned off)'} <button class="btn btn-default btn-xs" type="submit">Remove</button></p></form>`;
    }
    if (groupChoices.length > 0) {
      h += `<form method="post" action="${BASE}/maps/${map.map_id}/owners/groups">${csrfField(csrf)}<p><select name="group">` +
        groupChoices.map(g => `<option value="${Number(g.id)}">${escape(g.name)}</option>`).join('') +
        '</select> <button class="btn btn-default btn-sm" type="submit">Add this group as an owner</button></p></form>';
    }
    h += `<form method="post" action="${BASE}/maps/${map.map_id}/delete" onsubmit="return confirm('Delete this concept map?')">${csrfField(csrf)}` +
      '<p><button class="btn btn-danger btn-sm" type="submit">Delete this map</button></p></form>';
  }
  return h;
}

/** How long a task took (or has been running) */
function took(t, now = Date.now()) {
  if (!t.started) {
    return '';
  }
  const ms = (t.finished ? new Date(t.finished).getTime() : now) - new Date(t.started).getTime();
  if (isNaN(ms) || ms < 0) {
    return '';
  }
  const s = ms / 1000;
  let text;
  if (s < 1) {
    text = `${s.toFixed(2)} s`;
  } else if (s < 10) {
    text = `${s.toFixed(1)} s`;
  } else if (s < 60) {
    text = `${Math.round(s)} s`;
  } else if (s < 3600) {
    text = `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;
  } else {
    text = `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`;
  }
  return t.finished ? text : `${text} so far`;
}

/**
 * The search results (left): the first codes, with no search text
 * @param {number} limit - the most results the search returns (to say when there are more)
 */
function resultsFragment(lineId, results, { q, version, all, code, focus, axis, focusInfo, mappingCounts = null }, limit) {
  let h = focusInfo ? focusBar(lineId, focusInfo, { version, current: code }) : '';
  if (focusInfo && (!focusInfo.isA || !focusInfo.present)) {
    return h;
  }
  if (!results.length) {
    return h + (q ? `<p class="mappings-hint">Nothing matches <b>${escape(q)}</b>.</p>` : `<p class="mappings-hint">No ${focusInfo ? 'codes there' : 'codes'}.</p>`);
  }
  if (results.length >= limit) {
    h += `<p class="mappings-hint">${q ? `The first ${limit} matches: type more to narrow the search.` : `The first ${limit} codes: search to find others.`}</p>`;
  }
  h += '<ul class="mappings-results">';
  for (const r of results) {
    const href = csUrl(lineId, { q, all: all ? '1' : '', version, focus, axis: focus && axis === 'ancestors' ? axis : '', code: r.code });
    h += `<li${r.in_current ? '' : ' class="mappings-old"'} title="${escape(r.code + (r.display ? ' ' + r.display : ''))}">` +
      `<a class="cs-code-link" data-code="${escape(r.code)}" href="${escape(href)}">` +
      `<code>${escape(r.code)}</code> ${escape(r.display || '')}</a>${r.in_current ? '' : ' <span class="label label-default">not current</span>'}` +
      // (found by another designation, or another form of its code: which)
      `${r.matched ? ` <span class="mappings-hint">${escape(r.matched)}</span>` : ''}` +
      `${codeMappingBadge(mappingCounts && mappingCounts.get(String(r.code)))}</li>`;
  }
  return h + '</ul>';
}

/** How many mappings a code has (none: nothing): the results list's number; the code's heading's, with the word */
function codeMappingBadge(c, words = false) {
  const n = c ? c.asSource + c.asTarget : 0;
  if (!n) {
    return '';
  }
  const parts = [];
  if (c.asSource) {
    parts.push(`${c.asSource.toLocaleString('en-US')} from this code`);
  }
  if (c.asTarget) {
    parts.push(`${c.asTarget.toLocaleString('en-US')} to it`);
  }
  const said = n === 1 ? '1 mapping' : `${n.toLocaleString('en-US')} mappings`;
  return `<span class="mappings-code-count" title="${said}: ${parts.join(', ')}">${words ? said : n.toLocaleString('en-US')}</span>`;
}

/** A link that sets (or, with no code, clears) the search's focus; browser.js follows it in place */
function focusLink(lineId, code, axis, { version, current }, text, title, cls) {
  const href = csUrl(lineId, { version, focus: code, axis: code && axis === 'ancestors' ? axis : '', code: current });
  return `<a class="cs-focus-link${cls ? ' ' + cls : ''}" data-focus="${escape(code || '')}" data-axis="${escape(code ? axis : '')}" href="${escape(href)}"` +
    `${title ? ` title="${escape(title)}"` : ''}>${text}</a>`;
}

/** Above the results when the search is within a code's descendants or ancestors */
function focusBar(lineId, f, at) {
  const version = at.version;
  const other = f.axis === 'ancestors' ? 'descendants' : 'ancestors';
  let h = '<div class="mappings-focus"><span class="mappings-focus-label">' +
    `<span class="mappings-focus-what">${f.axis === 'ancestors' ? 'Ancestors' : 'Descendants'} of</span> ` +
    `<a class="cs-code-link" data-code="${escape(f.code)}" href="${escape(csUrl(lineId, { version, code: f.code, focus: f.code, axis: f.axis === 'ancestors' ? f.axis : '' }))}">` +
    `<code>${escape(f.code)}</code></a> ${escape(f.display || '')}`;
  if (f.isA && f.present) {
    h += ` <span class="mappings-hint">(${f.count.toLocaleString('en-US')})</span>`;
  }
  h += '</span> <span class="mappings-focus-actions">' + focusLink(lineId, f.code, other, at, other, `Search the ${other} instead`) +
    ' ' + focusLink(lineId, '', '', at, '&times;', 'Search the whole code system') + '</span></div>';
  if (!f.versionId) {
    h += '<p class="mappings-hint">That version is not loaded.</p>';
  } else if (!f.isA) {
    h += `<p class="mappings-hint">Version ${escape(versionKey(f.version))} has no is-a hierarchy.</p>`;
  } else if (!f.present) {
    h += `<p class="mappings-hint">That code is not in version ${escape(versionKey(f.version))}.</p>`;
  }
  return h;
}

function codeLink(lineId, code, display, version) {
  const href = csUrl(lineId, { version, code });
  return `<a class="cs-code-link" data-code="${escape(code)}" href="${escape(href)}"><code>${escape(code)}</code></a> ${escape(display || '')}`;
}

// how many parents or children are listed under a code's details before the rest are folded away
const REL_SHOWN = 20;
const TABS = [['definition', 'Definition'], ['relationships', 'Relationships'], ['properties', 'Properties'], ['designations', 'Designations'], ['history', 'History']];

/**
 * A code's details in one version, and its history (right): a line about the code, then the
 * details in tabs, to leave room below. browser.js switches the tabs (and remembers the last one
 * chosen); without it, every tab's content shows.
 */
function detailFragment(d, { version, canPropose = false, relationshipsBelow = false }) {
  if (!d) {
    return '<p class="mappings-hint">That code is not in any version of this code system.</p>';
  }
  const lineId = d.line.line_id;
  const v = d.version;
  const versionParam = version || '';
  let h = `<div class="mappings-code-head"><code class="mappings-code">${escape(d.code.code)}</code> ` +
    `<b>${escape((d.facts && d.facts.display) || d.code.display || '')}</b>`;
  if (!v) {
    h += ' <span class="mappings-hint">that version is not loaded</span>';
  } else if (!d.facts) {
    h += ` <span class="label label-danger">not in version ${escape(versionKey(v.version))}</span>`;
  } else {
    h += ` <span class="mappings-hint">${escape(versionKey(v.version))}${v.version_id === d.line.current_version_id ? ' (current)' : ''}</span> ${badges(d.facts)}`;
    if (v.is_a) {
      // buttons, with how many there are; none: disabled
      const button = (axis, label, n) => {
        const text = `${label} <span class="badge">${Number(n || 0).toLocaleString('en-US')}</span>`;
        return n ? focusLink(lineId, d.code.code, axis, { version: versionParam, current: d.code.code }, text,
          `Search within the ${axis} of this code`, 'btn btn-default btn-xs')
          : `<span class="btn btn-default btn-xs disabled" aria-disabled="true" title="This code has no ${axis}">${text}</span>`;
      };
      h += ' <span class="mappings-focus-buttons">' + button('descendants', 'Descendants', d.descendantCount) + ' ' +
        button('ancestors', 'Ancestors', d.ancestorCount) + '</span>';
    }
  }
  if (d.mappings) {
    // how many mappings (as the results list shows it), a link to them
    const c = { asSource: d.mappings.asSource.total, asTarget: d.mappings.asTarget.total };
    h += c.asSource + c.asTarget ? ` <a class="mappings-code-head-count" href="#mappings-maps">${codeMappingBadge(c, true)}</a>`
      : ' <span class="mappings-hint mappings-code-head-count">no mappings</span>';
  }
  h += '</div>';

  const panels = {};
  const counts = {};
  if (d.facts) {
    panels.definition = d.facts.definition ? `<p class="mappings-definition">${escape(d.facts.definition)}</p>` : '<p><i>No definition</i></p>';
    const list = (items) => items.length ? '<ul>' + items.map(x => `<li>${codeLink(lineId, x.code, x.display, versionParam)}</li>`).join('') + '</ul>' : '<p><i>none</i></p>';
    if (!relationshipsBelow) {
      panels.relationships = '<div class="mappings-rels"><div><h4>Parents</h4>' + list(d.parents) + '</div>' +
        `<div><h4>Children${d.childCount > d.children.length ? ` (the first ${d.children.length} of ${d.childCount.toLocaleString()})` : ''}</h4>` + list(d.children) + '</div></div>';
      counts.relationships = d.parents.length + d.childCount;
    }

    if (d.properties.length) {
      const grouped = d.properties.some(p => p.group_no);
      let t = `<table class="grid"><tr>${grouped ? '<th>Group</th>' : ''}<th>Property</th><th>Value</th></tr>`;
      for (const p of d.properties) {
        let value = escape(p.value === null ? '' : p.value);
        if (p.value_type === 'Coding') {
          value = `${p.value_system ? `<span class="mappings-system">${escape(p.value_system)}</span> ` : ''}<code>${value}</code>${p.value_display ? ' ' + escape(p.value_display) : ''}`;
        } else if (p.value_type === 'code' && p.target_display !== undefined && p.target_display !== null) {
          // a code of this system: a link to it
          value = codeLink(lineId, p.value, p.target_display, versionParam);
        } else if (p.value_type === 'code') {
          value = `<code>${value}</code>${p.value_display ? ' ' + escape(p.value_display) : ''}`;
        } else if (p.value_display) {
          value += ` <span class="mappings-hint">${escape(p.value_display)}</span>`;
        }
        const name = p.property_display ? `<span title="${escape(p.property)}">${escape(p.property_display)}</span>` : escape(p.property);
        t += `<tr>${grouped ? `<td>${p.group_no ? Number(p.group_no) : ''}</td>` : ''}<td>${name}</td><td>${value}</td></tr>`;
      }
      panels.properties = t + '</table>';
    } else {
      panels.properties = '<p><i>none</i></p>';
    }
    counts.properties = d.properties.length;

    if (d.designations.length) {
      let t = '<table class="grid"><tr><th>Language</th><th>Use</th><th>Value</th></tr>';
      for (const x of d.designations) {
        const use = x.use_code ? `${escape(x.use_display || x.use_code)}${x.use_system ? ` <span class="mappings-system">${escape(x.use_system)}</span>` : ''}` : '';
        t += `<tr><td>${escape(x.language || '')}</td><td>${use}</td><td>${escape(x.value)}</td></tr>`;
      }
      panels.designations = t + '</table>';
    } else {
      panels.designations = '<p><i>none</i></p>';
    }
    counts.designations = d.designations.length;
  }

  let hist = '<table class="grid"><tr><th>Version</th><th>Display</th><th>Status</th></tr>';
  let previous;
  for (const x of d.versions) {
    const href = csUrl(lineId, { version: x.version_id, code: d.code.code });
    const label = `<a class="cs-version-link" data-version="${x.version_id}" href="${escape(href)}" title="${escape(x.version)}">${escape(versionKey(x.version))}</a>` +
      (x.version_id === d.line.current_version_id ? ' (current)' : '');
    if (!x.present) {
      hist += `<tr class="mappings-old"><td>${label}</td><td colspan="2"><i>not in this version</i></td></tr>`;
    } else {
      const changed = previous !== undefined && previous !== x.display;
      hist += `<tr${v && x.version_id === v.version_id ? ' class="mappings-selected"' : ''}><td>${label}</td>` +
        `<td${changed ? ' class="mappings-changed" title="changed from the version before"' : ''}>${escape(x.display || '')}</td><td>${badges(x)}</td></tr>`;
      previous = x.display;
    }
  }
  panels.history = hist + '</table>';
  counts.history = d.versions.filter(x => x.present).length;

  // not in this version: there's only the history
  const tabs = TABS.filter(([key]) => panels[key] !== undefined);
  h += '<div class="mappings-code-box"><div class="mappings-tabs" role="tablist">';
  for (const [key, label] of tabs) {
    const n = counts[key];
    h += `<button type="button" class="mappings-tab${n === 0 ? ' mappings-tab-empty' : ''}" role="tab" data-tab="${key}">` +
      `${label}${n === undefined ? '' : ` <span class="mappings-count">${n.toLocaleString()}</span>`}</button>`;
  }
  h += '</div>';
  for (const [key, label] of tabs) {
    h += `<div class="mappings-panel" role="tabpanel" data-panel="${key}"><h4 class="mappings-panel-title">${label}</h4>${panels[key]}</div>`;
  }
  h += '</div>';
  if (relationshipsBelow && d.facts && (d.parents.length || d.childCount)) {
    // the hierarchy as sections of its own, in the style of the maps' below: parents, then children
    // a long list (a code can have tens of thousands of children: the store gives the first 500)
    // shows its first REL_SHOWN, and the rest when asked, so the maps below aren't pushed off the page
    const item = (x) => `<li>${codeLink(lineId, x.code, x.display, versionParam)}</li>`;
    const list = (items) => {
      if (!items.length) {
        return '<p class="mappings-hint">None.</p>';
      }
      const rest = items.slice(REL_SHOWN);
      return `<ul class="mappings-rel-list">${items.slice(0, REL_SHOWN).map(item).join('')}</ul>` +
        (rest.length ? `<details class="mappings-rel-more"><summary>${rest.length.toLocaleString()} more</summary><ul class="mappings-rel-list">${rest.map(item).join('')}</ul></details>` : '');
    };
    h += '<div class="mappings-maps">' +
      `<h4 class="mappings-maps-title">Parents <span class="mappings-count">${d.parents.length.toLocaleString()}</span></h4>${list(d.parents)}` +
      `<h4 class="mappings-maps-title">Children <span class="mappings-count">${d.childCount.toLocaleString()}</span></h4>${list(d.children)}` +
      (d.childCount > d.children.length ? `<p class="mappings-hint">The first ${d.children.length.toLocaleString()} of ${d.childCount.toLocaleString()}, in code order: ` +
        'use Descendants, above, to search them all.</p>' : '') +
      '</div>';
  }
  if (d.mappings) {
    h += mappingsSection(d, versionParam, canPropose);
  }
  return h;
}

/**
 * The map elements that use the code: from it (it is their source), then to it (it is one of
 * their targets). Each is a card with the whole element: the element is the unit of editing
 */
function mappingsSection(d, versionParam, canPropose) {
  const m = d.mappings;
  const at = { lineId: d.line.line_id, code: d.code.code, version: d.version, versions: d.versions, versionParam, canPropose };
  let h = '<div class="mappings-maps" id="mappings-maps">';
  if (canPropose) {
    h += `<p class="mappings-propose-new"><button type="button" class="btn btn-xs mappings-btn mappings-propose" data-line="${d.line.line_id}" data-code="${escape(d.code.code)}">` +
      'Propose a new mapping from this code</button></p>';
  }
  for (const [key, title, none] of [['asSource', 'Maps from this code', 'No map has this code as a source.'],
    ['asTarget', 'Maps to this code', 'No map has this code as a target.']]) {
    const { total, elements } = m[key];
    h += `<h4 class="mappings-maps-title">${title} <span class="mappings-count">${total.toLocaleString()}</span></h4>`;
    if (!elements.length) {
      h += `<p class="mappings-hint">${none}</p>`;
      continue;
    }
    h += elements.map(e => elementCard(e, key === 'asSource' ? 'source' : 'target', at)).join('');
    if (total > elements.length) {
      h += `<p class="mappings-hint">The first ${elements.length.toLocaleString()} of ${total.toLocaleString()}.</p>`;
    }
  }
  const np = m.newProposals || { asSource: 0, asTarget: 0 };
  if (np.asSource || np.asTarget) {
    // proposals for mappings that don't exist yet: where they are
    const link = (n, what) => `<a class="label label-info" href="${escape(`${BASE}/proposals?line=${at.lineId}&code=${encodeURIComponent(at.code)}`)}">` +
      `${n.toLocaleString()} proposed new mapping${n === 1 ? '' : 's'} ${what} this code</a>`;
    h += `<p class="mappings-new-proposals">${[np.asSource ? link(np.asSource, 'from') : null, np.asTarget ? link(np.asTarget, 'to') : null].filter(Boolean).join(' ')}</p>`;
  }
  if (m.ancestors && m.ancestors.length) {
    // not the maps themselves: where they are
    h += `<h4 class="mappings-maps-title">Ancestors with maps <span class="mappings-count">${m.ancestors.length.toLocaleString()}</span></h4><ul class="mappings-ancestors">`;
    for (const a of m.ancestors) {
      const ways = [a.asSource ? `${a.asSource.toLocaleString()} from` : null, a.asTarget ? `${a.asTarget.toLocaleString()} to` : null].filter(Boolean).join(', ');
      h += `<li><a class="cs-code-link" data-code="${escape(a.code)}" href="${escape(csUrl(at.lineId, { version: versionParam, code: a.code }))}"><code>${escape(a.code)}</code></a> ` +
        `${escape(a.display || '')} <span class="mappings-hint">(${ways})</span></li>`;
    }
    h += '</ul>';
  }
  return h + '</div>';
}

/** A code on a card: a link to it (in place, when it's in the code system shown), its display, or flagged */
function cardCode(code, mapDisplay, line, scope, at, isThis) {
  const display = (line && line.display) || mapDisplay || '';
  let link;
  if (line && line.line_id === at.lineId) {
    link = `<a class="cs-code-link" data-code="${escape(code)}" href="${escape(csUrl(at.lineId, { version: at.versionParam, code }))}"><code>${escape(code)}</code></a>`;
  } else if (line) {
    link = `<a href="${escape(csUrl(line.line_id, { code }))}"><code>${escape(code)}</code></a>`;
  } else {
    link = `<code>${escape(code)}</code>`;
  }
  let h = `<span class="${isThis ? 'mappings-this' : ''}">${link} ${escape(display)}</span>`;
  if (scope.length && !line) {
    h += ' <span class="label label-danger" title="No code system in the scope has this code">not found</span>';
  } else if (line && line.display && mapDisplay && line.display !== mapDisplay) {
    h += ` <span class="mappings-hint" title="The display the map gives">(map: ${escape(mapDisplay)})</span>`;
  }
  return h;
}

/** Whether a group's scope (for this code system) covers the version shown */
function inScopeRange(scope, at) {
  const s = scope.find(x => x.line_id === at.lineId);
  if (!s || !at.version) {
    return true;
  }
  const index = (id) => at.versions.findIndex(v => v.version_id === id);
  const here = index(at.version.version_id);
  const from = s.from_version_id ? index(s.from_version_id) : 0;
  const to = s.to_version_id ? index(s.to_version_id) : at.versions.length - 1;
  return here < 0 || from < 0 || to < 0 || (here >= from && here <= to);
}

/**
 * One element as a card: a head (the map and group: not on the map's own page), then the source
 * and each of its targets with their relationships
 * @param {{head?: boolean}} [options]
 */
function elementCard(e, side, at, { head = true } = {}) {
  const mapName = e.map_title || e.map_name || e.map_url;
  const href = `${BASE}/maps/${e.map_id}?group=${e.group_id}${e.code !== null ? '&q=' + encodeURIComponent(e.code) : ''}`;
  let h = `<div class="mappings-card${inScopeRange(e.scope[side], at) ? '' : ' mappings-card-out'}">`;
  if (head) {
    h += `<div class="mappings-card-head"><a href="${escape(href)}" title="${escape(e.map_url + (e.map_version ? '|' + e.map_version : ''))}">${escape(mapName)}</a>` +
      `${e.map_version ? ` <span class="mappings-hint">${escape(e.map_version)}</span>` : ''}` +
      `${e.map_status ? ` <span class="label label-default">${escape(e.map_status)}</span>` : ''}` +
      ` <span class="mappings-card-group" title="group ${Number(e.group_seq) + 1}"><code>${escape(e.source_uri || '')}</code> &rarr; <code>${escape(e.target_uri || '')}</code></span>`;
    if (!inScopeRange(e.scope[side], at)) {
      h += ` <span class="label label-warning" title="The group's range of versions doesn't include this version">not for ${escape(versionKey(at.version.version))}</span>`;
    }
    const by = rowDefinedBy(e);
    if (by) {
      h += ` <span class="mappings-card-defined-by">${definedByText(by)}</span>`;
    }
    h += cardActions(e, at) + '</div>';
  }
  h += '<table class="mappings-card-element">';
  const source = e.code !== null ? cardCode(e.code, e.display, e.line, e.scope.source, at, side === 'source' && at.code !== null)
    : `value set <code>${escape(e.value_set || '')}</code>`;
  // (no head, on the map's page: its proposals and the button go under the source)
  const comment = (e.comment ? `<div class="mappings-hint">${escape(e.comment)}</div>` : '') +
    (!head && (e.proposals || (at.canPropose && e.element_id)) ? `<div class="mappings-card-foot">${cardActions(e, at)}</div>` : '');
  if (!e.targets.length) {
    h += `<tr><td class="mappings-card-source">${source}${comment}</td><td colspan="2">${e.no_map ? '<span class="label label-default">no map</span>' : '<i>no targets</i>'}</td></tr>`;
  }
  e.targets.forEach((t, i) => {
    const isThis = side === 'target' && t.code === at.code && !!t.line && t.line.line_id === at.lineId;
    const target = (t.code !== null ? cardCode(t.code, t.display, t.line, e.scope.target, at, isThis) : '') +
      (t.value_set ? ` value set <code>${escape(t.value_set)}</code>` : '') +
      (t.attrs.length ? '<div class="mappings-hint">' + t.attrs.map(a => `${escape(a.kind)} ${escape(a.attribute || '')} = ${escape(a.value || '')}`).join('<br>') + '</div>' : '') +
      (t.comment ? `<div class="mappings-hint">${escape(t.comment)}</div>` : '');
    h += '<tr>' + (i === 0 ? `<td class="mappings-card-source" rowspan="${e.targets.length}">${source}${comment}</td>` : '') +
      `<td class="mappings-card-rel" title="${escape(t.relationship)}">${escape(RELATIONSHIP_LABELS[t.relationship] || t.relationship)}</td><td>${target}</td></tr>`;
  });
  return h + '</table></div>';
}

/** On a card's head: its open proposals, and proposing a change to it */
function cardActions(e, at) {
  let h = '<span class="mappings-card-actions">';
  if (e.proposals) {
    h += `<a class="label label-info mappings-proposal-flag" href="${escape(`${BASE}/proposals?group=${e.group_id}&code=${encodeURIComponent(e.code)}`)}" title="Open proposals about this mapping">` +
      `${e.proposals.toLocaleString()} proposal${e.proposals === 1 ? '' : 's'}</a> `;
  }
  // (not to a map a terminology file defined: read-only)
  if (at.canPropose && e.element_id && !e.defined_by) {
    h += `<button type="button" class="btn btn-xs mappings-btn mappings-propose" data-element="${e.element_id}">Propose a change</button>`;
  }
  return h + '</span>';
}

/** What goes beside the browser's title: the URL, Manage, and the version picker */
function browserHeading(line, versions, { q, all, version, code, focus, axis, canManage, valueSets = null, operations = null }) {
  let h = `<span class="mappings-heading-item"><code>${escape(line.uri)}</code>${copyButton(line.uri)}`;
  if (canManage) {
    h += ` &nbsp; <a href="${BASE}/cs/${line.line_id}/settings">Manage</a>`;
  }
  if (valueSets && valueSets.total) {
    h += ` &nbsp; <a href="${escape(vsUrl({ system: line.uri, edition: line.edition }))}" title="Value sets that name this code system, or include a value set that does">` +
      `${Number(valueSets.total).toLocaleString()} value set${valueSets.total === 1 ? '' : 's'}</a>${editionNamed(line, valueSets)}`;
  }
  if (operations) {
    h += ` &nbsp; <a href="${escape(operations)}" title="The terminology server's operations on this code system">Operations</a>`;
  }
  h += '</span>';
  h += `<form class="form-inline mappings-version" method="get" action="${BASE}/cs/${line.line_id}">` +
    `<input type="hidden" name="q" value="${escape(q || '')}">${all ? '<input type="hidden" name="all" value="1">' : ''}` +
    `<input type="hidden" name="code" value="${escape(code || '')}">` + focusFields(focus, axis) +
    '<label>Version: <select name="version" id="cs-version">';
  for (const v of [...versions].reverse()) {
    const selected = String(v.version_id) === String(version || line.current_version_id) ? ' selected' : '';
    h += `<option value="${v.version_id}"${selected} title="${escape(v.version)}">${escape(versionKey(v.version))}${v.version_id === line.current_version_id ? ' (current)' : ''}</option>`;
  }
  h += '</select></label> <noscript><button class="btn btn-default btn-sm" type="submit">Show</button></noscript></form>';
  return h;
}

/** The browser: search on the left, a code on the right (browserHeading goes beside the title) */
function focusFields(focus, axis) {
  return focus ? `<input type="hidden" name="focus" value="${escape(focus)}">` +
    (axis === 'ancestors' ? '<input type="hidden" name="axis" value="ancestors">' : '') : '';
}

function browserPage(line, { q, all, version, focus, axis, resultsHtml, detailHtml, searchAll = false }) {
  let h = `<div class="mappings-browser" data-line="${line.line_id}" data-base="${escape(BASE)}">` +
    '<div class="mappings-left">' +
    // (where every code system can be searched at once: the view, tx/view/browser.js)
    (searchAll ? `<div class="mappings-search-head"><b>Search Code System</b> <a href="${BASE}/search">Search All</a></div>` : '') +
    `<form id="cs-search" method="get" action="${BASE}/cs/${line.line_id}">` +
    `<input type="search" name="q" id="cs-q" class="form-control" placeholder="Code, or 3 letters of a display" value="${escape(q || '')}" autocomplete="off" autofocus>` +
    `<label class="mappings-all"><input type="checkbox" name="all" id="cs-all" value="1"${all ? ' checked' : ''}> include codes not in the current version</label>` +
    `<input type="hidden" name="version" value="${escape(version || '')}">` + focusFields(focus, axis) +
    '</form>' +
    `<div id="cs-results">${resultsHtml}</div></div>` +
    '<div class="mappings-splitter" role="separator" aria-orientation="vertical" aria-label="Drag to resize" aria-valuemin="15" aria-valuemax="75" tabindex="0"></div>' +
    `<div class="mappings-right" id="cs-detail">${detailHtml}</div></div>` +
    `<script src="${BASE}/assets/browser.js?v=${ASSET_VERSION}"></script>`;
  return h;
}

/** The search of every code system: where it is, for a text and the code chosen */
function searchUrl({ q, line, code, version } = {}) {
  const qs = Object.entries({ q, line, code, version }).filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  return `${BASE}/search${qs ? '?' + qs : ''}`;
}

/**
 * The matches of a search of every code system (cs-store.js searchAll), as a table: each code
 * with the code system it is in (the search isn't within one) and that code system's version;
 * an inactive code is greyed
 * @param {Object[]} results
 * @param {{q: string, line?: string, code?: string}} at - the text, and the code chosen
 * @param {number} limit
 */
function searchAllFragment(results, { q, line, code }, limit) {
  if (!q) {
    return '<p class="mappings-hint">Type a code, or words of a display, to search every code system.</p>';
  }
  if (!results.length) {
    return `<p class="mappings-hint">Nothing matches <b>${escape(q)}</b>.</p>`;
  }
  let h = results.length >= limit ? `<p class="mappings-hint">The first ${limit} matches: type more to narrow the search.</p>` : '';
  h += '<table class="table table-condensed table-hover mappings-search-results"><thead><tr><th>Code</th><th>Display</th><th>Code System</th><th>Version</th></tr></thead><tbody>';
  for (const r of results) {
    const active = String(r.line_id) === String(line) && r.code === code;
    const cls = [active ? 'mappings-active' : '', r.inactive ? 'mappings-inactive' : ''].filter(Boolean).join(' ');
    h += `<tr data-line="${Number(r.line_id)}" data-code="${escape(r.code)}"${cls ? ` class="${cls}"` : ''}${r.inactive ? ' title="Inactive"' : ''}>` +
      `<td><a class="cs-code-link" data-line="${Number(r.line_id)}" data-code="${escape(r.code)}" href="${escape(searchUrl({ q, line: r.line_id, code: r.code }))}">` +
      `<code>${escape(r.code)}</code></a></td><td>${escape(r.display || '')}` +
      // (found by another designation than its display: which)
      `${r.matched ? `<div class="mappings-hint">${escape(r.matched)}</div>` : ''}</td>` +
      `<td title="${escape(r.uri)}">${escape(lineLabel(r))}</td><td>${contractedVersion(r.version)}</td></tr>`;
  }
  return h + '</tbody></table>';
}

/**
 * The page that searches every code system: as a code system's browser (browserPage, and the
 * same script), with the matches in a table on the left, which is wider, and whose width is
 * kept apart from the browser's
 */
function searchPage({ q, resultsHtml, detailHtml }) {
  return `<div class="mappings-browser mappings-browser-all" data-mode="all" data-base="${escape(BASE)}">` +
    '<div class="mappings-left">' +
    `<div class="mappings-search-head"><b>Search All Code Systems</b> <a href="${BASE}">Code System List</a></div>` +
    `<form id="cs-search" method="get" action="${BASE}/search">` +
    `<input type="search" name="q" id="cs-q" class="form-control" placeholder="A code, or words of a display, in any code system" value="${escape(q || '')}" autocomplete="off" autofocus>` +
    '</form>' +
    `<div id="cs-results">${resultsHtml}</div></div>` +
    '<div class="mappings-splitter" role="separator" aria-orientation="vertical" aria-label="Drag to resize" aria-valuemin="15" aria-valuemax="75" tabindex="0"></div>' +
    `<div class="mappings-right" id="cs-detail">${detailHtml}</div></div>` +
    `<script src="${BASE}/assets/browser.js?v=${ASSET_VERSION}"></script>`;
}

/** What loading a package did: each CodeSystem and ConceptMap, loaded or skipped (and why) */
function packageResult(r) {
  let h = `${escape(r.package)} (${escape(r.fhirVersion)}): ${Number(r.loaded)} loaded, ${Number(r.skipped)} skipped` +
    '<table class="grid mappings-package-result"><tr><th>Resource</th><th>Version</th><th>Loaded</th></tr>';
  for (const [kind, list] of [['CodeSystem', r.codeSystems || []], ['ConceptMap', r.conceptMaps || []]]) {
    for (const e of list) {
      const link = !e.skipped && e.lineId ? `<a href="${csUrl(e.lineId, { version: e.versionId })}">${escape(e.url)}</a>`
        : !e.skipped && e.mapId ? `<a href="${BASE}/maps/${Number(e.mapId)}">${escape(e.url)}</a>` : escape(e.url || e.file);
      h += `<tr><td><span class="mappings-system">${kind}</span> ${link}</td><td>${escape(e.version || '')}</td>` +
        `<td>${e.skipped ? `<span class="mappings-hint">skipped: ${escape(e.skipped)}</span>` : e.concepts !== undefined ? `${Number(e.concepts).toLocaleString()} concepts` :
          `${Number(e.elements).toLocaleString()} elements`}</td></tr>`;
    }
  }
  return h + '</table>';
}

/** Uploading a CodeSystem */
function uploadPage({ csrf, fhirVersions, editions = [], canCodeSystems = true, canMaps = false }) {
  const what = [canCodeSystems ? 'a CodeSystem' : null, canMaps ? 'a ConceptMap' : null].filter(Boolean).join(' or ');
  let h = `<p>Upload ${what} resource (JSON or XML; R3, R4 or R5), or a FHIR package (a .tgz) with them in it. ` +
    'Loading runs as a task: the page shows it once the file is uploaded.</p><ul>';
  if (canCodeSystems) {
    h += '<li>A CodeSystem must be complete (not a fragment, an example or a supplement) and say its version; a version that is already loaded is refused.</li>';
  }
  if (canMaps) {
    h += '<li>A ConceptMap must be new (its url and version). R4 equivalences become R5 relationships (equivalence itself is not kept). ' +
      'Each group applies to the code systems it names, from the version it names onwards (every version, if it names none); ' +
      'codes the code systems don\'t have are kept, and flagged.</li>';
  }
  h += '<li>A package: its CodeSystems' + (canMaps ? ', then its ConceptMaps,' : '') + ' are each loaded as above, or skipped with the reason ' +
    '(already loaded, not complete, ' + (canMaps ? 'not a code system you manage...' : 'not a code system you manage, a ConceptMap...') +
    '); its ValueSets aren\'t. The package says its FHIR version.</li>';
  h += '</ul>' +
    `<form id="mappings-upload" data-csrf="${escape(csrf || '')}">` +
    '<p><label>File: <input type="file" id="upload-file" required></label></p>' +
    '<p><label>FHIR version of the resource (not for a package): <select id="upload-fhir-version">' +
    fhirVersions.map(v => `<option value="${v}"${v === 'R4' ? ' selected' : ''}>${v}</option>`).join('') + '</select></label></p>' +
    '<p><label>Visible to (for a code system not loaded before, or a map): <select id="upload-visibility">' +
    Object.entries(VISIBILITY_LABELS).map(([k, label]) => `<option value="${k}">${escape(label)}</option>`).join('') + '</select></label></p>';
  if (canMaps && editions.length) {
    h += '<p><label>SNOMED CT edition, for a map that names SNOMED CT without a version: <select id="upload-snomed-edition">' +
      editions.map(e => `<option value="${escape(e.edition)}"${e.edition === '900000000000207008' ? ' selected' : ''}>${escape(e.title || 'SNOMED CT edition ' + e.edition)}</option>`).join('') +
      '</select></label></p>';
  }
  h += '<p><button class="btn btn-primary" type="submit">Upload</button></p>' +
    '<p id="upload-status"></p></form>' +
    `<h3>A package from the package servers</h3><form method="post" action="${BASE}/packages" class="form-inline">${csrfField(csrf)}` +
    '<p><label>Package: <input class="form-control input-sm" name="package" required maxlength="270" placeholder="id, or id#version" size="40"></label> ' +
    '<label>Visible to: <select name="visibility" class="form-control input-sm">' +
    Object.entries(VISIBILITY_LABELS).map(([k, label]) => `<option value="${k}">${escape(label)}</option>`).join('') + '</select></label> ' +
    (canMaps && editions.length ? '<label>SNOMED CT edition: <select name="snomedEdition" class="form-control input-sm">' +
      editions.map(e => `<option value="${escape(e.edition)}"${e.edition === '900000000000207008' ? ' selected' : ''}>${escape(e.title || 'SNOMED CT edition ' + e.edition)}</option>`).join('') +
      '</select></label> ' : '') +
    '<button class="btn btn-primary btn-sm" type="submit">Load</button></p>' +
    '<p class="mappings-hint">With no version, the latest. The same as uploading it: only what is in it that you can load is loaded.</p></form>' +
    '<p>With an API token (from your account page):</p>' +
    `<pre>curl -u {login}:{token} --data-binary @resource.json -H "Content-Type: application/octet-stream" \\\n  "{server}${BASE}/upload?fhirVersion=R4&amp;visibility=public"</pre>` +
    (canMaps ? '<p class="mappings-hint">For a map: <code>&amp;snomedEdition={module id}</code> says which SNOMED CT edition a group with no version means (default: the International Edition).</p>' : '') +
    `<script src="${BASE}/assets/upload.js?v=${ASSET_VERSION}"></script>`;
  return h;
}

function size(n) {
  if (n === null || n === undefined) {
    return '';
  }
  return n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6)).toLocaleString()} MB`;
}

/** The sqlite-v2 terminology files a manager can load from the server */
function filesPage(files, { csrf, canDownload }) {
  let h = '<p>Terminology files (sqlite-v2) on this server, in the terminology cache' +
    (canDownload ? ', and those the terminology server\'s library names that aren\'t here yet (these are downloaded first, then removed once loaded)' : '') +
    '. Loading one runs as a task (one that is waiting for its turn says Queued); a version that is already loaded is refused.</p>';
  if (!files.length) {
    return h + '<p><i>No terminology files.</i></p>';
  }
  h += '<table class="grid"><tr><th>File</th><th>Code system</th><th>Version</th><th>Concepts</th><th>Size</th><th></th><th>Concept maps</th></tr>';
  for (const f of files) {
    const x = f.header;
    let action;
    let maps = '';
    if (f.task && !(f.loaded && f.loaded.state === 'ready')) {
      // asked for: waiting for its turn, or being loaded
      action = taskStatus(f.task);
    } else if (f.loaded) {
      action = f.loaded.state === 'ready' ? `<a href="${csUrl(f.loaded.line_id, { version: f.loaded.version_id })}">Loaded</a>` : '<i>loading</i>';
      // the concept maps the file defines, for the version loaded from it (as on the code system's Manage page)
      maps = f.loaded.state === 'ready' ? fileMapsCell({ line_id: f.loaded.line_id }, f.loaded, csrf, f.header ? f.header.fileMaps : null) : '';
    } else {
      action = `<form method="post" action="${BASE}/files/load" class="mappings-delete">${csrfField(csrf)}` +
        `<input type="hidden" name="name" value="${escape(f.name)}">` +
        `<button class="btn btn-primary btn-xs" type="submit">${f.present ? 'Load' : 'Download and load'}</button></form>`;
    }
    h += `<tr><td><code>${escape(f.name)}</code></td>` +
      `<td>${x ? `${escape(x.title || '')}<br><span class="mappings-system">${escape(x.url)}</span>` : `<span class="mappings-system">${escape(f.uri)}</span>`}</td>` +
      `<td${x ? ` title="${escape(x.version)}"` : ''}>${x ? escape(versionKey(x.version)) : f.loaded ? escape(versionKey(f.loaded.version)) : '<i>not downloaded</i>'}</td>` +
      `<td>${x ? Number(x.conceptCount).toLocaleString() : ''}</td><td>${size(f.size)}</td><td>${action}</td><td>${maps}</td></tr>`;
  }
  return h + '</table>';
}

const STATE_LABELS = { queued: 'label-default', running: 'label-info', done: 'label-success', failed: 'label-danger' };

function tasksPage(tasks) {
  if (!tasks.length) {
    return '<p><i>No tasks.</i></p>';
  }
  let h = '<table class="grid"><tr><th>#</th><th>Task</th><th>State</th><th>Progress</th><th>By</th><th>Queued</th><th>Finished</th><th>Took</th></tr>';
  for (const t of tasks) {
    h += `<tr><td><a href="${BASE}/tasks/${t.task_id}">${t.task_id}</a></td><td>${escape(t.title)}</td>` +
      `<td><span class="label ${STATE_LABELS[t.state] || 'label-default'}">${escape(t.state)}</span></td>` +
      `<td>${escape(t.state === 'failed' ? t.message || '' : t.progress || '')}</td><td>${userLabel(t)}</td>` +
      `<td>${when(t.created)}</td><td>${when(t.finished)}</td><td>${escape(took(t))}</td></tr>`;
  }
  return h + '</table>';
}

function taskPage(t) {
  let h = '<table class="grid">';
  const row = (k, v) => {
    h += `<tr><th>${k}</th><td>${v}</td></tr>`;
  };
  row('Task', escape(t.title));
  row('State', `<span class="label ${STATE_LABELS[t.state] || 'label-default'}">${escape(t.state)}</span>`);
  row('Progress', escape(t.progress || ''));
  if (t.message) {
    row('Message', escape(t.message));
  }
  row('Queued', `${when(t.created)} by ${userLabel(t)}`);
  row('Started', when(t.started));
  row('Finished', when(t.finished));
  row('Took', escape(took(t)));
  if (t.result) {
    let result;
    try {
      result = JSON.parse(t.result);
    } catch (e) {
      result = null;
    }
    if (result && result.package) {
      row('Result', packageResult(result));
    } else if (result && result.fileMaps) {
      row('Result', `The concept maps of <a href="${csUrl(result.lineId, { version: result.versionId })}">version ${escape(versionKey(result.version || ''))}</a>` +
        ((result.conceptMaps || []).length ? fileMapsResult(result.conceptMaps) : ': the file defines none'));
    } else if (result && result.lineId) {
      row('Result', `${Number(result.concepts).toLocaleString()} concepts, ${Number(result.edges).toLocaleString()} relationships, ` +
        `${Number(result.closure).toLocaleString()} closure rows${result.current ? '; now the current version' : ''}. ` +
        `<a href="${csUrl(result.lineId, { version: result.versionId })}">Browse it</a>` + fileMapsResult(result.conceptMaps));
    } else {
      row('Result', escape(t.result));
    }
  }
  h += '</table>';
  if (t.state === 'queued' || t.state === 'running') {
    h += '<p class="mappings-hint">This page refreshes every few seconds while the task runs.</p>';
  }
  return h;
}

/** The concept maps a terminology file defined, loaded with its version (or skipped, and why) */
function fileMapsResult(maps) {
  if (!Array.isArray(maps) || !maps.length) {
    return '';
  }
  let h = '<table class="grid mappings-package-result"><tr><th>Concept map the file defines</th><th>Elements</th><th>Loaded</th></tr>';
  for (const m of maps) {
    h += `<tr><td>${m.loaded && m.mapId ? `<a href="${BASE}/maps/${Number(m.mapId)}">${escape(m.url)}</a>` : escape(m.url)}</td>` +
      `<td>${m.loaded ? Number(m.elements).toLocaleString() : ''}</td>` +
      `<td>${m.loaded ? 'yes' + (m.notes && m.notes.length ? `<div class="mappings-hint">${m.notes.map(n => escape(n)).join('<br>')}</div>` : '')
        : `no: ${escape(m.reason || '')}`}</td></tr>`;
  }
  return h + '</table>';
}

/**
 * A version's concept maps from its terminology file: how many are loaded (of how many the file
 * defines), and loading those that aren't (a version loaded before they came with it)
 * @param {Object} line
 * @param {{version_id: number, source: string|null, file_map_count: number}} v
 * @param {string} csrf
 * @param {number|null} defined - how many the file defines (its header's fileMaps); null: not known (the file isn't here)
 */
/**
 * A task that was asked for and hasn't finished: Queued (waiting for its turn) or Loading (with
 * how far the task says it is), linked to the task
 */
function taskStatus(task) {
  const running = task.state === 'running';
  return `<a href="${BASE}/tasks/${Number(task.task_id)}">${running ? 'Loading' : 'Queued'}</a>` +
    (running && task.progress ? `<div class="mappings-hint">${escape(task.progress)}</div>` : '');
}

function fileMapsCell(line, v, csrf, defined = null) {
  if (!v.source) {
    return '';
  }
  if (defined === 0) {
    return '<span class="mappings-hint">The file defines none</span>';
  }
  const n = Number(v.file_map_count || 0);
  const of = defined === null ? '' : ` of ${defined.toLocaleString()}`;
  if (v.file_maps_task) {
    // asked for (v.file_maps_task: the task): no button until it has finished
    return `${n ? `${n.toLocaleString()}${of} loaded ` : ''}${taskStatus(v.file_maps_task)}`;
  }
  if (defined !== null && n >= defined) {
    return `${n.toLocaleString()}${of} loaded`;
  }
  return `${n ? `${n.toLocaleString()}${of} loaded ` : ''}<form method="post" action="${BASE}/cs/${line.line_id}/versions/${v.version_id}/file-maps" class="mappings-inline">` +
    `${csrfField(csrf)}<button class="btn btn-default btn-xs" type="submit" title="Load the concept maps ${escape(v.source)} defines (those not loaded already)">` +
    `${n ? 'Load the missing ones' : `Load the file's ${defined === null ? '' : defined.toLocaleString() + ' '}concept map${defined === 1 ? '' : 's'}`}</button></form>`;
}

function settingsPage(line, versions, { csrf }) {
  let h = `<p><code>${escape(line.uri)}</code> &nbsp; <a href="${csUrl(line.line_id)}">Browse</a></p>`;
  h += `<form method="post" action="${BASE}/cs/${line.line_id}/settings">${csrfField(csrf)}<table class="grid">`;
  h += `<tr><th>Title</th><td><input class="form-control" name="title" value="${escape(line.title || '')}"></td></tr>`;
  h += '<tr><th>Visible to</th><td><select name="visibility">' + Object.entries(VISIBILITY_LABELS)
    .map(([k, label]) => `<option value="${k}"${line.visibility === k ? ' selected' : ''}>${escape(label)}</option>`).join('') + '</select></td></tr>';
  h += '<tr><th>Current version</th><td><select name="current">' +
    `<option value=""${line.current_fixed ? '' : ' selected'}>Choose by version (now ${escape(line.current_version ? versionKey(line.current_version) : 'none')})</option>`;
  for (const v of [...versions].reverse()) {
    h += `<option value="${v.version_id}"${line.current_fixed && line.current_version_id === v.version_id ? ' selected' : ''}>${escape(versionKey(v.version))}</option>`;
  }
  h += '</select></td></tr></table><p><button class="btn btn-primary" type="submit">Save</button></p></form>';
  h += '<h3>Versions</h3><table class="grid"><tr><th>Version</th><th>Status</th><th>Codes</th><th>Pins</th><th>Loaded</th><th>Concept maps</th><th></th></tr>';
  for (const v of [...versions].reverse()) {
    h += `<tr><td title="${escape(v.version)}">${escape(versionKey(v.version))}${v.version_id === line.current_version_id ? ' (current)' : ''}</td><td>${escape(v.status || '')}</td>` +
      `<td>${Number(v.concept_count).toLocaleString()}</td><td>${Number(v.pin_count)}</td>` +
      `<td>${when(v.loaded)} ${userLabel(v)}</td><td>${fileMapsCell(line, v, csrf, v.file_maps_defined === undefined ? null : v.file_maps_defined)}</td>` +
      `<td><form method="post" action="${BASE}/cs/${line.line_id}/versions/${v.version_id}/delete" class="mappings-delete">${csrfField(csrf)}` +
      `<button class="btn btn-danger btn-xs" type="submit"${v.pin_count > 0 ? ' disabled title="maps are pinned to it"' : ''}>Delete</button></form></td></tr>`;
  }
  return h + `</table><script src="${BASE}/assets/settings.js?v=${ASSET_VERSION}"></script>`;
}

const PAGES = {
  size, valueSetsPage, valueSetPage, vsUrl, searchPage, searchAllFragment, searchUrl, elementCard, RELATIONSHIP_LABELS, took, homePage, mapsPage, mapPage, filesPage, browserHeading, browserPage, resultsFragment, detailFragment,
  uploadPage, tasksPage, taskPage, settingsPage, viewStatusPage, csUrl, lineLabel, lineContent, contractedUrl, contractionPrefixes, contractedVersion, scoreBadge, userLabel, scorePage, ASSET_VERSION
};

/**
 * The same pages somewhere else: every link they make starts with base
 * @param {string} base - the path the pages are served at (no trailing /)
 */
function at(base) {
  const there = { BASE: base };
  for (const [name, value] of Object.entries(PAGES)) {
    there[name] = typeof value !== 'function' ? value : (...args) => {
      const was = BASE;
      BASE = base;
      try {
        return value(...args);
      } finally {
        BASE = was;
      }
    };
  }
  return there;
}

module.exports = { ...PAGES, BASE, at };
