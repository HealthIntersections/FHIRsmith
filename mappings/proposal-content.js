//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Proposals (mappings/readme.md): what a proposal says, checked. Nothing here touches the
 * database (proposal-store.js does).
 *
 * A proposal is about one element of a group (the unit of editing): a new element, a revision of
 * one, or deleting one. The element, as it was and as proposed, is JSON:
 *   { code, display, noMap, comment, valueSet, targets: [{ code, display, relationship, comment,
 *     valueSet, attrs: [{ kind, attribute, valueType, value, system, display, valueSet }] }] }
 * Everything a proposal or a comment says is checked here, as everything that comes in is hostile.
 *
 * @module mappings/proposal-content
 */

const commonmark = require('commonmark');
const { RELATIONSHIPS } = require('../tx/view/cm-content');
const { MAX_CODE_LENGTH } = require('../tx/view/cs-content');

const ACTIONS = ['new', 'revise', 'delete'];
const ACTION_LABELS = { new: 'New mapping', revise: 'Change', delete: 'Delete' };
const KINDS = ['correction', 'refinement', 'documentation', 'change'];
const KIND_LABELS = { correction: 'Correction', refinement: 'Refinement', documentation: 'Documentation', change: 'Change proposal' };
// a deletion only corrects or changes
const DELETE_KINDS = ['correction', 'change'];
const STATUSES = ['proposed', 'waiting', 'queued', 'rejected', 'rejected-closed', 'approved', 'applied', 'closed'];
const STATUS_LABELS = {
  proposed: 'Proposed', waiting: 'Waiting on input', queued: 'Queued for discussion', rejected: 'Rejected',
  'rejected-closed': 'Rejected (closed)', approved: 'Approved', applied: 'Applied', closed: 'Closed'
};
// no more comments on these
const { CLOSED_STATUSES } = require('../tx/view/cm-store');
// applied: only by processing the proposal (to come), never chosen
const EDITOR_STATUSES = STATUSES.filter(s => s !== 'applied');
// the proposer may revise or withdraw it while it is in one of these
const REVISABLE_STATUSES = ['proposed', 'waiting'];
const ATTR_KINDS = ['property', 'dependsOn', 'product'];
const VALUE_TYPES = ['code', 'string', 'boolean', 'integer', 'decimal', 'dateTime', 'Coding', 'Quantity'];
// the most text in a justification or a comment, and the most targets and attributes
const MAX_TEXT = 20000;
const MAX_TARGETS = 50;
const MAX_ATTRS = 20;

class ProposalError extends Error {}

function fail(message) {
  throw new ProposalError(message);
}

/** an optional string: null if absent or blank, else trimmed (at most max) */
function optional(v, max, what) {
  if (v === undefined || v === null) {
    return null;
  }
  if (typeof v !== 'string') {
    fail(`${what} must be text`);
  }
  const s = v.trim();
  if (s.length > max) {
    fail(`${what} is longer than ${max.toLocaleString()} characters`);
  }
  return s || null;
}

function required(v, max, what) {
  const s = optional(v, max, what);
  if (!s) {
    fail(`${what} is needed`);
  }
  return s;
}

/** A code: as given (codes aren't trimmed: a space can be part of one), and not empty */
function code(v, what) {
  if (typeof v !== 'string' || !v.trim()) {
    fail(`${what} is needed`);
  }
  if (v.length > MAX_CODE_LENGTH) {
    fail(`${what} is longer than ${MAX_CODE_LENGTH}`);
  }
  return v;
}

function attr(a, where) {
  if (!a || typeof a !== 'object') {
    fail(`${where}: not an attribute`);
  }
  if (!ATTR_KINDS.includes(a.kind)) {
    fail(`${where}: the kind must be one of ${ATTR_KINDS.join(', ')}`);
  }
  const valueType = a.valueType === undefined || a.valueType === null ? 'Coding' : a.valueType;
  if (!VALUE_TYPES.includes(valueType)) {
    fail(`${where}: the value type must be one of ${VALUE_TYPES.join(', ')}`);
  }
  return {
    kind: a.kind,
    attribute: required(a.attribute, 255, `${where}: the attribute`),
    valueType,
    value: required(a.value, 1024, `${where}: the value`),
    system: optional(a.system, 1024, `${where}: the system`),
    display: optional(a.display, 2048, `${where}: the display`),
    valueSet: optional(a.valueSet, 1024, `${where}: the value set`)
  };
}

/**
 * The element a proposal gives, checked and tidied (only the fields above)
 * @param {*} e
 * @returns {Object}
 */
function normaliseElement(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) {
    fail('The proposal has no element');
  }
  const targets = e.targets === undefined || e.targets === null ? [] : e.targets;
  if (!Array.isArray(targets)) {
    fail('The targets must be a list');
  }
  if (targets.length > MAX_TARGETS) {
    fail(`At most ${MAX_TARGETS} targets`);
  }
  const noMap = e.noMap === true;
  if (noMap && targets.length) {
    fail('No map and targets don\'t go together');
  }
  return {
    code: code(e.code, 'The source code'),
    display: optional(e.display, 2048, 'The source display'),
    noMap,
    comment: optional(e.comment, 4000, 'The comment'),
    valueSet: optional(e.valueSet, 1024, 'The value set'),
    targets: targets.map((t, i) => {
      const where = `Target ${i + 1}`;
      if (!t || typeof t !== 'object') {
        fail(`${where}: not a target`);
      }
      if (!RELATIONSHIPS.includes(t.relationship)) {
        fail(`${where}: the relationship must be one of ${RELATIONSHIPS.join(', ')}`);
      }
      const attrs = t.attrs === undefined || t.attrs === null ? [] : t.attrs;
      if (!Array.isArray(attrs) || attrs.length > MAX_ATTRS) {
        fail(`${where}: at most ${MAX_ATTRS} attributes`);
      }
      return {
        code: code(t.code, `${where}: the code`),
        display: optional(t.display, 2048, `${where}: the display`),
        relationship: t.relationship,
        comment: optional(t.comment, 4000, `${where}: the comment`),
        valueSet: optional(t.valueSet, 1024, `${where}: the value set`),
        attrs: attrs.map((a, ai) => attr(a, `${where}, attribute ${ai + 1}`))
      };
    })
  };
}

