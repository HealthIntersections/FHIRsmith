//
// Proposals: checking what a proposal says, the markdown, the store (with a MySQL database:
// FHIRSMITH_TEST_MAPPINGS_MYSQL, as cs-store.test.js), and the pages
//

const { MappingsDatabase } = require('../../mappings/db');
const { migrate } = require('../../mappings/schema');
const { CodeSystemStore } = require('../../mappings/cs-store');
const { ConceptMapStore } = require('../../mappings/cm-store');
const { ProposalStore } = require('../../mappings/proposal-store');
const { readCodeSystem, extractVersion, contentSource } = require('../../mappings/cs-content');
const { readConceptMap, extractMap } = require('../../mappings/cm-content');
const {
  checkProposal, normaliseElement, renderMarkdown, elementJson, cardElement, sameElement, ProposalError
} = require('../../mappings/proposal-content');
const pp = require('../../mappings/proposal-pages');
const pages = require('../../mappings/pages');

const BASE = {
  code: 'A', display: 'Apple', noMap: false, comment: null, valueSet: null,
  targets: [{ code: 'X', display: 'Ex', relationship: 'equivalent', comment: null, valueSet: null, attrs: [] }]
};

describe('mappings: what a proposal says', () => {
  test('a new mapping, a change, and a delete', () => {
    const proposed = { code: 'B', targets: [{ code: 'Y', relationship: 'source-is-broader-than-target', attrs: [{ kind: 'dependsOn', attribute: 'site', value: 'L', system: 'http://x' }] }] };
    const n = checkProposal({ action: 'new', kind: 'change', justification: ' because ', proposed }, null);
    expect(n.justification).toBe('because');
    expect(n.proposed.targets[0].attrs[0]).toEqual({ kind: 'dependsOn', attribute: 'site', valueType: 'Coding', value: 'L', system: 'http://x', display: null, valueSet: null });
    expect(() => checkProposal({ action: 'new', kind: 'change', justification: 'x', proposed }, BASE)).toThrow(/already has a mapping/);
    expect(() => checkProposal({ action: 'revise', kind: 'change', justification: 'x', proposed }, null)).toThrow(/no mapping to change/);
    expect(() => checkProposal({ action: 'new', kind: 'change', justification: '  ', proposed }, null)).toThrow(/justification is needed/);
    expect(() => checkProposal({ action: 'new', kind: 'whim', justification: 'x', proposed }, null)).toThrow(/kind/);
    expect(() => checkProposal({ action: 'new', kind: 'change', justification: 'x', proposed: { code: 'B', targets: [] } }, null)).toThrow(/Give a target/);
    expect(checkProposal({ action: 'new', kind: 'change', justification: 'x', proposed: { code: 'B', noMap: true } }, null).proposed.noMap).toBe(true);

    // a change: it must change something
    expect(() => checkProposal({ action: 'revise', kind: 'correction', justification: 'x', proposed: { ...BASE, display: 'Apple' } }, BASE)).toThrow(/doesn't change anything/);
    const r = checkProposal({ action: 'revise', kind: 'refinement', justification: 'x', proposed: { ...BASE, comment: 'better' } }, BASE);
    expect([r.action, r.proposed.comment]).toEqual(['revise', 'better']);
    // every target taken away, and not no map: a delete, which can't be a refinement or documentation
    const gone = checkProposal({ action: 'revise', kind: 'correction', justification: 'x', proposed: { ...BASE, targets: [] } }, BASE);
    expect([gone.action, gone.proposed]).toEqual(['delete', null]);
    expect(() => checkProposal({ action: 'revise', kind: 'refinement', justification: 'x', proposed: { ...BASE, targets: [] } }, BASE)).toThrow(/Deleting a mapping is a correction or change proposal/);
    expect(() => checkProposal({ action: 'delete', kind: 'documentation', justification: 'x' }, BASE)).toThrow(/not a documentation/);
    expect(checkProposal({ action: 'delete', kind: 'correction', justification: 'x' }, BASE).proposed).toBeNull();
    // becoming no map is a change, not a delete
    expect(checkProposal({ action: 'revise', kind: 'correction', justification: 'x', proposed: { ...BASE, targets: [], noMap: true } }, BASE).action).toBe('revise');
  });

  test('the element is checked: hostile input is refused, not stored', () => {
    expect(() => normaliseElement(null)).toThrow(ProposalError);
    expect(() => normaliseElement({ code: '' })).toThrow(/source code is needed/);
    expect(() => normaliseElement({ code: 'A', targets: [{ code: 'X', relationship: 'equal' }] })).toThrow(/relationship/);
    expect(() => normaliseElement({ code: 'A', targets: [{ relationship: 'equivalent' }] })).toThrow(/Target 1: the code is needed/);
    expect(() => normaliseElement({ code: 'A', noMap: true, targets: [{ code: 'X', relationship: 'equivalent' }] })).toThrow(/don't go together/);
    expect(() => normaliseElement({ code: 'A', display: { x: 1 } })).toThrow(/must be text/);
    expect(() => normaliseElement({ code: 'A', targets: new Array(51).fill({ code: 'X', relationship: 'equivalent' }) })).toThrow(/At most 50/);
    expect(() => normaliseElement({ code: 'A', targets: [{ code: 'X', relationship: 'equivalent', attrs: [{ kind: 'script', attribute: 'a', value: 'b' }] }] })).toThrow(/kind/);
    // only the fields of an element are kept
    expect(normaliseElement({ code: 'A', noMap: true, extra: 'x', __proto__: { y: 1 } })).toEqual({ code: 'A', display: null, noMap: true, comment: null, valueSet: null, targets: [] });
    expect(sameElement(normaliseElement({ ...BASE }), BASE)).toBe(true);
  });

  test('markdown: CommonMark, with no HTML of its own', () => {
    expect(renderMarkdown('**bold** and [a link](https://example.org)')).toBe('<p><strong>bold</strong> and <a href="https://example.org">a link</a></p>\n');
    const h = renderMarkdown('<script>alert(1)</script>\n\n<b onclick="x()">hi</b> [x](javascript:alert(1))');
    expect(h).not.toMatch(/<script|<b |onclick|javascript:/);
  });

  test('the pages escape what users say', () => {
    const evil = '<img src=x onerror=alert(1)>';
    const p = {
      proposal_id: 7, map_id: 1, group_id: 2, group_seq: 0, code: 'A', action: 'revise', kind: 'correction', status: 'proposed', hidden: 0,
      category_id: null, category_name: null, created: new Date(), user_login: evil, userName: evil, map_url: 'http://m', map_title: evil,
      source_uri: 'http://s', target_uri: 'http://t', justification: evil, base: BASE, proposed: { ...BASE, display: evil }
    };
    const at = (e) => Object.assign(e, { scope: { source: [], target: [] }, line: null, targets: e.targets.map(t => Object.assign(t, { line: null })) });
    const cards = { base: at(cardElement(p.base, 2)), proposed: at(cardElement(p.proposed, 2)), now: null };
    const events = [{ event_id: 1, kind: 'created', at: new Date(), user_login: evil, userName: evil },
      { event_id: 2, kind: 'comment', at: new Date(), user_login: 'b', text: evil, hidden: 0 },
      { event_id: 3, kind: 'comment', at: new Date(), user_login: 'c', text: 'hidden words', hidden: 1 },
      { event_id: 4, kind: 'category', at: new Date(), user_login: 'c', from_value: null, to_value: evil },
      { event_id: 5, kind: 'revised', at: new Date(), user_login: 'c', data: { action: 'revise', kind: 'change', justification: evil, proposed: { code: evil } } }];
    const html = pp.proposalPage(p, events, cards, { user: { id: 1 }, editor: false, csrf: 'tok', categories: [], revisable: true, open: true });
    expect(html).not.toMatch(/<img/);
    expect(html).toContain('(hidden by an editor)');
    expect(html).not.toContain('hidden words');
    expect(html).toContain('data-proposal="7"');
    expect(html).not.toContain('/status');
    const editor = pp.proposalPage(p, events, cards, { user: { id: 1 }, editor: true, csrf: 'tok', categories: [{ category_id: 3, name: evil }], revisable: false, open: true });
    expect(editor).toContain('hidden words');
    expect(editor).toContain('/proposals/7/status');
    // applied is never offered: processing does that
    expect(editor).not.toContain('value="applied"');
    expect(editor).not.toMatch(/<img/);
    // the panel's data can't end its script element
    const panel = pp.panel({ groups: [{ label: '</script><script>alert(1)</script>' }], action: 'new' });
    expect(panel.match(/<\/script>/g).length).toBe(1);
    const list = pp.listPage({ total: 1, offset: 0, limit: 50, rows: [{ ...p, comments: 2, updated: new Date() }] }, { status: 'open' }, { lines: [], categories: [], proposers: [{ user_id: 1, userName: evil }] });
    expect(list).not.toMatch(/<img/);
    // the proposers filter: by user id, labelled with the name given
    const byUser = pp.listPage({ total: 0, offset: 0, limit: 50, rows: [] }, { status: 'open', userId: 4 },
      { lines: [], categories: [], proposers: [{ user_id: 3, userName: 'carol' }, { user_id: 4, userName: 'dave' }] });
    expect(byUser).toContain('<option value="4" selected>dave</option>');
    expect(byUser).toContain('<option value="3">carol</option>');
  });

  test('cards: proposal flags, and proposing a change', () => {
    const e = { element_id: 5, group_id: 2, code: 'A', display: null, no_map: 0, comment: null, proposals: 2, map_id: 1, map_url: 'http://m', group_seq: 0,
      scope: { source: [], target: [] }, line: null, targets: [] };
    const at = { lineId: 1, code: 'A', version: null, versions: [], versionParam: '', canPropose: true };
    const h = pages.elementCard(e, 'source', at);
    expect(h).toContain('/mappings/proposals?group=2&amp;code=A');
    expect(h).toContain('2 proposals');
    expect(h).toContain('data-element="5"');
    expect(pages.elementCard({ ...e, proposals: 0 }, 'source', { ...at, canPropose: false })).not.toMatch(/proposal|data-element/);
  });
});

function mysqlConfig() {
  const v = process.env.FHIRSMITH_TEST_MAPPINGS_MYSQL;
  if (!v) {
    return null;
  }
  const m = /^([^:/]+)(?::(\d+))?\/([^:]+):(.+)$/.exec(v);
  return { host: m[1], port: m[2] ? Number(m[2]) : 3306, database: m[3], user: m[4], passwordEnv: 'FHIRSMITH_TEST_MAPPINGS_MYSQL_PASSWORD' };
}
const cfg = mysqlConfig();

// a literal describe (not cfg ? describe : describe.skip), so that IDEs find the tests in it
describe('mappings: proposals in the database', () => {
  if (!cfg) {
    // skipped without a MySQL database to run on (see above)
    test.skip('needs FHIRSMITH_TEST_MAPPINGS_MYSQL', () => {});
    return;
  }
  let db;
  let store;
  let maps;
  let proposals;
  let mapId;
  let groupId;
  let lines;
  const alice = { id: 101, login: 'alice' };
  const bob = { id: 102, login: 'bob' };

  async function content(json) {
    return contentSource(extractVersion(await readCodeSystem(json, 'R4')));
  }

  beforeAll(async () => {
    db = new MappingsDatabase(cfg);
    await db.open();
    await db.read(async (q) => {
      for (const t of ['cm_proposal_event', 'cm_proposal_target', 'cm_proposal', 'cm_category', 'cm_target_attr', 'cm_target', 'cm_element', 'cm_group_scope',
        'cm_group', 'cm_attr_def', 'cm_owner', 'cm_commit', 'concept_map', 'app_user', 'cs_version_source', 'cs_closure', 'cs_rel', 'cs_property', 'code_property',
        'code_designation', 'code_version', 'code', 'cs_version', 'cs_line', 'task', 'schema_info']) {
        await q.run(`DROP TABLE IF EXISTS ${t}`);
      }
    });
    await migrate(db);
    store = new CodeSystemStore(db);
    maps = new ConceptMapStore(db);
    proposals = new ProposalStore(db, maps);
    const cs = (url, concepts) => ({ resourceType: 'CodeSystem', url, version: '1', status: 'active', content: 'complete', concept: concepts });
    const src = await store.loadVersion(await content(cs('http://example.org/src', [{ code: 'A', display: 'Apple' }, { code: 'B', display: 'Banana' }])), {});
    const tgt = await store.loadVersion(await content(cs('http://example.org/tgt', [{ code: 'X', display: 'Ex' }, { code: 'Y', display: 'Why' }])), {});
    lines = { src: src.lineId, tgt: tgt.lineId };
    const map = extractMap(readConceptMap({
      resourceType: 'ConceptMap', url: 'http://example.org/map', status: 'draft',
      group: [{ source: 'http://example.org/src', target: 'http://example.org/tgt', element: [{ code: 'A', target: [{ code: 'X', relationship: 'equivalent' }] }] }]
    }, 'R5'));
    mapId = (await maps.loadMap(map, { user: { id: 1, login: 'owner' } })).mapId;
    groupId = (await maps.groups(mapId))[0].group_id;
  });

  afterAll(async () => {
    await db.close();
  });

  test('proposals: made, revised, commented on, and their status, category and visibility', async () => {
    const g = await proposals.group(groupId);
    expect(g.scope.source.map(l => [l.line_id, l.version])).toEqual([[lines.src, '1']]);
    expect((await proposals.groupsFrom(lines.src)).map(x => x.group_id)).toEqual([groupId]);
    const current = await proposals.element({ groupId, code: 'A' });
    const base = elementJson(current);
    expect(base.targets.map(t => t.code)).toEqual(['X']);

    // a change to A, and a new mapping from B (to Y)
    const change = checkProposal({ action: 'revise', kind: 'correction', justification: 'X is wrong', proposed: { ...base, targets: [{ code: 'Y', relationship: 'equivalent' }] } }, base);
    const p1 = await proposals.create({ mapId, groupId, elementId: current.element_id, base, ...change }, alice);
    const added = checkProposal({ action: 'new', kind: 'change', justification: 'B maps', proposed: { code: 'B', targets: [{ code: 'Y', relationship: 'related-to' }] } }, null);
    const p2 = await proposals.create({ mapId, groupId, elementId: null, base: null, ...added }, bob);

    // the flags: the card for A has a proposal; Y has a proposed new mapping to it, B one from it
    const fromA = await maps.codeMappings(lines.src, 'A');
    expect(fromA.asSource.elements[0].proposals).toBe(1);
    expect((await maps.codeMappings(lines.tgt, 'Y')).newProposals).toEqual({ asSource: 0, asTarget: 1 });
    expect((await maps.codeMappings(lines.src, 'B')).newProposals).toEqual({ asSource: 1, asTarget: 0 });
    // not for a map the viewer can't see
    expect((await maps.codeMappings(lines.src, 'B', { canViewMap: () => false })).newProposals).toEqual({ asSource: 0, asTarget: 0 });

    // the list, and its filters
    const all = { mapIds: [mapId], status: 'open' };
    expect((await proposals.list(all)).rows.map(r => r.proposal_id)).toEqual([p2, p1]);
    expect((await proposals.list({ ...all, userId: alice.id })).rows.map(r => r.proposal_id)).toEqual([p1]);
    // the proposers: only of the proposals the viewer may see
    expect((await proposals.proposers(all)).map(u => u.user_login).sort()).toEqual(['alice', 'bob']);
    expect(await proposals.proposers({ ...all, mapIds: [] })).toEqual([]);
    expect((await proposals.list({ ...all, lineId: lines.tgt, code: 'Y' })).rows.map(r => r.proposal_id).sort()).toEqual([p1, p2].sort());
    expect((await proposals.list({ ...all, lineId: lines.src, code: 'B' })).rows.map(r => r.proposal_id)).toEqual([p2]);
    expect((await proposals.list({ ...all, groupId, code: 'A' })).rows.map(r => r.proposal_id)).toEqual([p1]);
    expect((await proposals.list({ ...all, mapIds: [] })).total).toBe(0);

    // revised by the proposer: the history keeps what it said
    await proposals.revise(p1, { ...change, justification: 'X is quite wrong' }, alice);
    await proposals.comment(p1, 'I *agree*', bob);
    const cat = await proposals.saveCategory({ name: 'Anatomy' });
    await expect(proposals.saveCategory({ name: 'Anatomy' })).rejects.toThrow(/already/);
    await proposals.setCategory(p1, cat, bob);
    await proposals.setStatus(p1, 'queued', bob, { note: 'next meeting' });
    const events = await proposals.events(p1);
    expect(events.map(e => [e.kind, e.user_login, e.from_value, e.to_value])).toEqual([
      ['created', 'alice', null, null], ['revised', 'alice', null, null], ['comment', 'bob', null, null],
      ['category', 'bob', null, 'Anatomy'], ['status', 'bob', 'proposed', 'queued']]);
    expect(events[1].data.justification).toBe('X is wrong');
    expect(events[4].text).toBe('next meeting');
    const got = await proposals.get(p1);
    expect([got.status, got.category_name, got.justification, got.base.code, got.proposed.targets[0].code]).toEqual(['queued', 'Anatomy', 'X is quite wrong', 'A', 'Y']);
    expect((await proposals.list({ ...all, categoryId: cat })).rows.map(r => r.proposal_id)).toEqual([p1]);

    // a comment hidden: still there, hidden; a proposal hidden: only for its map's editors
    await proposals.setEventHidden(p1, events[2].event_id, true, bob);
    expect((await proposals.events(p1))[2].hidden).toBe(1);
    await proposals.setHidden(p2, true, bob);
    expect((await proposals.list(all)).rows.map(r => r.proposal_id)).toEqual([p1]);
    expect((await proposals.list({ ...all, hiddenFor: [mapId] })).rows.map(r => r.proposal_id).sort()).toEqual([p1, p2].sort());
    // bob's only proposal is hidden: he isn't a proposer to someone who can't see it
    expect((await proposals.proposers(all)).map(u => u.user_login)).toEqual(['alice']);
    expect((await proposals.proposers({ ...all, hiddenFor: [mapId] })).map(u => u.user_login).sort()).toEqual(['alice', 'bob']);
    expect((await maps.codeMappings(lines.src, 'B')).newProposals.asSource).toBe(0);

    // closed: no longer flagged, nor in the open list
    await proposals.setStatus(p1, 'rejected-closed', bob);
    expect((await maps.codeMappings(lines.src, 'A')).asSource.elements[0].proposals).toBe(0);
    expect((await proposals.list({ ...all, status: 'rejected-closed' })).rows.map(r => r.proposal_id)).toEqual([p1]);

    // the map's proposals go with it
    await maps.discardMap(mapId);
    expect(await proposals.get(p1)).toBeNull();
    expect(await db.read(q => q.get('SELECT COUNT(*) AS n FROM cm_proposal_event'))).toEqual({ n: 0 });
  });
});
