const {
  findIn,
  supplementsIn,
  versionsIn,
  sameUrlSupplementsIn,
  shareResourceIndex,
  resourceIndexIdentity
} = require('../../tx/library/scope-log');
const { CodeSystem } = require('../../tx/library/codesystem');
const ValueSet = require('../../tx/library/valueset');
const { TerminologyWorker } = require('../../tx/workers/worker');

function makeCS(url, version, extra = {}) {
  return new CodeSystem({
    resourceType: 'CodeSystem',
    url,
    version,
    status: 'active',
    content: extra.supplements ? 'supplement' : 'complete',
    ...extra
  }, 'R5');
}

function makeVS(url, version) {
  return new ValueSet({
    resourceType: 'ValueSet',
    url,
    version,
    status: 'active',
    compose: { include: [{ system: 'http://example.org/cs' }] }
  }, 'R5');
}

describe('scope-log WeakMap resource index', () => {
  test('indexes findIn, supplementsIn, versionsIn, and sameUrlSupplementsIn', () => {
    const cs1 = makeCS('http://example.org/cs/a', '1.0.0');
    const cs2 = makeCS('http://example.org/cs/a', '2.0.0');
    const sup = makeCS('http://example.org/cs/a-sup', '1.0.0', {
      supplements: 'http://example.org/cs/a',
      extension: [
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type', valueCode: 'lang-pack' },
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global', valueBoolean: true }
      ]
    });
    const sameUrlSup = makeCS('http://example.org/cs/a', '1.0.0-sup', {
      supplements: 'http://example.org/cs/a|1.0.0'
    });
    const vs = makeVS('http://example.org/vs/a', '1.0.0');

    const resources = [cs1, cs2, sup, sameUrlSup, vs];

    expect(findIn(resources, 'http://example.org/cs/a', '1.0.0', 'CodeSystem')).toBe(cs1);
    expect(findIn(resources, 'http://example.org/cs/a|2.0.0', '', 'CodeSystem')).toBe(cs2);
    expect(findIn(resources, 'http://example.org/vs/a', '', 'ValueSet')).toBe(vs);
    expect(findIn(resources, 'http://example.org/missing', '', 'CodeSystem')).toBeNull();

    const foundSups = supplementsIn(resources, 'http://example.org/cs/a', '1.0.0', new Set());
    expect(foundSups).toContain(sup);

    const statedSups = supplementsIn(resources, 'http://example.org/cs/a', '1.0.0', new Set([sameUrlSup.vurl]));
    expect(statedSups).toContain(sup);
    expect(statedSups).toContain(sameUrlSup);

    const vers = versionsIn(resources, 'http://example.org/cs/a');
    expect(vers.map(v => v.version)).toEqual(['1.0.0', '2.0.0']);

    expect(sameUrlSupplementsIn(resources, 'http://example.org/cs/a')).toEqual(['http://example.org/cs/a|1.0.0-sup']);
  });

  test('rebuilds index when array is mutated via push, pop, or end-element replacement', () => {
    const csA = makeCS('http://example.org/cs/a', '1.0.0');
    const csB = makeCS('http://example.org/cs/b', '1.0.0');
    const csC = makeCS('http://example.org/cs/c', '1.0.0');

    const resources = [csA];
    expect(findIn(resources, 'http://example.org/cs/a', '', 'CodeSystem')).toBe(csA);
    expect(findIn(resources, 'http://example.org/cs/b', '', 'CodeSystem')).toBeNull();

    // Push invalidates index
    resources.push(csB);
    expect(findIn(resources, 'http://example.org/cs/b', '', 'CodeSystem')).toBe(csB);

    // Replace last element invalidates index
    resources[resources.length - 1] = csC;
    expect(findIn(resources, 'http://example.org/cs/b', '', 'CodeSystem')).toBeNull();
    expect(findIn(resources, 'http://example.org/cs/c', '', 'CodeSystem')).toBe(csC);

    // Pop invalidates index
    resources.pop();
    expect(findIn(resources, 'http://example.org/cs/c', '', 'CodeSystem')).toBeNull();
    expect(findIn(resources, 'http://example.org/cs/a', '', 'CodeSystem')).toBe(csA);
  });

  test('shareResourceIndex shares identity across copies while isolating mutations', () => {
    const csA = makeCS('http://example.org/cs/a', '1.0.0');
    const csB = makeCS('http://example.org/cs/b', '1.0.0');
    const source = [csA];
    const copy1 = [...source];
    const copy2 = [...source];

    shareResourceIndex(source, copy1);
    shareResourceIndex(source, copy2);

    expect(resourceIndexIdentity(copy1)).toBe(resourceIndexIdentity(copy2));
    expect(findIn(copy1, 'http://example.org/cs/a', '', 'CodeSystem')).toBe(csA);

    // Mutating copy1 must not affect source or copy2
    copy1.push(csB);
    expect(resourceIndexIdentity(copy1)).not.toBe(resourceIndexIdentity(copy2));
    expect(findIn(copy1, 'http://example.org/cs/b', '', 'CodeSystem')).toBe(csB);
    expect(findIn(copy2, 'http://example.org/cs/b', '', 'CodeSystem')).toBeNull();
    expect(findIn(source, 'http://example.org/cs/b', '', 'CodeSystem')).toBeNull();
  });
});

