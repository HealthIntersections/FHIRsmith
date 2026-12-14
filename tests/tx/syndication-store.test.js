/**
 * The syndication store (tx/syndication/syndication-store.js): what gets recorded, what
 * doesn't, and that it only ever grows. The network is a fake: packages are "downloaded"
 * to be hashed, and binaries are HEAD-checked against the external store.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { SyndicationStore, isBuildVersion, NCTS_SCHEME, FHIRSMITH_SCHEME } = require('../../tx/syndication/syndication-store');

const silent = { info: () => {}, warn: () => {}, error: () => {} };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

/** a fake fetch: url -> {status, body} for GET; HEAD answers with the body's length */
function fakeFetch(table) {
  const calls = [];
  const fn = async (url, opts = {}) => {
    calls.push({ url, method: opts.method || 'GET' });
    const hit = table[url];
    const status = hit ? (hit.status || 200) : 404;
    const body = hit ? Buffer.from(hit.body || '') : Buffer.alloc(0);
    const length = hit && hit.length != null ? hit.length : body.length;
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: { get: (h) => (h.toLowerCase() === 'content-length' ? String(length) : null) },
      arrayBuffer: async () => body
    };
  };
  fn.calls = calls;
  return fn;
}

let dir;
let clock;

function makeStore(fetch) {
  return new SyndicationStore(dir, silent, { fetch, now: () => new Date(clock++) }).open();
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'synd-'));
  clock = Date.parse('2026-10-23T00:00:00Z');
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('the store', () => {
  test('is started on first open, and read back after', () => {
    const store = makeStore(fakeFetch({}));
    expect(store.entries).toEqual([]);
    expect(fs.existsSync(path.join(dir, 'syndication.json'))).toBe(true);
    const again = makeStore(fakeFetch({}));
    expect(again.id).toBe(store.id);
    expect(again.created).toBe(store.created);
  });

  test('a store file that is not valid stops it opening', () => {
    fs.writeFileSync(path.join(dir, 'syndication.json'), '{"entries": "no"}');
    expect(() => makeStore(fakeFetch({}))).toThrow(/not valid/);
  });
});

