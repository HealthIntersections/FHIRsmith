'use strict';

// SNOMED CT concept in <language reference set>, through $expand and $validate-code: a language
// reference set's members are descriptions, not concepts, so the filter can't be evaluated
// (422), rather than reading description offsets as concepts. A concept reference set, or a
// plain concept, still works. Main's provider (tx/cs/cs-snomed.js), over the test edition.

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { SnomedFileReader } = require('../../tx/sct/structures');
const folders = require('../../library/server/folder-setup');

const SCT = 'http://snomed.info/sct';
const US_ENGLISH = '900000000000509007';
const GB_ENGLISH = '900000000000508004';
const CONCEPT_REFSET = '900000000000526001'; // |REPLACED BY association reference set|: members are concepts
const DISEASE = '64572001';

const testCachePath = folders.ensureFilePath('snomed-testing.cache');
const committedCachePath = path.resolve(__dirname, '../../tx/data/snomed-testing.cache');
const cacheFile = fs.existsSync(testCachePath) && SnomedFileReader.isCurrent(testCachePath)
  ? testCachePath
  : committedCachePath;

let app, tx;

const msgIdOf = (issue) => ((issue.extension || []).find((x) => /operationoutcome-message-id$/.test(x.url)) || {}).valueString;
const inFilter = (value) => ({ resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: SCT, filter: [{ property: 'concept', op: 'in', value }] }] } });

beforeAll(async () => {
  app = await getTestApp();
  tx = getTxModule();
  const f = new SnomedServicesFactory(tx.i18n, cacheFile);
  await f.load();
  const p = tx.endpoints[0].provider;
  for (const key of [...p.codeSystemFactories.keys()]) if (key === SCT || key.startsWith(SCT + '|')) p.codeSystemFactories.delete(key);
  p.codeSystemFactories.set(SCT, f);
  p.codeSystemFactories.set(SCT + '|' + f.version(), f);
}, 120000);

afterAll(async () => {
  await shutdownTestApp();
});

describe('SNOMED CT concept in <language reference set>', () => {
  test.each([US_ENGLISH, GB_ENGLISH, `${DISEASE},${US_ENGLISH}`])('$expand concept in %s: 422', async (value) => {
    const res = await request(app).post('/tx/r5/ValueSet/$expand').send({ resourceType: 'Parameters', parameter: [
      { name: 'valueSet', resource: inFilter(value) }, { name: 'count', valueInteger: 10 }] });
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue.map((i) => [i.severity, i.code, msgIdOf(i)])).toEqual([['error', 'invalid', 'SNOMED_REFSET_NOT_CONCEPTS']]);
    expect(res.body.issue[0].details.text).toContain(value.split(',').pop());
  });

  // $validate-code asks doesFilter first (validate.js prepareConceptSet): it gives the same reason
  test.each([US_ENGLISH, `${DISEASE},${US_ENGLISH}`])('$validate-code against concept in %s: 422', async (value) => {
    const res = await request(app).post('/tx/r5/ValueSet/$validate-code').send({ resourceType: 'Parameters', parameter: [
      { name: 'valueSet', resource: inFilter(value) }, { name: 'coding', valueCoding: { system: SCT, code: DISEASE } }] });
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue.map((i) => [i.severity, msgIdOf(i)])).toEqual([['error', 'SNOMED_REFSET_NOT_CONCEPTS']]);
  });

  test('$expand concept in <concept reference set>: its members, all concepts', async () => {
    const res = await request(app).post('/tx/r5/ValueSet/$expand').send({ resourceType: 'Parameters', parameter: [
      { name: 'valueSet', resource: inFilter(CONCEPT_REFSET) }, { name: 'count', valueInteger: 1000 }] });
    expect(res.status).toBe(200);
    const codes = (res.body.expansion.contains || []).map((c) => c.code);
    expect(codes.length).toBeGreaterThan(0);
    for (const code of codes) {
      expect(code).toMatch(/^\d+$/);
      expect(code.charAt(code.length - 2)).toBe('0'); // a concept id's partition is 00 or 10
    }
  });

  test('$validate-code against concept in <plain concept>: still works', async () => {
    const res = await request(app).post('/tx/r5/ValueSet/$validate-code').send({ resourceType: 'Parameters', parameter: [
      { name: 'valueSet', resource: inFilter(DISEASE) }, { name: 'coding', valueCoding: { system: SCT, code: DISEASE } }] });
    expect(res.status).toBe(200);
    expect(res.body.parameter.find((p) => p.name === 'result').valueBoolean).toBe(true);
  });
});
