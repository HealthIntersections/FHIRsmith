'use strict';

// tx/sqlite-v2/aliases.js aliasHolds: a regex filter on a property an alias scheme's alias_literals
// names is the request's pattern, run through RE2 as every other regex filter (engine/evaluate.js)

const { aliasHolds } = require('../../tx/sqlite-v2/aliases');

// a store with one alias scheme, whose alias_literals give the property 'kind' the value template
function store(template = 'ALIAS-{code}') {
  const scheme = { aliasLiterals: { kind: template } };
  return {
    aliasSchemes: [scheme],
    catalog: new Map([['kind', { name: 'kind' }]]),
    filterRows: (prop) => (prop === 'kind' ? [{ row: { reads: ['kind'], exactCase: true }, capture: null }] : []),
    scheme,
  };
}

describe('aliasHolds regex', () => {
  test('matches the whole value', () => {
    const S = store();
    expect(aliasHolds(S, { prop: 'kind', op: 'regex', value: 'ALIAS-1.*' }, S.scheme, '123')).toBe(true);
    expect(aliasHolds(S, { prop: 'kind', op: 'regex', value: 'ALIAS-2.*' }, S.scheme, '123')).toBe(false);
    expect(aliasHolds(S, { prop: 'kind', op: 'regex', value: '1.*' }, S.scheme, '123')).toBe(false);
  });

  test('a nested repeat does not backtrack (RE2)', () => {
    // (native RegExp: about 2^30 steps on these 30 characters)
    const S = store('{code}');
    const t0 = Date.now();
    expect(aliasHolds(S, { prop: 'kind', op: 'regex', value: '(a+)+b' }, S.scheme, 'a'.repeat(30))).toBe(false);
    expect(Date.now() - t0).toBeLessThan(2000);
  });

  test('a pattern that does not compile holds for no code', () => {
    const S = store();
    expect(aliasHolds(S, { prop: 'kind', op: 'regex', value: '(' }, S.scheme, '123')).toBe(false);
  });
});
