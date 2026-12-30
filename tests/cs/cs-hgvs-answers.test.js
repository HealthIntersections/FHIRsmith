/**
 * The HGVS answers (cs-hgvs.js): whether an HGVS code is valid never changes, so each answer NLM's
 * service gives is kept in <terminology-cache>/hgvs-answers.db, and the service is only asked about
 * a code that isn't there. Failures are not kept. The server's administrators can empty them
 * (/info/hgvs). tx.fhir.org, 2026-12: the service timed out at 5 s or sent back HTML, and each
 * such request failed. The service is not called here: a fake one stands in
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const { EventEmitter } = require('events');
const { HGVSServicesFactory, HGVSAnswers, HGVS_TIMEOUT_MS, askService } = require('../../tx/cs/cs-hgvs');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const auth = require('../../library/security/auth');

const VALID = 'NM_000518.5:c.1521_1523del';
const INVALID = 'not.a.real:code';

/** a fake service: VALID is valid, anything else isn't; fail: what it throws instead */
function fakeService() {
  const calls = [];
  const ask = jest.fn(async (code, timeoutMs) => {
    calls.push({ code, timeoutMs });
    if (ask.fail) throw new Error(ask.fail);
    if (ask.delay) await new Promise((r) => setTimeout(r, ask.delay));
    return code === VALID ? { valid: true, message: '' } : { valid: false, message: `Error while processing '${code}'` };
  });
  ask.calls = calls;
  return ask;
}

