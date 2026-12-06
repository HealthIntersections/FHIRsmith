// Which code systems TerminologyCapabilities lists. Listing a code system (version) says this
// server supports it - $validate-code works on it - and that's how the tx ecosystem reads it,
// whatever content is reported. So CodeSystem resources are listed only when their content is
// complete or fragment: not-present stubs, examples and supplements aren't. Code systems with a
// native provider (factory) are always listed

const { MetadataHandler } = require('../../tx/workers/metadata');

function cs(url, version, content, extra = {}) {
  return { url, version, content, jsonObj: { url, version, content, ...extra } };
}

function factory(url, version) {
  return { system: () => url, version: () => version, content: () => 'complete' };
}

function provider(codeSystems, factories = []) {
  return {
    codeSystems: new Map(codeSystems.map(c => [c.url + '|' + c.version, c])),
    codeSystemFactories: new Map(factories.map(f => [f.system() + '|' + f.version(), f]))
  };
}

describe('TerminologyCapabilities code system list', () => {
  const handler = new MetadataHandler({});
  const list = async (p) => (await handler.buildCodeSystemEntries(p)) || [];

  test('complete and fragment code systems are listed, with their content', async () => {
    const entries = await list(provider([
      cs('http://example.org/complete', '1', 'complete'),
      cs('http://example.org/fragment', '1', 'fragment')
    ]));
    expect(entries.map(e => [e.uri, e.content])).toEqual([
      ['http://example.org/complete', 'complete'],
      ['http://example.org/fragment', 'fragment']
    ]);
  });

  test('not-present, example and supplement code systems are not listed', async () => {
    const entries = await list(provider([
      cs('http://example.org/stub', '1', 'not-present'),
      cs('http://example.org/example', '1', 'example'),
      cs('http://example.org/supplement', '1', 'supplement', { supplements: 'http://example.org/complete' }),
      cs('http://example.org/none', '1', undefined)
    ]));
    expect(entries).toEqual([]);
  });

  test('a stub for a code system with a native provider: the provider\'s version is listed, not the stub\'s', async () => {
    const entries = await list(provider(
      [cs('http://snomed.info/sct', 'http://snomed.info/sct/900000000000207008/version/20200131', 'not-present')],
      [factory('http://snomed.info/sct', 'http://snomed.info/sct/900000000000207008/version/20260501')]
    ));
    expect(entries).toHaveLength(1);
    expect(entries[0].uri).toBe('http://snomed.info/sct');
    expect(entries[0].content).toBe('complete');
    expect(entries[0].version.map(v => v.code)).toEqual(['http://snomed.info/sct/900000000000207008/version/20260501']);
  });

  test('versions are listed only if they are supported, and content is the best of them', async () => {
    const entries = await list(provider([
      cs('http://example.org/multi', '1', 'fragment'),
      cs('http://example.org/multi', '2', 'not-present'),
      cs('http://example.org/multi', '3', 'complete'),
      cs('http://example.org/multi', '4', 'fragment')
    ]));
    expect(entries).toHaveLength(1);
    expect(entries[0].version.map(v => v.code)).toEqual(['1', '3', '4']);
    expect(entries[0].content).toBe('complete');
  });
});
