//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The proposal pages (proposals.js): the list, a proposal with its history, the categories, and
 * the panel a proposal is made in (its form is built by assets/propose.js, from the data here).
 * Everything from a user is escaped; their markdown is rendered without HTML (renderMarkdown).
 *
 * @module mappings/proposal-pages
 */

const escape = require('escape-html');
const { elementCard, lineLabel, userLabel, scoreBadge, RELATIONSHIP_LABELS, BASE } = require('../tx/view/pages');
const {
  renderMarkdown, ACTION_LABELS, KIND_LABELS, KINDS, DELETE_KINDS, STATUSES, STATUS_LABELS, EDITOR_STATUSES
} = require('./proposal-content');

const STATUS_CLASSES = {
  proposed: 'label-primary', waiting: 'label-warning', queued: 'label-info', rejected: 'label-danger', 'rejected-closed': 'label-danger',
  approved: 'label-success', applied: 'label-success', closed: 'label-default'
};

function csrfField(token) {
  return `<input type="hidden" name="_csrf" value="${escape(token || '')}">`;
}

function when(d) {
  return d ? escape(new Date(d).toISOString().replace('T', ' ').slice(0, 16)) : '';
}

function statusLabel(status) {
  return `<span class="label ${STATUS_CLASSES[status] || 'label-default'}">${escape(STATUS_LABELS[status] || status)}</span>`;
}

function mapName(p) {
  return `${p.map_title || p.map_name || p.map_url}${p.map_version ? ' ' + p.map_version : ''}`;
}

/** What a proposal is, in a line: its action and code */
function summary(p) {
  const e = p.proposed || p.base || {};
  const code = p.action === 'revise' && p.proposed && p.base && p.proposed.code !== p.base.code ? `${p.base.code} → ${p.proposed.code}` : (e.code || p.code);
  const targets = p.proposed ? (p.proposed.noMap ? 'no map' : p.proposed.targets.map(t => t.code).join(', ')) : '';
  return `${escape(ACTION_LABELS[p.action] || p.action)}: <code>${escape(code)}</code>${e.display ? ' ' + escape(e.display) : ''}` +
    (targets ? ` <span class="mappings-hint">→ ${escape(targets.length > 80 ? targets.slice(0, 80) + '…' : targets)}</span>` : '');
}

// ---- the panel ----

/** A message in the panel, instead of the form */
function panelMessage(message) {
  return `<div class="mappings-panel-body"><p>${escape(message)}</p><p><button type="button" class="btn btn-sm mappings-btn mappings-panel-close">Close</button></p></div>`;
}

/**
 * The panel: a heading, and the data propose.js builds the form from (as JSON in a script
 * element that isn't run: < is escaped, so nothing in it can end the element)
 * @param {Object} data - see proposals.js formFragment
 */
function panel(data) {
  const title = data.proposalId ? `Revise proposal ${data.proposalId}` : data.action === 'revise' ? 'Propose a change to this mapping' : 'Propose a new mapping';
  const json = JSON.stringify({
    ...data,
    kinds: KINDS.map(k => [k, KIND_LABELS[k]]),
    deleteKinds: DELETE_KINDS,
    relationships: Object.entries(RELATIONSHIP_LABELS)
  }).replace(/</g, '\\u003c');
  return `<div class="mappings-panel-body"><h3 class="mappings-panel-title">${escape(title)}</h3>` +
    `<script type="application/json" class="mappings-proposal-data">${json}</script>` +
    '<div class="mappings-proposal-form"></div></div>';
}

// ---- a proposal ----

/**
 * A proposal: what it is about, the element as it was and as proposed (cards), why, and its
 * history; with the forms for comments, editors and the proposer
 * @param {Object} cards - base, proposed (cardElement, filled), now (the element now, if it has changed)
 */