describe('packages', () => {
  const tgz = 'pretend this is a tarball';
  const npm = { 'https://npm.fhir.org/web/hl7.terminology-6.0.2.tgz': { body: tgz } };
  const pkg = { id: 'hl7.terminology', version: '6.0.2', canonical: 'http://terminology.hl7.org', title: 'THO', description: 'HL7 Terminology' };

  test('are linked at npm.fhir.org, and hashed from there', async () => {
    const store = makeStore(fakeFetch(npm));
    await store.inductPackage(pkg);
    expect(store.entries).toHaveLength(1);
    const e = store.entries[0];
    expect(e.category).toEqual({ scheme: NCTS_SCHEME, term: 'FHIR_Package', label: 'FHIR Package' });
    expect(e.identifier).toBe('http://terminology.hl7.org');
    expect(e.version).toBe('http://terminology.hl7.org|6.0.2');
    expect(e.summary).toBe('HL7 Terminology');
    expect(e.fhirVersion).toBeUndefined();
    expect(e.link).toEqual({ href: 'https://npm.fhir.org/web/hl7.terminology-6.0.2.tgz', type: 'application/gzip', length: tgz.length, sha256: sha(tgz) });
    expect(e.id).toMatch(/^urn:uuid:[0-9a-f-]{36}$/);
    expect(e.inducted).toBe('2026-10-23T00:00:00.001Z');
  });

  test('are only inducted (and downloaded) once', async () => {
    const fetch = fakeFetch(npm);
    let store = makeStore(fetch);
    await store.inductPackage(pkg);
    await store.inductPackage(pkg);
    store = makeStore(fetch); // a restart
    await store.inductPackage(pkg);
    expect(store.entries).toHaveLength(1);
    expect(fetch.calls).toHaveLength(1);
  });

  test('a package id and version are encoded into the npm.fhir.org url', async () => {
    const fetch = fakeFetch({ 'https://npm.fhir.org/web/..%2Fx-1%2F2.tgz': { body: 'x' } });
    const store = makeStore(fetch);
    await store.inductPackage({ ...pkg, id: '../x', version: '1/2' });
    expect(fetch.calls.map(c => c.url)).toEqual(['https://npm.fhir.org/web/..%2Fx-1%2F2.tgz']);
    expect(store.entries).toHaveLength(1);
  });

  test('a streamed download is hashed as it arrives', async () => {
    const chunks = [Buffer.from('part one, '), Buffer.from('part two')];
    const fetch = async () => ({
      ok: true, status: 200, headers: { get: () => null },
      body: (async function* () { yield* chunks; })(),
      arrayBuffer: async () => { throw new Error('should stream'); }
    });
    const store = makeStore(fetch);
    await store.inductPackage(pkg);
    expect(store.entries[0].link.sha256).toBe(sha(Buffer.concat(chunks)));
    expect(store.entries[0].link.length).toBe(18);
  });

  test('a url: source links where it came from', async () => {
    const url = 'https://build.fhir.org/ig/x/y/package.tgz';
    const store = makeStore(fakeFetch({ [url]: { body: 'x' } }));
    await store.inductPackage({ ...pkg, url });
    expect(store.entries[0].link.href).toBe(url);
  });

  test('a core package is version specific', async () => {
    const store = makeStore(fakeFetch({ ...npm, 'https://npm.fhir.org/web/hl7.fhir.r4.core-4.0.1.tgz': { body: 'core' } }));
    await store.inductPackage({ id: 'hl7.fhir.r4.core', version: '4.0.1', canonical: 'http://hl7.org/fhir', fhirVersion: '4.0' });
    await store.inductPackage(pkg);
    expect(store.entries[0].fhirVersion).toBe('4.0');
    expect(store.entriesFor('4.0')).toHaveLength(2);
    expect(store.entriesFor('5.0').map(e => e.identifier)).toEqual(['http://terminology.hl7.org']);
  });

  test('builds are not syndicated', async () => {
    const fetch = fakeFetch(npm);
    const store = makeStore(fetch);
    await store.inductPackage({ ...pkg, requestedVersion: 'current' });
    await store.inductPackage({ ...pkg, version: '6.1.0-cibuild' });
    await store.inductPackage({ ...pkg, version: 'dev' });
    expect(store.entries).toHaveLength(0);
    expect(fetch.calls).toHaveLength(0);
    expect(isBuildVersion('current$branch')).toBe(true);
    expect(isBuildVersion('6.0.2')).toBe(false);
  });

  test('a download that fails is not recorded, and is tried again next time', async () => {
    const store = makeStore(fakeFetch({}));
    await store.inductPackage(pkg);
    expect(store.entries).toHaveLength(0);
    const later = makeStore(fakeFetch(npm));
    await later.inductPackage(pkg);
    expect(later.entries).toHaveLength(1);
  });

  test('a package with no canonical is not recorded', async () => {
    const store = makeStore(fakeFetch(npm));
    await store.inductPackage({ ...pkg, canonical: undefined });
    expect(store.entries).toHaveLength(0);
  });
});

