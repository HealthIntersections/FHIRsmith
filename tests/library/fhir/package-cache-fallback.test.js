// PackageManager.resolveVersion: when no package server resolves a version (none reachable - a
// server with no internet access - or none has it), the newest matching version already in the
// cache is used

const fs = require('fs');
const http = require('http');
const net = require('net');
const os = require('os');
const path = require('path');
const { PackageManager } = require('../../../library/fhir/package-manager');
const Logger = require('../../../library/server/logger');

let dir;
let logged;
// what was written to the server's log at a level ({packages} lookups)
const lines = (level) => logged.mock.calls.filter(c => c[0] === level).map(c => String(c[1]));
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'package-fallback-'));
  logged = jest.spyOn(Logger.getInstance(), '_log').mockImplementation(() => {});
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
    expect(lines('warn')).toEqual(expect.arrayContaining([expect.stringContaining('using 4.0.1, from the cache (https://packages.invalid/packages: getaddrinfo ENOTFOUND')]));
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
    expect(lines('warn')).toEqual([]);
  });

  test('incomplete downloads and CI builds are not versions', async () => {
    cachePackage('hl7.terminology#7.0.1');
    cachePackage('hl7.terminology#8.0.0', false);
    cachePackage('hl7.terminology#current');
    expect(await manager().cachedVersions('hl7.terminology')).toEqual(['7.0.1']);
  });

  test('nothing in the cache: an error, saying what each server said, and logged', async () => {
    await expect(manager().resolveVersion('hl7.fhir.r4.core', null))
      .rejects.toThrow(/Could not resolve version null for package hl7\.fhir\.r4\.core \(https:\/\/packages\.invalid\/packages: getaddrinfo ENOTFOUND/);
    expect(lines('warn')).toEqual([expect.stringMatching(/^\{packages\}: Package lookup: asking https:\/\/packages\.invalid\/packages for the versions of hl7\.fhir\.r4\.core failed after \d+ ms: getaddrinfo ENOTFOUND/)]);
    expect(lines('error')).toEqual([expect.stringContaining('could not resolve hl7.fhir.r4.core, and the cache has no version that matches')]);
  });

  test('a server that answers with no matching version: logged, with how many it has and the newest', async () => {
    await expect(manager(['4.0.0', '4.0.1']).resolveVersion('hl7.fhir.r4.core', '5.x'))
      .rejects.toThrow(/https:\/\/packages\.invalid\/packages: 2 versions, none matching \(newest 4\.0\.1\)/);
    expect(lines('info')).toEqual([expect.stringContaining('has no version of hl7.fhir.r4.core matching 5.x (2 versions, newest 4.0.1;')]);
  });

  // Node's global agents keep connections alive with a socket timeout of 5 s (Node 19 and later).
  // With no lookupTimeoutMs, that isn't a limit on the lookup: a server that takes longer than
  // that to start answering is waited for. (It was given up on: "no answer ... in NaN s")
  test('no lookupTimeoutMs: a server slow to answer is waited for, past the agent\'s 5 s', async () => {
    const slow = http.createServer((req, res) => {
      setTimeout(() => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ versions: { '6.1.0': {}, '6.2.0': {} } }));
      }, 5600);
    });
    await new Promise(resolve => slow.listen(0, '127.0.0.1', resolve));
    try {
      const pm = new PackageManager([`http://127.0.0.1:${slow.address().port}`], dir);
      // twice: the second goes over the kept-alive connection the agent's timeout applies to
      expect(await pm.resolveVersion('hl7.fhir.us.core', '6.x.x')).toBe('6.2.0');
      expect(await pm.resolveVersion('hl7.fhir.us.core', '6.1.x')).toBe('6.1.0');
      expect(lines('warn')).toEqual([]);
      // a slow lookup is logged, with where the time went: the first made a connection, the second reused it
      const slowLines = lines('info').filter(l => l.includes('took a while'));
      expect(slowLines).toHaveLength(2);
      expect(slowLines[0]).toMatch(/\(connected \d+ ms, response began 5\d{3} ms; 5\d{3} ms in all\)/);
      expect(slowLines[1]).toMatch(/\(a kept-alive connection reused, response began 5\d{3} ms; 5\d{3} ms in all\)/);
    } finally {
      slow.closeAllConnections();
      await new Promise(resolve => slow.close(resolve));
    }
  }, 30000);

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
      expect(lines('warn')).toEqual(expect.arrayContaining([expect.stringContaining('no answer from http://127.0.0.1:')]));
      // where the time went: connected at once, and no response
      expect(lines('warn').join('\n')).toMatch(/no answer from http:\/\/127\.0\.0\.1:\d+ in 0\.2 s \(connected \d+ ms; \d+ ms in all\)/);
      expect(lines('warn').join('\n')).toContain('in 0.2 s');
    } finally {
      sockets.forEach(s => s.destroy());
      await new Promise(resolve => silent.close(resolve));
    }
  });
});
