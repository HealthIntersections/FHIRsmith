//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Sharing an IPS document as a QR code: a SMART Health Link (SHL), or a Verifiable Health
 * Link (VHL) signed as the GDHCN does it. The same steps the healthintersections.com.au
 * passport page takes in the browser, here on the server, against an SHL server - this
 * server's own shl module (an internal path, dispatched in-process) or another FHIRsmith's:
 *
 *   1. POST {shl}/create  { days, vhl }                 -> { uuid, pword, link }   (as a user with the shl "create" role)
 *   2. encrypt the document as a JWE (dir / A256GCM, a random 256-bit key)
 *   3. POST {shl}/upload  { uuid, pword, files: [{ cnt: base64(jwe), type }] }
 *   4. the shlink payload { url: link, flag: 'U', key, label }, base64url (no flag for a VHL:
 *      the VHL GET returns a DocumentReference bundle, not the file)
 *      SHL: {viewer}#shlink:/{payload} - the QR carries that
 *      VHL: POST {shl}/sign { url: 'shlink://{payload}' } -> { signature } (a COSE_Sign1 of
 *           the GDHCN payload, deflated and base45) - the QR carries 'HC1:' + signature
 *   5. the QR code, as SVG
 *
 * @module ips/share
 */

const crypto = require('crypto');
const fhirJson = require('../library/fhir/fhir-json');
const jose = require('jose');
const qrcode = require('qrcode-generator');
const zlib = require('zlib');
const { dispatch } = require('./tx-client');
const { withoutTrailingSlashes } = require('../library/utils/utilities');

const DEFAULT_VIEWER = 'https://viewer.tcpdev.org/#';
const DEFAULT_DAYS = 100;
const DEFAULT_TIMEOUT_MS = 30000;
const FHIR_JSON = 'application/fhir+json';
// the most a document can be, as its JWE, before it isn't shared this way
const MAX_SHARE_BYTES = 2 * 1024 * 1024;

function b64url(bytes) {
  return Buffer.from(bytes).toString('base64url');
}

/**
 * A client for an SHL server: `server` an http(s) URL of the module (https://host/shl), or
 * a path on this server (/shl) dispatched in-process.
 */
class ShlClient {
  /**
   * @param {{server: string, token?: string, days?: number, viewer?: string, timeoutMs?: number}} config
   *   token: for an SHL server elsewhere, an API token of a user there with the shl "create" role. A
   *   server on this server is called as this server itself
   * @param {{app?: Object, log?: Object}} [options]
   */
  constructor(config, options = {}) {
    if (!config || typeof config.server !== 'string' || !config.server.trim()) {
      throw new Error('modules.ips.shl.server is required (a URL, or a path on this server)');
    }
    this.base = withoutTrailingSlashes(config.server.trim());
    this.internal = this.base.startsWith('/');
    if (!this.internal && !/^https?:\/\//.test(this.base)) {
      throw new Error('modules.ips.shl.server must be an http(s) URL or a path on this server');
    }
    if (this.internal && !options.app) {
      throw new Error('An SHL server on this server needs the app to dispatch to');
    }
    this.app = options.app || null;
    this.log = options.log || null;
    this.token = typeof config.token === 'string' && config.token ? config.token : null;
    if (!this.internal && !this.token) {
      throw new Error('modules.ips.shl.token is required for an SHL server elsewhere (an API token of a user there with the shl "create" role)');
    }
    this.days = Number.isInteger(config.days) && config.days > 0 ? config.days : DEFAULT_DAYS;
    // the viewer the QR opens: the configured one, else the one share() is given (this
    // server's own, usually), else viewer.tcpdev.org
    this.viewer = typeof config.viewer === 'string' && config.viewer ? config.viewer : null;
    this.timeoutMs = Number.isInteger(config.timeoutMs) && config.timeoutMs > 0 ? config.timeoutMs : DEFAULT_TIMEOUT_MS;
  }

  /** Where the server is, for messages. */
  get url() {
    return this.base;
  }

