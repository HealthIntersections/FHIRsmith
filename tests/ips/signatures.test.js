//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// ips/signatures.js: signing an IPS document, and checking its signatures, in the form
// https://build.fhir.org/signatures.html has them (Provenance entries targeting "#/", a detached
// JWS over the #document JSON canonical form)

const crypto = require('crypto');
const fhirJson = require('../../library/fhir/fhir-json');
const {
  verify, sign, canonicalJson, documentToSign, payloadOf, isSigningProvenance,
  CANON_DOCUMENT, TARGET_FORMAT, ASTM_SYSTEM
} = require('../../ips/signatures');

function doc() {
  return fhirJson.parse(`{"resourceType":"Bundle","id":"7","meta":{"lastUpdated":"2026-12-01T00:00:00Z"},"type":"document",
    "identifier":{"system":"urn:oid:2.16.840.1.113883.19.5","value":"doc-1"},"timestamp":"2026-03-01T10:00:00Z","entry":[
    {"fullUrl":"urn:uuid:comp-1","resource":{"resourceType":"Composition","id":"comp-1","status":"final","title":"Summary \\u00a0 \\u0008",
      "text":{"status":"generated","div":"<div xmlns=\\"http://www.w3.org/1999/xhtml\\"><p>Summary&nbsp;\\u00e9</p></div>"},
      "subject":{"reference":"urn:uuid:pat-1"}}},
    {"fullUrl":"urn:uuid:pat-1","resource":{"resourceType":"Patient","id":"pat-1","name":[{"text":"Jane Smith"}]}},
    {"fullUrl":"urn:uuid:obs-1","resource":{"resourceType":"Observation","id":"obs-1","status":"final","valueQuantity":{"value":70.50,"unit":"kg"}}}]}`);
}

// keys as a KeyProvider gives them, with their private keys
function keyPair(type, extra = {}) {
  const pair = type === 'EC-P256' ? crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }) :
    type === 'EC-P384' ? crypto.generateKeyPairSync('ec', { namedCurve: 'P-384' }) :
      type === 'Ed25519' ? crypto.generateKeyPairSync('ed25519') : crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const alg = { 'EC-P256': 'ES256', 'EC-P384': 'ES384', Ed25519: 'EdDSA', RSA: 'RS256' }[type];
  const keyId = `SHA256:${type}-${crypto.randomUUID()}`;
  const key = {
    keyId, key: pair.publicKey, jwk: { ...pair.publicKey.export({ format: 'jwk' }), kid: keyId, alg }, alg,
    status: 'active', expires: null, reason: null, owner: extra.owner || 'created by User: Jane', ownerKind: extra.ownerKind || 'user',
    origin: 'created', source: 'keystore', ...extra
  };
  return { key, privateKey: pair.privateKey };
}

function provider(...pairs) {
  const byId = new Map(pairs.map(p => [p.key.keyId, p.key]));
  return {
    getKeyById: async (kid) => byId.get(kid) || null,
    getKeyByPublicKey: async (k) => pairs.map(p => p.key).find(x => x.key.export({ type: 'spki', format: 'der' }).equals(k.export({ type: 'spki', format: 'der' }))) || null
  };
}

const userSigner = (pair) => ({ key: pair.key, privateKey: pair.privateKey, url: `https://fhir.example.org/keys/key/${encodeURIComponent(pair.key.keyId)}`, identity: { name: 'Jane Doe', login: 'jane', email: 'jane@example.org' } });
const systemSigner = (pair) => ({ key: pair.key, privateKey: pair.privateKey, url: `https://fhir.example.org/keys/key/${encodeURIComponent(pair.key.keyId)}`, identity: null });

const copy = (v) => fhirJson.parse(fhirJson.stringify(v));
const provenances = (b) => b.entry.filter(e => isSigningProvenance(e.resource));
const statuses = (outcomes) => outcomes.map(o => o.status);

