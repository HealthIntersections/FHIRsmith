// PackageManager.resolveVersion: when no package server resolves a version (none reachable - a
// server with no internet access - or none has it), the newest matching version already in the
// cache is used

const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { PackageManager } = require('../../../library/fhir/package-manager');

let dir;
let warn;
let info;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'package-fallback-'));
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  info = jest.spyOn(console, 'info').mockImplementation(() => {});
  // with SUPPRESS_LOGS, tests/setup.js has made console.warn a mock already: spyOn returns that
  // one, and restoreAllMocks doesn't clear it, so the calls of earlier tests would still be there
  warn.mockClear();
  info.mockClear();
});
afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

function cachePackage(name, complete = true) {
  const folder = path.join(dir, name, 'package');
  fs.mkdirSync(folder, { recursive: true });
  if (complete) {
    fs.writeFileSync(path.join(folder, 'package.json'), '{}');
  }
}

function manager(versions) {
  const pm = new PackageManager(['https://packages.invalid/packages'], dir);
  pm.getPackageVersions = versions
    ? async () => versions
    : async () => { throw new Error('getaddrinfo ENOTFOUND packages.invalid'); };
  return pm;
}

describe('package versions from the cache', () => {
  test('no server reachable: the newest cached version', async () => {
    cachePackage('hl7.fhir.r4.core#4.0.0');
    cachePackage('hl7.fhir.r4.core#4.0.1');
    cachePackage('hl7.fhir.r4.corex#9.0.0');
    expect(await manager().resolveVersion('hl7.fhir.r4.core', null)).toBe('4.0.1');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('using 4.0.1, from the cache'));
  });

  test('a wildcard is matched against the cached versions', async () => {
    cachePackage('hl7.terminology#6.5.0');
    cachePackage('hl7.terminology#7.0.1');
    expect(await manager().resolveVersion('hl7.terminology', '6.x.x')).toBe('6.5.0');
  });

  test('the servers answer, but have no match: the cache is used', async () => {
    cachePackage('hl7.terminology#7.0.1');
    expect(await manager(['5.0.0']).resolveVersion('hl7.terminology', '7.x.x')).toBe('7.0.1');
  });

  test('a server that resolves it wins over the cache', async () => {
    cachePackage('hl7.terminology#7.0.1');
    expect(await manager(['7.0.1', '7.1.0']).resolveVersion('hl7.terminology', null)).toBe('7.1.0');
    expect(warn).not.toHaveBeenCalled();
  });

  test('incomplete downloads and CI builds are not versions', async () => {
    cachePackage('hl7.terminology#7.0.1');
    cachePackage('hl7.terminology#8.0.0', false);
    cachePackage('hl7.terminology#current');
    expect(await manager().cachedVersions('hl7.terminology')).toEqual(['7.0.1']);
  });

  test('nothing in the cache: an error, as before', async () => {
    await expect(manager().resolveVersion('hl7.fhir.r4.core', null)).rejects.toThrow(/Could not resolve version/);
  });

  test('fetch with no version, offline, gives the cached package', async () => {
    cachePackage('hl7.fhir.r4.core#4.0.1');
    expect(await manager().fetch('hl7.fhir.r4.core', null)).toBe('hl7.fhir.r4.core#4.0.1');
  });

  test('a server that never answers: given up on after lookupTimeoutMs, and the cache used', async () => {
    cachePackage('hl7.fhir.r4.core#4.0.1');
    // accepts the connection, and says nothing: as a request does whose packets are dropped
    const sockets = [];
    const silent = net.createServer(s => sockets.push(s));
    await new Promise(resolve => silent.listen(0, '127.0.0.1', resolve));
    try {
      const pm = new PackageManager([`http://127.0.0.1:${silent.address().port}`], dir, { lookupTimeoutMs: 200 });
      const started = Date.now();
      expect(await pm.resolveVersion('hl7.fhir.r4.core', null)).toBe('4.0.1');
      expect(Date.now() - started).toBeLessThan(5000);
      expect(info).toHaveBeenCalledWith(expect.stringContaining('no answer from'));
    } finally {
      sockets.forEach(s => s.destroy());
      await new Promise(resolve => silent.close(resolve));
    }
  });
});
