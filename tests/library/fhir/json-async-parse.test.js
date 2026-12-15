// JSON parsed a piece at a time (library/fhir/json-async-parse.js): the value JSON.parse gives,
// letting other work run, for big request bodies.

const fs = require('fs');
const path = require('path');
const asyncParse = require('../../../library/fhir/json-async-parse');
const fhirJson = require('../../../library/fhir/fhir-json');

const { parseJsonAsync, decodeUtf8Async } = asyncParse;
const noPause = async () => {};
const SLICE = asyncParse.SLICE;
const CHUNK = fhirJson.DUPLICATE_SCAN_CHUNK;
const DECODE = asyncParse.DECODE_CHUNK;

afterEach(() => {
  asyncParse.SLICE = SLICE;
  asyncParse.DECODE_CHUNK = DECODE;
  fhirJson.DUPLICATE_SCAN_CHUNK = CHUNK;
});

// JSON with something of everything, nested, in about n items
function sample(n) {
  const items = [];
  for (let i = 0; i < n; i++) {
    items.push({
      code: 'c' + i, display: `名稱 ${i} é "quoted" \\ /slash\n\t\u0001`, n: [0, -0, 1.10, -2.5e-3, 1e21, 12345678901234567890][i % 6],
      flags: [true, false, null], empty: {}, none: [], nested: i % 7 ? undefined : { deeper: [[[]], [{}], { a: [1, { b: 'c' }] }] }
    });
  }
  return { resourceType: 'CodeSystem', url: 'http://example.org', concept: items, text: { div: '<div>' + 'x'.repeat(n * 20) + '</div>' } };
}

describe('parseJsonAsync', () => {
  test('gives what JSON.parse gives, however the text is laid out', async () => {
    for (const slice of [16, 100, 1000, SLICE]) {
      asyncParse.SLICE = slice;
      for (const text of [JSON.stringify(sample(300)), JSON.stringify(sample(300), null, 2), ` \n${JSON.stringify(sample(50), null, '\t')}\r\n `,
        '[]', '{}', '"just a string"', '12.50', 'null', '[[],{},[{}],{"a":[]}]', ' [ 1 , 2 , { "a" : [ 3 ] } ] ']) {
        const { value, duplicates } = await parseJsonAsync(text, { pause: noPause });
        expect(value).toEqual(JSON.parse(text));
        expect(duplicates).toEqual([]);
      }
    }
  });

  test('gives what JSON.parse gives for the JSON in the test fixtures', async () => {
    asyncParse.SLICE = 64;
    const dir = path.join(__dirname, '..', '..', 'tx', 'fixtures');
    const files = fs.readdirSync(dir, { recursive: true }).filter(f => String(f).endsWith('.json')).slice(0, 100);
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const text = fs.readFileSync(path.join(dir, String(f)), 'utf8');
      let expected;
      try {
        expected = JSON.parse(text);
      } catch (e) {
        await expect(parseJsonAsync(text, { pause: noPause, duplicates: false })).rejects.toThrow(SyntaxError);
        continue;
      }
      expect((await parseJsonAsync(text, { pause: noPause, duplicates: false })).value).toEqual(expected);
    }
  });

  test('a property named __proto__ is an own property, as JSON.parse makes it', async () => {
    asyncParse.SLICE = 8;
    const text = '{"__proto__":{"polluted":true},"a":[{"__proto__":[1]}]}';
    const { value } = await parseJsonAsync(text, { pause: noPause, duplicates: false });
    expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
    expect(Object.keys(value)).toEqual(['__proto__', 'a']);
    expect(value.polluted).toBeUndefined();
    expect(({}).polluted).toBeUndefined();
    expect(JSON.stringify(value)).toBe(JSON.stringify(JSON.parse(text)));
  });

  test('finds the properties given twice, as findDuplicates does, and keeps the last, as JSON.parse does', async () => {
    asyncParse.SLICE = 20;
    const text = '{"a":1,"b":[{"x":1,"x":2},{"y":"long enough to be sliced, this"}],"a":3}';
    const { value, duplicates } = await parseJsonAsync(text, { pause: noPause });
    expect(value).toEqual(JSON.parse(text));
    expect(duplicates).toEqual(fhirJson.findDuplicates(text));
    expect(duplicates.map(d => d.name).sort()).toEqual(['a', 'x']);
    // not looked for
    expect((await parseJsonAsync(text, { pause: noPause, duplicates: false })).duplicates).toEqual([]);
  });

  test('refuses what JSON.parse refuses, saying where', async () => {
    for (const slice of [4, SLICE]) {
      asyncParse.SLICE = slice;
      for (const text of ['', '   ', '{', '[1,]', '{"a":1,}', '{"a" 1}', '[1 2]', '{"a":1}x', '"abc', '{a:1}', '[01]', '{"a":[1,2,3}',
        '[1,2,3]]', '{"a":"b"', '[tru]', '{"a":1 "b":2}', '{"a":{"b":{"c":[1,2,,3]}}}']) {
        expect(() => JSON.parse(text)).toThrow(SyntaxError);
        const e = await parseJsonAsync(text, { pause: noPause }).then(() => null, err => err);
        expect([text, e instanceof SyntaxError]).toEqual([text, true]);
        expect(e.message).toMatch(/position \d+/);
      }
    }
  });

  test('pauses through the scan and through the parse', async () => {
    asyncParse.SLICE = 1000;
    fhirJson.DUPLICATE_SCAN_CHUNK = 10000;
    const text = JSON.stringify(sample(2000));
    let pauses = 0;
    const { value } = await parseJsonAsync(text, { pause: async () => { pauses++; } });
    expect(value).toEqual(JSON.parse(text));
    // the scan: one a chunk; the parse: one a slice or so
    expect(pauses).toBeGreaterThanOrEqual(Math.floor(text.length / 10000) + Math.floor(text.length / 2000));
  });

  test('by default with setImmediate, so other work runs in the middle', async () => {
    const text = JSON.stringify(sample(20000));
    const order = [];
    setImmediate(() => order.push('other'));
    await parseJsonAsync(text).then(() => order.push('parsed'));
    expect(order).toEqual(['other', 'parsed']);
  });
});

describe('decodeUtf8Async', () => {
  test('decodes a piece at a time, with characters split across the pieces', async () => {
    const text = '台灣 é 😀 '.repeat(5000);
    const buf = Buffer.from(text, 'utf8');
    for (const chunk of [1, 2, 3, 7, 1000]) {
      asyncParse.DECODE_CHUNK = chunk;
      let pauses = 0;
      const got = await decodeUtf8Async(buf, async () => { pauses++; });
      expect(got).toBe(text);
      if (chunk === 1000) {
        expect(pauses).toBe(Math.ceil(buf.length / 1000));
      }
    }
  });
});