function proposalPage(p, events, cards, { user, editor, csrf, categories, revisable, open }) {
  const at = { lineId: null, code: null, version: null, versions: [], versionParam: '', canPropose: false };
  let h = '<div class="mappings-proposal">';
  h += `<p class="mappings-proposal-head">${statusLabel(p.status)} <span class="label label-default">${escape(KIND_LABELS[p.kind] || p.kind)}</span>` +
    `${p.category_name ? ` <span class="label label-info">${escape(p.category_name)}</span>` : ''}` +
    `${p.hidden ? ' <span class="label label-danger">hidden</span>' : ''} &nbsp; ${summary(p)}</p>` +
    `<p class="mappings-hint">${userLabel(p)} proposed this ${when(p.created)}, in ` +
    `<a href="${BASE}/maps/${p.map_id}?group=${p.group_id}&amp;q=${encodeURIComponent(p.code)}">${escape(mapName(p))}</a>, group ${Number(p.group_seq) + 1} ` +
    `(<code>${escape(p.source_uri || '')}</code> → <code>${escape(p.target_uri || '')}</code>)</p>`;
  if (cards.now) {
    h += '<div class="alert alert-warning mappings-proposal-changed">The mapping has changed since this was proposed. Now:' +
      elementCard(cards.now, 'source', at, { head: false }) + '</div>';
  }
  h += '<div class="mappings-proposal-cards">';
  h += `<div><h4>${p.action === 'new' ? 'Now' : 'The mapping'}</h4>${cards.base ? elementCard(cards.base, 'source', at, { head: false }) : '<p class="mappings-hint">No mapping yet.</p>'}</div>`;
  h += `<div><h4>Proposed</h4>${cards.proposed ? elementCard(cards.proposed, 'source', at, { head: false }) : '<p><span class="label label-danger">delete this mapping</span></p>'}</div>`;
  h += '</div>';
  h += `<h4>Why</h4><div class="mappings-markdown">${renderMarkdown(p.justification)}</div>`;
  if (revisable) {
    h += '<div class="mappings-proposer"><button type="button" class="btn btn-sm mappings-btn mappings-propose" data-proposal="' + p.proposal_id + '">Revise</button> ' +
      `<form class="mappings-inline" method="post" action="${BASE}/proposals/${p.proposal_id}/withdraw" onsubmit="return confirm('Withdraw this proposal?')">${csrfField(csrf)}` +
      '<button class="btn btn-sm mappings-btn" type="submit">Withdraw</button></form></div>';
  }

  h += '<h4>History</h4><ol class="mappings-history">';
  for (const e of events) {
    h += historyItem(p, e, { editor, csrf });
  }
  h += '</ol>';

  if (editor) {
    h += `<form class="mappings-editor-form" method="post" action="${BASE}/proposals/${p.proposal_id}/status">${csrfField(csrf)}` +
      '<h4>Editor</h4><div class="form-inline"><label>Status <select name="status" class="form-control input-sm">';
    for (const s of p.status === 'applied' ? ['applied'] : EDITOR_STATUSES) {
      h += `<option value="${s}"${s === p.status ? ' selected' : ''}>${escape(STATUS_LABELS[s])}</option>`;
    }
    h += '</select></label> <label>Category <select name="category" class="form-control input-sm"><option value="">(none)</option>';
    // (the proposal's own category, even if it has been retired since)
    const choices = p.category_id && !categories.some(c => c.category_id === p.category_id) ? [...categories, { category_id: p.category_id, name: p.category_name }] : categories;
    for (const c of choices) {
      h += `<option value="${c.category_id}"${c.category_id === p.category_id ? ' selected' : ''}>${escape(c.name)}</option>`;
    }
    h += '</select></label></div>' +
      '<textarea name="note" class="form-control" rows="2" placeholder="A note (markdown), if you want to say why"></textarea>' +
      '<p><button class="btn btn-primary btn-sm" type="submit">Save</button></p></form>' +
      `<form method="post" action="${BASE}/proposals/${p.proposal_id}/hide">${csrfField(csrf)}<input type="hidden" name="hidden" value="${p.hidden ? '0' : '1'}">` +
      `<p><button class="btn btn-xs mappings-btn${p.hidden ? '' : ' mappings-btn-danger'}" type="submit">${p.hidden ? 'Show this proposal again' : 'Hide this proposal'}</button>` +
      ' <span class="mappings-hint">(hidden: only the map\'s editors and the proposer see it)</span></p></form>';
  }
  if (open && user) {
    h += `<form method="post" action="${BASE}/proposals/${p.proposal_id}/comment">${csrfField(csrf)}<h4>Comment</h4>` +
      '<textarea name="text" class="form-control" rows="4" required maxlength="20000" placeholder="Markdown (CommonMark; no HTML)"></textarea>' +
      '<p><button class="btn btn-primary btn-sm" type="submit">Add comment</button></p></form>';
  } else if (open) {
    h += '<p class="mappings-hint">Log in to comment.</p>';
  } else {
    h += '<p class="mappings-hint">This proposal is closed.</p>';
  }
  return h + '</div>';
}

