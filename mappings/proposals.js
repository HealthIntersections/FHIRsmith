//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Proposals (mappings/readme.md): the routes, and who may do what.
 *
 *  - anyone logged in proposes a change to an element (a new one, a revision, or deleting it) in
 *    a map they can see, in the panel (assets/propose.js, filled from formData), and comments on
 *    proposals until they are closed. The proposer revises or withdraws theirs while it is
 *    proposed or waiting on input
 *  - editors (the editor role, for a map's URL or every map; a map's owners for their own maps)
 *    change a proposal's status (not to applied: processing proposals does that) and category,
 *    and hide proposals and comments
 *  - editors for every map keep the list of categories
 *  - anyone sees the proposals on the maps they can see (not the hidden ones: only the map's
 *    editors and the proposer see those)
 *
 * @module mappings/proposals
 */

const express = require('express');
const auth = require('../library/security/auth');
const pp = require('./proposal-pages');
const { lineLabel } = require('../tx/view/pages');
const { ProposalStore } = require('./proposal-store');
const { ACCEPTED_STATUSES } = require('./scores');
const {
  ProposalError, checkProposal, checkText, elementJson, cardElement, sameElement,
  STATUSES, EDITOR_STATUSES, CLOSED_STATUSES, REVISABLE_STATUSES
} = require('./proposal-content');

const MODULE = 'mappings';
const ROLE_EDITOR = 'editor';
// a map a terminology file defined (concept_map.defined_by) changes only with that code system version
const READ_ONLY = 'This concept map is defined by a code system\'s terminology file: changes to it can\'t be proposed.';

class Proposals {
  /**
   * @param {Object} module - the MappingsModule
   */
  constructor(module) {
    this.m = module;
    this.store = new ProposalStore(module.db, module.maps);
  }

  // ---- who may do what ----

  /** An editor of a map: the editor role for its URL (or every map), or one of its owners */
  isEditor(user, map, owners) {
    return !!user && (user.has(MODULE, ROLE_EDITOR, map.url || map.map_url) || this.m.ownsMap(user, owners));
  }

  /** An editor for every map (who keeps the categories) */
  isChiefEditor(user) {
    return !!user && (user.isAdmin || user.scopes(MODULE, ROLE_EDITOR).includes(''));
  }

  /** The maps the user may see, and those they edit: {visible: [ids], editing: [ids]} */
  async mapsFor(user) {
    const visible = [];
    const editing = [];
    for (const m of await this.m.maps.maps()) {
      const owners = m.visibility === 'public' && !user ? [] : await this.m.maps.owners(m.map_id);
      if (this.m.canViewMap(user, m, owners)) {
        visible.push(m.map_id);
        if (this.isEditor(user, m, owners)) {
          editing.push(m.map_id);
        }
      }
    }
    return { visible, editing };
  }

  /**
   * The proposal a request names, if the user may see it (else answers and returns null), with
   * the map's owners and whether the user edits the map
   */
  async proposalFor(req, res, { json = false, missing = null } = {}) {
    const id = Number(req.params.id);
    const p = Number.isInteger(id) && id > 0 ? await this.store.get(id) : null;
    const user = req.user || auth.currentUser(req);
    const owners = p ? await this.m.maps.owners(p.map_id) : [];
    const map = p ? { map_id: p.map_id, url: p.map_url, visibility: p.map_visibility, defined_by: p.map_defined_by, defined_by_uri: p.map_defined_by_uri } : null;
    const editor = !!p && this.isEditor(user, map, owners);
    if (!p || !this.m.canViewMap(user, map, owners) || (p.hidden && !editor && !(user && user.id === p.user_id))) {
      if (missing) {
        missing();
      } else if (json) {
        res.status(404).json({ error: 'not-found', message: 'No such proposal' });
      } else {
        this.m.sendError(res, 404, 'No such proposal');
      }
      return null;
    }
    return { p, user, owners, editor, proposer: !!user && user.id === p.user_id };
  }

  // ---- routes ----