describe('CanonicalResource.vurl caching and invalidation', () => {
  test('returns cached vurl and invalidates when jsonObj url or version changes', () => {
    const cs = makeCS('http://example.org/cs/v', '1.0.0');
    expect(cs.vurl).toBe('http://example.org/cs/v|1.0.0');
    expect(cs.versionedUrl).toBe('http://example.org/cs/v|1.0.0');
    expect(cs.vurlOrMsg).toBe('http://example.org/cs/v|1.0.0');

    // Mutate version
    cs.jsonObj.version = '2.0.0';
    expect(cs.vurl).toBe('http://example.org/cs/v|2.0.0');
    expect(cs.versionedUrl).toBe('http://example.org/cs/v|2.0.0');

    // Remove version
    delete cs.jsonObj.version;
    expect(cs.vurl).toBe('http://example.org/cs/v');

    // Mutate url
    cs.jsonObj.url = 'http://example.org/cs/v2';
    expect(cs.vurl).toBe('http://example.org/cs/v2');

    // Remove url
    delete cs.jsonObj.url;
    expect(cs.vurl).toBeUndefined();
    expect(cs.vurlOrMsg).toBe('(unidentified)');

    // Works on Object.create() wrappers (e.g. validate.js stored-expansion fallback)
    const base = makeVS('http://example.org/vs/base', '1.0.0');
    expect(base.vurl).toBe('http://example.org/vs/base|1.0.0');
    const derived = Object.create(base);
    expect(derived.vurl).toBe('http://example.org/vs/base|1.0.0');
    derived.jsonObj = { ...base.jsonObj, version: '2.0.0' };
    expect(derived.vurl).toBe('http://example.org/vs/base|2.0.0');
    expect(base.vurl).toBe('http://example.org/vs/base|1.0.0');
  });
});

describe('TerminologyWorker.loadSupplements batch memoization', () => {
  test('returns isolated shallow copies so downstream mutations cannot corrupt cached batch entries', () => {
    const sup = makeCS('http://example.org/cs/a-sup', '1.0.0', {
      supplements: 'http://example.org/cs/a',
      extension: [
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type', valueCode: 'lang-pack' },
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global', valueBoolean: true }
      ]
    });
    const extra = makeCS('http://example.org/cs/other-sup', '1.0.0', {
      supplements: 'http://example.org/cs/a'
    });
    const providerLoad = jest.fn(() => [sup]);
    const fakeProvider = { loadSupplements: providerLoad };
    const fakeOpContext = { batch: {}, deadCheck: () => {} };
    const fakeLog = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} };

    const worker = new TerminologyWorker(fakeOpContext, fakeLog, fakeProvider, null, null);
    const first = worker.loadSupplements('http://example.org/cs/a', '1.0.0', new Set());
    expect(first).toEqual([sup]);
    expect(providerLoad).toHaveBeenCalledTimes(1);

    // Mutate the returned array; subsequent batch calls must still see the untouched result
    first.push(extra);
    first.reverse();

    const second = worker.loadSupplements('http://example.org/cs/a', '1.0.0', new Set());
    expect(second).toEqual([sup]);
    expect(second).not.toBe(first);
    expect(providerLoad).toHaveBeenCalledTimes(1);
  });
});
