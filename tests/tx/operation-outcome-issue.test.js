'use strict';

describe('Issue stack trace capture switch', () => {
  test('captures stack trace outside production (NODE_ENV=test) while preserving Error semantics', () => {
    const { Issue } = require('../../tx/library/operation-outcome');
    const err = new Issue('error', 'processing', null, null, 'boom');
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('Error');
    expect(err.message).toBe('boom');
    expect(err.toString()).toBe('Error: boom');
    expect(typeof err.stack).toBe('string');
    expect(err.stack).toContain('boom');
    expect(err.stack).toContain('operation-outcome-issue.test.js');
  });

  test('omits stack trace in production (NODE_ENV=production) for all levels while preserving Error semantics', () => {
    const prevEnv = process.env.NODE_ENV;
    let ProdIssue;
    try {
      process.env.NODE_ENV = 'production';
      jest.isolateModules(() => {
        ({ Issue: ProdIssue } = require('../../tx/library/operation-outcome'));
      });
    } finally {
      process.env.NODE_ENV = prevEnv;
    }

    for (const level of ['error', 'warning', 'information']) {
      const iss = new ProdIssue(level, 'invalid', null, null, `msg-${level}`);
      expect(iss).toBeInstanceOf(Error);
      expect(iss.name).toBe('Error');
      expect(iss.message).toBe(`msg-${level}`);
      expect(iss.toString()).toBe(`Error: msg-${level}`);
      expect(iss.stack).toBeUndefined();
    }
  });
});