describe('HGVS answers', () => {
  let dir;
  let i18n;

  beforeAll(async () => {
    i18n = (new OperationContext('en', await TestUtilities.loadTranslations())).i18n;
  });

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hgvs-answers-'));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const factory = (ask, options = {}) => new HGVSServicesFactory(i18n, dir, null, { ask, ...options });

  test('the service is asked once about a code: its answer is kept, valid or not, for every process', async () => {
    const ask = fakeService();
    const f = factory(ask);
    expect(await f.check(VALID)).toEqual({ valid: true, message: '' });
    expect(await f.check(VALID)).toEqual({ valid: true, message: '' });
    expect((await f.check(INVALID)).valid).toBe(false);
    expect((await f.check(INVALID)).message).toBe(`Error while processing '${INVALID}'`);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(f.counts).toEqual({ kept: 2, asked: 2, failed: 0 });
    // with the longer timeout
    expect(ask.calls[0].timeoutMs).toBe(HGVS_TIMEOUT_MS);
    expect(HGVS_TIMEOUT_MS).toBeGreaterThanOrEqual(30000);
    f.close();
    // another process (or the next start): from the file
    const ask2 = fakeService();
    const g = factory(ask2);
    expect(await g.check(VALID)).toEqual({ valid: true, message: '' });
    expect((await g.check(INVALID)).valid).toBe(false);
    expect(ask2).not.toHaveBeenCalled();
    expect(g.answers.counts()).toMatchObject({ total: 2, valid: 1 });
    g.close();
  });

  test('a failure is not kept: the service is asked again next time', async () => {
    const ask = fakeService();
    const f = factory(ask);
    ask.fail = 'HGVS validation request timed out (30 s)';
    await expect(f.check(VALID)).rejects.toThrow('timed out');
    expect(f.answers.counts().total).toBe(0);
    expect(f.counts.failed).toBe(1);
    expect(f.lastFailure.message).toBe('HGVS validation request timed out (30 s)');
    ask.fail = null;
    expect((await f.check(VALID)).valid).toBe(true);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(f.answers.counts().total).toBe(1);
    f.close();
  });

  test('requests asking about the same code at the same time share one call', async () => {
    const ask = fakeService();
    ask.delay = 20;
    const f = factory(ask);
    const answers = await Promise.all([f.check(VALID), f.check(VALID), f.check(VALID)]);
    expect(answers.every((a) => a.valid)).toBe(true);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(f.inFlight.size).toBe(0);
    f.close();
  });

  test('emptied: every code is asked about again', async () => {
    const ask = fakeService();
    const f = factory(ask);
    await f.check(VALID);
    await f.check(INVALID);
    expect(f.answers.clear()).toBe(2);
    expect(f.answers.counts().total).toBe(0);
    await f.check(VALID);
    expect(ask).toHaveBeenCalledTimes(3);
    f.close();
  });

  test('locate: a valid code, an invalid one with the service\'s message, a failure thrown', async () => {
    const ask = fakeService();
    const f = factory(ask);
    const op = new OperationContext('en', i18n);
    const provider = await f.build(op, []);
    expect((await provider.locate(VALID)).context.code).toBe(VALID);
    const bad = await provider.locate(INVALID);
    expect(bad.context).toBeNull();
    expect(bad.message).toBe(`Error while processing '${INVALID}'`);
    ask.fail = 'the HGVS validation service did not answer with JSON (text/html)';
    await expect(provider.locate('NC_000023.11:g.32867861G>A')).rejects.toThrow('did not answer with JSON');
    f.close();
  });

  test('without a cache folder, the service is asked every time', async () => {
    const ask = fakeService();
    const f = new HGVSServicesFactory(i18n, null, null, { ask });
    await f.check(VALID);
    await f.check(VALID);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(f.infoName()).toBeNull();
  });

  test('read only: what is kept is read, nothing written, no file made', async () => {
    const file = path.join(dir, 'hgvs-answers.db');
    const ro = new HGVSAnswers(file, { readOnly: true });
    expect(ro.get(VALID)).toBeNull();
    ro.put(VALID, true, '');
    expect(fs.existsSync(file)).toBe(false);
    const rw = new HGVSAnswers(file);
    rw.put(VALID, true, '');
    rw.close();
    const ro2 = new HGVSAnswers(file, { readOnly: true });
    expect(ro2.get(VALID)).toEqual({ valid: true, message: '' });
    expect(() => ro2.clear()).toThrow('read only');
    ro2.close();
  });

  test('a file that can\'t be opened: the service is asked, as without one', async () => {
    const ask = fakeService();
    // the cache folder is a file
    const notAFolder = path.join(dir, 'file');
    fs.writeFileSync(notAFolder, 'x');
    const f = new HGVSServicesFactory(i18n, notAFolder, { warn: jest.fn(), info: jest.fn() }, { ask });
    expect((await f.check(VALID)).valid).toBe(true);
    expect((await f.check(VALID)).valid).toBe(true);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(f.log.warn).toHaveBeenCalled();
  });

  describe('the info page (/info/hgvs)', () => {
    afterEach(() => jest.restoreAllMocks());

    const post = (action) => ({ method: 'POST', body: { action } });
    const res = { locals: { _csrf: 'token' } };

    test('what is kept; administrators can empty it, others can\'t', async () => {
      const ask = fakeService();
      const f = factory(ask, {});
      f.log = { info: jest.fn(), warn: jest.fn() };
      await f.check(VALID);
      await f.check(INVALID);
      expect(f.id()).toBe('hgvs');
      expect(f.infoName()).toBe('answers');

      jest.spyOn(auth, 'currentUser').mockReturnValue(null);
      let html = await f.info({ method: 'GET' }, res);
      expect(html).toContain('2 (1 valid, 1 not)');
      expect(html).not.toContain('Empty the HGVS answers</button>');
      html = await f.info(post('empty'), res);
      expect(html).toContain('Only the server\'s administrators can empty the HGVS answers');
      expect(f.answers.counts().total).toBe(2);

      auth.currentUser.mockReturnValue({ isAdmin: true, name: 'Grahame' });
      html = await f.info({ method: 'GET' }, res);
      expect(html).toContain('Empty the HGVS answers</button>');
      expect(html).toContain('name="_csrf" value="token"');
      html = await f.info(post('something'), res);
      expect(html).toContain('Unknown action');
      expect(f.answers.counts().total).toBe(2);
      html = await f.info(post('empty'), res);
      expect(html).toContain('Emptied the HGVS answers: 2 deleted');
      expect(html).toContain('0 (0 valid, 0 not)');
      expect(f.log.info).toHaveBeenCalledWith(expect.stringContaining('Grahame emptied the kept answers (2)'));
      f.close();
    });

    test('a failure is shown', async () => {
      const ask = fakeService();
      const f = factory(ask);
      ask.fail = 'the HGVS validation service answered with HTTP 503';
      await expect(f.check(VALID)).rejects.toThrow();
      jest.spyOn(auth, 'currentUser').mockReturnValue(null);
      const html = await f.info({ method: 'GET' }, res);
      expect(html).toContain('0 answered from those kept, 1 asked of the service, 1 failed');
      expect(html).toContain('HTTP 503');
      f.close();
    });
  });

  describe('asking the service (https.get stood in for)', () => {
    afterEach(() => jest.restoreAllMocks());

    /** https.get answering with status, content type and body; or timing out */
    function serve({ status = 200, type = 'application/fhir+json', body = '', timeout = false }) {
      return jest.spyOn(https, 'get').mockImplementation((url, options, cb) => {
        const request = new EventEmitter();
        request.destroy = jest.fn();
        setImmediate(() => {
          if (timeout) {
            request.emit('timeout');
            return;
          }
          const response = new EventEmitter();
          response.statusCode = status;
          response.headers = { 'content-type': type };
          response.setEncoding = () => {};
          cb(response);
          response.emit('data', body);
          response.emit('end');
        });
        return request;
      });
    }
    const parameters = (result, message) => JSON.stringify({ resourceType: 'Parameters', parameter: [{ name: 'result', valueBoolean: result }, ...(message ? [{ name: 'message', valueString: message }] : [])] });

    test('an answer: valid, or not with its message', async () => {
      const get = serve({ body: parameters(true) });
      expect(await askService(VALID, 1000)).toEqual({ valid: true, message: '' });
      expect(get.mock.calls[0][0]).toBe('https://clinicaltables.nlm.nih.gov/fhir/R4/CodeSystem/hgvs/$validate-code?code=' + encodeURIComponent(VALID));
      expect(get.mock.calls[0][1].timeout).toBe(1000);
      get.mockRestore();
      serve({ body: parameters(false, 'Missing one of c, g') });
      expect(await askService(INVALID)).toEqual({ valid: false, message: 'Missing one of c, g' });
    });

    test.each([
      [{ status: 503, body: 'Service Unavailable' }, 'answered with HTTP 503'],
      [{ type: 'text/html', body: '<html><body>Maintenance</body></html>' }, 'did not answer with JSON (text/html)'],
      [{ body: JSON.stringify({ resourceType: 'OperationOutcome', issue: [{ details: { text: 'Internal error' } }] }) }, 'did not give an answer: Internal error'],
      [{ body: JSON.stringify({ resourceType: 'Bundle' }) }, 'did not give an answer: resource type Bundle'],
      [{ timeout: true }, 'timed out (30 s)']
    ])('%j: a failure, not an answer', async (how, message) => {
      serve(how);
      await expect(askService(VALID, 30000)).rejects.toThrow(message);
    });
  });
});