  setupRoutes(r, h, form) {
    const json = express.json({ limit: '256kb' });
    const loggedIn = auth.requirePage(null, (req, res, status, message) => this.m.sendError(res, status, message));
    const api = auth.requireApi(p => !!p);
    r.get('/proposals', auth.csrfIfLoggedIn, h(this.listPage.bind(this)));
    // the panel (a fragment): its form posts JSON, with the CSRF token in a header
    r.get('/proposals/form', auth.csrfIfLoggedIn, h(this.formFragment.bind(this)));
    r.post('/proposals', auth.sameOrigin, api, json, auth.csrf, h(this.create.bind(this)));
    r.get('/proposals/:id', auth.csrfIfLoggedIn, h(this.proposalPage.bind(this)));
    r.post('/proposals/:id', auth.sameOrigin, api, json, auth.csrf, h(this.revise.bind(this)));
    r.post('/proposals/:id/comment', auth.sameOrigin, form, auth.csrf, loggedIn, h(this.comment.bind(this)));
    r.post('/proposals/:id/status', auth.sameOrigin, form, auth.csrf, loggedIn, h(this.status.bind(this)));
    r.post('/proposals/:id/withdraw', auth.sameOrigin, form, auth.csrf, loggedIn, h(this.withdraw.bind(this)));
    r.post('/proposals/:id/hide', auth.sameOrigin, form, auth.csrf, loggedIn, h(this.hide.bind(this)));
    r.post('/proposals/:id/events/:event/hide', auth.sameOrigin, form, auth.csrf, loggedIn, h(this.hideComment.bind(this)));
    r.get('/categories', auth.csrfIfLoggedIn, loggedIn, h(this.categoriesPage.bind(this)));
    r.post('/categories', auth.sameOrigin, form, auth.csrf, loggedIn, h(this.saveCategory.bind(this)));
  }

  // ---- the panel ----

  /** A line of a group's scope, for the panel: what to search, and whether the tx server can */
  scopeLine(l) {
    return {
      lineId: l.line_id, uri: l.uri, label: lineLabel(l),
      version: l.version || l.current_version || null,
      // only the public code systems are on the tx server (tx/mappings/mappings-source.js)
      expandable: !!this.m.txServer && l.visibility === 'public' && !!(l.version || l.current_version)
    };
  }

  /** A group, for the panel: its scope (what the user may see), its attributes, and the element the code has in it */
  async panelGroup(group, user, code) {
    const base = code ? await this.store.element({ groupId: group.group_id, code }, (l) => this.m.canView(user, l)) : null;
    return {
      groupId: group.group_id,
      label: `${group.map_title || group.map_name || group.map_url}${group.map_version ? ' ' + group.map_version : ''}: group ${Number(group.seq) + 1} ` +
        `(${group.source_uri || '?'} → ${group.target_uri || '?'})`,
      source: group.scope.source.filter(l => this.m.canView(user, l)).map(l => this.scopeLine(l)),
      target: group.scope.target.filter(l => this.m.canView(user, l)).map(l => this.scopeLine(l)),
      attributes: group.attributes,
      elementId: base ? base.element_id : null,
      base: base ? elementJson(base) : null
    };
  }

  /** Whether the user may see a group's map */
  async canSeeGroup(user, group) {
    const owners = group.map_visibility === 'public' ? [] : await this.m.maps.owners(group.map_id);
    return this.m.canViewMap(user, { map_id: group.map_id, url: group.map_url, visibility: group.map_visibility, defined_by: group.defined_by, defined_by_uri: group.defined_by_uri }, owners);
  }