const EVENT_TEXT = {
  created: 'proposed this', revised: 'revised the proposal', withdrawn: 'withdrew the proposal', hidden: 'hid the proposal', shown: 'showed the proposal again'
};

function historyItem(p, e, { editor, csrf }) {
  const who = `<b>${escape(e.userName || e.user_login)}</b>${e.userScore > 0 ? ' ' + scoreBadge(e.userScore) : ''}`;
  let what;
  if (e.kind === 'comment') {
    what = 'commented';
  } else if (e.kind === 'status' || e.kind === 'withdrawn') {
    what = `${e.kind === 'withdrawn' ? 'withdrew the proposal: ' : 'changed the status: '}${statusLabel(e.from_value)} → ${statusLabel(e.to_value)}`;
  } else if (e.kind === 'category') {
    what = `changed the category: ${e.from_value ? escape(e.from_value) : '(none)'} → ${e.to_value ? escape(e.to_value) : '(none)'}`;
  } else {
    what = escape(EVENT_TEXT[e.kind] || e.kind);
  }
  let h = `<li class="mappings-event mappings-event-${escape(e.kind)}"><div class="mappings-event-head">${who} ${what} <span class="mappings-hint">${when(e.at)}</span>`;
  if (e.kind === 'comment' && editor) {
    h += ` <form class="mappings-inline" method="post" action="${BASE}/proposals/${p.proposal_id}/events/${e.event_id}/hide">${csrfField(csrf)}` +
      `<input type="hidden" name="hidden" value="${e.hidden ? '0' : '1'}"><button class="btn btn-link btn-xs" type="submit">${e.hidden ? 'show' : 'hide'}</button></form>`;
  }
  h += '</div>';
  if (e.text) {
    if (e.hidden && !editor) {
      h += '<div class="mappings-hint">(hidden by an editor)</div>';
    } else {
      h += `<div class="mappings-markdown${e.hidden ? ' mappings-hidden' : ''}">${renderMarkdown(e.text)}</div>`;
    }
  }
  if (e.kind === 'revised' && e.data) {
    // what it said before
    const before = e.data;
    h += `<details><summary class="mappings-hint">Before: ${escape(ACTION_LABELS[before.action] || before.action)}, ${escape(KIND_LABELS[before.kind] || before.kind)}</summary>` +
      (before.proposed ? `<pre class="mappings-json">${escape(JSON.stringify(before.proposed, null, 2))}</pre>` : '') +
      `<div class="mappings-markdown">${renderMarkdown(before.justification)}</div></details>`;
  }
  return h + '</li>';
}

// ---- the list ----