describe('resources from files', () => {
  function writeResource(name, json) {
    const p = path.join(dir, name);
    fs.writeFileSync(p, JSON.stringify(json));
    return p;
  }
  const cs = { resourceType: 'CodeSystem', url: 'http://example.org/cs', version: '1.0', title: 'Example' };

  test('are copied into the store', async () => {
    const store = makeStore(fakeFetch({}));
    const file = writeResource('cs.json', cs);
    await store.inductResource({ filePath: file, resourceType: 'CodeSystem', url: cs.url, version: cs.version, title: cs.title });
    const e = store.entries[0];
    expect(e.category.term).toBe('FHIR_CodeSystem');
    expect(e.identifier).toBe('http://example.org/cs');
    expect(e.version).toBe('http://example.org/cs|1.0');
    expect(e.link.href).toBeUndefined();
    const copy = store.filePath(e.link.file);
    expect(fs.readFileSync(copy, 'utf8')).toBe(fs.readFileSync(file, 'utf8'));
    expect(e.link.sha256).toBe(sha(fs.readFileSync(file)));
  });

  test('without a version are not syndicated', async () => {
    const store = makeStore(fakeFetch({}));
    const file = writeResource('vs.json', { resourceType: 'ValueSet', url: 'http://example.org/vs' });
    await store.inductResource({ filePath: file, resourceType: 'ValueSet', url: 'http://example.org/vs' });
    expect(store.entries).toHaveLength(0);
  });

  test('the same content again is not a new entry; changed content is, and the old one stays', async () => {
    const store = makeStore(fakeFetch({}));
    const file = writeResource('cs.json', cs);
    const res = { filePath: file, resourceType: 'CodeSystem', url: cs.url, version: cs.version };
    await store.inductResource(res);
    await store.inductResource(res);
    expect(store.entries).toHaveLength(1);
    const first = { ...store.entries[0] };
    writeResource('cs.json', { ...cs, title: 'Changed' });
    await store.inductResource(res);
    expect(store.entries).toHaveLength(2);
    // contentItemVersion is not unique: a later update is a later entry
    expect(store.entries[1].version).toBe(first.version);
    expect(store.entries[1].id).not.toBe(first.id);
    expect(store.entries[0]).toEqual(first);
    expect(fs.existsSync(store.filePath(first.link.file))).toBe(true);
  });

  test('only files the entries record are served', async () => {
    const store = makeStore(fakeFetch({}));
    expect(store.filePath('../syndication.json')).toBeNull();
    // a file of the right shape sitting in the folder is not enough
    const stray = '00000000-0000-0000-0000-000000000000.json';
    fs.writeFileSync(path.join(dir, 'files', stray), '{}');
    expect(store.filePath(stray)).toBeNull();
    const file = writeResource('cs.json', cs);
    await store.inductResource({ filePath: file, resourceType: 'CodeSystem', url: cs.url, version: cs.version });
    const name = store.entries[0].link.file;
    expect(store.filePath(name)).toBe(path.join(dir, 'files', name));
    // and after a restart
    expect(makeStore(fakeFetch({})).filePath(name)).toBe(path.join(dir, 'files', name));
  });
});

