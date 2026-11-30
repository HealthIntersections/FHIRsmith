// Finding and talking to other servers in the terminology ecosystem, for code systems that
// aren't held here (tx/ecosystem-resolver.js; modules.tx.ecosystem in tx/README.md)

const http = require('http');
const nock = require('nock');
const { EcosystemResolver, FORWARDED_HEADER } = require('../../tx/ecosystem-resolver');

const REG = 'https://reg.example';
const SCT = 'http://snomed.info/sct';
const EE = 'http://snomed.info/sct/11000181102';
const OPEN = 'https://open.example/fhir';
const KEYED = 'https://keyed.example/fhir';
const OAUTH = 'https://oauth.example/fhir';
const TOKEN_HOST = 'https://auth.example';
const TOKEN_PATH = '/token';

function resolver(extra = {}) {
  return new EcosystemResolver(Object.assign({ use: true, registry: `${REG}/tx-reg` }, extra));
}

// the registry's list of servers, which gives the codes credentials are under
function mockListing() {
  return nock(REG).get('/tx-reg').query(true).reply(200, { results: [
    { url: OPEN, 'server-code': 'open' },
    { url: KEYED, 'server-code': 'hl7-ca' },
    { url: OAUTH, 'server-code': 'nzhts' },
    { url: 'http://tx.fhir.org/r5', 'server-code': 'tx.fhir.org' }
  ] });
}

function mockResolve(url, body) {
  return nock(REG).get('/tx-reg/resolve').query(q => q.url === url).reply(200, body);
}

