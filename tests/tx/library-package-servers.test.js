// modules.tx.packageServers: where the terminology library's package manager fetches packages
// from (default packages2.fhir.org), so a server with no internet access can use its own

const { Library } = require('../../tx/library');

const log = { info() {}, warn() {}, error() {}, debug() {} };

describe('tx library package servers', () => {
  test('packages2.fhir.org when not configured', () => {
    expect(new Library(null, undefined, log, null).packageManager.packageServers)
      .toEqual(['https://packages2.fhir.org/packages']);
  });

  test('the configured servers, in order', () => {
    const servers = ['https://packages.internal.example/packages', 'http://backup.internal.example'];
    expect(new Library(null, undefined, log, null, undefined, { servers }).packageManager.packageServers)
      .toEqual(servers);
  });

  test('anything but a list of http(s) urls is refused', () => {
    expect(() => new Library(null, undefined, log, null, undefined, { servers: [] })).toThrow(/modules.tx.packageServers/);
    expect(() => new Library(null, undefined, log, null, undefined, { servers: 'https://x' })).toThrow(/modules.tx.packageServers/);
    expect(() => new Library(null, undefined, log, null, undefined, { servers: ['ftp://x'] })).toThrow(/modules.tx.packageServers/);
  });

  test('packageServerTimeout: seconds, given to the package manager in ms; none by default', () => {
    expect(new Library(null, undefined, log, null).packageManager.lookupTimeoutMs).toBeUndefined();
    expect(new Library(null, undefined, log, null, undefined, { timeout: 2.5 }).packageManager.lookupTimeoutMs).toBe(2500);
    expect(() => new Library(null, undefined, log, null, undefined, { timeout: 0 })).toThrow(/modules.tx.packageServerTimeout/);
    expect(() => new Library(null, undefined, log, null, undefined, { timeout: '10' })).toThrow(/modules.tx.packageServerTimeout/);
  });
});