  /**
   * The panel, for: a proposal to revise (proposal), an element (element), a new mapping in a
   * group (group), or a new mapping from a code (line and code: the groups whose source has the line)
   */
  async formFragment(req, res) {
    const user = auth.currentUser(req);
    const send = (status, message) => res.status(status).type('html').send(pp.panelMessage(message));
    if (!user) {
      return send(401, 'Log in to propose a change.');
    }
    const n = (v) => (/^\d+$/.test(String(v || '')) ? Number(v) : 0);
    const code = typeof req.query.code === 'string' ? req.query.code.slice(0, 512) : '';
    const data = { csrf: res.locals._csrf, txServer: this.m.txServer, groups: [], action: 'new', kind: null, justification: '', proposed: null, proposalId: null };
    if (n(req.query.proposal)) {
      req.params.id = String(n(req.query.proposal));
      const found = await this.proposalFor(req, res, { missing: () => send(404, 'No such proposal') });
      if (!found) {
        return;
      }
      const { p, proposer } = found;
      if (!proposer || !REVISABLE_STATUSES.includes(p.status) || p.hidden) {
        return send(403, 'Only the proposer can revise a proposal, while it is proposed or waiting on input.');
      }
      const group = await this.store.group(p.group_id);
      if (!group || group.defined_by) {
        return send(403, READ_ONLY);
      }
      const g = await this.panelGroup(group, user, null);
      g.base = p.base;
      g.elementId = p.element_id;
      data.groups = [g];
      Object.assign(data, { proposalId: p.proposal_id, action: p.action, kind: p.kind, justification: p.justification, proposed: p.proposed || p.base });
    } else if (n(req.query.element)) {
      const e = await this.store.element({ elementId: n(req.query.element) });
      const group = e ? await this.store.group(e.group_id) : null;
      if (!group || !await this.canSeeGroup(user, group)) {
        return send(404, 'That mapping isn\'t there any more: reload the page.');
      }
      if (group.defined_by) {
        return send(403, READ_ONLY);
      }
      data.groups = [await this.panelGroup(group, user, e.code)];
      data.action = 'revise';
      data.proposed = data.groups[0].base;
    } else if (n(req.query.group)) {
      const group = await this.store.group(n(req.query.group));
      if (!group || !await this.canSeeGroup(user, group)) {
        return send(404, 'No such group');
      }
      if (group.defined_by) {
        return send(403, READ_ONLY);
      }
      data.groups = [await this.panelGroup(group, user, null)];
    } else if (n(req.query.line) && code) {
      const line = await this.m.store.line(n(req.query.line));
      if (!line || !this.m.canView(user, line)) {
        return send(404, 'No such code system');
      }
      for (const g of await this.store.groupsFrom(line.line_id)) {
        if (await this.canSeeGroup(user, g)) {
          data.groups.push(await this.panelGroup(await this.store.group(g.group_id), user, code));
        }
      }
      if (!data.groups.length) {
        return send(404, 'No map has a group from this code system yet.');
      }
      data.proposed = { code, display: await this.displayOf(line.line_id, code), targets: [], noMap: false };
    } else {
      return send(400, 'What is the proposal about?');
    }
    data.codeSystems = (await this.m.store.lines()).filter(l => this.m.canView(user, l)).map(l => this.scopeLine(l));
    res.type('html').send(pp.panel(data));
  }

  async displayOf(lineId, code) {
    const d = await this.m.store.codeDetail(lineId, code, null);
    return d && d.code ? d.code.display || null : null;
  }

  // ---- making and revising ----

  /** The element a proposal can't propose: another current element of the group with the code */
  async clash(groupId, code, elementId) {
    const other = await this.store.element({ groupId, code });
    return other && other.element_id !== elementId ? other : null;
  }

  async create(req, res) {
    const b = req.body || {};
    const groupId = Number(b.groupId);
    const group = Number.isInteger(groupId) && groupId > 0 ? await this.store.group(groupId) : null;
    if (!group || !await this.canSeeGroup(req.user, group)) {
      return res.status(404).json({ error: 'not-found', message: 'No such group' });
    }
    if (group.defined_by) {
      return res.status(403).json({ error: 'forbidden', message: READ_ONLY });
    }
    try {
      let current = null;
      if (b.elementId !== undefined && b.elementId !== null) {
        current = await this.store.element({ elementId: Number(b.elementId) });
        if (!current || current.group_id !== groupId) {
          return res.status(409).json({ error: 'conflict', message: 'That mapping has changed since the page was shown: reload it' });
        }
      }
      const base = current ? elementJson(current) : null;
      const checked = checkProposal(b, base);
      const code = checked.proposed ? checked.proposed.code : base.code;
      if (await this.clash(groupId, code, current ? current.element_id : null)) {
        throw new ProposalError(base ? `${code} already has a mapping in this group: propose a change to that one` :
          `${code} already has a mapping in this group: propose a change to it`);
      }
      const id = await this.store.create({ mapId: group.map_id, groupId, elementId: current ? current.element_id : null, base, ...checked }, req.user);
      await this.m.score(req.user.id, 'proposal', `proposal:${id}`, { text: code, proposalId: id, mapId: group.map_id });
      res.status(201).json({ id, url: `/mappings/proposals/${id}` });
    } catch (e) {
      if (e instanceof ProposalError) {
        return res.status(400).json({ error: 'invalid', message: e.message });
      }
      throw e;
    }
  }

  async revise(req, res) {
    const found = await this.proposalFor(req, res, { json: true });
    if (!found) {
      return;
    }
    const { p, proposer } = found;
    if (!proposer || !REVISABLE_STATUSES.includes(p.status) || p.hidden) {
      return res.status(403).json({ error: 'forbidden', message: 'Only the proposer can revise a proposal, while it is proposed or waiting on input' });
    }
    try {
      const checked = checkProposal(req.body || {}, p.base);
      const code = checked.proposed ? checked.proposed.code : p.base.code;
      const current = p.base ? await this.store.element({ groupId: p.group_id, code: p.base.code }) : null;
      if (await this.clash(p.group_id, code, current ? current.element_id : null)) {
        throw new ProposalError(`${code} already has a mapping in this group: propose a change to that one`);
      }
      await this.store.revise(p.proposal_id, checked, req.user);
      res.json({ id: p.proposal_id, url: `/mappings/proposals/${p.proposal_id}` });
    } catch (e) {
      if (e instanceof ProposalError) {
        return res.status(400).json({ error: 'invalid', message: e.message });
      }
      throw e;
    }
  }