describe('EcosystemResolver', () => {
  beforeAll(() => nock.disableNetConnect());
  afterEach(() => nock.cleanAll());
  afterAll(() => nock.enableNetConnect());

  describe('configuration', () => {
    test('not used unless use is true', () => {
      expect(EcosystemResolver.checkConfig(undefined)).toBeNull();
      expect(EcosystemResolver.checkConfig({ use: false })).toBeNull();
      expect(EcosystemResolver.checkConfig({ excludedServers: ['tx.fhir.org'] })).toBeNull();
      expect(EcosystemResolver.checkConfig({ use: true })).toEqual({ use: true });
    });

    test('says what is wrong', () => {
      expect(() => EcosystemResolver.checkConfig(true)).toThrow(/modules.tx.ecosystem: must be an object/);
      expect(() => EcosystemResolver.checkConfig({ use: 'yes' })).toThrow(/use must be true or false/);
      expect(() => EcosystemResolver.checkConfig({ use: true, excludedServers: 'tx.fhir.org' })).toThrow(/excludedServers must be a list/);
      expect(() => EcosystemResolver.checkConfig({ use: true, excludedPatterns: [1] })).toThrow(/excludedPatterns must be a list/);
      expect(() => EcosystemResolver.checkConfig({ use: true, apiKeys: ['x'] })).toThrow(/apiKeys must be an object/);
      expect(() => EcosystemResolver.checkConfig({ use: true, oauth: { nzhts: { tokenEndpoint: 'https://a.example/t' } } })).toThrow(/oauth.nzhts needs/);
      expect(() => EcosystemResolver.checkConfig({ use: true, oauth: { nzhts: { tokenEndpoint: 'http://a.example/t', clientId: 'a', clientSecret: 'b' } } })).toThrow(/must be an https: URL/);
      expect(() => EcosystemResolver.checkConfig({ use: true, registry: 'nowhere' })).toThrow(/registry must be the address/);
      expect(() => EcosystemResolver.checkConfig({ use: true, timeout: '10' })).toThrow(/timeout must be a number of seconds/);
      expect(() => EcosystemResolver.checkConfig({ use: true, timeout: 0 })).toThrow(/timeout must be a number of seconds/);
      expect(() => EcosystemResolver.checkConfig({ use: true, timeout: 301 })).toThrow(/timeout must be a number of seconds/);
      expect(EcosystemResolver.checkConfig({ use: true, timeout: 7.5 })).toEqual({ use: true, timeout: 7.5 });
    });

    test('the timeout is 30 seconds unless it is set', () => {
      expect(resolver().timeoutMs).toBe(30000);
      expect(resolver().httpsProbeMs).toBe(10000);
      expect(resolver({ timeout: 5 }).timeoutMs).toBe(5000);
      // the https:// try never gets longer than the whole request
      expect(resolver({ timeout: 5 }).httpsProbeMs).toBe(5000);
    });
  });

  describe('choosing a server', () => {
    test('an excluded pattern is never asked about', async () => {
      const r = resolver({ excludedPatterns: ['http://hl7.org/*', 'http://terminology.hl7.org/*'] });
      const scope = nock(REG).get(/.*/).query(true).reply(200, {});
      expect(await r.findServer('http://terminology.hl7.org/CodeSystem/v3-ActCode', '11.0.0', 5)).toBeNull();
      expect(await r.findServer('http://hl7.org/fhir/test/CodeSystem/simple', null, 5)).toBeNull();
      expect(scope.isDone()).toBe(false);
    });

    test('a pattern can name a version (an edition)', () => {
      const r = resolver({ excludedPatterns: [`${SCT}|${EE}*`] });
      expect(r.isExcludedSystem(SCT, `${EE}/version/20260530`)).toBe(true);
      expect(r.isExcludedSystem(SCT, 'http://snomed.info/sct/11000279109')).toBe(false);
      expect(r.isExcludedSystem(SCT, null)).toBe(false);
    });

    test('an excluded server is passed over', async () => {
      const r = resolver({ excludedServers: ['tx.fhir.org'] });
      mockListing();
      mockResolve(`${SCT}|${EE}`, { authoritative: [{ url: OPEN, open: true }], candidates: [{ url: 'http://tx.fhir.org/r5', open: true }] });
      expect(await r.findServer(SCT, EE, 5)).toBe(OPEN);
      mockResolve(SCT, { candidates: [{ url: 'http://tx.fhir.org/r5', open: true }, { url: OPEN, open: true }] });
      expect(await r.findServer(SCT, null, 5)).toBe(OPEN);
    });

    // e.g. tx.fhir.org is authoritative for ICD-11, and is asked for a version of it that it
    // doesn't have: the answer is that it doesn't have it, not what another server says
    test('nothing is looked for elsewhere when an excluded server is authoritative', async () => {
      const r = resolver({ excludedServers: ['tx.fhir.org'] });
      const ICD = 'http://id.who.int/icd/release/11/mms';
      mockListing();
      mockResolve(`${ICD}|2020-01`, { authoritative: [{ url: 'http://tx.fhir.org/r4', open: true }], candidates: [{ url: OPEN, open: true }] });
      expect(await r.findServer(ICD, '2020-01', 4)).toBeNull();
    });

    test('a server that needs credentials is used only if there are some', async () => {
      const without = resolver();
      mockListing();
      mockResolve(`${SCT}|${EE}`, { authoritative: [{ url: KEYED, security: 'api-key', token: true }] });
      mockResolve(`${SCT}|${EE}`, { authoritative: [{ url: KEYED, security: 'api-key', token: true }] }); // asked for 4.0 as well
      expect(await without.findServer(SCT, EE, 5)).toBeNull();

      const withKey = resolver({ apiKeys: { 'hl7-ca': 'key-1' } });
      mockListing();
      mockResolve(`${SCT}|${EE}`, { authoritative: [{ url: KEYED, security: 'api-key', token: true }] });
      expect(await withKey.findServer(SCT, EE, 5)).toBe(KEYED);
    });

    test('a candidate without the content is passed over', async () => {
      const r = resolver();
      mockListing();
      mockResolve(SCT, { candidates: [{ url: KEYED, open: true, content: 'not-present' }, { url: OPEN, open: true, content: 'complete' }] });
      expect(await r.findServer(SCT, null, 5)).toBe(OPEN);
    });

    // a server that holds the concepts in its own tables, and says not-present, has to be
    // registered as authoritative to be used
    test('an authoritative server is used whatever the registry says about the content', async () => {
      const r = resolver();
      mockListing();
      mockResolve(`${SCT}|${EE}`, { authoritative: [{ url: KEYED, open: true, content: 'not-present' }],
        candidates: [{ url: OPEN, open: true, content: 'not-present' }, { url: OAUTH, open: true }] });
      expect(await r.findServers(SCT, EE, 5)).toEqual([{ url: KEYED, authoritative: true }, { url: OAUTH, authoritative: false }]);
    });
  });

  describe('talking to a server', () => {
    test('marks the request as forwarded, and sends an API key', async () => {
      const r = resolver({ apiKeys: { 'hl7-ca': 'key-1' } });
      mockListing();
      const server = nock('https://keyed.example', { reqheaders: { 'api-key': 'key-1', [FORWARDED_HEADER.toLowerCase()]: 'true' } })
        .get('/fhir/CodeSystem/$lookup').query(true).reply(200, { resourceType: 'Parameters' });
      const res = await r.send(KEYED, `${KEYED}/CodeSystem/$lookup?system=x&code=y`);
      expect(res.status).toBe(200);
      expect(res.json.resourceType).toBe('Parameters');
      expect(server.isDone()).toBe(true);
    });

    test('sends no credentials to an open server', async () => {
      const r = resolver({ apiKeys: { 'hl7-ca': 'key-1' } });
      mockListing();
      const server = nock('https://open.example', { badheaders: ['api-key', 'authorization'] })
        .get('/fhir/metadata').query(true).reply(200, { resourceType: 'TerminologyCapabilities' });
      expect((await r.send(OPEN, `${OPEN}/metadata?mode=terminology`)).status).toBe(200);
      expect(server.isDone()).toBe(true);
    });

    test('gets an OAuth token, and renews it once if the server refuses it', async () => {
      const r = resolver({ oauth: { nzhts: { tokenEndpoint: TOKEN_HOST + TOKEN_PATH, clientId: 'hl7', clientSecret: 'secret' } } });
      mockListing();
      nock(TOKEN_HOST).post(TOKEN_PATH).reply(200, { access_token: 'tok-1', expires_in: 3600, token_type: 'Bearer' });
      nock(TOKEN_HOST).post(TOKEN_PATH).reply(200, { access_token: 'tok-2', expires_in: 3600, token_type: 'Bearer' });
      const refused = nock('https://oauth.example', { reqheaders: { authorization: 'Bearer tok-1' } })
        .post('/fhir/ValueSet/$validate-code').reply(401, {});
      const accepted = nock('https://oauth.example', { reqheaders: { authorization: 'Bearer tok-2' } })
        .post('/fhir/ValueSet/$validate-code').reply(200, { resourceType: 'Parameters', parameter: [{ name: 'result', valueBoolean: true }] });
      const res = await r.send(OAUTH, `${OAUTH}/ValueSet/$validate-code`, { resourceType: 'Parameters' });
      expect(res.status).toBe(200);
      expect(refused.isDone()).toBe(true);
      expect(accepted.isDone()).toBe(true);
    });

    test('counts what it sends for an operation, and not what it already knows', async () => {
      const r = resolver();
      const op = { n: 0, countExternalRequest() { this.n++; } };
      mockListing();
      mockResolve(`${SCT}|${EE}`, { authoritative: [], candidates: [{ url: OPEN, open: true }] });
      expect(await r.findServer(SCT, EE, 5, op)).toBe(OPEN);
      // the registry's resolve, and its list of servers isn't needed (the server is open)
      expect(op.n).toBe(1);
      const again = { n: 0, countExternalRequest() { this.n++; } };
      expect(await r.findServer(SCT, EE, 5, again)).toBe(OPEN);
      expect(again.n).toBe(0);
      // an excluded pattern is never asked about: nothing sent
      const excluded = resolver({ excludedPatterns: ['http://hl7.org/*'] });
      const none = { n: 0, countExternalRequest() { this.n++; } };
      expect(await excluded.findServer('http://hl7.org/fhir/sid/x', null, 5, none)).toBeNull();
      expect(none.n).toBe(0);
    });

    test('lists the versions a server has, and which is the default', async () => {
      const r = resolver();
      mockListing();
      nock('https://open.example').get('/fhir/metadata').query({ mode: 'terminology' }).reply(200, { resourceType: 'TerminologyCapabilities', codeSystem: [
        { uri: SCT, version: [{ code: `${EE}/version/20260530`, isDefault: true }, { code: `${EE}/version/20251130` }] },
        { uri: 'http://loinc.org' }
      ] });
      expect(await r.listVersions(OPEN, SCT)).toEqual([
        { code: `${EE}/version/20260530`, isDefault: true }, { code: `${EE}/version/20251130`, isDefault: false }]);
      expect(await r.listVersions(OPEN, 'http://loinc.org')).toEqual([]);
      // not in the TerminologyCapabilities: its CodeSystems are searched for
      nock('https://open.example').get('/fhir/CodeSystem').query(q => q.url === 'http://example.org/not-there').reply(200, { resourceType: 'Bundle', type: 'searchset' });
      expect(await r.listVersions(OPEN, 'http://example.org/not-there')).toBeNull();
      expect(nock.isDone()).toBe(true);
    });

    // the same test the validator applies: the content has to be complete or fragment. What the
    // TerminologyCapabilities says comes first; the server's CodeSystems are only searched for
    // when it doesn't say the content is there
    test('the content the TerminologyCapabilities states is used, without searching', async () => {
      const r = resolver();
      mockListing();
      nock('https://open.example').get('/fhir/metadata').query({ mode: 'terminology' }).reply(200, { resourceType: 'TerminologyCapabilities', codeSystem: [
        // R4: the content is in the cross-version extension
        { uri: 'http://example.org/r4', version: [{ code: '1' }], extension: [{ url: 'http://hl7.org/fhir/5.0/StructureDefinition/extension-TerminologyCapabilities.codeSystem.content', valueCode: 'complete' }] },
        { uri: 'http://example.org/r5', version: [{ code: '2' }], content: 'fragment' },
        // listed, and doesn't say: it's there
        { uri: 'http://example.org/unsaid', version: [{ code: '3' }] }
      ] });
      const search = nock('https://open.example').get('/fhir/CodeSystem').query(true).reply(200, { resourceType: 'Bundle' });
      expect(await r.listVersions(OPEN, 'http://example.org/r4')).toEqual([{ code: '1', isDefault: false }]);
      expect(await r.listVersions(OPEN, 'http://example.org/r5')).toEqual([{ code: '2', isDefault: false }]);
      expect(await r.listVersions(OPEN, 'http://example.org/unsaid')).toEqual([{ code: '3', isDefault: false }]);
      expect(search.isDone()).toBe(false);
    });

    test('a code system the TerminologyCapabilities doesn\'t list, or says has no content, is searched for', async () => {
      const r = resolver();
      mockListing();
      nock('https://open.example').get('/fhir/metadata').query({ mode: 'terminology' }).reply(200, { resourceType: 'TerminologyCapabilities', codeSystem: [
        { uri: 'http://example.org/tables', version: [{ code: '1' }], content: 'not-present' }
      ] });
      // a server that holds the codes in its own tables, and says so in the CodeSystem too
      nock('https://open.example').get('/fhir/CodeSystem').query(q => q.url === 'http://example.org/tables' && q._summary === 'true').reply(200, { resourceType: 'Bundle', entry: [
        { resource: { resourceType: 'CodeSystem', url: 'http://example.org/tables', version: '1', content: 'not-present' } }
      ] });
      nock('https://open.example').get('/fhir/CodeSystem').query(q => q.url === 'http://example.org/unlisted').reply(200, { resourceType: 'Bundle', entry: [
        { resource: { resourceType: 'CodeSystem', url: 'http://example.org/unlisted', version: '2024', content: 'complete' } },
        { resource: { resourceType: 'CodeSystem', url: 'http://example.org/unlisted', version: '2025', content: 'fragment' } },
        { resource: { resourceType: 'CodeSystem', url: 'http://example.org/unlisted', version: '2023', content: 'example' } }
      ] });
      expect(await r.listVersions(OPEN, 'http://example.org/tables')).toBeNull();
      expect(await r.listVersions(OPEN, 'http://example.org/unlisted')).toEqual([{ code: '2024', isDefault: false }, { code: '2025', isDefault: false }]);
      expect(nock.isDone()).toBe(true);
      // and what the search found is kept
      expect(await r.listVersions(OPEN, 'http://example.org/unlisted')).toEqual([{ code: '2024', isDefault: false }, { code: '2025', isDefault: false }]);
      // for an authoritative server, what it says about the content doesn't matter
      expect(await r.listVersions(OPEN, 'http://example.org/tables', null, true)).toEqual([{ code: '1', isDefault: false }]);
    });
  });

  // a server that should have the code system, but can't be asked: why is kept, so that the
  // operation can say that's why the code system isn't found (Provider.findInEcosystem)
  describe('a server that can\'t be asked', () => {
    test('one that doesn\'t answer at all isn\'t searched as well, and says why', async () => {
      const r = resolver();
      mockListing();
      nock('https://open.example').get('/fhir/metadata').query(true).replyWithError({ code: 'ECONNREFUSED', message: 'connect ECONNREFUSED' });
      const search = nock('https://open.example').get('/fhir/CodeSystem').query(true).reply(200, { resourceType: 'Bundle' });
      expect(await r.listVersions(OPEN, SCT)).toBeNull();
      // waiting for a search of a server that's down would only be waiting out another timeout
      expect(search.isDone()).toBe(false);
      expect(r.whyUnavailable(OPEN, SCT)).toMatch(/^Unable to read the code systems that https:\/\/open.example\/fhir has: .*ECONNREFUSED/);
    });

    test('one that answers with an error is still searched, and says why if that fails too', async () => {
      const r = resolver();
      mockListing();
      nock('https://open.example').get('/fhir/metadata').query(true).reply(500, { resourceType: 'OperationOutcome' });
      nock('https://open.example').get('/fhir/CodeSystem').query(true).reply(503, 'busy');
      expect(await r.listVersions(OPEN, SCT)).toBeNull();
      expect(nock.isDone()).toBe(true);
      expect(r.whyUnavailable(OPEN, SCT)).toBe(`Unable to search for ${SCT} on ${OPEN}: it returned status 503`);
    });

    test('one that answers, and doesn\'t have it, has no excuse', async () => {
      const r = resolver();
      mockListing();
      nock('https://open.example').get('/fhir/metadata').query(true).reply(200, { resourceType: 'TerminologyCapabilities', codeSystem: [] });
      nock('https://open.example').get('/fhir/CodeSystem').query(true).reply(200, { resourceType: 'Bundle' });
      expect(await r.listVersions(OPEN, SCT)).toBeNull();
      expect(r.whyUnavailable(OPEN, SCT)).toBeNull();
    });

    test('a registry that can\'t be asked says why, and one that knows of no server doesn\'t', async () => {
      const r = resolver();
      nock(REG).get('/tx-reg/resolve').query(q => q.url === `${SCT}|${EE}`).times(3).replyWithError({ code: 'ETIMEDOUT', message: 'connect ETIMEDOUT' });
      expect(await r.findServers(SCT, EE, 5)).toBeNull();
      expect(r.whyNoServers(SCT, EE, 5)).toMatch(/^Ecosystem resolution of .* failed: .*ETIMEDOUT/);
      nock(REG).get('/tx-reg/resolve').query(q => q.url === 'http://example.org/none').times(3).reply(200, { authoritative: [], candidates: [] });
      expect(await r.findServers('http://example.org/none', null, 5)).toBeNull();
      expect(r.whyNoServers('http://example.org/none', null, 5)).toBeNull();
    });
  });

  describe('hosts the registry knows nothing on', () => {
    const DN = 'http://dnvimatis.com/fhir/CodeSystem/';
    const unknown = { 'unknown-host': 'dnvimatis.com' };

    test('the hostOf a system: http and https only, lower case, with the port', () => {
      expect(EcosystemResolver.hostOf('http://DNVIMATIS.com/fhir/CodeSystem/x')).toBe('dnvimatis.com');
      expect(EcosystemResolver.hostOf('https://termgit.elga.gv.at:8443/x')).toBe('termgit.elga.gv.at:8443');
      expect(EcosystemResolver.hostOf('urn:oid:1.2.246.537.6.55')).toBeNull();
      expect(EcosystemResolver.hostOf('urn:rfc3881')).toBeNull();
    });

    test('once the registry says so, it isn\'t asked about the host\'s other code systems', async () => {
      const r = resolver();
      const asked = [];
      nock(REG).get('/tx-reg/resolve').query(q => { asked.push(q.url + '#' + q.fhirVersion); return true; }).times(3).reply(200, unknown);
      expect(await r.findServers(DN + 'task-subcategoryid', null, 4)).toBeNull();
      // asked at every FHIR version, since it only says so for the one it was asked about
      expect(asked).toEqual([DN + 'task-subcategoryid#4.0', DN + 'task-subcategoryid#5.0']);
      const o = { n: 0, countExternalRequest() { this.n++; } };
      expect(await r.findServers(DN + 'task-infectionStatus', null, 4, o)).toBeNull();
      expect(await r.findServers('https://DNVIMATIS.com/fhir/CodeSystem/x', '1.0', 5, o)).toBeNull();
      expect(asked.length).toBe(2);
      expect(o.n).toBe(0);
      expect(r.whyNoServers(DN + 'task-infectionStatus', null, 4)).toBeNull();
      expect([...r.hosts.keys()].sort()).toEqual(['dnvimatis.com#4.0', 'dnvimatis.com#5.0']);
    });

    test('it only covers the FHIR version it was said for', async () => {
      const r = resolver();
      nock(REG).get('/tx-reg/resolve').query(q => q.fhirVersion === '4.0').reply(200, unknown);
      nock(REG).get('/tx-reg/resolve').query(q => q.fhirVersion === '5.0' && q.url === DN + 'a').reply(200, {});
      expect(await r.findServers(DN + 'a', null, 4)).toBeNull();
      // known at 4.0, so only 5.0 is asked
      nock(REG).get('/tx-reg/resolve').query(q => q.fhirVersion === '5.0' && q.url === DN + 'b').reply(200, { candidates: [{ url: OPEN, open: true }] });
      expect(await r.findServer(DN + 'b', null, 4)).toBe(OPEN);
      expect(nock.isDone()).toBe(true);
    });

    test('not for another host, even one that starts the same', async () => {
      const r = resolver();
      nock(REG).get('/tx-reg/resolve').query(true).times(2).reply(200, unknown);
      expect(await r.findServers(DN + 'a', null, 5)).toBeNull();
      const scope = nock(REG).get('/tx-reg/resolve').query(true).times(4).reply(200, {});
      expect(await r.findServers('http://dnvimatis.com.au/cs', null, 5)).toBeNull();
      expect(await r.findServers('http://www.dnvimatis.com/cs', null, 5)).toBeNull();
      expect(scope.isDone()).toBe(true);
    });

    test('an unknown-host for another host, or with servers in it, is ignored', async () => {
      const r = resolver();
      nock(REG).get('/tx-reg/resolve').query(q => q.url === DN + 'a').times(2).reply(200, { 'unknown-host': 'other.example' });
      expect(await r.findServers(DN + 'a', null, 5)).toBeNull();
      nock(REG).get('/tx-reg/resolve').query(q => q.url === DN + 'b').reply(200, { 'unknown-host': 'dnvimatis.com', candidates: [{ url: OPEN, open: true }] });
      expect(await r.findServer(DN + 'b', null, 5)).toBe(OPEN);
      expect(r.hosts.size).toBe(0);
    });

    test('it is kept for an hour, and then the registry is asked again', async () => {
      let now = 1800000000000;
      const clock = jest.spyOn(Date, 'now').mockImplementation(() => now);
      try {
        const r = resolver();
        nock(REG).get('/tx-reg/resolve').query(true).times(2).reply(200, unknown);
        expect(await r.findServers(DN + 'a', null, 5)).toBeNull();
        now += 59 * 60 * 1000;
        const early = nock(REG).get('/tx-reg/resolve').query(true).reply(200, {});
        expect(await r.findServers(DN + 'b', null, 5)).toBeNull();
        expect(early.isDone()).toBe(false);
        nock.cleanAll();
        now += 2 * 60 * 1000;
        nock(REG).get('/tx-reg/resolve').query(q => q.url === DN + 'c').times(2).reply(200, { candidates: [{ url: OPEN, open: true }] });
        expect(await r.findServer(DN + 'c', null, 5)).toBe(OPEN);
      } finally {
        clock.mockRestore();
      }
    });
  });

  describe('what is kept', () => {
    const LOOKUP = `${OPEN}/CodeSystem/$lookup?system=x&code=1`;
    const op = () => ({ n: 0, countExternalRequest() { this.n++; } });

    test('an answer is asked for once, and the same question asked at once is sent once', async () => {
      const r = resolver();
      mockListing();
      const scope = nock('https://open.example').get('/fhir/CodeSystem/$lookup').query(true).once()
        .delay(50).reply(200, { resourceType: 'Parameters', parameter: [{ name: 'display', valueString: 'one' }] });
      const a = op();
      const b = op();
      const [x, y] = await Promise.all([r.sendCached(OPEN, LOOKUP, null, a), r.sendCached(OPEN, LOOKUP, null, b)]);
      expect(x.json.parameter[0].valueString).toBe('one');
      expect(y).toBe(x);
      expect(scope.isDone()).toBe(true);
      // both waited for the other server (the first for the registry's list of servers as well);
      // the next asks no one
      expect(a.n).toBe(2);
      expect(b.n).toBe(1);
      const c = op();
      expect((await r.sendCached(OPEN, LOOKUP, null, c)).json.parameter[0].valueString).toBe('one');
      expect(c.n).toBe(0);
    });

    test('what the registry said about code systems is kept for the 1000 most recently asked about', async () => {
      const r = resolver();
      const scope = nock(REG).get('/tx-reg/resolve').query(true).reply(200, {}).persist();
      try {
        const cs = (i) => `http://example.org/cs${i}`;
        await r.findServers(cs(0), null, 5);
        for (let i = 1; i <= 1005; i++) {
          await r.findServers(cs(i), null, 5);
          if (i % 100 === 0) {
            await r.findServers(cs(0), null, 5); // still being used
          }
        }
        expect(r.servers.size).toBe(1000);
        expect([...r.servers.keys()].some(k => k.startsWith(cs(0) + '#'))).toBe(true);
        expect([...r.servers.keys()].some(k => k.startsWith(cs(1) + '#'))).toBe(false);
      } finally {
        scope.persist(false);
        nock.cleanAll();
      }
    });

    test('a 4xx answer is kept, a 5xx or a failure is not', async () => {
      const r = resolver();
      mockListing();
      nock('https://open.example').get('/fhir/CodeSystem/$lookup').query(q => q.code === '404').once().reply(404, { resourceType: 'OperationOutcome' });
      nock('https://open.example').get('/fhir/CodeSystem/$lookup').query(q => q.code === '500').twice().reply(500, {});
      expect((await r.sendCached(OPEN, `${OPEN}/CodeSystem/$lookup?code=404`)).status).toBe(404);
      expect((await r.sendCached(OPEN, `${OPEN}/CodeSystem/$lookup?code=404`)).status).toBe(404);
      expect((await r.sendCached(OPEN, `${OPEN}/CodeSystem/$lookup?code=500`)).status).toBe(500);
      expect((await r.sendCached(OPEN, `${OPEN}/CodeSystem/$lookup?code=500`)).status).toBe(500);
      expect(nock.isDone()).toBe(true);
    });

    test('after an hour, what the registry said is used while it is asked again in the background', async () => {
      let now = 1800000000000;
      const clock = jest.spyOn(Date, 'now').mockImplementation(() => now);
      try {
        const r = resolver();
        mockResolve(`${SCT}|${EE}`, { candidates: [{ url: OPEN, open: true }] });
        expect(await r.findServer(SCT, EE, 5)).toBe(OPEN);
        now += 61 * 60 * 1000;
        let answer;
        const refreshed = new Promise(resolve => {
          nock(REG).get('/tx-reg/resolve').query(true).reply(() => { setImmediate(resolve); answer = true; return [200, { candidates: [{ url: KEYED, open: true }] }]; });
        });
        // the old answer, without waiting, and not counted against the request
        const o = op();
        expect(await r.findServer(SCT, EE, 5, o)).toBe(OPEN);
        expect(o.n).toBe(0);
        await refreshed;
        expect(answer).toBe(true);
        // once the refresh is in
        let found;
        for (let i = 0; i < 100 && found !== KEYED; i++) {
          await new Promise(resolve => setTimeout(resolve, 10));
          found = await r.findServer(SCT, EE, 5);
        }
        expect(found).toBe(KEYED);
      } finally {
        clock.mockRestore();
      }
    });

    test('a refresh that fails keeps the old answer', async () => {
      let now = 1800000000000;
      const clock = jest.spyOn(Date, 'now').mockImplementation(() => now);
      try {
        const r = resolver();
        mockListing();
        nock('https://open.example').get('/fhir/metadata').query(true).reply(200, { resourceType: 'TerminologyCapabilities', codeSystem: [{ uri: SCT, version: [{ code: EE }] }] });
        expect(await r.listVersions(OPEN, SCT)).toEqual([{ code: EE, isDefault: false }]);
        now += 61 * 60 * 1000;
        const failed = new Promise(resolve => {
          nock('https://open.example').get('/fhir/metadata').query(true).reply(() => { setImmediate(resolve); return [500, {}]; });
        });
        expect(await r.listVersions(OPEN, SCT)).toEqual([{ code: EE, isDefault: false }]);
        await failed;
        await new Promise(resolve => setTimeout(resolve, 100));
        expect(await r.listVersions(OPEN, SCT)).toEqual([{ code: EE, isDefault: false }]);
      } finally {
        clock.mockRestore();
      }
    });
  });

  // the addresses come from the registry, which may not be the public one: requests only go to
  // public addresses (library/security/ssrf-guard.js), unless allowPrivateAddresses is set
  describe('the SSRF guard', () => {
    let server;
    let local;
    let hits;
    beforeAll(async () => {
      nock.enableNetConnect('127.0.0.1');
      hits = 0;
      server = http.createServer((req, res) => {
        hits++;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ resourceType: 'TerminologyCapabilities', results: [] }));
      });
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
      local = `http://127.0.0.1:${server.address().port}`;
    });
    afterAll(async () => {
      await new Promise(resolve => server.close(resolve));
      nock.disableNetConnect();
    });
    beforeEach(() => { hits = 0; });

    test('a server at a private address is refused', async () => {
      const r = resolver({ registry: `${local}/tx-reg` });
      await expect(r.send(`${local}/fhir`, `${local}/fhir/metadata`)).rejects.toThrow(/non-public address 127.0.0.1/);
      expect(hits).toBe(0);
    });

    test('so is a registry at a private address', async () => {
      const r = resolver({ registry: `${local}/tx-reg` });
      expect(await r.findServer(SCT, null, 5)).toBeNull();
      expect(hits).toBe(0);
    });

    test('unless allowPrivateAddresses is set', async () => {
      const r = resolver({ registry: `${local}/tx-reg`, allowPrivateAddresses: true });
      const res = await r.send(`${local}/fhir`, `${local}/fhir/metadata`);
      expect(res.status).toBe(200);
      expect(hits).toBeGreaterThan(0);
    });

    test('allowPrivateAddresses must be true or false', () => {
      expect(() => EcosystemResolver.checkConfig({ use: true, allowPrivateAddresses: 'yes' }))
        .toThrow('modules.tx.ecosystem: allowPrivateAddresses must be true or false, not "yes"');
    });
  });

  // another server's answer is read into memory: one that is too big, or that never finishes,
  // is a failure, the same as a server that can't be reached
  describe('an answer that is too big or too slow', () => {
    let server;
    let local;
    let timeout;
    beforeAll(async () => {
      nock.enableNetConnect('127.0.0.1');
      server = http.createServer((req, res) => {
        res.writeHead(200, { 'Content-Type': 'application/fhir+json' });
        res.write('{"resourceType":"Parameters","parameter":[');
        if (req.url.includes('huge')) {
          // 12 MB, as fast as it can be taken
          const chunk = JSON.stringify({ name: 'x', valueString: 'y'.repeat(1000) });
          let i = 0;
          const pump = () => {
            while (i < 12000 && res.write((i ? ',' : '') + chunk)) {
              i++;
            }
            if (i < 12000) {
              res.once('drain', pump);
            } else {
              res.end(']}');
            }
          };
          pump();
        } else {
          // a byte now and then, never finishing
          const t = setInterval(() => res.write(' '), 50);
          req.on('close', () => clearInterval(t));
        }
      });
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
      local = `http://127.0.0.1:${server.address().port}`;
      // the deadline for the whole request, shortened from 30s
      const real = AbortSignal.timeout.bind(AbortSignal);
      timeout = jest.spyOn(AbortSignal, 'timeout').mockImplementation(() => real(500));
    });
    afterAll(async () => {
      timeout.mockRestore();
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
      nock.disableNetConnect();
    });

    test('a server that sends too much', async () => {
      const r = resolver({ registry: `${local}/huge/tx-reg`, allowPrivateAddresses: true });
      await expect(r.send(`${local}/fhir`, `${local}/huge/fhir/metadata`)).rejects.toThrow(/huge\/fhir\/metadata: the response is more than 10 MB$/);
      expect(await r.findServer(SCT, null, 5)).toBeNull();
    });

    test('a server that never finishes', async () => {
      const r = resolver({ registry: `${local}/slow/tx-reg`, allowPrivateAddresses: true });
      const start = Date.now();
      await expect(r.send(`${local}/fhir`, `${local}/slow/fhir/metadata`)).rejects.toThrow(/slow\/fhir\/metadata: no complete response within 30 s$/);
      expect(await r.findServer(SCT, null, 5)).toBeNull();
      expect(Date.now() - start).toBeLessThan(5000);
    });

    test('the timeout is the one configured', async () => {
      const r = resolver({ registry: `${local}/slow/tx-reg`, allowPrivateAddresses: true, timeout: 2 });
      await expect(r.send(`${local}/fhir`, `${local}/slow/fhir/metadata`)).rejects.toThrow(/no complete response within 2 s$/);
    });
  });
});

