const { Provider } = require('../../tx/provider');

/**
 * The mappings module's code systems (tx/mappings/mappings-source.js) take precedence for their
 * url|version only (versionPrecedence): they never change what a reference with no version gets,
 * unless nothing else provides the url. The module can hold hl7.fhir.r4.core's code systems
 * (4.0.1) and old hl7.terminology versions, published on an R5 endpoint: these must not become
 * the default there (they did, when they took precedence as a rest endpoint's do, and the R5
 * tx-ecosystem tests failed).
 */

const GENDER = 'http://hl7.org/fhir/administrative-gender';

function cs(url, version, sourcePackage, flags = {}) {
  return {
    url,
    version,
    sourcePackage,
    vurl: version ? `${url}|${version}` : url,
    ...flags,
    // string-compare "more recent" - fine for the versions used here
    isMoreRecent(other) { return String(this.version) > String(other.version); }
  };
}

const mapped = (url, version) => cs(url, version, 'mappings module', { versionPrecedence: true });
const rest = (url, version) => cs(url, version, 'rest', { takesPrecedence: true });

function newProvider(...systems) {
  const p = Object.create(Provider.prototype);
  p.codeSystems = new Map();
  for (const s of systems) p.addCodeSystem(s);
  return p;
}

describe('Provider.addCodeSystem - precedence for url|version only (the mappings module)', () => {
  test('an older version does not become the default, in either load order', () => {
    for (const order of ['core first', 'mappings first']) {
      const core = cs(GENDER, '5.0.0', 'hl7.fhir.r5.core#5.0.0');
      const r4 = mapped(GENDER, '4.0.1');
      const p = order === 'core first' ? newProvider(core, r4) : newProvider(r4, core);
      expect(p.codeSystems.get(GENDER)).toBe(core);
      expect(p.codeSystems.get(GENDER + '|5.0.0')).toBe(core);
      expect(p.codeSystems.get(GENDER + '|4.0.1')).toBe(r4);
    }
  });

  test('a more recent version does not become the default either', () => {
    const tho = cs('http://terminology.hl7.org/CodeSystem/x', '1.0.0', 'hl7.terminology#7.0.0');
    const p = newProvider(tho, mapped('http://terminology.hl7.org/CodeSystem/x', '9.0.0'));
    expect(p.codeSystems.get('http://terminology.hl7.org/CodeSystem/x')).toBe(tho);
  });

  test('where nothing else has the url, it is the default (the most recent of them)', () => {
    const one = mapped('http://example.org/cs', '1');
    const two = mapped('http://example.org/cs', '2');
    const p = newProvider(two, one);
    expect(p.codeSystems.get('http://example.org/cs')).toBe(two);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(one);
  });

  test('it wins the same url|version, and what it replaced is back when it goes', () => {
    for (const order of ['core first', 'mappings first']) {
      const core = cs(GENDER, '5.0.0', 'hl7.fhir.r5.core#5.0.0');
      const m = mapped(GENDER, '5.0.0');
      const p = order === 'core first' ? newProvider(core, m) : newProvider(m, core);
      expect(p.codeSystems.get(GENDER + '|5.0.0')).toBe(m);
      p.deleteCodeSystem(m);
      expect(p.codeSystems.get(GENDER + '|5.0.0')).toBe(core);
      expect(p.codeSystems.get(GENDER)).toBe(core);
    }
  });

  test('a default it held while alone goes to another source that provides the url later', () => {
    const m = mapped('http://example.org/cs', '9');
    const lib = cs('http://example.org/cs', '1', 'some.package#1.0.0');
    const p = newProvider(m, lib);
    expect(p.codeSystems.get('http://example.org/cs')).toBe(lib);
    expect(p.codeSystems.get('http://example.org/cs|9')).toBe(m);
    // and back to it once that one is deleted
    p.deleteCodeSystem(lib);
    expect(p.codeSystems.get('http://example.org/cs')).toBe(m);
  });

  test('deleting one does not promote it over the others, nor take out another version', () => {
    const core = cs(GENDER, '5.0.0', 'hl7.fhir.r5.core#5.0.0');
    const r4 = mapped(GENDER, '4.0.1');
    const p = newProvider(core, r4);
    p.deleteCodeSystem(r4);
    expect(p.codeSystems.get(GENDER)).toBe(core);
    expect(p.codeSystems.has(GENDER + '|4.0.1')).toBe(false);
    expect(p.codeSystems.get(GENDER + '|5.0.0')).toBe(core);
  });

  test('a rest endpoint\'s code system (precedence for its url) wins over it, in either load order', () => {
    for (const order of ['rest first', 'mappings first']) {
      const r = rest('http://example.org/cs', '1');
      const m = mapped('http://example.org/cs', '1');
      const p = order === 'rest first' ? newProvider(r, m) : newProvider(m, r);
      expect(p.codeSystems.get('http://example.org/cs')).toBe(r);
      expect(p.codeSystems.get('http://example.org/cs|1')).toBe(r);
    }
  });

  test('a rest endpoint\'s code system that takes the version from it gives it back when it goes', () => {
    const m = mapped('http://example.org/cs', '1');
    const r = rest('http://example.org/cs', '1');
    const p = newProvider(m, r);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(r);
    p.deleteCodeSystem(r);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(m);
    expect(p.codeSystems.get('http://example.org/cs')).toBe(m);
  });

  test('with a package copy kept aside behind it too, each comes back in turn', () => {
    const other = cs('http://example.org/cs', '1', 'some.package#1.0.0');
    const m = mapped('http://example.org/cs', '1');
    const r = rest('http://example.org/cs', '1');
    const p = newProvider(other, m, r);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(r);
    p.deleteCodeSystem(r);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(m);
    p.deleteCodeSystem(m);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(other);
    expect(p.codeSystems.get('http://example.org/cs')).toBe(other);
  });

  test('the mappings version under a rest endpoint\'s can go first', () => {
    const m = mapped('http://example.org/cs', '1');
    const r = rest('http://example.org/cs', '1');
    const p = newProvider(m, r);
    p.deleteCodeSystem(m);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(r);
    p.deleteCodeSystem(r);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBeUndefined();
    expect(p.codeSystems.get('http://example.org/cs')).toBeUndefined();
  });

  test('deleting a copy of that version from elsewhere leaves it where it is', () => {
    const core = cs(GENDER, '5.0.0', 'hl7.fhir.r5.core#5.0.0');
    const other = cs(GENDER, '5.0.0', 'some.package#1.0.0');
    const m = mapped(GENDER, '5.0.0');
    const p = newProvider(core, m, other);
    p.deleteCodeSystem(core);
    expect(p.codeSystems.get(GENDER + '|5.0.0')).toBe(m);
    p.deleteCodeSystem(m);
    expect(p.codeSystems.get(GENDER + '|5.0.0')).toBe(other);
    expect(p.codeSystems.get(GENDER)).toBe(other);
  });

  test('a version replaced by the same one again (changed) stays as it was', () => {
    const core = cs(GENDER, '5.0.0', 'hl7.fhir.r5.core#5.0.0');
    const m1 = mapped(GENDER, '5.0.0');
    const m2 = mapped(GENDER, '5.0.0');
    const p = newProvider(core, m1, m2);
    expect(p.codeSystems.get(GENDER + '|5.0.0')).toBe(m2);
    expect(p.codeSystems.get(GENDER)).toBe(core);
    p.deleteCodeSystem(m2);
    expect(p.codeSystems.get(GENDER + '|5.0.0')).toBe(core);
  });
});

