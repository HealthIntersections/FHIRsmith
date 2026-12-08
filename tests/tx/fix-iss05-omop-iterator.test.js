/**
 * Regression test for ISS-05: OMOP whole-system iteration throws typed HTTP 422 too-costly Issue.
 */

const path = require('path');
const { OMOPServicesFactory } = require('../../tx/cs/cs-omop');
const { OperationContext } = require('../../tx/operation-context');
const { Issue } = require('../../tx/library/operation-outcome');
const { TestUtilities } = require('../test-utilities');

describe('ISS-05: OMOP iterator throws typed 422 too-costly Issue', () => {
  test('OMOPServices.iterator and nextContext throw Issue with statusCode 422', async () => {
    const testDbPath = path.resolve(__dirname, '../../tx/data/omop-fragment.db');
    const opContext = new OperationContext('en', await TestUtilities.loadTranslations());
    const factory = new OMOPServicesFactory(opContext.i18n, testDbPath);
    const provider = await factory.build(opContext, []);
    try {
      for (const call of [() => provider.iterator(null), () => provider.nextContext(null)]) {
        let caught = null;
        try {
          await call();
        } catch (e) {
          caught = e;
        }
        expect(caught).toBeInstanceOf(Issue);
        expect(caught.statusCode).toBe(422);
        expect(caught.cause).toBe('too-costly');
        expect(caught.msgId).toBe('CODESYSTEM_TOO_LARGE_TO_ITERATE');
        expect(caught.message).toContain('too large');
      }
    } finally {
      provider.close();
    }
  });
});
