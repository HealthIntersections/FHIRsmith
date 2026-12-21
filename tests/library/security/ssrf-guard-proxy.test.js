// The SSRF guard's agents check the address they connect to. Through a proxy from the environment
// (HTTP_PROXY...), that is the proxy's: guardedAxiosOptions turns the proxy off, and every request
// through guarded agents uses it.

const fs = require('fs');
const path = require('path');
const http = require('http');
const axios = require('axios');
const { createGuardedAgents, guardedAxiosOptions } = require('../../../library/security/ssrf-guard');

const ROOT = path.join(__dirname, '../../..');

describe('guardedAxiosOptions', () => {
  test('a proxy in the environment is not used', async () => {
    let proxied = 0;
    const proxy = http.createServer((req, res) => {
      proxied++;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{}');
    });
    await new Promise(resolve => proxy.listen(0, '127.0.0.1', resolve));
    // (axios reads http_proxy before HTTP_PROXY, and honours NO_PROXY: set and clear them all)
    const NAMES = ['HTTP_PROXY', 'http_proxy', 'NO_PROXY', 'no_proxy'];
    const saved = Object.fromEntries(NAMES.map(n => [n, process.env[n]]));
    process.env.HTTP_PROXY = process.env.http_proxy = `http://127.0.0.1:${proxy.address().port}`;
    delete process.env.NO_PROXY;
    delete process.env.no_proxy;
    const agents = createGuardedAgents({ allowPrivate: true });
    try {
      expect(guardedAxiosOptions(agents)).toEqual({ httpAgent: agents.httpAgent, httpsAgent: agents.httpsAgent, proxy: false });
      // .invalid never resolves: only the proxy could answer
      await expect(axios.get('http://fhir.invalid/metadata', { timeout: 5000, ...guardedAxiosOptions(agents) })).rejects.toThrow();
      expect(proxied).toBe(0);
      // (and without it, the proxy answers: the test can tell)
      await axios.get('http://fhir.invalid/metadata', { timeout: 5000, httpAgent: agents.httpAgent, httpsAgent: agents.httpsAgent });
      expect(proxied).toBe(1);
    } finally {
      for (const n of NAMES) {
        if (saved[n] === undefined) {
          delete process.env[n];
        } else {
          process.env[n] = saved[n];
        }
      }
      agents.httpAgent.destroy();
      agents.httpsAgent.destroy();
      await new Promise(resolve => proxy.close(resolve));
    }
  });

  test('no request names the guarded agents itself (it would miss proxy: false)', () => {
    const found = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name === 'tests' || e.name === 'data' || e.name.startsWith('.')) {
          continue;
        }
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
          walk(p);
        } else if (e.name.endsWith('.js') && !p.endsWith(path.join('security', 'ssrf-guard.js'))) {
          const text = fs.readFileSync(p, 'utf8');
          if (text.includes('httpAgent:') || text.includes('httpsAgent:')) {
            found.push(path.relative(ROOT, p));
          }
        }
      }
    };
    walk(ROOT);
    // (the package crawler makes its own guarded agents: it hands them out, it doesn't send with them)
    expect(found).toEqual(['packages/package-crawler.js']);
  });
});