  /**
   * A JSON POST to the SHL server. The Host header goes along for an internal call, so
   * the links the server makes name this server as the browser sees it.
   */
  async post(path, body, host) {
    const target = `${this.base}${path}`;
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json',
      // who is asking: this server itself (in process), or the user the token belongs to
      ...(this.internal ? require('../library/security/auth').internalHeaders() : { Authorization: `Bearer ${this.token}` }) };
    let status;
    let text;
    if (this.internal) {
      if (host) {
        headers.Host = host;
      }
      let timer;
      const r = await Promise.race([
        dispatch(this.app, { method: 'POST', url: target, headers, body: JSON.stringify(body) }),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error(`No answer from ${target} within ${this.timeoutMs}ms`)), this.timeoutMs);
        })
      ]).finally(() => clearTimeout(timer));
      status = r.status;
      text = r.body;
    } else {
      const r = await fetch(target, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(this.timeoutMs) });
      status = r.status;
      text = await r.text();
    }
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (status < 200 || status >= 300) {
      // the server's own message is for the log: the page gets the step that failed
      if (this.log) {
        this.log.error(`IPS module: the SHL server answered ${status} to ${path}: ${(json && json.error) || (text || '').substring(0, 200)}`);
      }
      throw new Error(`The SHL server answered HTTP ${status} to ${path}`);
    }
    if (!json || typeof json !== 'object') {
      throw new Error(`The SHL server did not answer ${path} with JSON`);
    }
    return json;
  }

  /**
   * Share a document.
   *
   * @param {Object} bundle - the document
   * @param {{kind: 'shl'|'vhl', host?: string, label?: string, days?: number, viewer?: string}} options
   * @returns {Promise<{kind: string, link: string, qr: string, text: string, expires: string, bytes: number}>}
   *   link: the SHL server's link to the manifest; qr: the QR code as SVG; text: what the QR
   *   carries (the viewer link with the shlink, or HC1:...)
   */
  async share(bundle, options) {
    const kind = options.kind === 'vhl' ? 'vhl' : 'shl';
    const days = Number.isInteger(options.days) && options.days > 0 ? options.days : this.days;
    const json = fhirJson.stringify(bundle);
    const keyBytes = crypto.randomBytes(32);
    const jwe = await new jose.CompactEncrypt(new TextEncoder().encode(json))
      .setProtectedHeader({ alg: 'dir', enc: 'A256GCM', cty: FHIR_JSON })
      .encrypt(new Uint8Array(keyBytes));
    if (jwe.length > MAX_SHARE_BYTES) {
      throw new Error(`The document is too big to share this way (${jwe.length} bytes encrypted; the limit is ${MAX_SHARE_BYTES})`);
    }
    const created = await this.post('/create', { days, vhl: kind === 'vhl' }, options.host);
    if (typeof created.uuid !== 'string' || typeof created.pword !== 'string' || typeof created.link !== 'string') {
      throw new Error('The SHL server did not give a uuid, password and link');
    }
    await this.post('/upload', { uuid: created.uuid, pword: created.pword, files: [{ cnt: Buffer.from(jwe, 'utf8').toString('base64'), type: FHIR_JSON }] }, options.host);
    const payload = kind === 'vhl'
      ? { url: created.link, key: b64url(keyBytes), label: options.label || 'Patient Health Document' }
      : { url: created.link, flag: 'U', key: b64url(keyBytes), label: options.label || 'Patient Health Document' };
    const encoded = b64url(Buffer.from(JSON.stringify(payload), 'utf8'));
    let text;
    if (kind === 'vhl') {
      // 'shlink://' (two slashes) is what the GDHCN validator expects
      const signed = await this.post('/sign', { url: `shlink://${encoded}` }, options.host);
      if (typeof signed.signature !== 'string' || !signed.signature) {
        throw new Error('The SHL server did not sign the link');
      }
      text = `HC1:${signed.signature}`;
    } else {
      text = `${this.viewer || options.viewer || DEFAULT_VIEWER}shlink:/${encoded}`;
    }
    const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    return { kind, link: created.link, qr: qrSvg(text), text, expires, bytes: jwe.length };
  }
}

/** A QR code (error correction L, as the passport page makes them) as an SVG. */
function qrSvg(text) {
  const qr = qrcode(0, 'L');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
}

/**
 * A QR code (error correction L) as a PNG: black on white, 1 bit grey, `scale` pixels a module,
 * a 4 module quiet zone. For the API ($document), where the web page has the SVG.
 * @returns {Buffer}
 */
function qrPng(text, scale = 8) {
  const qr = qrcode(0, 'L');
  qr.addData(text);
  qr.make();
  const margin = 4;
  const n = qr.getModuleCount();
  const size = (n + 2 * margin) * scale;
  const rowBytes = Math.ceil(size / 8);
  const raw = Buffer.alloc((rowBytes + 1) * size, 0);
  for (let y = 0; y < size; y++) {
    const row = y * (rowBytes + 1);
    raw[row] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const mx = Math.floor(x / scale) - margin;
      const my = Math.floor(y / scale) - margin;
      const dark = mx >= 0 && my >= 0 && mx < n && my < n && qr.isDark(my, mx);
      // 1 bit grey: 1 is white
      if (!dark) {
        raw[row + 1 + (x >> 3)] |= 0x80 >> (x & 7);
      }
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 1; // bit depth
  ihdr[9] = 0; // greyscale
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/**
 * Is this SHL server URL this server's own shl module: http(s), the host of hostName or of
 * publicUrl, and the path /shl? (Then the ips module calls it in process, as this server.)
 * @param {string} server - modules.ips.shl.server
 * @param {{hostName?: string, publicUrl?: string}} self - config.hostName, auth.publicUrl
 */
function isOwnShlServer(server, { hostName, publicUrl } = {}) {
  if (typeof server !== 'string' || !/^https?:\/\//i.test(server)) {
    return false;
  }
  let u;
  try {
    u = new URL(server);
  } catch {
    return false;
  }
  const hosts = new Set();
  if (typeof hostName === 'string' && hostName) {
    hosts.add(hostName.toLowerCase());
  }
  try {
    if (typeof publicUrl === 'string' && publicUrl) {
      hosts.add(new URL(publicUrl).host.toLowerCase());
    }
  } catch {
    // not a URL: config-check says so
  }
  return hosts.has(u.host.toLowerCase()) && withoutTrailingSlashes(u.pathname) === '/shl';
}

module.exports = { ShlClient, qrSvg, qrPng, isOwnShlServer, DEFAULT_VIEWER, DEFAULT_DAYS, MAX_SHARE_BYTES };
