// #546: answers made before a request reaches the modules (a body too big for server.maxBodyMB,
// the memory guard's 503, the pre-body refusals) carry the CORS headers too: server.js puts cors
// before them, so a browser client on another site sees the status, not a CORS failure. Against a
// real server.js, with no modules.

const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer();
  s.once('error', reject);
  s.listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => resolve(port));
  });
});

const send = (port, method, urlPath, headers, body = null) => new Promise((resolve, reject) => {
  const req = http.request({ host: '127.0.0.1', port, method, path: urlPath, headers, agent: false }, (res) => {
    res.resume();
    res.on('end', () => resolve({ status: res.statusCode, headers: res.headers }));
  });
  req.on('error', reject);
  req.end(body);
});

let data, child, port;

beforeAll(async () => {
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-cors-early-'));
  port = await freePort();
  fs.writeFileSync(path.join(data, 'config.json'), JSON.stringify({
    hostName: 'cors.example.org',
    server: { port, administratorEmail: 'admin@example.org', maxBodyMB: 0.001,
      cors: { origin: true, exposedHeaders: ['X-Copyright-Statement', 'X-Cache-Added'] } },
    modules: {}
  }));
  child = spawn(process.execPath, [path.join(__dirname, '..', '..', 'server.js')],
    { env: { ...process.env, FHIRSMITH_DATA_DIR: data }, stdio: 'ignore' });
  for (const end = Date.now() + 30000; Date.now() < end;) {
    const up = await send(port, 'GET', '/health', {}).then((r) => r.status > 0, () => false);
    if (up) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('server.js did not start');
}, 40000);

afterAll(async () => {
  if (child && child.exitCode === null) {
    const exited = new Promise((resolve) => child.once('exit', resolve));
    child.kill('SIGTERM');
    const kill = setTimeout(() => child.kill('SIGKILL'), 10000);
    await exited;
    clearTimeout(kill);
  }
  fs.rmSync(data, { recursive: true, force: true });
});

test('a body too big (413, from the body parser): the CORS headers', async () => {
  const body = JSON.stringify({ resourceType: 'Parameters', text: 'x'.repeat(5000) });
  const r = await send(port, 'POST', '/r4/ValueSet/$expand',
    { Origin: 'https://other.example', 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(body)) }, body);
  expect(r.status).toBe(413);
  expect(r.headers['access-control-allow-origin']).toBe('https://other.example');
  expect(r.headers['access-control-expose-headers']).toBe('X-Copyright-Statement,X-Cache-Added');
});

test('a preflight is answered by the cors package, as before', async () => {
  const r = await send(port, 'OPTIONS', '/r4/ValueSet/$expand',
    { Origin: 'https://other.example', 'Access-Control-Request-Method': 'POST' });
  expect(r.status).toBe(204);
  expect(r.headers['access-control-allow-origin']).toBe('https://other.example');
});
