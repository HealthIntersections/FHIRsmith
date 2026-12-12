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
 * @module mappings/pages
 */

const escape = require('escape-html');

const BASE = '/mappings';

function csUrl(lineId, params = {}) {
  const qs = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  return `${BASE}/cs/${lineId}${qs ? '?' + qs : ''}`;
}

function when(d) {
  if (!d) {
    return '';
  }
  const t = d instanceof Date ? d : new Date(d);
  return isNaN(t.getTime()) ? escape(String(d)) : escape(t.toISOString().replace('T', ' ').slice(0, 19));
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

/** The list of code systems */
function homePage(lines, { canUpload, isManagerOf }) {
  let h = '<p>Code systems held across their versions: choose one to search and browse its codes.</p>';
  if (canUpload) {
    h += `<p><a class="btn btn-primary" href="${BASE}/upload">Upload a code system</a> <a class="btn btn-default" href="${BASE}/tasks">Tasks</a></p>`;
  }
  if (!lines.length) {
    return h + '<p><i>No code systems have been loaded yet.</i></p>';
  }
  h += '<table class="grid"><tr><th>Code System</th><th>URL</th><th>Current version</th><th>Versions</th><th>Codes</th><th>Visible to</th><th></th></tr>';
  for (const l of lines) {
    h += `<tr><td><a href="${csUrl(l.line_id)}">${escape(l.title || l.uri)}</a></td><td><code>${escape(l.uri)}</code></td>` +
      `<td>${escape(l.current_version || '')}</td><td>${Number(l.version_count)}</td>` +
      `<td>${l.concept_count === null || l.concept_count === undefined ? '' : Number(l.concept_count).toLocaleString()}</td>` +
      `<td>${escape(VISIBILITY_LABELS[l.visibility] || l.visibility)}</td>` +
      `<td>${isManagerOf(l.uri) ? `<a href="${BASE}/cs/${l.line_id}/settings">Manage</a>` : ''}</td></tr>`;
  }
  return h + '</table>';
}

/** The search results (left) */
function resultsFragment(lineId, results, { q, version, all }) {
  if (!q) {
    return '<p class="mappings-hint">Search by code or display.</p>';
  }
  if (!results.length) {
    return `<p class="mappings-hint">Nothing matches <b>${escape(q)}</b>.</p>`;
  }
  let h = '<ul class="mappings-results">';
  for (const r of results) {
    const href = csUrl(lineId, { q, all: all ? '1' : '', version, code: r.code });
    h += `<li${r.in_current ? '' : ' class="mappings-old"'}><a class="cs-code-link" data-code="${escape(r.code)}" href="${escape(href)}">` +
      `<code>${escape(r.code)}</code> ${escape(r.display || '')}</a>${r.in_current ? '' : ' <span class="label label-default">not current</span>'}</li>`;
  }
  return h + '</ul>';
}

function codeLink(lineId, code, display, version) {
  const href = csUrl(lineId, { version, code });
  return `<a class="cs-code-link" data-code="${escape(code)}" href="${escape(href)}"><code>${escape(code)}</code></a> ${escape(display || '')}`;
}

/** A code's details in one version, and its history (right) */
function detailFragment(d, { version }) {
  if (!d) {
    return '<p class="mappings-hint">That code is not in any version of this code system.</p>';
  }
  const lineId = d.line.line_id;
  const v = d.version;
  const versionParam = version || '';
  let h = `<h3><code>${escape(d.code.code)}</code> ${escape((d.facts && d.facts.display) || d.code.display || '')}</h3>`;
  if (!v) {
    h += '<p class="mappings-hint">That version is not loaded.</p>';
  } else if (!d.facts) {
    h += `<p><span class="label label-danger">not in version ${escape(v.version)}</span></p>`;
  } else {
    h += `<p>Version ${escape(v.version)}${v.version_id === d.line.current_version_id ? ' (current)' : ''} ${badges(d.facts)}</p>`;
    if (d.facts.definition) {
      h += `<p class="mappings-definition">${escape(d.facts.definition)}</p>`;
    }
    if (d.parents === null) {
      h += '<p class="mappings-hint">The relationships of this version were not kept (only the current version, and versions maps are pinned to, keep them).</p>';
    } else {
      h += '<h4>Parents</h4>' + (d.parents.length ? '<ul>' + d.parents.map(p => `<li>${codeLink(lineId, p.code, p.display, versionParam)}</li>`).join('') + '</ul>' : '<p><i>none</i></p>');
      h += `<h4>Children${d.childCount > d.children.length ? ` (the first ${d.children.length} of ${d.childCount.toLocaleString()})` : ''}</h4>` +
        (d.children.length ? '<ul>' + d.children.map(c => `<li>${codeLink(lineId, c.code, c.display, versionParam)}</li>`).join('') + '</ul>' : '<p><i>none</i></p>');
    }
    if (d.designations.length) {
      h += '<h4>Designations</h4><table class="grid"><tr><th>Language</th><th>Use</th><th>Value</th></tr>';
      for (const x of d.designations) {
        const use = x.use_code ? `${escape(x.use_display || x.use_code)}${x.use_system ? ` <span class="mappings-system">${escape(x.use_system)}</span>` : ''}` : '';
        h += `<tr><td>${escape(x.language || '')}</td><td>${use}</td><td>${escape(x.value)}</td></tr>`;
      }
      h += '</table>';
    }
    if (d.properties.length) {
      h += '<h4>Properties</h4><table class="grid"><tr><th>Property</th><th>Value</th></tr>';
      for (const p of d.properties) {
        let value = escape(p.value === null ? '' : p.value);
        if (p.value_type === 'Coding') {
          value = `${p.value_system ? `<span class="mappings-system">${escape(p.value_system)}</span> ` : ''}<code>${value}</code>${p.value_display ? ' ' + escape(p.value_display) : ''}`;
        } else if (p.value_type === 'code') {
          value = `<code>${value}</code>`;
        }
        h += `<tr><td>${escape(p.property)}</td><td>${value}</td></tr>`;
      }
      h += '</table>';
    }
  }
  h += '<h4>History</h4><table class="grid"><tr><th>Version</th><th>Display</th><th>Status</th></tr>';
  let previous;
  for (const x of d.versions) {
    const href = csUrl(lineId, { version: x.version_id, code: d.code.code });
    const label = `<a class="cs-version-link" data-version="${x.version_id}" href="${escape(href)}">${escape(x.version)}</a>` +
      (x.version_id === d.line.current_version_id ? ' (current)' : '');
    if (!x.present) {
      h += `<tr class="mappings-old"><td>${label}</td><td colspan="2"><i>not in this version</i></td></tr>`;
    } else {
      const changed = previous !== undefined && previous !== x.display;
      h += `<tr${v && x.version_id === v.version_id ? ' class="mappings-selected"' : ''}><td>${label}</td>` +
        `<td${changed ? ' class="mappings-changed" title="changed from the version before"' : ''}>${escape(x.display || '')}</td><td>${badges(x)}</td></tr>`;
      previous = x.display;
    }
  }
  return h + '</table>';
}

/** The browser: search on the left, a code on the right */
function browserPage(line, versions, { q, all, version, code, resultsHtml, detailHtml, canManage }) {
  let h = `<p><code>${escape(line.uri)}</code>`;
  if (canManage) {
    h += ` &nbsp; <a href="${BASE}/cs/${line.line_id}/settings">Manage</a>`;
  }
  h += '</p>';
  h += `<form class="form-inline mappings-version" method="get" action="${BASE}/cs/${line.line_id}">` +
    `<input type="hidden" name="q" value="${escape(q || '')}">${all ? '<input type="hidden" name="all" value="1">' : ''}` +
    `<input type="hidden" name="code" value="${escape(code || '')}">` +
    '<label>Version: <select name="version" id="cs-version">';
  for (const v of [...versions].reverse()) {
    const selected = String(v.version_id) === String(version || line.current_version_id) ? ' selected' : '';
    h += `<option value="${v.version_id}"${selected}>${escape(v.version)}${v.version_id === line.current_version_id ? ' (current)' : ''}</option>`;
  }
  h += '</select></label> <noscript><button class="btn btn-default btn-sm" type="submit">Show</button></noscript></form>';
  h += `<div class="mappings-browser" data-line="${line.line_id}">` +
    '<div class="mappings-left">' +
    `<form id="cs-search" method="get" action="${BASE}/cs/${line.line_id}">` +
    `<input type="search" name="q" id="cs-q" class="form-control" placeholder="Code or display" value="${escape(q || '')}" autocomplete="off" autofocus>` +
    `<label class="mappings-all"><input type="checkbox" name="all" id="cs-all" value="1"${all ? ' checked' : ''}> include codes not in the current version</label>` +
    `<input type="hidden" name="version" value="${escape(version || '')}">` +
    '</form>' +
    `<div id="cs-results">${resultsHtml}</div></div>` +
    `<div class="mappings-right" id="cs-detail">${detailHtml}</div></div>` +
    `<script src="${BASE}/assets/browser.js"></script>`;
  return h;
}

/** Uploading a CodeSystem */
function uploadPage({ csrf, fhirVersions }) {
  return '<p>Upload a CodeSystem resource (JSON or XML; R3, R4 or R5). It must be complete (not a fragment, an example or a supplement) and say its version; ' +
    'a version that is already loaded is refused. Loading runs as a task: the page shows it once the file is uploaded.</p>' +
    `<form id="mappings-upload" data-csrf="${escape(csrf || '')}">` +
    '<p><label>File: <input type="file" id="upload-file" required></label></p>' +
    '<p><label>FHIR version of the resource: <select id="upload-fhir-version">' +
    fhirVersions.map(v => `<option value="${v}"${v === 'R4' ? ' selected' : ''}>${v}</option>`).join('') + '</select></label></p>' +
    '<p><label>Visible to (for a code system not loaded before): <select id="upload-visibility">' +
    Object.entries(VISIBILITY_LABELS).map(([k, label]) => `<option value="${k}">${escape(label)}</option>`).join('') + '</select></label></p>' +
    '<p><button class="btn btn-primary" type="submit">Upload</button></p>' +
    '<p id="upload-status"></p></form>' +
    '<p>With an API token (from your account page):</p>' +
    `<pre>curl -u {login}:{token} --data-binary @codesystem.json -H "Content-Type: application/octet-stream" \\\n  "{server}${BASE}/upload?fhirVersion=R4&amp;visibility=public"</pre>` +
    `<script src="${BASE}/assets/upload.js"></script>`;
}

const STATE_LABELS = { queued: 'label-default', running: 'label-info', done: 'label-success', failed: 'label-danger' };

function tasksPage(tasks) {
  if (!tasks.length) {
    return '<p><i>No tasks.</i></p>';
  }
  let h = '<table class="grid"><tr><th>#</th><th>Task</th><th>State</th><th>Progress</th><th>By</th><th>Queued</th><th>Finished</th></tr>';
  for (const t of tasks) {
    h += `<tr><td><a href="${BASE}/tasks/${t.task_id}">${t.task_id}</a></td><td>${escape(t.title)}</td>` +
      `<td><span class="label ${STATE_LABELS[t.state] || 'label-default'}">${escape(t.state)}</span></td>` +
      `<td>${escape(t.state === 'failed' ? t.message || '' : t.progress || '')}</td><td>${escape(t.user_login || '')}</td>` +
      `<td>${when(t.created)}</td><td>${when(t.finished)}</td></tr>`;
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
  row('Queued', `${when(t.created)} by ${escape(t.user_login || '')}`);
  row('Started', when(t.started));
  row('Finished', when(t.finished));
  if (t.result) {
    let result;
    try {
      result = JSON.parse(t.result);
    } catch (e) {
      result = null;
    }
    if (result && result.lineId) {
      row('Result', `${Number(result.concepts).toLocaleString()} concepts, ${Number(result.edges).toLocaleString()} relationships, ` +
        `${Number(result.closure).toLocaleString()} closure rows${result.current ? '; now the current version' : ''}. ` +
        `<a href="${csUrl(result.lineId, { version: result.versionId })}">Browse it</a>`);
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

function settingsPage(line, versions, { csrf }) {
  let h = `<p><code>${escape(line.uri)}</code> &nbsp; <a href="${csUrl(line.line_id)}">Browse</a></p>`;
  h += `<form method="post" action="${BASE}/cs/${line.line_id}/settings">${csrfField(csrf)}<table class="grid">`;
  h += `<tr><th>Title</th><td><input class="form-control" name="title" value="${escape(line.title || '')}"></td></tr>`;
  h += '<tr><th>Visible to</th><td><select name="visibility">' + Object.entries(VISIBILITY_LABELS)
    .map(([k, label]) => `<option value="${k}"${line.visibility === k ? ' selected' : ''}>${escape(label)}</option>`).join('') + '</select></td></tr>';
  h += '<tr><th>Current version</th><td><select name="current">' +
    `<option value=""${line.current_fixed ? '' : ' selected'}>Choose by version (now ${escape(line.current_version || 'none')})</option>`;
  for (const v of [...versions].reverse()) {
    h += `<option value="${v.version_id}"${line.current_fixed && line.current_version_id === v.version_id ? ' selected' : ''}` +
      `${v.structure === 'present' ? '' : ' disabled'}>${escape(v.version)}${v.structure === 'present' ? '' : ' (relationships not kept)'}</option>`;
  }
  h += '</select></td></tr></table><p><button class="btn btn-primary" type="submit">Save</button></p></form>';
  h += '<h3>Versions</h3><table class="grid"><tr><th>Version</th><th>Status</th><th>Codes</th><th>Relationships</th><th>Pins</th><th>Loaded</th><th></th></tr>';
  for (const v of [...versions].reverse()) {
    h += `<tr><td>${escape(v.version)}${v.version_id === line.current_version_id ? ' (current)' : ''}</td><td>${escape(v.status || '')}</td>` +
      `<td>${Number(v.concept_count).toLocaleString()}</td><td>${v.structure === 'present' ? 'kept' : 'not kept'}</td><td>${Number(v.pin_count)}</td>` +
      `<td>${when(v.loaded)} ${escape(v.user_login || '')}</td>` +
      `<td><form method="post" action="${BASE}/cs/${line.line_id}/versions/${v.version_id}/delete" class="mappings-delete">${csrfField(csrf)}` +
      `<button class="btn btn-danger btn-xs" type="submit"${v.pin_count > 0 ? ' disabled title="maps are pinned to it"' : ''}>Delete</button></form></td></tr>`;
  }
  return h + `</table><script src="${BASE}/assets/settings.js"></script>`;
}

module.exports = { homePage, browserPage, resultsFragment, detailFragment, uploadPage, tasksPage, taskPage, settingsPage, csUrl, BASE };