describe('#546: updates under a rest endpoint\'s, and a code system with no version', () => {
  test('a mappings version updated while a rest endpoint\'s has its url|version: the update is back when that goes', () => {
    const m1 = mapped('http://example.org/cs', '1');
    const r = rest('http://example.org/cs', '1');
    const m2 = mapped('http://example.org/cs', '1');
    const p = newProvider(m1, r, m2);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(r);
    p.deleteCodeSystem(r);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(m2);
    expect(p.codeSystems.get('http://example.org/cs')).toBe(m2);
  });

  test('a mappings version added after a rest endpoint\'s with its url|version is back when that goes', () => {
    const r = rest('http://example.org/cs', '1');
    const m = mapped('http://example.org/cs', '1');
    const p = newProvider(r, m);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(r);
    p.deleteCodeSystem(r);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBe(m);
    expect(p.codeSystems.get('http://example.org/cs')).toBe(m);
  });

  test('the updated version can go first, and the old one is not back', () => {
    const m1 = mapped('http://example.org/cs', '1');
    const r = rest('http://example.org/cs', '1');
    const m2 = mapped('http://example.org/cs', '1');
    const p = newProvider(m1, r, m2);
    p.deleteCodeSystem(m2);
    p.deleteCodeSystem(r);
    expect(p.codeSystems.get('http://example.org/cs|1')).toBeUndefined();
    expect(p.codeSystems.get('http://example.org/cs')).toBeUndefined();
  });

  test('deleting a version that is not the default leaves the default with no version where it is', () => {
    const a = cs('http://example.org/cs', undefined, 'some.package#1.0.0');
    const b = cs('http://example.org/cs', '1.0', 'other.package#1.0.0');
    // (not more recent than one with no version: CanonicalResource.isMoreRecent, when neither has a later date)
    a.isMoreRecent = () => false;
    b.isMoreRecent = () => false;
    const p = newProvider(a, b);
    expect(p.codeSystems.get('http://example.org/cs')).toBe(a);
    expect(p.codeSystems.get('http://example.org/cs|1.0')).toBe(b);
    p.deleteCodeSystem(b);
    expect(p.codeSystems.get('http://example.org/cs')).toBe(a);
    expect(p.codeSystems.has('http://example.org/cs|1.0')).toBe(false);
  });
});