describe('canonical JSON (RFC 8785)', () => {
  test('members sorted, no whitespace, strings escaped only where JSON needs it, numbers as ECMAScript writes them', () => {
    expect(canonicalJson({ b: 1, a: [true, null, 'x'], A: { d: 2, c: 1 } })).toBe('{"A":{"c":1,"d":2},"a":[true,null,"x"],"b":1}');
    // non-ASCII (NBSP, é) as is; \b \f \n \r \t as short escapes; other control characters as \u00xx
    expect(canonicalJson('a\u00a0\u00e9\b\f\n\r\t\u0001"\\/')).toBe('"a\u00a0\u00e9\\b\\f\\n\\r\\t\\u0001\\"\\\\/"');
    // eslint-disable-next-line no-loss-of-precision
    expect(canonicalJson([1e21, 1e-7, -0, 0.1, 100, 4.5e-324, 123456789012345678901])).toBe('[1e+21,1e-7,0,0.1,100,5e-324,123456789012345680000]');
    // sorted by UTF-16 code units, not by locale
    expect(canonicalJson({ '\u20ac': 1, '\ud83d\ude00': 2, '\r': 3, '1': 4, '\u00e9': 5 })).toBe('{"\\r":3,"1":4,"é":5,"€":1,"😀":2}');
    expect(() => canonicalJson(Infinity)).toThrow();
  });

  test('a decimal\'s written precision is not kept: its value is', () => {
    const d = doc();
    // fhir-json keeps 70.50 for writing it out again
    expect(fhirJson.stringify(d)).toContain('70.50');
    expect(canonicalJson(d)).toContain('"value":70.5}');
  });

  test('what a signature covers: the document without its id, meta or signing Provenances\' entries (an R4 Bundle.signature is covered)', () => {
    const d = doc();
    d.signature = { type: [] };
    d.entry.push({ fullUrl: 'urn:uuid:prov-1', resource: { resourceType: 'Provenance', target: [{ reference: '#/' }] } });
    d.entry.push({ fullUrl: 'urn:uuid:prov-2', resource: { resourceType: 'Provenance', target: [{ reference: 'urn:uuid:obs-1' }] } });
    const s = documentToSign(d);
    expect(s.id).toBeUndefined();
    expect(s.meta).toBeUndefined();
    expect(s.signature).toEqual({ type: [] });
    // the signing Provenance's whole entry goes; a Provenance that doesn't sign the document stays
    expect(s.entry.map(e => e.fullUrl)).toEqual(['urn:uuid:comp-1', 'urn:uuid:pat-1', 'urn:uuid:obs-1', 'urn:uuid:prov-2']);
    // the document itself is unchanged
    expect(d.id).toBe('7');
    expect(d.entry).toHaveLength(5);
  });

  test('a Provenance with several targets signs them as an array, in target order', () => {
    const d = doc();
    const p = { resourceType: 'Provenance', target: [{ reference: '#/' }, { reference: 'urn:uuid:pat-1' }, { reference: '#' }], signature: [{ sigFormat: 'application/jose', data: 'x' }] };
    const got = JSON.parse(payloadOf(d, p).payload.toString('utf8'));
    expect(got).toHaveLength(3);
    expect(got[0].resourceType).toBe('Bundle');
    expect(got[1]).toEqual({ resourceType: 'Patient', id: 'pat-1', name: [{ text: 'Jane Smith' }] });
    // '#': the Provenance itself, without its signatures
    expect(got[2]).toEqual({ resourceType: 'Provenance', target: p.target });
    expect(payloadOf(d, { target: [{ reference: '#/' }, { reference: 'urn:uuid:nowhere' }] }).problem).toMatch(/urn:uuid:nowhere/);
  });

  test('\'#\' leaves out only the digital signatures: an image of a signature is signed', () => {
    const image = { sigFormat: 'image/png', data: 'iVBORw0KGgo=' };
    const p = { resourceType: 'Provenance', target: [{ reference: '#' }], signature: [{ sigFormat: 'application/jose', data: 'x' }, image, { sigFormat: 'application/pkcs7-signature', data: 'y' }] };
    expect(JSON.parse(payloadOf(doc(), p).payload.toString('utf8'))).toEqual({ resourceType: 'Provenance', target: p.target, signature: [image] });
  });
});