  // ---- the history ----

  back(res, p) {
    res.redirect(303, `/mappings/proposals/${p.proposal_id}`);
  }

  async comment(req, res) {
    const found = await this.proposalFor(req, res);
    if (!found) {
      return;
    }
    const { p } = found;
    if (CLOSED_STATUSES.includes(p.status)) {
      return this.m.sendError(res, 409, 'The proposal is closed: no more comments');
    }
    let text;
    try {
      text = checkText(req.body.text);
    } catch (e) {
      return this.m.sendError(res, 400, e.message);
    }
    await this.scoreComment(p, await this.store.comment(p.proposal_id, text, req.user), req.user);
    this.back(res, p);
  }

  /** a comment scores its writer */
  async scoreComment(p, eventId, user) {
    await this.m.score(user.id, 'comment', `event:${eventId}`, { text: p.code, proposalId: p.proposal_id, mapId: p.map_id });
  }

  /** An editor: the status and the category (each only if changed), with a note */
  async status(req, res) {
    const found = await this.proposalFor(req, res);
    if (!found) {
      return;
    }
    const { p, editor } = found;
    if (!editor) {
      return this.m.sendError(res, 403, 'Only the map\'s editors can do that');
    }
    const status = String(req.body.status || p.status);
    if (status !== p.status && !EDITOR_STATUSES.includes(status)) {
      return this.m.sendError(res, 400, STATUSES.includes(status) ? 'A proposal is applied by processing it, not by choosing the status' : 'Unknown status');
    }
    let note = null;
    if (typeof req.body.note === 'string' && req.body.note.trim()) {
      try {
        note = checkText(req.body.note, 'The note');
      } catch (e) {
        return this.m.sendError(res, 400, e.message);
      }
    }
    const categoryId = /^\d+$/.test(String(req.body.category || '')) ? Number(req.body.category) : null;
    const category = categoryId ? await this.store.category(categoryId) : null;
    if (categoryId && (!category || (category.retired && categoryId !== p.category_id))) {
      return this.m.sendError(res, 400, category ? 'That category is retired' : 'Unknown category');
    }
    if (categoryId !== (p.category_id || null)) {
      await this.store.setCategory(p.proposal_id, categoryId, req.user);
    }
    if (status !== p.status) {
      await this.store.setStatus(p.proposal_id, status, req.user, { note });
      // accepted: the proposer scores (once; not for accepting their own)
      if (ACCEPTED_STATUSES.includes(status) && p.user_id !== req.user.id) {
        await this.m.score(p.user_id, 'accepted', `proposal:${p.proposal_id}`, { text: p.code, proposalId: p.proposal_id, mapId: p.map_id });
      }
    } else if (note) {
      await this.scoreComment(p, await this.store.comment(p.proposal_id, note, req.user), req.user);
    }
    this.back(res, p);
  }

  /** The proposer, while it is proposed or waiting on input: closed */
  async withdraw(req, res) {
    const found = await this.proposalFor(req, res);
    if (!found) {
      return;
    }
    const { p, proposer } = found;
    if (!proposer || !REVISABLE_STATUSES.includes(p.status)) {
      return this.m.sendError(res, 403, 'Only the proposer can withdraw a proposal, while it is proposed or waiting on input');
    }
    await this.store.setStatus(p.proposal_id, 'closed', req.user, { kind: 'withdrawn' });
    this.back(res, p);
  }

  async hide(req, res) {
    const found = await this.proposalFor(req, res);
    if (!found) {
      return;
    }
    if (!found.editor) {
      return this.m.sendError(res, 403, 'Only the map\'s editors can do that');
    }
    const hidden = req.body.hidden === '1';
    if (hidden !== !!found.p.hidden) {
      await this.store.setHidden(found.p.proposal_id, hidden, req.user);
    }
    this.back(res, found.p);
  }

  async hideComment(req, res) {
    const found = await this.proposalFor(req, res);
    if (!found) {
      return;
    }
    if (!found.editor) {
      return this.m.sendError(res, 403, 'Only the map\'s editors can do that');
    }
    const eventId = Number(req.params.event);
    if (Number.isInteger(eventId) && eventId > 0) {
      await this.store.setEventHidden(found.p.proposal_id, eventId, req.body.hidden === '1', req.user);
    }
    this.back(res, found.p);
  }