function listPage({ total, offset, limit, rows }, f, { lines, categories, proposers }) {
  const opt = (value, label, selected) => `<option value="${escape(String(value))}"${selected ? ' selected' : ''}>${escape(label)}</option>`;
  let h = `<form class="form-inline mappings-proposal-filters" method="get" action="${BASE}/proposals">` +
    '<label>Status <select name="status" class="form-control input-sm">' + opt('open', 'Open', f.status === 'open') + opt('all', 'All', f.status === 'all') +
    STATUSES.map(s => opt(s, STATUS_LABELS[s], f.status === s)).join('') + '</select></label> ' +
    '<label>Code system <select name="line" class="form-control input-sm">' + opt('', '(any)', !f.lineId) +
    lines.map(l => opt(l.line_id, lineLabel(l), l.line_id === f.lineId)).join('') + '</select></label> ' +
    '<label>Category <select name="category" class="form-control input-sm">' + opt('', '(any)', !f.categoryId) +
    categories.map(c => opt(c.category_id, c.name + (c.retired ? ' (retired)' : ''), c.category_id === f.categoryId)).join('') + '</select></label> ' +
    '<label>By <select name="user" class="form-control input-sm">' + opt('', '(anyone)', !f.userId) +
    proposers.map(u => opt(u.user_id, u.userName, u.user_id === f.userId)).join('') + '</select></label> ';
  for (const key of ['code', 'map', 'group']) {
    const v = key === 'code' ? f.code : key === 'map' ? f.mapId : f.groupId;
    if (v) {
      h += `<input type="hidden" name="${key}" value="${escape(String(v))}">`;
    }
  }
  h += '<button class="btn btn-default btn-sm" type="submit">Show</button></form>';
  const also = [f.code ? `code <code>${escape(f.code)}</code>` : null, f.mapId ? 'one map' : null, f.groupId ? 'one group' : null].filter(Boolean);
  if (also.length) {
    h += `<p class="mappings-hint">Only ${also.join(', ')}: <a href="${BASE}/proposals?status=${escape(f.status)}">show every proposal</a></p>`;
  }
  if (!rows.length) {
    return h + '<p class="mappings-hint">No proposals.</p>';
  }
  // (sorting and filtering are of this page of the list)
  h += '<table class="grid mappings-proposals mappings-sortable" data-filter="proposals"><tr><th>#</th><th>Proposal</th><th>Map</th><th>Kind</th><th>Status</th><th>Category</th><th>By</th><th>Updated</th><th>Comments</th></tr>';
  for (const p of rows) {
    h += `<tr${p.hidden ? ' class="mappings-hidden"' : ''}><td data-sort="${Number(p.proposal_id)}"><a href="${BASE}/proposals/${p.proposal_id}">${p.proposal_id}</a></td>` +
      `<td><a href="${BASE}/proposals/${p.proposal_id}">${summary(p)}</a></td>` +
      `<td><a href="${BASE}/maps/${p.map_id}?group=${p.group_id}">${escape(mapName(p))}</a> <span class="mappings-hint">group ${Number(p.group_seq) + 1}</span></td>` +
      `<td>${escape(KIND_LABELS[p.kind] || p.kind)}</td><td>${statusLabel(p.status)}</td><td>${escape(p.category_name || '')}</td>` +
      `<td>${userLabel(p)}</td><td>${when(p.updated)}</td><td data-sort="${Number(p.comments) || 0}">${Number(p.comments) || ''}</td></tr>`;
  }
  h += '</table>';
  const link = (o) => {
    const params = new URLSearchParams();
    for (const [k, v] of [['status', f.status], ['user', f.userId], ['line', f.lineId], ['code', f.code], ['category', f.categoryId], ['map', f.mapId], ['group', f.groupId]]) {
      if (v) {
        params.set(k, String(v));
      }
    }
    params.set('offset', String(o));
    return `${BASE}/proposals?${params.toString()}`;
  };
  h += `<p class="mappings-hint">${(offset + 1).toLocaleString()} to ${(offset + rows.length).toLocaleString()} of ${total.toLocaleString()}` +
    (offset > 0 ? ` &nbsp; <a href="${escape(link(Math.max(0, offset - limit)))}">previous</a>` : '') +
    (offset + rows.length < total ? ` &nbsp; <a href="${escape(link(offset + limit))}">next</a>` : '') + '</p>';
  return h;
}

// ---- categories ----

function categoriesPage(categories, { csrf }) {
  let h = '<p>The categories editors put proposals in, to manage the work. A retired category stays on the proposals that have it, but can\'t be chosen.</p>';
  h += '<table class="grid"><tr><th>Name</th><th>Description</th><th>Retired</th><th></th></tr>';
  for (const c of categories) {
    const f = `cat-${c.category_id}`;
    h += `<tr><td><form id="${f}" method="post" action="${BASE}/categories">${csrfField(csrf)}<input type="hidden" name="id" value="${c.category_id}">` +
      `<input class="form-control input-sm" name="name" value="${escape(c.name)}" maxlength="255" required></form></td>` +
      `<td><input form="${f}" class="form-control input-sm" name="description" value="${escape(c.description || '')}" maxlength="4000"></td>` +
      `<td><input form="${f}" type="checkbox" name="retired" value="1"${c.retired ? ' checked' : ''}></td>` +
      `<td><button form="${f}" class="btn btn-default btn-sm" type="submit">Save</button></td></tr>`;
  }
  h += `<tr><td><form id="cat-new" method="post" action="${BASE}/categories">${csrfField(csrf)}` +
    '<input class="form-control input-sm" name="name" maxlength="255" required placeholder="New category"></form></td>' +
    '<td><input form="cat-new" class="form-control input-sm" name="description" maxlength="4000"></td><td></td>' +
    '<td><button form="cat-new" class="btn btn-primary btn-sm" type="submit">Add</button></td></tr></table>';
  return h;
}

module.exports = { panel, panelMessage, proposalPage, listPage, categoriesPage, summary };