// sign the Provenance in a document's entry again, with header members changed: what another
// implementation might have made
function resign(d, fullUrl, privateKey, changes) {
  const prov = d.entry.find(e => e.fullUrl === fullUrl).resource;
  const sig = prov.signature.find(s => s.sigFormat === 'application/jose');
  const parts = Buffer.from(sig.data, 'base64').toString('ascii').split('.');
  const head = { ...JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')), ...changes };
  const h = Buffer.from(JSON.stringify(head)).toString('base64url');
  const payload = payloadOf(d, prov).payload.toString('base64url');
  const s = crypto.sign(privateKey.asymmetricKeyType === 'ed25519' ? null : 'sha256', Buffer.from(`${h}.${payload}`), privateKey.asymmetricKeyType === 'ec' ? { key: privateKey, dsaEncoding: 'ieee-p1363' } : privateKey);
  sig.data = Buffer.from(`${h}..${s.toString('base64url')}`).toString('base64');
  return prov;
}

describe('signing and checking', () => {
  test('a user signs: a Provenance targeting the document, in the form core\'s validator checks', async () => {
    const jane = keyPair('EC-P256');
    const signed = await sign(copy(doc()), { user: userSigner(jane), system: null });
    const [p] = provenances(signed);
    expect(p.fullUrl).toBe(`urn:uuid:${p.resource.id}`);
    const prov = p.resource;
    expect(prov.target).toEqual([{ reference: '#/' }]);
    expect(prov.recorded).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
    expect(prov.occurredDateTime).toBe(prov.recorded);
    const sig = prov.signature[0];
    const who = { identifier: { system: 'urn:ietf:rfc:3986', value: `https://fhir.example.org/keys/key/${encodeURIComponent(jane.key.keyId)}` }, display: 'Jane Doe <jane@example.org>' };
    expect(sig).toMatchObject({
      type: [{ system: ASTM_SYSTEM, code: '1.2.840.10065.1.12.1.13', display: 'Review Signature' }],
      when: prov.recorded, who, targetFormat: TARGET_FORMAT, sigFormat: 'application/jose'
    });
    // the canonicalization's URL has to be a quoted-string in a media type (RFC 9110)
    expect(TARGET_FORMAT).toBe('application/fhir+json; canonicalization="http://hl7.org/fhir/canonicalization/json#document"');
    expect(prov.agent).toEqual([{ type: { coding: [...sig.type, { system: 'http://terminology.hl7.org/CodeSystem/provenance-participant-type', code: 'verifier', display: 'Verifier' }] }, who }]);
    // the JWS: detached, with the JAdES header members
    const jws = Buffer.from(sig.data, 'base64').toString('ascii').split('.');
    expect(jws).toHaveLength(3);
    expect(jws[1]).toBe('');
    expect(JSON.parse(Buffer.from(jws[0], 'base64url').toString('utf8'))).toEqual({
      alg: 'ES256', typ: 'JOSE', kid: jane.key.keyId, sigT: prov.recorded, canon: CANON_DOCUMENT,
      srCms: [{ commId: { id: 'urn:oid:1.2.840.10065.1.12.1.13', desc: 'Review Signature' } }]
    });
    // the signature is over the canonical document as the spec has it
    const payload = Buffer.from(canonicalJson(documentToSign(signed)), 'utf8').toString('base64url');
    expect(crypto.verify('sha256', Buffer.from(`${jws[0]}.${payload}`), { key: jane.key.key, dsaEncoding: 'ieee-p1363' }, Buffer.from(jws[2], 'base64url'))).toBe(true);

    const outcomes = await verify(copy(signed), provider(jane), { receivedAt: '2026-12-06T00:00:00Z' });
    expect(outcomes).toEqual([{ status: 'information', keyId: jane.key.keyId, description: `The signature in ${p.fullUrl}: a valid signature (Review Signature) by Jane Doe <jane@example.org>, made ${prov.recorded}, with a key created by User: Jane` }]);
  });

  test('an Ed25519 key signs as Ed25519 (RFC 9864); EdDSA still checks, with a note that it is deprecated', async () => {
    const k = keyPair('Ed25519');
    const signed = await sign(copy(doc()), { user: userSigner(k), system: null });
    const sig = provenances(signed)[0].resource.signature[0];
    const parts = Buffer.from(sig.data, 'base64').toString('ascii').split('.');
    expect(JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')).alg).toBe('Ed25519');
    // the same signature, but the header saying EdDSA
    const head = { ...JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')), alg: 'EdDSA' };
    const h = Buffer.from(JSON.stringify(head)).toString('base64url');
    const p = provenances(signed)[0].resource;
    const payload = payloadOf(signed, p).payload.toString('base64url');
    const s = crypto.sign(null, Buffer.from(`${h}.${payload}`), k.privateKey).toString('base64url');
    sig.data = Buffer.from(`${h}..${s}`).toString('base64');
    const out = await verify(copy(signed), provider(k));
    expect(statuses(out)).toEqual(['information', 'information']);
    expect(out[0].description).toMatch(/EdDSA, which RFC 9864 deprecates/);
    expect(out[1].description).toMatch(/a valid signature/);
  });

  test('every key type signs and checks', async () => {
    for (const type of ['EC-P256', 'EC-P384', 'Ed25519', 'RSA']) {
      const k = keyPair(type);
      const signed = await sign(copy(doc()), { user: userSigner(k), system: null });
      expect(statuses(await verify(copy(signed), provider(k)))).toEqual(['information']);
    }
  });

  test('the document can be stored again elsewhere: a new id and meta don\'t matter; a change to the content does', async () => {
    const jane = keyPair('Ed25519');
    const signed = await sign(copy(doc()), { user: userSigner(jane), system: null });
    const moved = copy(signed);
    moved.id = '99';
    moved.meta = { lastUpdated: '2027-01-01T00:00:00Z', versionId: '3' };
    expect(statuses(await verify(moved, provider(jane)))).toEqual(['information']);
    // written precision doesn't matter either: the value does
    const reprecise = fhirJson.parse(fhirJson.stringify(signed).replace('70.50', '70.5000'));
    expect(statuses(await verify(reprecise, provider(jane)))).toEqual(['information']);
    const changed = copy(signed);
    changed.entry[2].resource.valueQuantity.value = 71;
    const out = await verify(changed, provider(jane));
    expect(out).toEqual([{ status: 'error', keyId: jane.key.keyId, description: expect.stringMatching(/the signature is not valid: the document has changed since it was signed/) }]);
  });

  test('an R4 Bundle.signature (an image of the author\'s signature) is signed: changing it breaks the signature', async () => {
    const jane = keyPair('EC-P256');
    const d = doc();
    d.signature = { type: [{ system: ASTM_SYSTEM, code: '1.2.840.10065.1.12.1.1' }], when: '2024-10-28T11:57:11+11:00', who: { reference: 'urn:uuid:pat-1' }, sigFormat: 'image/png', data: 'iVBORw0KGgo=' };
    const signed = await sign(d, { user: userSigner(jane), system: null });
    expect(statuses(await verify(copy(signed), provider(jane)))).toEqual(['information', 'information']);
    const changed = copy(signed);
    changed.signature.data = 'R0lGODlh';
    const out = await verify(changed, provider(jane));
    expect(out[1]).toMatchObject({ status: 'error', description: expect.stringMatching(/the signature is not valid/) });
  });

  test('both: the user signs, and the system counter-signs the document and the user\'s signature', async () => {
    const jane = keyPair('RSA');
    const sys = keyPair('EC-P256', { owner: 'created by System', ownerKind: 'system' });
    const signed = await sign(copy(doc()), { user: userSigner(jane), system: systemSigner(sys) });
    const [u, s] = provenances(signed);
    expect(u.resource.signature[0].type[0].code).toBe('1.2.840.10065.1.12.1.13');
    expect(s.resource.signature[0].type[0]).toEqual({ system: ASTM_SYSTEM, code: '1.2.840.10065.1.12.1.14', display: 'Source Signature' });
    expect(s.resource.target).toEqual([{ reference: '#/' }, { reference: u.fullUrl }]);
    expect(s.resource.agent[0].type.coding[1]).toEqual({ system: 'http://terminology.hl7.org/CodeSystem/provenance-participant-type', code: 'custodian', display: 'Custodian' });
    expect(s.resource.agent[0].who).toEqual({ identifier: { system: 'urn:ietf:rfc:3986', value: systemSigner(sys).url }, type: 'Device', display: 'FHIRsmith server fhir.example.org' });
    const out = await verify(copy(signed), provider(jane, sys));
    expect(statuses(out)).toEqual(['information', 'information']);
    expect(out[1].description).toMatch(new RegExp(`a valid signature \\(Source Signature\\) by FHIRsmith server fhir\\.example\\.org, made .*, counter-signing ${u.fullUrl}, with a key created by System$`));
    // the counter-signature covers the user's signature: change that, and both fail
    const forged = copy(signed);
    forged.entry.find(e => e.fullUrl === u.fullUrl).resource.signature[0].who.display = 'Someone Else';
    expect(statuses(await verify(forged, provider(jane, sys)))).toEqual(['information', 'error']);
  });

  test('signatures already in the document are kept, and still stand when the document is otherwise the same', async () => {
    const jane = keyPair('EC-P256');
    const sys = keyPair('Ed25519', { owner: 'created by System', ownerKind: 'system' });
    const once = await sign(copy(doc()), { user: userSigner(jane), system: null });
    const twice = await sign(copy(once), { user: null, system: systemSigner(sys) });
    expect(provenances(twice)).toHaveLength(2);
    expect(statuses(await verify(copy(twice), provider(jane, sys)))).toEqual(['information', 'information']);
  });

  test('keys: unknown, revoked, retired, the wrong algorithm', async () => {
    const jane = keyPair('EC-P256');
    const signed = await sign(copy(doc()), { user: userSigner(jane), system: null });
    expect(await verify(copy(signed), provider())).toEqual([{ status: 'warning', keyId: jane.key.keyId, description: expect.stringMatching(/which this server doesn't know .* could not be checked/) }]);
    const revoked = { ...jane, key: { ...jane.key, status: 'revoked', expires: '2026-12-01T00:00:00Z', reason: 'lost' } };
    let out = await verify(copy(signed), provider(revoked), { receivedAt: '2026-11-30T00:00:00Z' });
    expect(out[0]).toMatchObject({ status: 'warning', description: expect.stringMatching(/revoked \(from 2026-12-01T00:00:00Z: lost\), but the document was received before that/) });
    out = await verify(copy(signed), provider(revoked), { receivedAt: '2026-12-02T00:00:00Z' });
    expect(out).toEqual([{ status: 'error', keyId: jane.key.keyId, description: expect.stringMatching(/the key has been revoked \(from 2026-12-01T00:00:00Z\): lost$/) }]);
    const retired = { ...jane, key: { ...jane.key, status: 'retired' } };
    out = await verify(copy(signed), provider(retired));
    expect(out[0]).toMatchObject({ status: 'information', description: expect.stringMatching(/a retired key/) });
    // a key that claims another algorithm can't sign
    const lying = { ...jane, key: { ...jane.key, alg: 'ES384' } };
    await expect(sign(copy(doc()), { user: userSigner(lying), system: null })).rejects.toThrow(/can't sign with ES384/);
  });

  test('forms not checked here, and forms that can\'t be valid', async () => {
    const jane = keyPair('EC-P256');
    const signed = await sign(copy(doc()), { user: userSigner(jane), system: null });
    const with_ = (f) => { const d = copy(signed); f(provenances(d)[0].resource.signature[0]); return d; };
    let out = await verify(with_(s => { s.targetFormat = 'application/fhir+json; canonicalization=http://hl7.org/fhir/canonicalization/json'; }), provider(jane));
    // the header still says #document: the two disagree
    expect(out[0]).toMatchObject({ status: 'error', description: expect.stringMatching(/canonicalization .* differ/) });
    // a signature made over another JSON form (the header and targetFormat agreeing)
    const header = (h) => with_(s => {
      const parts = Buffer.from(s.data, 'base64').toString('ascii').split('.');
      const head = { ...JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')), ...h };
      s.data = Buffer.from(`${Buffer.from(JSON.stringify(head)).toString('base64url')}..${parts[2]}`).toString('base64');
      if (h.canon) {
        s.targetFormat = `application/fhir+json; canonicalization=${h.canon}`;
      }
    });
    out = await verify(header({ canon: 'http://hl7.org/fhir/canonicalization/json' }), provider(jane));
    expect(out[0]).toMatchObject({ status: 'error', description: expect.stringMatching(/a signed document must use .*json#document/) });
    out = await verify(header({ canon: 'http://hl7.org/fhir/canonicalization/xml' }), provider(jane));
    expect(out[0]).toMatchObject({ status: 'warning', description: expect.stringMatching(/only JSON .* supported here/) });
    out = await verify(header({ alg: 'none' }), provider(jane));
    expect(out[0]).toMatchObject({ status: 'error', description: expect.stringMatching(/algorithm \(none\)/) });
    out = await verify(header({ alg: 'ES384' }), provider(jane));
    expect(out[0]).toMatchObject({ status: 'error', description: expect.stringMatching(/ES384\) is not one a ec prime256v1 key signs with/) });
    out = await verify(header({ crit: ['exp'] }), provider(jane));
    expect(out[0]).toMatchObject({ status: 'error', description: expect.stringMatching(/marks exp as critical/) });
    out = await verify(with_(s => { s.sigFormat = 'application/pkcs7-signature'; }), provider(jane));
    expect(out[0]).toMatchObject({ status: 'information', description: expect.stringMatching(/only JWS .* are checked here/) });
    out = await verify(with_(s => { s.data = Buffer.from('not a jws').toString('base64'); }), provider(jane));
    expect(out[0]).toMatchObject({ status: 'error', description: expect.stringMatching(/is not a JWS/) });
    // a header and Signature.when / type that disagree
    out = await verify(with_(s => { s.when = '2020-01-01T00:00:00Z'; }), provider(jane));
    expect(statuses(out)).toContain('error');
    expect(out.find(o => o.status === 'error').description).toMatch(/Signature.when \(2020-01-01T00:00:00Z\) differ/);
    out = await verify(with_(s => { s.type[0].code = '1.2.840.10065.1.12.1.1'; }), provider(jane));
    expect(out.find(o => o.status === 'error').description).toMatch(/signed for urn:oid:1.2.840.10065.1.12.1.13 \(Review Signature\), but Signature.type says urn:oid:1.2.840.10065.1.12.1.1/);
  });

  test('a document without signatures, with an R4 Bundle.signature, or that isn\'t a document', async () => {
    expect(await verify(doc(), provider())).toEqual([{ status: 'information', keyId: null, description: 'The document has no signatures' }]);
    const r4 = doc();
    r4.signature = { type: [{ code: 'x' }], when: '2026-01-01T00:00:00Z', who: { display: 'x' } };
    expect(await verify(r4, provider())).toEqual([{ status: 'information', keyId: null, description: expect.stringMatching(/Bundle.signature .* not checked/) }]);
    await expect(sign({ resourceType: 'Bundle', type: 'collection' }, { user: null, system: systemSigner(keyPair('EC-P256')) })).rejects.toThrow(/document/);
    await expect(sign(doc(), { user: null, system: null })).rejects.toThrow(/no one/);
  });

  test('a signature that also signs itself (\'#\') covers its image signature, not its digital one', async () => {
    const jane = keyPair('EC-P256');
    const signed = await sign(copy(doc()), { user: userSigner(jane), system: null });
    const [p] = provenances(signed);
    p.resource.target.push({ reference: '#' });
    p.resource.signature.push({ sigFormat: 'image/png', data: 'iVBORw0KGgo=' });
    resign(signed, p.fullUrl, jane.privateKey, {});
    // the image is a signature too, which isn't checked
    let out = await verify(copy(signed), provider(jane));
    expect(statuses(out)).toEqual(['information', 'information']);
    expect(out[0].description).toMatch(/a valid signature/);
    expect(out[1].description).toMatch(/is a image\/png signature: only JWS/);
    // a different image: the signature no longer stands
    const forged = copy(signed);
    provenances(forged)[0].resource.signature[1].data = 'R0lGODlh';
    out = await verify(forged, provider(jane));
    expect(out[0]).toMatchObject({ status: 'error', description: expect.stringMatching(/the signature is not valid/) });
  });

  test('without Signature.type, when and who (as R6 has it), the header is checked against the Provenance', async () => {
    const jane = keyPair('EC-P256');
    const signed = await sign(copy(doc()), { user: userSigner(jane), system: null });
    const sig = provenances(signed)[0].resource.signature[0];
    delete sig.type;
    delete sig.when;
    delete sig.who;
    expect(statuses(await verify(copy(signed), provider(jane)))).toEqual(['information']);
    const with_ = (f) => { const d = copy(signed); f(provenances(d)[0].resource); return d; };
    let out = await verify(with_(p => { p.occurredDateTime = '2020-01-01T00:00:00Z'; }), provider(jane));
    expect(out.find(o => o.status === 'error').description).toMatch(/and the Provenance's occurredDateTime \(2020-01-01T00:00:00Z\) differ/);
    out = await verify(with_(p => { p.agent[0].type.coding[0].code = '1.2.840.10065.1.12.1.1'; }), provider(jane));
    expect(out.find(o => o.status === 'error').description).toMatch(/signed for urn:oid:1.2.840.10065.1.12.1.13 \(Review Signature\), but the Provenance's agent.type says urn:oid:1.2.840.10065.1.12.1.1$/);
    // the role coding beside it isn't compared; without any ASTM coding, there's nothing to compare
    out = await verify(with_(p => { p.agent[0].type.coding.shift(); }), provider(jane));
    expect(statuses(out)).toEqual(['warning', 'information']);
    expect(out[0].description).toMatch(/agent.type has no ASTM E1762-95\(2013\) purpose/);
  });

  test('every srCms is checked, not just the first', async () => {
    const jane = keyPair('EC-P256');
    const signed = await sign(copy(doc()), { user: userSigner(jane), system: null });
    const [p] = provenances(signed);
    resign(signed, p.fullUrl, jane.privateKey, {
      srCms: [{ commId: { id: 'urn:oid:1.2.840.10065.1.12.1.13', desc: 'Review Signature' } }, { commId: { id: 'urn:oid:1.2.840.10065.1.12.1.1', desc: 'Author\'s Signature' } }]
    });
    const errors = (await verify(copy(signed), provider(jane))).filter(o => o.status === 'error').map(o => o.description);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toMatch(/but the Provenance's agent.type says urn:oid:1.2.840.10065.1.12.1.13$/);
    expect(errors[1]).toMatch(/but Signature.type says urn:oid:1.2.840.10065.1.12.1.13$/);
  });

  test('a certificate (x5c): in force when the signature was made, and naming the signer', async () => {
    // a certificate, made with openssl when it is there
    const { execFileSync } = require('child_process');
    const os = require('os');
    const path = require('path');
    const fs = require('fs');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sig-'));
    let certPem;
    let keyPem;
    try {
      execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:P-256', '-nodes', '-keyout', path.join(dir, 'k.pem'),
        '-out', path.join(dir, 'c.pem'), '-days', '2', '-subj', '/C=us/O=HL7/CN=Test Signer', '-addext', 'subjectAltName=URI:urn:uuid:signer-1'], { stdio: 'ignore' });
      certPem = fs.readFileSync(path.join(dir, 'c.pem'), 'utf8');
      keyPem = fs.readFileSync(path.join(dir, 'k.pem'), 'utf8');
    } catch {
      return; // no openssl
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    const cert = new crypto.X509Certificate(certPem);
    const privateKey = crypto.createPrivateKey(keyPem);
    const pair = keyPair('EC-P256');
    const signer = { ...userSigner(pair), key: { ...pair.key, key: cert.publicKey }, privateKey };
    const x5c = [cert.raw.toString('base64')];
    const make = async (who, time) => {
      const d = await sign(copy(doc()), { user: signer, system: null });
      const [p] = provenances(d);
      const prov = p.resource;
      prov.agent[0].who = who;
      prov.signature[0].who = who;
      if (time) {
        prov.occurredDateTime = prov.recorded = prov.signature[0].when = time;
      }
      resign(d, p.fullUrl, privateKey, { x5c, kid: undefined, ...(time ? { sigT: time } : {}) });
      return verify(d, provider());
    };
    // named by its subject, the attributes in another order, or by a SAN: valid, with the note that the certificate isn't checked
    for (const who of [{ identifier: { value: 'CN=Test Signer,O=HL7,C=us' } }, { reference: 'urn:uuid:signer-1' }]) {
      const out = await make(who);
      expect(statuses(out)).toEqual(['information', 'information']);
      expect(out[0].description).toMatch(/the certificate \(.*CN=Test Signer\) is not checked against any authority/);
    }
    let out = await make({ identifier: { value: 'CN=Someone Else,O=HL7,C=us' }, display: 'Someone Else' });
    expect(out[0]).toMatchObject({ status: 'warning', description: expect.stringMatching(/the signer \(Someone Else\) is not named in its certificate \(subject C=us, O=HL7, CN=Test Signer; URI:urn:uuid:signer-1\)/) });
    out = await make({ reference: 'urn:uuid:signer-1' }, '2020-01-01T00:00:00Z');
    expect(out[0]).toMatchObject({ status: 'warning', description: expect.stringMatching(/its certificate was not in force when it says it was made \(2020-01-01T00:00:00.000Z\)/) });
  });
});