/**
 * A proposal's content, checked: what it does, and the element proposed
 * @param {{action: string, kind: string, justification: string, proposed?: Object}} body - action:
 *   new, revise or delete
 * @param {Object|null} base - the element as it is (null: there is none)
 * @returns {{action: string, kind: string, justification: string, proposed: Object|null}}
 */
function checkProposal(body, base) {
  if (!body || typeof body !== 'object') {
    fail('Not a proposal');
  }
  let action = body.action;
  if (!ACTIONS.includes(action)) {
    fail(`The action must be one of ${ACTIONS.join(', ')}`);
  }
  if (base && action === 'new') {
    fail('This code already has a mapping in this group: propose a change to it');
  }
  if (!base && action !== 'new') {
    fail('There is no mapping to change or delete');
  }
  const kind = body.kind;
  if (!KINDS.includes(kind)) {
    fail(`The kind must be one of ${KINDS.join(', ')}`);
  }
  const justification = required(body.justification, MAX_TEXT, 'The justification');
  let proposed = action === 'delete' ? null : normaliseElement(body.proposed);
  if (proposed && !proposed.noMap && !proposed.targets.length) {
    if (action === 'new') {
      fail('Give a target, or say there is no map');
    }
    // every target taken away, and not no map: the mapping goes
    action = 'delete';
    proposed = null;
  }
  if (action === 'delete' && !DELETE_KINDS.includes(kind)) {
    fail(`Deleting a mapping is a ${DELETE_KINDS.map(k => KIND_LABELS[k].toLowerCase()).join(' or ')}, not a ${KIND_LABELS[kind].toLowerCase()}`);
  }
  if (action === 'revise' && sameElement(proposed, base)) {
    fail('The proposal doesn\'t change anything');
  }
  return { action, kind, justification, proposed };
}

/** Whether two elements say the same */
function sameElement(a, b) {
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

function canonical(e) {
  if (!e) {
    return null;
  }
  const n = (v) => (v === undefined || v === '' ? null : v);
  return {
    code: e.code, display: n(e.display), noMap: !!e.noMap, comment: n(e.comment), valueSet: n(e.valueSet),
    targets: (e.targets || []).map(t => ({
      code: n(t.code), display: n(t.display), relationship: t.relationship, comment: n(t.comment), valueSet: n(t.valueSet),
      attrs: (t.attrs || []).map(a => ({ kind: a.kind, attribute: n(a.attribute), valueType: n(a.valueType), value: n(a.value), system: n(a.system),
        display: n(a.display), valueSet: n(a.valueSet) }))
    }))
  };
}

/** A comment's (or note's) text, checked: markdown */
function checkText(v, what = 'The comment') {
  return required(v, MAX_TEXT, what);
}

/**
 * Markdown (CommonMark) as HTML, with no HTML of its own: raw HTML is left out, and links to
 * javascript: and the like aren't made (commonmark's safe mode)
 * @param {string} md
 * @returns {string}
 */
function renderMarkdown(md) {
  const parsed = new commonmark.Parser().parse(String(md || ''));
  return new commonmark.HtmlRenderer({ safe: true }).render(parsed);
}

/** The target codes an element uses */
function targetCodes(e) {
  return e ? [...new Set((e.targets || []).map(t => t.code).filter(c => typeof c === 'string' && c))] : [];
}

/**
 * An element as the store reads it (cm_element, with targets and their attrs, as fillElements
 * gives them) as proposal JSON
 */
function elementJson(e) {
  return {
    code: e.code, display: e.display || null, noMap: !!e.no_map, comment: e.comment || null, valueSet: e.value_set || null,
    targets: (e.targets || []).map(t => ({
      code: t.code, display: t.display || null, relationship: t.relationship, comment: t.comment || null, valueSet: t.value_set || null,
      attrs: (t.attrs || []).map(a => ({ kind: a.kind, attribute: a.attribute, valueType: a.value_type, value: a.value, system: a.value_system || null,
        display: a.value_display || null, valueSet: a.value_set || null }))
    }))
  };
}

/** Proposal JSON as an element the cards show (before its displays are filled in: fillLines) */
function cardElement(json, groupId) {
  return {
    element_id: null, group_id: groupId, code: json.code, display: json.display, no_map: json.noMap ? 1 : 0, comment: json.comment, value_set: json.valueSet,
    targets: (json.targets || []).map(t => ({
      code: t.code, display: t.display, relationship: t.relationship, comment: t.comment, value_set: t.valueSet,
      attrs: (t.attrs || []).map(a => ({ kind: a.kind, attribute: a.attribute, value: a.value, value_system: a.system, value_display: a.display }))
    }))
  };
}

module.exports = {
  ProposalError, normaliseElement, checkProposal, sameElement, checkText, renderMarkdown, targetCodes, elementJson, cardElement,
  ACTIONS, ACTION_LABELS, KINDS, KIND_LABELS, DELETE_KINDS, STATUSES, STATUS_LABELS, CLOSED_STATUSES, EDITOR_STATUSES, REVISABLE_STATUSES,
  ATTR_KINDS, MAX_TEXT
};
