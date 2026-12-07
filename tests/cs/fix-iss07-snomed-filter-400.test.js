'use strict';

const path = require('path');
const fs = require('fs');

const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { SnomedFileReader } = require('../../tx/sct/structures');
const { OperationContext } = require('../../tx/operation-context');
const { Issue } = require('../../tx/library/operation-outcome');
const { LanguageDefinitions, Languages } = require('../../library/i18n/languages');
const { I18nSupport } = require('../../library/i18n/i18nsupport');
const folders = require('../../library/server/folder-setup');

const testCachePath = folders.ensureFilePath('snomed-testing.cache');
const committedCachePath = path.resolve(__dirname, '../../tx/data/snomed-testing.cache');
const cacheFile = fs.existsSync(testCachePath) && SnomedFileReader.isCurrent(testCachePath)
  ? testCachePath
  : (fs.existsSync(committedCachePath) ? committedCachePath : null);

(cacheFile ? describe : describe.skip)('ISS-07: SNOMED filter() throws typed HTTP 400 Issue on bad/unknown concept IDs', () => {
  let factory;
  let provider;

  beforeAll(async () => {
    const langDefs = await LanguageDefinitions.fromFiles(path.resolve(__dirname, '../../tx/data'));
    const i18n = new I18nSupport(path.resolve(__dirname, '../../translations'), langDefs);
    await i18n.load();
    factory = new SnomedServicesFactory(i18n, cacheFile);
    await factory.load();
    const opContext = new OperationContext(Languages.fromAcceptLanguage('en', langDefs, false), i18n);
    provider = await factory.build(opContext, []);
  }, 60000);

  async function expectFilterIssue(prop, op, value, expectedMsgId) {
    const prep = await provider.getPrepContext(true);
    let caught = null;
    try {
      await provider.filter(prep, true, prop, op, value);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(Issue);
    expect(caught.statusCode).toBe(400);
    expect(caught.cause).toBe('invalid');
    expect(caught.issueCode).toBe('vs-invalid');
    expect(caught.msgId).toBe(expectedMsgId);
    expect(caught.isHandleAsOO()).toBe(true);
  }

  test('concept is-not-a with unknown SCTID throws 400 Issue instead of raw Error', async () => {
    await expectFilterIssue('concept', 'is-not-a', '999999999', 'FILTER_VALUE_UNKNOWN_CODE');
  });

  test('concept filters with non-SCTID or unknown SCTID throw 400 Issue', async () => {
    await expectFilterIssue('concept', 'is-not-a', 'notanid', 'VALUESET_BAD_FILTER_VALUE_CODE');
    await expectFilterIssue('concept', 'is-a', 'notanid', 'VALUESET_BAD_FILTER_VALUE_CODE');
    await expectFilterIssue('concept', 'is-a', '999999999', 'FILTER_VALUE_UNKNOWN_CODE');
    await expectFilterIssue('concept', 'in', '64572001,notanid', 'VALUESET_BAD_FILTER_VALUE_CODE');
    await expectFilterIssue('concept', 'in', '64572001,999999999', 'FILTER_VALUE_UNKNOWN_CODE');
  });

  test('moduleId = with non-SCTID or unknown SCTID throws 400 Issue', async () => {
    await expectFilterIssue('moduleId', '=', 'notanid', 'VALUESET_BAD_FILTER_VALUE_CODE');
    await expectFilterIssue('moduleId', '=', '999999999', 'FILTER_VALUE_UNKNOWN_CODE');
  });

  test('<attrSctid> = with non-SCTID or unknown SCTID throws 400 Issue', async () => {
    await expectFilterIssue('363698007', '=', 'notanid', 'VALUESET_BAD_FILTER_VALUE_CODE');
    await expectFilterIssue('363698007', '=', '999999999', 'FILTER_VALUE_UNKNOWN_CODE');
    await expectFilterIssue('999999999', '=', '10200004', 'FILTER_VALUE_UNKNOWN_CODE');
  });
});