describe('binaries', () => {
  const base = 'https://storage.googleapis.com/tx-fhir-org';
  function binary(name, content) {
    const p = path.join(dir, name);
    fs.writeFileSync(p, content);
    return p;
  }

  test('published at the external store are linked there, not copied', async () => {
    const content = 'snomed v2 bytes';
    const file = binary('sct_intl_20250201-v2.db', content);
    const store = makeStore(fakeFetch({ [`${base}/sct_intl_20250201-v2.db`]: { length: content.length } }));
    await store.inductBinary({
      sourceType: 'snomed-v2', filePath: file, baseUrl: base, system: 'http://snomed.info/sct',
      version: 'http://snomed.info/sct/900000000000207008/version/20250201', name: 'SCT intl'
    });
    const e = store.entries[0];
    expect(e.category).toEqual({ scheme: FHIRSMITH_SCHEME, term: 'TX_TERMINOLOGY_DB', label: 'TX_TERMINOLOGY_DB' });
    expect(e.identifier).toBe('http://snomed.info/sct/900000000000207008');
    expect(e.version).toBe('http://snomed.info/sct/900000000000207008/version/20250201');
    expect(e.rights).toMatch(/SNOMED CT/);
    expect(e.link).toEqual({ href: `${base}/sct_intl_20250201-v2.db`, type: 'application/octet-stream', length: content.length, sha256: sha(content) });
    expect(fs.readdirSync(path.join(dir, 'files'))).toEqual([]);
  });

  test('sqlite-v2 files of every terminology have one term; SNOMED CT is identified by its edition', async () => {
    const sct = binary('sct_intl_20250201.v2.db', 'snomed v2');
    const loinc = binary('loinc-2.82.v2.db', 'loinc v2');
    const store = makeStore(fakeFetch({
      [`${base}/sct_intl_20250201.v2.db`]: { length: 9 },
      [`${base}/loinc-2.82.v2.db`]: { length: 8 }
    }));
    await store.inductBinary({
      sourceType: 'snomed-v2', filePath: sct, baseUrl: base, system: 'http://snomed.info/sct',
      version: 'http://snomed.info/sct/900000000000207008/version/20250201', name: 'SCT intl'
    });
    await store.inductBinary({ sourceType: 'loinc-v2', filePath: loinc, baseUrl: base, system: 'http://loinc.org', version: '2.82', name: 'LOINC' });
    const [s, l] = ['sct_intl_20250201.v2.db', 'loinc-2.82.v2.db'].map(f => store.entries.find(e => e.link.href.endsWith(f)));
    expect(s.category).toEqual({ scheme: FHIRSMITH_SCHEME, term: 'TX_TERMINOLOGY_DB', label: 'TX_TERMINOLOGY_DB' });
    expect(s.identifier).toBe('http://snomed.info/sct/900000000000207008');
    expect(s.version).toBe('http://snomed.info/sct/900000000000207008/version/20250201');
    expect(s.rights).toMatch(/SNOMED CT/);
    expect(l.category.term).toBe('TX_TERMINOLOGY_DB');
    expect(l.identifier).toBe('http://loinc.org');
    expect(l.version).toBe('http://loinc.org|2.82');
    expect(l.rights).toMatch(/applicable licence/);
  });

  test('other binaries are identified by system|version, with a generic licence note', async () => {
    const file = binary('ndc-20261117.db', 'ndc');
    const store = makeStore(fakeFetch({ [`${base}/ndc-20261117.db`]: { length: 3 } }));
    await store.inductBinary({ sourceType: 'ndc', filePath: file, baseUrl: base + '/', system: 'http://hl7.org/fhir/sid/ndc', version: '20261117', name: 'NDC' });
    const e = store.entries[0];
    expect(e.category.term).toBe('NDC_DB');
    expect(e.identifier).toBe('http://hl7.org/fhir/sid/ndc');
    expect(e.version).toBe('http://hl7.org/fhir/sid/ndc|20261117');
    expect(e.title).toBe('NDC 20261117 (ndc-20261117.db)');
    expect(e.rights).toMatch(/applicable licence/);
  });

  test('that are only local (or differ from the published one) are not syndicated', async () => {
    const file = binary('sct_test_20250909d-v2.db', 'local build');
    const store = makeStore(fakeFetch({ [`${base}/sct_test_20250909d-v2.db`]: { length: 3 } }));
    await store.inductBinary({ sourceType: 'snomed-v2', filePath: file, baseUrl: base, system: 'http://snomed.info/sct', version: 'v' });
    const other = binary('rxnorm_x.db', 'x');
    await store.inductBinary({ sourceType: 'rxnorm-v2', filePath: other, baseUrl: base, system: 's', version: 'v' });
    expect(store.entries).toHaveLength(0);
  });

  test('the full CPT database is never syndicated; the fragment is (classic, cpt-v2, and sqlite-v2)', async () => {
    const full = binary('CodeSystem-cpt.db', 'full');
    const frag = binary('cpt-2023-fragment-0.1.db', 'frag');
    const fullV2 = binary('cpt-2023.v2.db', 'fullv2');
    const fragV2 = binary('cpt-2023-fragment.v2.db', 'fragv2');
    const fullGen = binary('cpt-2023-gen.db', 'fullgen');
    const fetch = fakeFetch({
      [`${base}/CodeSystem-cpt.db`]: { length: 4 },
      [`${base}/cpt-2023-fragment-0.1.db`]: { length: 4 },
      [`${base}/cpt-2023.v2.db`]: { length: 6 },
      [`${base}/cpt-2023-fragment.v2.db`]: { length: 6 },
      [`${base}/cpt-2023-gen.db`]: { length: 7 }
    });
    const store = makeStore(fetch);
    await store.inductBinary({ sourceType: 'cpt', filePath: full, baseUrl: base, system: 'http://www.ama-assn.org/go/cpt', version: '2023' });
    await store.inductBinary({ sourceType: 'cpt', filePath: frag, baseUrl: base, system: 'http://www.ama-assn.org/go/cpt', version: '2023' });
    await store.inductBinary({ sourceType: 'cpt-v2', filePath: fullV2, baseUrl: base, system: 'http://www.ama-assn.org/go/cpt', version: '2023' });
    await store.inductBinary({ sourceType: 'cpt-v2', filePath: fragV2, baseUrl: base, system: 'http://www.ama-assn.org/go/cpt', version: '2023' });
    await store.inductBinary({ sourceType: 'sqlite-v2', filePath: fullGen, baseUrl: base, system: 'http://www.ama-assn.org/go/cpt', version: '2023' });
    expect(store.entries.map(e => e.link.href)).toEqual([
      `${base}/cpt-2023-fragment-0.1.db`,
      `${base}/cpt-2023-fragment.v2.db`
    ]);
    expect(fetch.calls.map(c => c.url)).not.toContain(`${base}/CodeSystem-cpt.db`);
    expect(fetch.calls.map(c => c.url)).not.toContain(`${base}/cpt-2023.v2.db`);
    expect(fetch.calls.map(c => c.url)).not.toContain(`${base}/cpt-2023-gen.db`);
  });

  test('ndc-v2, unii-v2, and generic sqlite-v2 files syndicate as TX_TERMINOLOGY_DB', async () => {
    const ndc = binary('ndc-20261117.v2.db', 'ndcv2');
    const unii = binary('unii-2024-06-22.v2.db', 'uniiv2');
    const sct = binary('sct-generic.v2.db', 'sctv2');
    const store = makeStore(fakeFetch({
      [`${base}/ndc-20261117.v2.db`]: { length: 5 },
      [`${base}/unii-2024-06-22.v2.db`]: { length: 6 },
      [`${base}/sct-generic.v2.db`]: { length: 5 }
    }));
    await store.inductBinary({ sourceType: 'ndc-v2', filePath: ndc, baseUrl: base, system: 'http://hl7.org/fhir/sid/ndc', version: '20261117', name: 'NDC' });
    await store.inductBinary({ sourceType: 'unii-v2', filePath: unii, baseUrl: base, system: 'http://fdasis.nlm.nih.gov', version: '2024-06-22', name: 'UNII' });
    await store.inductBinary({ sourceType: 'sqlite-v2', filePath: sct, baseUrl: base, system: 'http://snomed.info/sct', version: 'http://snomed.info/sct/900000000000207008/version/20250201', name: 'SCT' });
    expect(store.entries.map(e => [e.category.term, e.identifier])).toEqual([
      ['TX_TERMINOLOGY_DB', 'http://hl7.org/fhir/sid/ndc'],
      ['TX_TERMINOLOGY_DB', 'http://fdasis.nlm.nih.gov'],
      ['TX_TERMINOLOGY_DB', 'http://snomed.info/sct/900000000000207008']
    ]);
    expect(store.entries[2].rights).toMatch(/SNOMED CT/);
  });

  test('a rebuilt binary (new file name) is a new entry; the old one stays', async () => {
    const b = binary('sct_test_b-v2.db', 'bb');
    const c = binary('sct_test_c-v2.db', 'ccc');
    const store = makeStore(fakeFetch({ [`${base}/sct_test_b-v2.db`]: { length: 2 }, [`${base}/sct_test_c-v2.db`]: { length: 3 } }));
    const bin = { sourceType: 'snomed-v2', baseUrl: base, system: 'http://snomed.info/sct', version: 'http://snomed.info/sct/1/version/2' };
    await store.inductBinary({ ...bin, filePath: b });
    await store.inductBinary({ ...bin, filePath: b });
    await store.inductBinary({ ...bin, filePath: c });
    expect(store.entries.map(e => e.link.href)).toEqual([`${base}/sct_test_b-v2.db`, `${base}/sct_test_c-v2.db`]);
    expect(store.entries[0].version).toBe(store.entries[1].version);
  });
});
