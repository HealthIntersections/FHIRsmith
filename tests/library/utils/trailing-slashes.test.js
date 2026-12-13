const { withoutTrailingSlashes } = require('../../../library/utils/utilities');

describe('withoutTrailingSlashes', () => {
  test('removes every trailing slash, and nothing else', () => {
    expect(withoutTrailingSlashes('https://x.org/fhir/')).toBe('https://x.org/fhir');
    expect(withoutTrailingSlashes('https://x.org/fhir///')).toBe('https://x.org/fhir');
    expect(withoutTrailingSlashes('https://x.org/fhir')).toBe('https://x.org/fhir');
    expect(withoutTrailingSlashes('a//b')).toBe('a//b');
    expect(withoutTrailingSlashes('///')).toBe('');
    expect(withoutTrailingSlashes('')).toBe('');
  });

  test('is linear: a long run of slashes followed by something else (quadratic for /\\/+$/)', () => {
    const s = '/'.repeat(1000000) + 'x';
    const started = Date.now();
    expect(withoutTrailingSlashes(s)).toBe(s);
    expect(Date.now() - started).toBeLessThan(500);
  });
});
