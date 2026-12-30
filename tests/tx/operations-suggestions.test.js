/**
 * The operations page (op.html) asks for the value set urls containing what's typed
 * (workers/operations.js valueSetSuggestions, GET op-value-sets): it carried every value set url,
 * 3.4 MB and 1.6 s on tx.fhir.org (2026-12), reading 41,000 urls in one message
 */

const { OperationsWorker, valueSetSuggestions } = require('../../tx/workers/operations');

function provider(urls) {
  return { listAllValueSets: jest.fn(async () => urls) };
}

describe('the operations page\'s value set suggestions', () => {
  afterEach(() => jest.useRealTimers());

  test('the urls containing the text, in any case, 50 at most, each once', async () => {
    const urls = [];
    for (let i = 0; i < 120; i++) urls.push(`http://example.org/ValueSet/vs-${i}`);
    urls.push('http://hl7.org/fhir/ValueSet/Administrative-Gender', 'http://hl7.org/fhir/ValueSet/administrative-gender', 'http://hl7.org/fhir/ValueSet/administrative-gender');
    const p = provider(urls);
    expect(await valueSetSuggestions(p, 'GENDER')).toEqual(['http://hl7.org/fhir/ValueSet/Administrative-Gender', 'http://hl7.org/fhir/ValueSet/administrative-gender']);
    expect((await valueSetSuggestions(p, 'example.org')).length).toBe(50);
    expect(await valueSetSuggestions(p, 'vs-11')).toEqual(['http://example.org/ValueSet/vs-11', 'http://example.org/ValueSet/vs-110', 'http://example.org/ValueSet/vs-111',
      'http://example.org/ValueSet/vs-112', 'http://example.org/ValueSet/vs-113', 'http://example.org/ValueSet/vs-114', 'http://example.org/ValueSet/vs-115',
      'http://example.org/ValueSet/vs-116', 'http://example.org/ValueSet/vs-117', 'http://example.org/ValueSet/vs-118', 'http://example.org/ValueSet/vs-119']);
    expect(await valueSetSuggestions(p, 'nothing like it')).toEqual([]);
    // fewer than 2 characters: none, and nothing read
    const q = provider(urls);
    expect(await valueSetSuggestions(q, 'g')).toEqual([]);
    expect(await valueSetSuggestions(q, '')).toEqual([]);
    expect(q.listAllValueSets).not.toHaveBeenCalled();
  });

  test('the urls are read once in 5 minutes, by the requests that want them together', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick'] });
    const p = provider(['http://example.org/ValueSet/a', 'http://example.org/ValueSet/b']);
    await Promise.all([valueSetSuggestions(p, 'example'), valueSetSuggestions(p, 'Set/a'), valueSetSuggestions(p, 'Set/b')]);
    await valueSetSuggestions(p, 'example');
    expect(p.listAllValueSets).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(5 * 60 * 1000 + 1);
    await valueSetSuggestions(p, 'example');
    expect(p.listAllValueSets).toHaveBeenCalledTimes(2);
  });

  test('a failure to read them is not kept', async () => {
    const p = { listAllValueSets: jest.fn().mockRejectedValueOnce(new Error('busy')).mockResolvedValue(['http://example.org/ValueSet/a']) };
    await expect(valueSetSuggestions(p, 'example')).rejects.toThrow('busy');
    expect(await valueSetSuggestions(p, 'example')).toEqual(['http://example.org/ValueSet/a']);
  });

  test('the page itself carries no value sets, and reads none', async () => {
    const p = provider(['http://example.org/ValueSet/a']);
    const worker = Object.create(OperationsWorker.prototype);
    worker.provider = p;
    const res = { json: jest.fn() };
    await worker.handle({}, res);
    expect(res.json).toHaveBeenCalledWith({ resourceType: 'Operations' });
    expect(p.listAllValueSets).not.toHaveBeenCalled();
  });
});