describe('EcosystemResolver caches, for the caches page', () => {
  const { EcosystemResolver } = require('../../tx/ecosystem-resolver');
  test('their sizes, and their entries, a row each', () => {
    const er = new EcosystemResolver({ registry: 'https://registry.example.org' });
    er.servers.set('http://example.org/cs#4', { at: Date.now() - 5000, value: [{ url: 'https://tx.example.org/r4', authoritative: true }] });
    er.servers.set('http://unknown.org/cs#4', { at: Date.now(), value: null });
    er.servers.set('http://failed.org/cs#4', { at: Date.now(), value: null, failure: { reason: 'Unable to read the registry: timeout' } });
    er.answers.set('https://tx.example.org/r4/CodeSystem/$lookup?code=x', { at: Date.now(), value: { status: 404 } });
    er.schemes.set('tx.example.org:80', { scheme: 'https', at: Date.now() });
    er.searched.set('https://tx.example.org/r4|http://example.org/cs', { pending: Promise.resolve() });
    er.hosts.set('dnvimatis.com#4.0', { at: Date.now(), unknownHost: true });
    expect(er.cacheSizes()).toEqual({ servers: 3, capabilities: 0, searches: 1, 'server codes': 0, answers: 1, schemes: 1, 'unknown hosts': 1 });
    const rows = er.cacheEntries();
    expect(rows.map(r => [r[0], r[1], r[3]])).toEqual([
      ['servers', 'http://example.org/cs#4', 'https://tx.example.org/r4 (authoritative)'],
      ['servers', 'http://unknown.org/cs#4', 'none'],
      ['servers', 'http://failed.org/cs#4', 'not known: Unable to read the registry: timeout'],
      ['searches', 'https://tx.example.org/r4|http://example.org/cs', 'being asked now'],
      ['answers', 'https://tx.example.org/r4/CodeSystem/$lookup?code=x', 'HTTP 404'],
      ['schemes', 'tx.example.org:80', 'https'],
      ['unknown hosts', 'dnvimatis.com#4.0', 'no server hosts any code system on this host']
    ]);
    expect(er.cacheCount()).toBe(7);
    expect(er.clearCaches()).toBe(7);
    expect(er.hosts.size).toBe(0);
    expect(rows[0][2]).toBeGreaterThanOrEqual(4);
  });
});
