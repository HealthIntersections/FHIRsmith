//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Checking and making an IPS document's signatures. verify() is the first step of the
 * pipeline (the signatures step in pipeline.js), shown at the top of the analysis view; sign()
 * signs a copy of a document for download or sharing (the source view's banner: ips.js
 * signedCopy).
 *
 * Signatures are as https://build.fhir.org/signatures.html has them, and as core's validator
 * (BundleValidator) and the IG publisher (PublisherSigner) make and check them: a Provenance
 * entry whose target is "#/" (the document), with a Signature whose data is the base64 of a
 * compact JWS with its payload left out (detached). The payload is the document in canonical
 * JSON (RFC 8785) as #document has it - no Bundle.id or Bundle.meta - and
 * without the entries that hold signing Provenances. Only that form is checked: other
 * canonicalizations are invalid here (the server replaces the document's id and meta when it
 * stores it), and XML signatures are not supported. A counter-signature is a signing Provenance
 * that also targets another (by its fullUrl): its payload is the canonical JSON array of its
 * targets, in order. (Core differs, to be fixed there: it leaves the signing Provenances'
 * entries in, without their resources, and doesn't do counter-signatures or Ed25519.)
 *
 * ## verify(bundle, keys, options)
 *
 * - `bundle`: the document, as parsed JSON. It is a copy: change it as you like. NB: it is the
 *   document as the server stored it, which has its own `id` (the server's serial) and
 *   `meta.lastUpdated` (when it was received), and no `meta.versionId`, in place of whatever
 *   the submitter sent
 * - `keys`: where public keys come from - a KeyProvider (below). Don't go to the key store
 *   (library/security/keystore) directly: other key stores may be added
 * - `options.receivedAt`: when the server received the document (ISO 8601). A time the server
 *   trusts, unlike the time a signature says it was made: use it for a revoked key's expiry
 * - `options.log`: the module's log (info, warn, error)
 *
 * Returns (a promise of) a list of outcomes, each
 *
 *   { status: 'error' | 'warning' | 'information', keyId: string | null, description: string }
 *
 * for example
 *
 *   { status: 'information', keyId: null, description: 'The document has no signatures' }
 *   { status: 'error', keyId: 'SHA256:hwBa...', description: 'The signature is not valid' }
 *   { status: 'warning', keyId: 'SHA256:hwBa...', description: 'The key has been revoked (from 2026-11-01), but the signature was made before that' }
 *
 * Something that goes wrong in verify() (it throws) is shown as an error outcome, and the
 * document's processing goes on: a signature that can't be checked doesn't stop the analysis.
 * Outcomes that aren't of this form are shown as errors too.
 *
 * verify() is given at most VERIFY_TIMEOUT_MS (pipeline.js); one that takes longer is an error
 * outcome, and the processing goes on.
 *
 * **No network.** verify() must not fetch anything a document names - a key or certificate URL
 * in a signature (x5u, jku), a key's permalink, anything else: the document is whatever someone
 * submitted, and a fetch would let them have the server request any address (SSRF), or hold
 * the processing up. Keys come only from the KeyProvider, and from the signature itself (x5c).
 *
 * Notes:
 *   - verify should attempt to describe what is wrong with a signature if it can, but it is not actually a validator
 *   - even if the certificate is self-contained, the verification should still consult the Key provider
 *     for the key to cross-check details and check for revocation
 *   - the UI presenting results will match key ids to known keys in the web interface when presenting the outcomes
 *
 *
 * ## KeyProvider
 *
 * Both methods are async, and return null when the key isn't known:
 *
 * - `getKeyById(kid)`: the key a signature names (the JWS header's kid)
 * - `getKeyByPublicKey(key)`: the provider's entry for a public key that came some other way -
 *   in the signature's own certificate (x5c). The key in a signature is used to check it, but
 *   look it up too: the key may be known here, and revoked
 *
 * A key is
 *
 *   {
 *     keyId:   string,                  the key's id
 *     key:     crypto.KeyObject,        the public key, for crypto.verify (key.asymmetricKeyType: 'ec', 'rsa', 'ed25519')
 *     jwk:     object,                  the same key as a JWK (kty, crv, x, y, n, e; kid, alg)
 *     alg:     string,                  the JOSE algorithm it signs with (ES256, ES384, RS256, PS256, EdDSA, ...)
 *     status:  'active' | 'retired' | 'revoked',   retired: replaced by a newer key, but its signatures stand
 *     expires: string | null,           for a revoked key, from when it is not to be trusted (ISO 8601)
 *     reason:  string | null,           why it was revoked, if anyone said
 *     owner:   string,                  who it belongs to, as the provider shows it, with its kind: "created by System", "uploaded by User: {name}" - the provider's say-so, not an identity check
 *     ownerKind: 'system' | 'user',     whose key it is: the server's own, or a user's (a user can't be called System)
 *     origin:  'uploaded' | 'created',  created: the provider made the key pair, and holds the private key
 *     source:  string                   which provider ('keystore')
 *   }
 *
 * ## sign(bundle, signers, options)
 *
 * - `bundle`: the document to sign, as parsed JSON: a copy of the original, or of the modified
 *   copy (whichever the user is looking at). Change it as you like
 * - `signers`: `{ user, system }`, each null or a signer; at least one is not null. user: the
 *   logged in user's own key pair; system: the server's
 * - `options.log`: the module's log
 *
 * Returns (a promise of) the signed document, as parsed JSON. Throw to refuse: the message is
 * shown to the user. The signed document is not kept: it is downloaded, or shared, as it is.
 *
 * Patient comments (ips/patient-comments.js): when the user asks for them to be included, any
 * patient notes section (LOINC 51855-5) is removed from `bundle` before sign() sees it, and the
 * patient's comments are added afterwards, as the Composition's first section (LOINC 51855-5):
 * they are not signed, so the signed document a recipient gets has a section the signature did
 * not cover. So verify() is given the document with any patient notes section removed (the
 * signatures step does it): the signature covers the document without that section.
 *
 * A signer is
 *
 *   {
 *     key:        Object,              the public key, as a KeyProvider gives it (above)
 *     privateKey: crypto.KeyObject,    the private key: crypto.sign, or a JOSE library
 *     url:        string,              the key's permalink: its page on this server, for anyone checking
 *     identity:   Object | null        user only: who is signing - { name, login, email (or null) }. A user
 *                                      who signs is identified in the signature (Signature.who): that is
 *                                      what signing as yourself means. null for the system
 *   }
 *
 * What the signatures mean: the system's signature says only that the document has not been
 * changed since it left this server - nothing about where it came from or whether it is right
 * (anyone can submit a document to an open project, and have the server sign it). A user's says
 * that this user, logged in here, asked for it to be signed. Put nothing more into either.
 *
 * Never log or return the private keys, nor put them in an error message.
 *
 * sign() is given at most SIGN_TIMEOUT_MS (ips.js); one that takes longer is refused.
 *
 * The server chooses the key pair: the first type in `signingKeyTypes` (below) the user (or
 * the system) has. Its names are the key store's: 'EC-P256', 'EC-P384', 'Ed25519', 'RSA'.
 *
 * Notes:
 *   - if both keys are provided, one party is signing, the other is counter-signing. I think the right
 *     convention is that the server counter-signs
 *   - the url is provided for the case that there's a place to put the reference in the signature;
 *     then parties can choose to consult the server or not when verifying
 *   - the user, if a key is provided, is quite well attested by their email: it is in signers.user.identity
 *
 * @module ips/signatures
 */

/**
 * The key types sign() can sign with, best first. A user (or the system) with none of them
 * can't sign.
 */
const crypto = require('crypto');
const fhirJson = require('../library/fhir/fhir-json');

const signingKeyTypes = ['EC-P256', 'EC-P384', 'Ed25519', 'RSA'];

// ---- the form of a signature (https://build.fhir.org/signatures.html, as core's validator and
// the IG publisher do it) ----

const CANON_DOCUMENT = 'http://hl7.org/fhir/canonicalization/json#document';
// the canonicalization is a quoted-string: a media type parameter value with ':' or '/' in it has to be (RFC 9110)
const TARGET_FORMAT = `application/fhir+json; canonicalization="${CANON_DOCUMENT}"`;
const SIG_FORMAT = 'application/jose';
// Josh Mandel's JAdES proposal (for discussion, not yet in the specification): a JWS in JSON
// serialization (application/jose+json), detached; iat for the time; canon required; the
// lexical-preserving canonicalization (numbers as they were written); only Provenances with a
// digital signature left out of what is signed; a counter-signature as a cSig in the signature's etsiU
const SIG_FORMAT_JSON = 'application/jose+json';
const CANON_LEXICAL_DOCUMENT = 'http://hl7.org/fhir/canonicalization/json-lexical#document';
const TARGET_FORMAT_LEXICAL = `application/fhir+json; canonicalization="${CANON_LEXICAL_DOCUMENT}"`;
const CANONS = [CANON_DOCUMENT, CANON_LEXICAL_DOCUMENT];
const ASTM_SYSTEM = 'urn:iso-astm:E1762-95:2013';
// the purposes (ASTM E1762-95(2013)) each signer signs for, and the role (provenance-participant-type)
// each has as the Provenance's agent
const PURPOSES = {
  user: { code: '1.2.840.10065.1.12.1.13', display: 'Review Signature', role: { code: 'verifier', display: 'Verifier' } },
  system: { code: '1.2.840.10065.1.12.1.14', display: 'Source Signature', role: { code: 'custodian', display: 'Custodian' } }
};
const PARTICIPANT_TYPE_SYSTEM = 'http://terminology.hl7.org/CodeSystem/provenance-participant-type';
// how far the time in the header (sigT) and Signature.when may differ (as core's validator)
const TIME_TOLERANCE_MS = 2000;
// the header parameters a crit list may name that this code understands (JAdES's)
const UNDERSTOOD_CRIT = ['sigT', 'srCms', 'canon'];

/**
 * JSON canonicalization (RFC 8785, JCS): no whitespace, object members sorted by their names'
 * UTF-16 code units, strings escaped as JSON.stringify does (only ", \ and control characters),
 * numbers as ECMAScript writes them. A decimal's written precision (fhir-json's notes: 70.50)
 * is not kept: its value is - 70.50 is 70.5, as RFC 8785 (and core's JsonCreatorCanonical) has it.
 * With options.lexical (the JAdES proposal's json-lexical), the same, except that each number is
 * written as it was written in the document (fhir-json's notes: 70.50 stays 70.50)
 * @param {*} value
 * @param {{lexical?: boolean}} [options]
 * @returns {string}
 */
function canonicalJson(value, options = {}) {
  return canonical(value, !!options.lexical, null, null);
}

function canonical(value, lexical, holder, key) {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`${value} can't be in canonical JSON`);
    }
    const written = lexical && holder ? fhirJson.writtenAs(holder, key) : undefined;
    return written !== undefined ? written : JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((v, i) => (v === undefined ? 'null' : canonical(v, lexical, value, i))).join(',') + ']';
  }
  if (typeof value === 'object') {
    const names = Object.keys(value).filter(k => value[k] !== undefined).sort();
    return '{' + names.map(k => JSON.stringify(k) + ':' + canonical(value[k], lexical, value, k)).join(',') + '}';
  }
  throw new Error(`A ${typeof value} can't be in JSON`);
}

// the sigFormats of digital signatures (what a '#' target leaves out); any other Signature - an
// image, text - is a representation of the signature, and is signed
const DIGITAL_SIG_FORMATS = ['application/jose', 'application/jose+json', 'application/pkcs7-signature', 'application/xmldsig+xml'];

function isDigitalSignature(sig) {
  return !!sig && typeof sig.sigFormat === 'string' && DIGITAL_SIG_FORMATS.includes(sig.sigFormat.split(';')[0].trim().toLowerCase());
}

/**
 * Is this a Provenance that signs the document (a target of "#/")? With digitalOnly (the JAdES
 * proposal), only one that also has a digital signature: one without is part of the document
 */
function isSigningProvenance(resource, digitalOnly = false) {
  return !!resource && resource.resourceType === 'Provenance' && Array.isArray(resource.target) &&
    resource.target.some(t => t && t.reference === '#/') &&
    (!digitalOnly || (Array.isArray(resource.signature) && resource.signature.some(isDigitalSignature)));
}

/**
 * The document as it is signed (#document): without Bundle.id and Bundle.meta, and without the
 * entries that hold signing Provenances - the whole entry, so that adding a signature doesn't
 * change what the others signed. (Core's validator and the publisher leave the entry, without its
 * resource: that's to be fixed there.) An R4 Bundle.signature (an image of the author's signature,
 * say) is part of the document, and is signed. (Core leaves it out, as it does when it checks
 * Bundle.signature itself, which can't sign itself.)
 */
function documentToSign(bundle, digitalOnly = false) {
  const doc = { ...bundle };
  fhirJson.copyNotes(bundle, doc);
  delete doc.id;
  delete doc.meta;
  if (Array.isArray(bundle.entry)) {
    doc.entry = bundle.entry.filter(e => !isSigningProvenance(e && e.resource, digitalOnly));
    if (doc.entry.length === 0) {
      delete doc.entry;
    }
  }
  return doc;
}

/**
 * What a signing Provenance's signatures cover: each of its targets - "#/" the document as
 * signed, "#" the Provenance itself without its signatures, anything else the resource of the
 * entry with that fullUrl (a counter-signature: another signing Provenance, signatures and all) -
 * canonical, and in an array in target order when there is more than one.
 * options.lexical: json-lexical (numbers as written); options.digitalOnly: only Provenances with
 * a digital signature are left out of the document (both the JAdES proposal's)
 * @returns {{payload: Buffer}|{problem: string}}
 */
function payloadOf(bundle, provenance, options = {}) {
  const items = [];
  for (const t of provenance.target || []) {
    const ref = t && t.reference;
    if (ref === '#/') {
      items.push(documentToSign(bundle, !!options.digitalOnly));
    } else if (ref === '#') {
      // the Provenance without its digital signatures: any others (an image of a handwritten
      // signature, say) are signed
      const p = { ...provenance };
      fhirJson.copyNotes(provenance, p);
      const kept = (Array.isArray(provenance.signature) ? provenance.signature : []).filter(s => !isDigitalSignature(s));
      if (kept.length > 0) {
        p.signature = kept;
      } else {
        delete p.signature;
      }
      items.push(p);
    } else {
      const entry = typeof ref === 'string' ? (bundle.entry || []).find(e => e && e.fullUrl === ref && e.resource) : null;
      if (!entry) {
        return { problem: `it signs '${ref || t?.identifier?.value || '?'}', which is not in the document` };
      }
      items.push(entry.resource);
    }
  }
  return { payload: Buffer.from(canonicalJson(items.length === 1 ? items[0] : items, { lexical: !!options.lexical }), 'utf8') };
}

/** The JOSE algorithm a key signs with, from the key itself; null if it can't sign with JOSE */
function algsForKey(key) {
  switch (key.asymmetricKeyType) {
    case 'ec': {
      const curve = key.asymmetricKeyDetails?.namedCurve;
      return curve === 'prime256v1' ? ['ES256'] : curve === 'secp384r1' ? ['ES384'] : curve === 'secp521r1' ? ['ES512'] : [];
    }
    case 'rsa':
      return ['RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512'];
    case 'rsa-pss':
      return ['PS256', 'PS384', 'PS512'];
    case 'ed25519':
      // RFC 9864's fully-specified Ed25519, and the polymorphic EdDSA it deprecates
      return ['Ed25519', 'EdDSA'];
    default:
      return [];
  }
}

/** crypto.sign / crypto.verify's arguments for a JOSE algorithm (ECDSA signatures as r||s) */
function joseArgs(alg, data, key) {
  if (alg === 'Ed25519' || alg === 'EdDSA') {
    return [null, data, key];
  }
  const m = /^(ES|RS|PS)(256|384|512)$/.exec(alg);
  if (!m) {
    throw new Error(`the algorithm '${alg}' is not supported`);
  }
  const hash = `sha${m[2]}`;
  if (m[1] === 'ES') {
    return [hash, data, { key, dsaEncoding: 'ieee-p1363' }];
  }
  if (m[1] === 'PS') {
    return [hash, data, { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: Number(m[2]) / 8 }];
  }
  return [hash, data, key];
}

/** A time to the second, as an instant (2026-12-06T04:46:00Z) */
function instant(date) {
  return new Date(Math.round(date.getTime() / 1000) * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function parseTime(s) {
  if (typeof s !== 'string') {
    return null;
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : t;
}

/** The canonicalization a targetFormat names (application/fhir+json; canonicalization=...) */
function canonOfTargetFormat(tf) {
  if (typeof tf !== 'string') {
    return { base: null, canon: null };
  }
  const parts = tf.split(';').map(s => s.trim());
  let canon = null;
  for (const p of parts.slice(1)) {
    const eq = p.indexOf('=');
    if (eq > 0 && p.substring(0, eq).trim() === 'canonicalization') {
      canon = p.substring(eq + 1).trim().replace(/^"(.*)"$/, '$1');
    }
  }
  return { base: parts[0], canon };
}

function sameKey(a, b) {
  return a.export({ type: 'spki', format: 'der' }).equals(b.export({ type: 'spki', format: 'der' }));
}

/** Who a Reference says: its display, else its identifier, else its reference */
function whoText(ref) {
  if (!ref || typeof ref !== 'object') {
    return null;
  }
  return ref.display || ref.identifier?.value || ref.reference || null;
}

function sameWho(a, b) {
  if (!a || !b) {
    return false;
  }
  if (a.reference || b.reference) {
    return a.reference === b.reference;
  }
  if (a.identifier || b.identifier) {
    return !!a.identifier && !!b.identifier && a.identifier.system === b.identifier.system && a.identifier.value === b.identifier.value;
  }
  return a.display === b.display;
}

/** A purpose (an ASTM coding) as srCms has it: urn:oid:{code}; anything else as system#code */
function purposeOf(coding) {
  const code = coding?.code || '';
  return /^[0-2](\.\d+)+$/.test(code) ? `urn:oid:${code}` : `${coding?.system}#${code}`;
}

function sameSet(a, b) {
  const sa = new Set(a);
  const sb = new Set(b);
  return sa.size === sb.size && [...sa].every(x => sb.has(x));
}

/** A distinguished name's attributes (CN=x, O=y...) as a set of TYPE=value, in no order */
function dnAttributes(parts) {
  const set = new Set();
  for (const p of parts) {
    const eq = p.indexOf('=');
    if (eq <= 0) {
      return null;
    }
    set.add(`${p.substring(0, eq).trim().toUpperCase()}=${p.substring(eq + 1).trim()}`);
  }
  return set.size > 0 ? set : null;
}

/**
 * Does a Reference name the subject of a certificate: its reference or identifier is one of the
 * certificate's subject alternative names, or its subject (as a DN, the attributes in any order)
 */
function whoInCertificate(who, cert) {
  const values = [who.reference, who.identifier?.value].filter(v => typeof v === 'string' && v);
  if (values.length === 0) {
    return false;
  }
  const alt = (cert.subjectAltName || '').split(', ').map(s => s.substring(s.indexOf(':') + 1)).filter(Boolean);
  const subject = dnAttributes(cert.subject.split('\n'));
  return values.some(v => {
    if (alt.includes(v)) {
      return true;
    }
    const dn = subject !== null ? dnAttributes(v.split(',')) : null;
    return dn !== null && sameSet(dn, subject);
  });
}

// ---- verify ----

/**
 * Check a document's signatures. See the contract at the top of this file.
 *
 * @param {Object} bundle - the document (a copy)
 * @param {{getKeyById: function(string): Promise<Object|null>, getKeyByPublicKey: function(import('crypto').KeyObject): Promise<Object|null>}} keys
 * @param {{receivedAt?: string, log?: Object}} [options]
 * @returns {Promise<Array<{status: 'error'|'warning'|'information', keyId: string|null, description: string}>>}
 */
async function verify(bundle, keys, options = {}) {
  const outcomes = [];
  if (!bundle || bundle.resourceType !== 'Bundle') {
    return [{ status: 'error', keyId: null, description: 'This is not a Bundle' }];
  }
  if (bundle.signature) {
    outcomes.push({ status: 'information', keyId: null, description: 'The document has a Bundle.signature (the R4 form of a signature): it is not checked, but it is part of what any signatures in Provenances sign' });
  }
  const signing = (bundle.entry || []).filter(e => e && isSigningProvenance(e.resource));
  if (signing.length === 0) {
    if (outcomes.length === 0) {
      outcomes.push({ status: 'information', keyId: null, description: 'The document has no signatures' });
    }
    return outcomes;
  }
  for (const entry of signing) {
    const provenance = entry.resource;
    const sigs = Array.isArray(provenance.signature) ? provenance.signature : [];
    const where = entry.fullUrl ? `The signature in ${entry.fullUrl}` : 'A signature';
    if (sigs.length === 0) {
      outcomes.push({ status: 'warning', keyId: null, description: `${where} - a Provenance that signs the document - has no signature in it` });
    }
    for (const sig of sigs) {
      outcomes.push(...await verifySignature(bundle, entry, provenance, sig || {}, keys, options, where));
    }
  }
  return outcomes;
}

/**
 * A JWS, from Signature.data: the compact serialization (application/jose: header..signature), or
 * the JSON serialization (application/jose+json, flattened: { protected, header?, signature }) of
 * the JAdES proposal. Either way, its payload left out (detached).
 * @returns {{jws: Object}|{problem: string}} jws: { jades, protectedB64, payloadB64, signatureB64, unprotected }
 */
function readJws(sig) {
  const text = Buffer.from(sig.data, 'base64').toString('latin1');
  if (sig.sigFormat === SIG_FORMAT) {
    const parts = text.split('.');
    if (parts.length !== 3 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]*$/.test(parts[1]) || !/^[A-Za-z0-9_-]+$/.test(parts[2])) {
      return { problem: 'is not a JWS (Signature.data should be the base64 of a compact JWS: header..signature)' };
    }
    return { jws: { jades: false, protectedB64: parts[0], payloadB64: parts[1], signatureB64: parts[2], unprotected: null } };
  }
  let obj;
  try {
    obj = JSON.parse(Buffer.from(sig.data, 'base64').toString('utf8'));
  } catch {
    obj = null;
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { problem: 'is not a JWS (Signature.data should be the base64 of a JWS in JSON serialization: { protected, signature })' };
  }
  if (Array.isArray(obj.signatures)) {
    return { problem: 'is a JWS in the general JSON serialization, which is not supported here: only the flattened serialization ({ protected, header, signature }) is' };
  }
  if (typeof obj.protected !== 'string' || !/^[A-Za-z0-9_-]+$/.test(obj.protected) || typeof obj.signature !== 'string' || !/^[A-Za-z0-9_-]+$/.test(obj.signature)) {
    return { problem: 'is not a JWS: its JSON serialization needs a protected header and a signature (base64url)' };
  }
  const unprotected = obj.header && typeof obj.header === 'object' && !Array.isArray(obj.header) ? obj.header : null;
  return { jws: { jades: true, protectedB64: obj.protected, payloadB64: typeof obj.payload === 'string' ? obj.payload : '', signatureB64: obj.signature, unprotected } };
}

/** A JWS's protected header, decoded: {header} or {problem} */
function readHeader(b64) {
  let header;
  try {
    header = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
  } catch (e) {
    return { problem: `the JWS header is not JSON (${e.message})` };
  }
  if (!header || typeof header !== 'object' || Array.isArray(header)) {
    return { problem: 'the JWS header is not a JSON object' };
  }
  return { header };
}

/**
 * The key a JWS was made with: from its certificate (x5c), else the key provider by kid; either
 * way, the provider's word on it.
 * @returns {Promise<{publicKey, known, cert}|{status: string, problem: string}>}
 */
async function keyOf(header, kid, keys) {
  if (!kid && !Array.isArray(header.x5c)) {
    return { status: 'error', problem: 'its header has neither a kid nor a certificate (x5c), so there is no way to know which key made it' };
  }
  let publicKey = null;
  let known = null;
  let cert = null;
  if (Array.isArray(header.x5c) && header.x5c.length > 0) {
    try {
      cert = new crypto.X509Certificate(Buffer.from(String(header.x5c[0]), 'base64'));
      publicKey = cert.publicKey;
    } catch (e) {
      return { status: 'error', problem: `its certificate (x5c) can't be read: ${e.message}` };
    }
    known = await keys.getKeyByPublicKey(publicKey);
    if (kid) {
      const named = await keys.getKeyById(kid);
      if (named && !sameKey(named.key, publicKey)) {
        return { status: 'error', problem: `its kid (${kid}) names a different key from the one in its certificate` };
      }
      known = known || named;
    }
  } else {
    known = await keys.getKeyById(kid);
    if (!known) {
      return { status: 'warning', problem: `it was made with the key ${kid}, which this server doesn't know (and the signature has no certificate), so it could not be checked` };
    }
    publicKey = known.key;
  }
  return { publicKey, known, cert };
}

/** Check a JWS signature value: true, false, or a string saying why it couldn't be */
function checkJws(alg, protectedB64, payloadB64, signatureB64, publicKey) {
  try {
    return crypto.verify(...joseArgs(alg, Buffer.from(`${protectedB64}.${payloadB64}`, 'ascii'), publicKey), Buffer.from(signatureB64, 'base64url'));
  } catch (e) {
    return e.message;
  }
}

/** The time a JWS header says it was made: iat (JAdES V1.2.1, seconds), else sigT. {text, ms} */
function headerTime(header) {
  if (typeof header.iat === 'number' && Number.isFinite(header.iat)) {
    return { text: new Date(header.iat * 1000).toISOString().replace(/\.000Z$/, 'Z'), ms: header.iat * 1000, param: 'iat' };
  }
  if (typeof header.sigT === 'string') {
    return { text: header.sigT, ms: parseTime(header.sigT), param: 'sigT' };
  }
  return { text: null, ms: null, param: null };
}

/** The outcomes for one Signature */
async function verifySignature(bundle, entry, provenance, sig, keys, options, where) {
  const out = [];
  if (sig.sigFormat !== SIG_FORMAT && sig.sigFormat !== SIG_FORMAT_JSON) {
    out.push({
      status: 'information', keyId: null,
      description: sig.sigFormat ? `${where} is a ${sig.sigFormat} signature: only JWS (application/jose, application/jose+json) signatures are checked here` :
        `${where} has no sigFormat: it is not a digital signature this server can check`
    });
    return out;
  }
  if (typeof sig.data !== 'string' || !sig.data) {
    out.push({ status: 'error', keyId: null, description: `${where} has no data: there is no signature to check` });
    return out;
  }
  const read = readJws(sig);
  if (read.problem) {
    out.push({ status: 'error', keyId: null, description: `${where} ${read.problem}` });
    return out;
  }
  const jws = read.jws;
  const h = readHeader(jws.protectedB64);
  if (h.problem) {
    out.push({ status: 'error', keyId: null, description: `${where}: ${h.problem}` });
    return out;
  }
  const header = h.header;
  const kid = typeof header.kid === 'string' && header.kid ? header.kid : (typeof jws.unprotected?.kid === 'string' && jws.unprotected.kid ? jws.unprotected.kid : null);
  const problem = (status, description) => out.push({ status, keyId: kid, description: `${where}: ${description}` });

  // the canonicalization: #document (RFC 8785, or the JAdES proposal's json-lexical), and JSON only
  const tf = canonOfTargetFormat(sig.targetFormat);
  const canon = typeof header.canon === 'string' ? header.canon : null;
  if (canon && tf.canon && canon !== tf.canon) {
    problem('error', `the header's canonicalization (${canon}) and Signature.targetFormat's (${tf.canon}) differ`);
    return out;
  }
  if (jws.jades && !canon) {
    problem('error', 'its header has no canonicalization (canon): a JWS in JSON serialization (the JAdES proposal) needs one');
    return out;
  }
  const used = canon || tf.canon || CANON_DOCUMENT;
  if ((tf.base && !/json/.test(tf.base)) || !used.startsWith('http://hl7.org/fhir/canonicalization/json')) {
    problem('warning', `it was made over ${used}${tf.base ? ` (${tf.base})` : ''}: only JSON (${CANONS.join(', ')}) signatures are supported here, so it was not checked`);
    return out;
  }
  if (!CANONS.includes(used)) {
    problem('error', `it was made over ${used}: a signed document must use ${CANONS.join(' or ')} (the document's id and meta are not signed, so that it can be stored elsewhere) - it can't be valid here`);
    return out;
  }
  if (header.b64 === false) {
    problem('error', 'it uses an unencoded payload (b64: false), which is not supported');
    return out;
  }
  if (Array.isArray(header.crit)) {
    const unknown = header.crit.filter(c => !UNDERSTOOD_CRIT.includes(c));
    if (unknown.length > 0) {
      problem('error', `its header marks ${unknown.join(', ')} as critical, which this server doesn't understand`);
      return out;
    }
  }
  const alg = header.alg;
  if (typeof alg !== 'string' || alg === 'none' || /^HS/.test(alg)) {
    problem('error', `its algorithm (${alg === undefined ? 'none given' : alg}) is not one a signature can use`);
    return out;
  }
  const k = await keyOf(header, kid, keys);
  if (k.problem) {
    problem(k.status, k.problem);
    return out;
  }
  const { publicKey, known, cert } = k;
  const keyId = known ? known.keyId : kid;
  const say = (status, description) => out.push({ status, keyId, description: `${where}: ${description}` });
  if (alg === 'EdDSA') {
    say('information', 'its algorithm is EdDSA, which RFC 9864 deprecates: Ed25519 (or Ed448) says which curve the key is on');
  }
  if (!algsForKey(publicKey).includes(alg)) {
    say('error', `its algorithm (${alg}) is not one a ${publicKey.asymmetricKeyType}${publicKey.asymmetricKeyDetails?.namedCurve ? ` ${publicKey.asymmetricKeyDetails.namedCurve}` : ''} key signs with`);
    return out;
  }

  // what was signed, and the check itself. A JAdES-proposal signature (JSON serialization) is
  // made as the proposal has it: only Provenances with a digital signature left out
  const built = payloadOf(bundle, provenance, { lexical: used === CANON_LEXICAL_DOCUMENT, digitalOnly: jws.jades });
  if (built.problem) {
    say('error', `it could not be checked: ${built.problem}`);
    return out;
  }
  if (jws.payloadB64) {
    say('warning', 'its payload is in the JWS: a signature in a document should leave it out (detached)');
  }
  const valid = checkJws(alg, jws.protectedB64, built.payload.toString('base64url'), jws.signatureB64, publicKey);
  if (typeof valid === 'string') {
    say('error', `the signature could not be checked: ${valid}`);
    return out;
  }
  if (!valid) {
    say('error', 'the signature is not valid: the document has changed since it was signed, or it was not signed with this key');
    return out;
  }

  // it checks: then what else it says, and whether it agrees with itself
  const t = headerTime(header);
  const sigT = t.text;
  const sigTime = t.ms;
  const when = parseTime(sig.when);
  if (sigT && sigTime === null) {
    say('warning', `the time in its header (${t.param}: ${sigT}) is not a time`);
  }
  // the header's time agrees with the Provenance's (what the signature's properties are checked
  // against), and with Signature.when if there is one (R6 says not to repeat it there; R4 needs it)
  const occurred = parseTime(provenance.occurredDateTime);
  if (sigTime !== null && occurred !== null && Math.abs(sigTime - occurred) > TIME_TOLERANCE_MS) {
    say('error', `the time in its header (${sigT}) and the Provenance's occurredDateTime (${provenance.occurredDateTime}) differ`);
  }
  if (sigTime !== null && when !== null && Math.abs(sigTime - when) > TIME_TOLERANCE_MS) {
    say('error', `the time in its header (${sigT}) and Signature.when (${sig.when}) differ`);
  }
  if (!sigT) {
    say('warning', jws.jades ? 'its header has no signing time (iat)' : 'its header has no signing time (sigT)');
  } else if (jws.jades && t.param === 'sigT') {
    say('information', 'its header gives the signing time as sigT: JAdES V1.2.1 (and the JAdES proposal) use iat');
  }
  if (when !== null && occurred !== null && Math.abs(occurred - when) > TIME_TOLERANCE_MS) {
    say('warning', `Signature.when (${sig.when}) and the Provenance's occurredDateTime (${provenance.occurredDateTime}) differ`);
  }
  // what it was signed for: every srCms, against the ASTM codings of the Provenance's agent.type
  // (which may have other codings too: R4's binding wants a role there), and Signature.type if present
  const commIds = (Array.isArray(header.srCms) ? header.srCms : []).map(s => s && s.commId).filter(c => c && typeof c.id === 'string');
  const purposes = commIds.map(c => c.id);
  const commId = commIds[0];
  const agentTypes = (Array.isArray(provenance.agent) ? provenance.agent : [])
    .flatMap(a => (Array.isArray(a?.type?.coding) ? a.type.coding : []))
    .filter(c => c && c.system === ASTM_SYSTEM && typeof c.code === 'string')
    .map(c => purposeOf(c));
  const types = (Array.isArray(sig.type) ? sig.type : []).map(purposeOf);
  if (purposes.length === 0) {
    say('warning', 'its header does not say what it was signed for (srCms)');
  } else {
    const said = `its header says it was signed for ${commIds.map(c => c.id + (c.desc ? ` (${c.desc})` : '')).join(', ')}`;
    if (agentTypes.length === 0) {
      say('warning', `${said}, but the Provenance's agent.type has no ASTM E1762-95(2013) purpose`);
    } else if (!sameSet(purposes, agentTypes)) {
      say('error', `${said}, but the Provenance's agent.type says ${[...new Set(agentTypes)].join(', ')}`);
    }
    if (types.length > 0 && !sameSet(purposes, types)) {
      say('error', `${said}, but Signature.type says ${types.join(', ')}`);
    }
  }
  const agents = (Array.isArray(provenance.agent) ? provenance.agent : []).map(a => a && a.who).filter(Boolean);
  if (sig.who && agents.length > 0 && !agents.some(a => sameWho(a, sig.who))) {
    say('warning', `Signature.who (${whoText(sig.who)}) is not one of the Provenance's agents`);
  }
  // a certificate: was it in force when the signature says it was made, and is the signer one it names?
  if (cert) {
    const at = sigTime !== null ? sigTime : occurred;
    if (at !== null && (at < cert.validFromDate.getTime() || at > cert.validToDate.getTime())) {
      say('warning', `its certificate was not in force when it says it was made (${new Date(at).toISOString()}): it is valid from ${cert.validFromDate.toISOString()} to ${cert.validToDate.toISOString()}`);
    }
    const whos = [sig.who, ...agents].filter(Boolean);
    if (whos.length > 0 && !whos.some(w => whoInCertificate(w, cert))) {
      say('warning', `the signer (${[...new Set(whos.map(whoText).filter(Boolean))].join(', ')}) is not named in its certificate (subject ${cert.subject.replace(/\n/g, ', ')}${cert.subjectAltName ? `; ${cert.subjectAltName}` : ''})`);
    }
  }

  // the key's standing, from the provider
  let standing = '';
  if (known) {
    if (known.status === 'revoked') {
      const expires = parseTime(known.expires);
      const received = parseTime(options.receivedAt);
      if (expires !== null && received !== null && received < expires) {
        say('warning', `the key has been revoked (from ${known.expires}${known.reason ? `: ${known.reason}` : ''}), but the document was received before that`);
      } else {
        say('error', `the key has been revoked${known.expires ? ` (from ${known.expires})` : ''}${known.reason ? `: ${known.reason}` : ''}`);
        return out;
      }
    } else if (known.status === 'retired') {
      standing = ' (a retired key: replaced by a newer one, but its signatures stand)';
    }
  } else {
    standing = ' (a key this server doesn\'t know, from the signature\'s own certificate)';
  }
  if (cert) {
    say('information', `the certificate (${cert.subject.replace(/\n/g, ', ')}) is not checked against any authority: who it says it is has not been verified`);
  }
  // the JAdES proposal: what the signature's unsigned properties (etsiU) carry - counter-signatures (cSig) are checked
  if (jws.jades && jws.unprotected && jws.unprotected.etsiU !== undefined) {
    await unsignedProperties(jws, keys, say, where, out);
  }
  const counters = (provenance.target || []).filter(t => t && t.reference && t.reference !== '#/' && t.reference !== '#').map(t => t.reference);
  const by = whoText(sig.who) || whoText(agents[0]) || (known ? known.owner : null);
  say('information', `a valid signature` + (commId?.desc ? ` (${commId.desc})` : '') + (by ? ` by ${by}` : '') +
    (sigT ? `, made ${sigT}` : '') + (counters.length ? `, counter-signing ${counters.join(', ')}` : '') +
    (known ? `, with a key ${known.owner}` : '') + standing);
  return out;
}

/**
 * The outcomes for a JAdES signature's unsigned properties (etsiU): each a base64url JSON object
 * (or the object itself) with one property. A cSig is a counter-signature: a JWS (flattened,
 * detached) whose payload is the signature value it is in, made by its own signer. Others (time-
 * stamps, validation data) are noted, not checked.
 */
async function unsignedProperties(jws, keys, say, where, out) {
  if (!Array.isArray(jws.unprotected.etsiU)) {
    say('error', 'its unsigned properties (etsiU) are not a list');
    return;
  }
  for (const item of jws.unprotected.etsiU) {
    let el = item;
    if (typeof item === 'string') {
      try {
        el = JSON.parse(Buffer.from(item, 'base64url').toString('utf8'));
      } catch {
        el = null;
      }
    }
    if (!el || typeof el !== 'object' || Array.isArray(el)) {
      say('error', 'one of its unsigned properties (etsiU) is not a JSON object');
      continue;
    }
    for (const [name, value] of Object.entries(el)) {
      if (name === 'cSig') {
        await counterSignature(value, jws, keys, say, where, out);
      } else {
        say('information', `its unsigned properties include ${name}, which is not checked here`);
      }
    }
  }
}

/** A cSig: a counter-signature of the signature value it is in */
async function counterSignature(cs, parent, keys, say, where, out) {
  if (!cs || typeof cs !== 'object' || typeof cs.protected !== 'string' || typeof cs.signature !== 'string') {
    say('error', 'it has a counter-signature (cSig) that is not a JWS in JSON serialization ({ protected, signature })');
    return;
  }
  const h = readHeader(cs.protected);
  if (h.problem) {
    say('error', `its counter-signature: ${h.problem}`);
    return;
  }
  const header = h.header;
  const kid = typeof header.kid === 'string' && header.kid ? header.kid : (typeof cs.header?.kid === 'string' ? cs.header.kid : null);
  const alg = header.alg;
  const csay = (status, description) => out.push({ status, keyId: kid, description: `${where}: its counter-signature: ${description}` });
  if (typeof alg !== 'string' || alg === 'none' || /^HS/.test(alg)) {
    csay('error', `its algorithm (${alg === undefined ? 'none given' : alg}) is not one a signature can use`);
    return;
  }
  const k = await keyOf(header, kid, keys);
  if (k.problem) {
    csay(k.status, k.problem);
    return;
  }
  if (!algsForKey(k.publicKey).includes(alg)) {
    csay('error', `its algorithm (${alg}) is not one a ${k.publicKey.asymmetricKeyType} key signs with`);
    return;
  }
  // what is counter-signed: the signature value it is in (base64url, as in the JWS)
  const valid = checkJws(alg, cs.protected, parent.signatureB64, cs.signature, k.publicKey);
  const keyId = k.known ? k.known.keyId : kid;
  const ksay = (status, description) => out.push({ status, keyId, description: `${where}: its counter-signature: ${description}` });
  if (valid !== true) {
    ksay('error', typeof valid === 'string' ? `it could not be checked: ${valid}` : 'it is not valid: it was not made over this signature, or not with this key');
    return;
  }
  const t = headerTime(header);
  const commIds = (Array.isArray(header.srCms) ? header.srCms : []).map(s => s && s.commId).filter(c => c && typeof c.id === 'string');
  if (k.known && k.known.status === 'revoked') {
    ksay('error', `the key has been revoked${k.known.expires ? ` (from ${k.known.expires})` : ''}${k.known.reason ? `: ${k.known.reason}` : ''}`);
    return;
  }
  ksay('information', 'a valid counter-signature' + (commIds.length ? ` (${commIds.map(c => c.desc || c.id).join(', ')})` : '') +
    (t.text ? `, made ${t.text}` : '') + (k.known ? `, with a key ${k.known.owner}` : k.cert ? ` by ${k.cert.subject.replace(/\n/g, ', ')}` : ''));
  return;
}

// ---- sign ----

/** The Reference a signer is named by: the key's permalink, and who they are */
function signerWho(signer, kind) {
  const who = { identifier: { system: 'urn:ietf:rfc:3986', value: signer.url } };
  if (kind === 'system') {
    who.type = 'Device';
    let host = null;
    try {
      host = new URL(signer.url).host;
    } catch {
      host = null;
    }
    who.display = host ? `FHIRsmith server ${host}` : 'FHIRsmith server';
  } else {
    const id = signer.identity || {};
    const name = id.name || id.login || 'a user';
    who.display = id.email ? `${name} <${id.email}>` : (id.login && id.login !== name ? `${name} (${id.login})` : name);
  }
  return who;
}

/**
 * A signing Provenance for a signer, with its Signature (no data yet)
 * @returns {{entry: Object, provenance: Object, signature: Object}}
 */
function signingProvenance(signer, kind, when, targets, jades = false) {
  const id = crypto.randomUUID();
  const purpose = PURPOSES[kind];
  const type = { system: ASTM_SYSTEM, code: purpose.code, display: purpose.display };
  const who = signerWho(signer, kind);
  // the JAdES proposal's form is R6's: the Provenance says who, why and when, not the Signature
  const signature = jades ? { targetFormat: TARGET_FORMAT_LEXICAL, sigFormat: SIG_FORMAT_JSON } :
    { type: [type], when, who, targetFormat: TARGET_FORMAT, sigFormat: SIG_FORMAT };
  const provenance = {
    resourceType: 'Provenance',
    id,
    target: targets.map(reference => ({ reference })),
    occurredDateTime: when,
    recorded: when,
    // the agent's type: the purpose, as Signature.type has it, and the role from the agent type value set
    agent: [{ type: { coding: [type, { system: PARTICIPANT_TYPE_SYSTEM, code: purpose.role.code, display: purpose.role.display }] }, who }],
    signature: [signature]
  };
  return { entry: { fullUrl: `urn:uuid:${id}`, resource: provenance }, provenance, signature };
}

/** Sign what a signing Provenance covers with a signer's key: the JWS, its payload detached */
function jwsFor(bundle, provenance, signer, kind, when) {
  const alg = signerAlg(signer);
  const purpose = PURPOSES[kind];
  const header = {
    alg, typ: 'JOSE', kid: signer.key.keyId, sigT: when, canon: CANON_DOCUMENT,
    srCms: [{ commId: { id: `urn:oid:${purpose.code}`, desc: purpose.display } }]
  };
  const built = payloadOf(bundle, provenance);
  if (built.problem) {
    throw new Error(built.problem);
  }
  const h = Buffer.from(JSON.stringify(header), 'utf8').toString('base64url');
  const signature = crypto.sign(...joseArgs(alg, Buffer.from(`${h}.${built.payload.toString('base64url')}`, 'ascii'), signer.privateKey));
  return Buffer.from(`${h}..${signature.toString('base64url')}`, 'ascii').toString('base64');
}

/** The JOSE algorithm a signer signs with */
function signerAlg(signer) {
  // an Ed25519 key signs as Ed25519 (RFC 9864), not the deprecated EdDSA the key store calls it
  const alg = signer.key.alg === 'EdDSA' && signer.privateKey.asymmetricKeyType === 'ed25519' ? 'Ed25519' : signer.key.alg;
  if (!algsForKey(signer.privateKey).includes(alg)) {
    throw new Error(`the key ${signer.key.keyId} can't sign with ${alg}`);
  }
  return alg;
}

/** A flattened JWS (JSON serialization) over an encoded payload, the payload left out */
function flattenedJws(header, payloadB64, signer, alg) {
  const p = Buffer.from(JSON.stringify(header), 'utf8').toString('base64url');
  const signature = crypto.sign(...joseArgs(alg, Buffer.from(`${p}.${payloadB64}`, 'ascii'), signer.privateKey));
  return { protected: p, signature: signature.toString('base64url') };
}

/**
 * The JAdES proposal's signature: a JWS in JSON serialization (flattened), detached, with iat,
 * srCms and canon (json-lexical#document) in its protected header, over the document as the
 * proposal has it (only Provenances with a digital signature left out)
 */
function jadesFor(bundle, provenance, signer, kind, when) {
  const alg = signerAlg(signer);
  const purpose = PURPOSES[kind];
  const header = {
    alg, kid: signer.key.keyId, iat: Math.round(Date.parse(when) / 1000),
    srCms: [{ commId: { id: `urn:oid:${purpose.code}`, desc: purpose.display } }], canon: CANON_LEXICAL_DOCUMENT
  };
  const built = payloadOf(bundle, provenance, { lexical: true, digitalOnly: true });
  if (built.problem) {
    throw new Error(built.problem);
  }
  return flattenedJws(header, built.payload.toString('base64url'), signer, alg);
}

/**
 * The JAdES proposal's counter-signature: a JWS (flattened, detached) over the signature value of
 * the JWS it counter-signs, added to that JWS's unsigned properties (etsiU) as a cSig
 */
function counterSignJades(jws, signer, kind, when) {
  const alg = signerAlg(signer);
  const purpose = PURPOSES[kind];
  const header = {
    alg, kid: signer.key.keyId, iat: Math.round(Date.parse(when) / 1000),
    srCms: [{ commId: { id: `urn:oid:${purpose.code}`, desc: purpose.display } }]
  };
  const cs = flattenedJws(header, jws.signature, signer, alg);
  const etsiU = Array.isArray(jws.header?.etsiU) ? jws.header.etsiU : [];
  etsiU.push(Buffer.from(JSON.stringify({ cSig: cs }), 'utf8').toString('base64url'));
  return { protected: jws.protected, header: { ...(jws.header || {}), etsiU }, signature: jws.signature };
}

/**
 * Sign a document. See the contract at the top of this file. The first signer (the user, if
 * there is one) signs the document; with both, the system counter-signs: its Provenance's
 * targets are the document and the user's Provenance, signature and all. Signatures already in
 * the document are left as they are: each signature leaves the others out, so they still stand
 * if the document is otherwise as it was.
 *
 * options.jades: sign as Josh Mandel's JAdES proposal has it (for discussion, not yet in the
 * specification): one Provenance, its signature a JWS in JSON serialization (jadesFor); with both
 * signers, the system's counter-signature is a cSig in the user's signature's etsiU, with no
 * Provenance of its own.
 *
 * @param {Object} bundle - the document (a copy)
 * @param {{user: Object|null, system: Object|null}} signers
 * @param {{log?: Object, jades?: boolean}} [options]
 * @returns {Promise<Object>} the signed document
 */
// eslint-disable-next-line no-unused-vars
async function sign(bundle, signers, options = {}) {
  if (!bundle || bundle.resourceType !== 'Bundle') {
    throw new Error('Only a Bundle can be signed');
  }
  if (bundle.type !== 'document') {
    throw new Error('Only a document Bundle can be signed');
  }
  const order = [['user', signers?.user], ['system', signers?.system]].filter(([, s]) => s);
  if (order.length === 0) {
    throw new Error('There is no one to sign the document');
  }
  for (const [kind, s] of order) {
    if (!s.key || !s.privateKey || typeof s.url !== 'string' || !s.url) {
      throw new Error(`The ${kind}'s signing key is not complete`);
    }
  }
  const when = instant(new Date());
  bundle.entry = Array.isArray(bundle.entry) ? bundle.entry : [];
  if (options.jades) {
    const [kind, signer] = order[0];
    const made = signingProvenance(signer, kind, when, ['#/'], true);
    bundle.entry.push(made.entry);
    let jws = jadesFor(bundle, made.provenance, signer, kind, when);
    if (order.length > 1) {
      jws = counterSignJades(jws, order[1][1], order[1][0], when);
    }
    made.signature.data = Buffer.from(JSON.stringify(jws), 'utf8').toString('base64');
    return bundle;
  }
  let previous = null;
  for (const [kind, signer] of order) {
    const targets = previous ? ['#/', previous.entry.fullUrl] : ['#/'];
    const made = signingProvenance(signer, kind, when, targets);
    bundle.entry.push(made.entry);
    made.signature.data = jwsFor(bundle, made.provenance, signer, kind, when);
    previous = made;
  }
  return bundle;
}

module.exports = { verify, sign, signingKeyTypes, canonicalJson, documentToSign, payloadOf, isSigningProvenance, CANON_DOCUMENT, CANON_LEXICAL_DOCUMENT, TARGET_FORMAT, TARGET_FORMAT_LEXICAL, PURPOSES, ASTM_SYSTEM };