  // ---- pages ----

  async proposalPage(req, res) {
    const found = await this.proposalFor(req, res);
    if (!found) {
      return;
    }
    const { p, user, editor, proposer } = found;
    const canView = (l) => this.m.canView(user, l);
    // the element as it was, as proposed, and as it is now (if it has changed since)
    const now = await this.store.element({ groupId: p.group_id, code: p.code }, canView);
    const nowJson = now ? elementJson(now) : null;
    const changed = p.status !== 'applied' && (p.base ? !nowJson || !sameElement(nowJson, p.base) : !!nowJson);
    const cards = { base: p.base ? cardElement(p.base, p.group_id) : null, proposed: p.proposed ? cardElement(p.proposed, p.group_id) : null, now: changed ? now : null };
    await this.store.db.read(q => this.m.maps.fillLines(q, [cards.base, cards.proposed].filter(Boolean), canView));
    const events = this.m.withUserNames(await this.store.events(p.proposal_id));
    this.m.withUserNames([p]);
    this.m.render(res, `Proposal ${p.proposal_id}`, pp.proposalPage(p, events, cards, {
      user, editor, proposer, csrf: res.locals._csrf, categories: editor ? await this.store.categories() : [],
      revisable: proposer && REVISABLE_STATUSES.includes(p.status) && !p.hidden, open: !CLOSED_STATUSES.includes(p.status)
    // (the cards are concepts of the group's two code systems: what those ask to be said)
    }) + this.m.statements([p.source_uri, p.target_uri]), { contextLink: this.m.navFor(user) });
  }

  filters(req) {
    const s = (v, max = 512) => (typeof v === 'string' ? v.slice(0, max) : '');
    const n = (v) => (/^\d+$/.test(String(v || '')) ? Number(v) : null);
    const status = s(req.query.status, 32) || 'open';
    return {
      status: status === 'all' || status === 'open' || STATUSES.includes(status) ? status : 'open',
      userId: n(req.query.user), lineId: n(req.query.line), code: s(req.query.code), categoryId: n(req.query.category),
      mapId: n(req.query.map), groupId: n(req.query.group), offset: n(req.query.offset) || 0
    };
  }

  /** The proposers of the proposals someone may see, by the name shown (never a whole email address) */
  async proposers(visible, editing) {
    const rows = this.m.withUserNames(await this.store.proposers({ mapIds: visible, hiddenFor: editing }));
    return rows.sort((a, b) => a.userName.localeCompare(b.userName) || a.user_id - b.user_id);
  }

  async listPage(req, res) {
    const user = auth.currentUser(req);
    const f = this.filters(req);
    const { visible, editing } = await this.mapsFor(user);
    const result = await this.store.list({ ...f, mapIds: visible, hiddenFor: editing }, { offset: f.offset });
    this.m.withUserNames(result.rows);
    const lines = (await this.m.store.lines()).filter(l => this.m.canView(user, l));
    this.m.render(res, 'Proposals', pp.listPage(result, f, {
      lines, categories: await this.store.categories({ all: true }), proposers: await this.proposers(visible, editing)
    // (each row has its codes and a display: the statements of the code systems they are from)
    }) + this.m.statements(result.rows.flatMap(r => [r.source_uri, r.target_uri])), { contextLink: this.m.navFor(user) });
  }

  async categoriesPage(req, res) {
    if (!this.isChiefEditor(req.user)) {
      return this.m.sendError(res, 403, 'Only editors for every map keep the categories');
    }
    this.m.render(res, 'Proposal Categories', pp.categoriesPage(await this.store.categories({ all: true }), { csrf: res.locals._csrf }),
      { contextLink: this.m.navFor(req.user) });
  }

  async saveCategory(req, res) {
    if (!this.isChiefEditor(req.user)) {
      return this.m.sendError(res, 403, 'Only editors for every map keep the categories');
    }
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 255) {
      return this.m.sendError(res, 400, 'A category needs a name (at most 255 characters)');
    }
    const description = typeof req.body.description === 'string' && req.body.description.trim() ? req.body.description.trim().slice(0, 4000) : null;
    const id = /^\d+$/.test(String(req.body.id || '')) ? Number(req.body.id) : null;
    if (id && !await this.store.category(id)) {
      return this.m.sendError(res, 404, 'No such category');
    }
    try {
      await this.store.saveCategory({ id, name, description, retired: req.body.retired === '1' });
    } catch (e) {
      return this.m.sendError(res, 409, e.message);
    }
    res.redirect(303, '/mappings/categories');
  }
}

module.exports = { Proposals, ROLE_EDITOR };
