/**
 * Triage tier B (Dec 2026): smaller bugs and edge cases in the tx operations - each describe block
 * is one item (B1, B2...), with what was decided for it.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const G = 'http://hl7.org/fhir/administrative-gender';

describe('triage tier B', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json({ limit: '10mb' }));
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'triage-library.yaml'),
      endpoints: [{ path: '/tx/r5', fhirVersion: '5.0', context: null }]
    }, app);
  });

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  const post = (op, parameter) => request(app).post('/tx/r5/' + op).set('Content-Type', 'application/json')
    .send({ resourceType: 'Parameters', parameter });
  const msgId = (res) => {
    const issue = (res.body.issue || [])[0] || {};
    const ext = (issue.extension || []).find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id');
    return ext ? ext.valueString : null;
  };
  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);

  // B1: a value that isn't what its value[x] says it is, or a parameter with a value of the wrong
  // kind: a 400, not a crash, and not an answer that echoes invalid content
  describe('B1 parameter value types', () => {
    test('url as a valueInteger: 400', async () => {
      const res = await post('ValueSet/$expand', [{ name: 'url', valueInteger: 123 }]);
      expect(res.status).toBe(400);
      expect(res.body.resourceType).toBe('OperationOutcome');
      expect(msgId(res)).toBe('TX_PARAM_WRONG_TYPE');
      expect(res.body.issue[0].expression).toEqual(['Parameters.parameter[0]']);
      expect(res.body.issue[0].details.text).toMatch(/'url'/);
    });

    test('code as a valueInteger: 400, not valueCode: 42 in the answer', async () => {
      const res = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: G }, { name: 'code', valueInteger: 42 }]);
      expect(res.status).toBe(400);
      expect(msgId(res)).toBe('TX_PARAM_WRONG_TYPE');
      expect(res.body.issue[0].expression).toEqual(['Parameters.parameter[1]']);
    });

    test('valueCode: 42 (not valid JSON for a code): 400', async () => {
      const res = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: G }, { name: 'code', valueCode: 42 }]);
      expect(res.status).toBe(400);
      expect(msgId(res)).toBe('TX_PARAM_INVALID_VALUE');
    });

    test('valueBoolean: "yes": 400', async () => {
      const res = await post('ValueSet/$expand', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
        { name: 'activeOnly', valueBoolean: 'yes' }]);
      expect(res.status).toBe(400);
      expect(msgId(res)).toBe('TX_PARAM_INVALID_VALUE');
    });

    test('an invalid value in a part: 400, with the part\'s path', async () => {
      const res = await post('ValueSet/$expand', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
        { name: 'x-thing', part: [{ name: 'a', valueInteger: 1.5 }] }]);
      expect(res.status).toBe(400);
      expect(res.body.issue[0].expression).toEqual(['Parameters.parameter[1].part[0]']);
    });

    test('count as a string of digits is fine; as other text it is not', async () => {
      const ok = await post('ValueSet/$expand', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
        { name: 'count', valueString: '2' }]);
      expect(ok.status).toBe(200);
      const bad = await post('ValueSet/$expand', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
        { name: 'count', valueString: 'two' }]);
      expect(bad.status).toBe(400);
      expect(msgId(bad)).toBe('TX_PARAM_WRONG_TYPE');
    });

    test('GET: code=true is the code "true", not a boolean', async () => {
      const res = await request(app).get('/tx/r5/CodeSystem/$validate-code').query({ url: G, code: 'true' });
      expect(res.status).toBe(200);
      expect(param(res, 'result').valueBoolean).toBe(false);
      expect(param(res, 'code').valueCode).toBe('true');
    });

    test('a parameter it doesn\'t know, with a valid value of any type, is left alone', async () => {
      const res = await post('ValueSet/$expand', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
        { name: 'x-thing', valueInteger: 3 }]);
      expect(res.status).toBe(200);
    });
  });

  // B2: a version rule is url|version: anything else is a 400 that says which parameter, and why
  describe('B2 version rules', () => {
    const VS = 'http://hl7.org/fhir/ValueSet/administrative-gender';
    for (const [name, value] of [['force-system-version', 'http://loinc.org|'], ['check-system-version', '|2.83'],
      ['force-system-version', 'http://loinc.org'], ['system-version', '|'], ['default-valueset-version', VS]]) {
      test(`${name}=${value}: 400`, async () => {
        const res = await post('ValueSet/$expand', [{ name: 'url', valueUri: VS }, { name, valueCanonical: value }]);
        expect(res.status).toBe(400);
        expect(msgId(res)).toBe('TX_PARAM_VERSION_RULE_INVALID');
        expect(res.body.issue[0].details.text).toContain(`'${name}'`);
      });
    }

    test('a version with | in it is still a version', async () => {
      const res = await post('ValueSet/$expand', [{ name: 'url', valueUri: VS }, { name: 'system-version', valueCanonical: 'http://loinc.org|a|b' }]);
      expect(res.status).toBe(200);
    });

    test('GET: count=two is a 400', async () => {
      const res = await request(app).get('/tx/r5/ValueSet/$expand').query({ url: VS, count: 'two' });
      expect(res.status).toBe(400);
      expect(msgId(res)).toBe('TX_PARAM_WRONG_TYPE');
    });
  });

  // B3: the cache-id parameter is withdrawn (the tx-ecosystem IG: servers SHOULD NOT accept it);
  // a cache-id goes in the X-Cache-Id header. A request with the parameter, wherever it is, is a
  // 400 that says so - $batch-validate-code used to ignore it, so a bad cache-id went unnoticed
  describe('B3 cache-id parameter', () => {
    const batch = (parameter) => post('CodeSystem/$batch-validate-code', parameter);
    const validation = (...parameter) => ({ name: 'validation', resource: { resourceType: 'Parameters', parameter } });

    test('$batch-validate-code with a cache-id parameter: 400', async () => {
      const res = await batch([{ name: 'cache-id', valueId: 'never-issued-id' }, { name: 'url', valueUri: G },
        validation({ name: 'code', valueCode: 'male' })]);
      expect(res.status).toBe(400);
      expect(msgId(res)).toBe('TX_PARAM_CACHE_ID_WITHDRAWN');
      expect(res.body.issue[0].code).toBe('not-supported');
      expect(res.body.issue[0].expression).toEqual(['Parameters.parameter[0]']);
      expect(res.body.issue[0].details.text).toMatch(/X-Cache-Id/);
    });

    test('in a batch\'s validation entry: 400', async () => {
      const res = await batch([{ name: 'url', valueUri: G },
        validation({ name: 'code', valueCode: 'male' }, { name: 'cache-id', valueString: 'x' })]);
      expect(res.status).toBe(400);
      expect(msgId(res)).toBe('TX_PARAM_CACHE_ID_WITHDRAWN');
      expect(res.body.issue[0].expression).toEqual(['Parameters.parameter[1].resource.parameter[1]']);
    });

    test.each(['CodeSystem/$validate-code', 'ValueSet/$expand', 'CodeSystem/$lookup'])('%s with a cache-id parameter: 400', async (op) => {
      const res = await post(op, [{ name: 'system', valueUri: G }, { name: 'code', valueCode: 'male' }, { name: 'cache-id', valueId: 'abc' }]);
      expect(res.status).toBe(400);
      expect(msgId(res)).toBe('TX_PARAM_CACHE_ID_WITHDRAWN');
    });

    test('in the query: 400', async () => {
      const res = await request(app).get('/tx/r5/CodeSystem/$lookup').query({ system: G, code: 'male', 'cache-id': 'abc' });
      expect(res.status).toBe(400);
      expect(msgId(res)).toBe('TX_PARAM_CACHE_ID_WITHDRAWN');
    });

    test('a never-issued cache-id in the X-Cache-Id header on $batch-validate-code is the coded unknown-cache error', async () => {
      const res = await request(app).post('/tx/r5/CodeSystem/$batch-validate-code').set('Content-Type', 'application/json')
        .set('X-Cache-Id', 'never-issued-id')
        .send({ resourceType: 'Parameters', parameter: [{ name: 'url', valueUri: G }, validation({ name: 'code', valueCode: 'male' })] });
      expect(res.status).toBe(404);
      expect(JSON.stringify(res.body)).toMatch(/cache-id-unknown/);
    });
  });

  // B4: valueset-unclosed is 0..1: once on the expansion, with one reason, however many includes
  // (here, two of a fragment) make it unclosed
  describe('B4 valueset-unclosed once', () => {
    const UNCLOSED = 'http://hl7.org/fhir/StructureDefinition/valueset-unclosed';
    const REASON = UNCLOSED + '-reason';
    const frag = { resourceType: 'CodeSystem', url: 'http://example.org/cs/frag', version: '1.0', status: 'active', content: 'fragment',
      concept: [{ code: 'A', display: 'A' }, { code: 'B', display: 'B' }] };
    const exts = (res, url) => ((res.body.expansion || {}).extension || []).filter(e => e.url === url);

    test('two includes of a fragment: one unclosed, one reason', async () => {
      const res = await post('ValueSet/$expand', [
        { name: 'valueSet', resource: { resourceType: 'ValueSet', url: 'http://example.org/vs/frag', status: 'active', compose: { include: [
          { system: frag.url, concept: [{ code: 'A' }] }, { system: frag.url, concept: [{ code: 'B' }] }] } } },
        { name: 'tx-resource', resource: frag }]);
      expect(res.status).toBe(200);
      expect(exts(res, UNCLOSED)).toEqual([{ url: UNCLOSED, valueBoolean: true }]);
      expect(exts(res, REASON)).toHaveLength(1);
      expect(exts(res, REASON)[0].valueString).toMatch(/fragment of the code system http:\/\/example.org\/cs\/frag$/);
    });

    test('a fragment and another fragment: one reason, naming both', async () => {
      const frag2 = { ...frag, url: 'http://example.org/cs/frag2' };
      const res = await post('ValueSet/$expand', [
        { name: 'valueSet', resource: { resourceType: 'ValueSet', url: 'http://example.org/vs/frag2', status: 'active', compose: { include: [
          { system: frag.url }, { system: frag2.url }] } } },
        { name: 'tx-resource', resource: frag }, { name: 'tx-resource', resource: frag2 }]);
      expect(res.status).toBe(200);
      expect(exts(res, UNCLOSED)).toHaveLength(1);
      expect(exts(res, REASON)).toHaveLength(1);
      expect(exts(res, REASON)[0].valueString).toMatch(/cs\/frag; .*cs\/frag2/);
    });
  });

  // B5: a media type is what the RFC 9110 section 8.3.1 (RFC 2045 section 5.1) grammar says it is -
  // anything else is invalid. A ';' in a quoted value is part of the value
  describe('B5 media type grammar', () => {
    const { MimeTypeConcept } = require('../../tx/cs/cs-mimetypes');

    test.each([
      ['an empty parameter name', 'text/plain; =v'],
      ['a parameter with no value', 'text/plain; foo='],
      ['a parameter with no =', 'text/plain; foo'],
      ['an unclosed quoted string', 'text/plain; foo="a;b'],
      ['a bad escape at the end of a quoted string', 'text/plain; foo="a\\'],
      ['a control character in a quoted string', 'text/plain; foo="a\u0001b"'],
      ['space around the /', 'text /plain'],
      ['space around the =', 'text/plain; foo = bar'],
      ['leading whitespace', ' text/plain'],
      ['trailing whitespace', 'text/plain '],
      ['trailing whitespace after a ;', 'text/plain; '],
      ['no subtype', 'text/'],
      ['no type', '/plain'],
      ['no /', 'text'],
      ['two /', 'text/plain/x'],
      ['a tspecial in the subtype', 'text/pl@in'],
      ['a tspecial in a parameter name', 'text/plain; f(o)o=bar'],
      ['an unquoted value with a tspecial', 'application/fhir+json; profile=http://example.org/X'],
      ['an unquoted value with a space', 'text/plain; foo=a b'],
      ['something after a quoted value', 'text/plain; foo="a"b'],
      ['a ; missing between parameters', 'text/plain; a=b c=d']
    ])('%s: invalid', (_label, code) => {
      expect(new MimeTypeConcept(code).isValid()).toBe(false);
    });

    test.each([
      ['a quoted value with a ;', 'text/plain; foo="a;b"', 'text/plain; foo="a;b"', 'a;b'],
      ['a quoted value with an escaped quote', 'text/plain; foo="a\\"b"', 'text/plain; foo="a\\"b"', 'a"b'],
      ['an empty quoted value', 'text/plain; foo=""', 'text/plain; foo=""', ''],
      ['a quoted URI', 'application/fhir+json; profile="http://example.org/X"', 'application/fhir+json; profile="http://example.org/X"', 'http://example.org/X'],
      ['no space after the ;', 'text/plain;foo=bar', 'text/plain; foo=bar', 'bar'],
      ['space before the ;', 'text/plain ;foo=bar', 'text/plain; foo=bar', 'bar'],
      ['an empty parameter', 'text/plain;; foo=bar', 'text/plain; foo=bar', 'bar'],
      ['every tchar', "a!#$%&'*+-.^_`|~1/b", "a!#$%&'*+-.^_`|~1/b", undefined]
    ])('%s: valid', (_label, code, normal, foo) => {
      const c = new MimeTypeConcept(code);
      expect(c.isValid()).toBe(true);
      expect(c.normalized).toBe(normal);
      expect(c.mimeType.params.get('foo') ?? c.mimeType.params.get('profile')).toBe(foo);
    });

    test('a quoted ; does not split the parameter: the parameters sort as two, not three', () => {
      expect(new MimeTypeConcept('text/plain; z="a;b=c"; a=1').normalized).toBe('text/plain; a=1; z="a;b=c"');
    });
  });

  describe('B5 media type grammar, in $validate-code', () => {
    const v = (code) => post('CodeSystem/$validate-code', [{ name: 'url', valueUri: 'urn:ietf:bcp:13' }, { name: 'code', valueCode: code }]);

    test('an empty parameter name: not valid, and the issue says where', async () => {
      const res = await v('text/plain; =v');
      expect(param(res, 'result').valueBoolean).toBe(false);
      const texts = param(res, 'issues').resource.issue.map(i => i.details.text);
      expect(texts).toContain("The code 'text/plain; =v' isn't a valid media type (RFC 9110 section 8.3.1): the error is at character 13");
    });

    test('a ; in a quoted value: valid, and the normal form sorts the two parameters', async () => {
      const res = await v('text/plain; z="a;b=c"; a=1');
      expect(param(res, 'result').valueBoolean).toBe(true);
      expect(param(res, 'normalized-code').valueCode).toBe('text/plain; a=1; z="a;b=c"');
    });
  });

  // B7: the ECL grammar - a dotted attribute needs no spaces around the '.' (a number with a decimal
  // point only comes after '#'); and an exclusion has one expression on each side, so a chain of
  // MINUS needs brackets (AND and OR chain)
  describe('B7 ECL grammar', () => {
    const { ECLLexer, ECLParser, ECLTokenType, ECLNodeType } = require('../../tx/sct/ecl');
    const parse = (text) => new ECLParser(new ECLLexer(text).tokenize()).parse();
    const types = (text) => new ECLLexer(text).tokenize().map(t => t.type);

    test.each(['<<125605004.363698007', '<< 125605004 . 363698007', '<<125605004 .363698007', '<<125605004. 363698007'])('%s is a dotted attribute', (text) => {
      expect(types(text)).not.toContain(ECLTokenType.DECIMAL);
      const ast = parse(text);
      expect(ast.type).toBe(ECLNodeType.DOTTED_EXPRESSION_CONSTRAINT);
      expect(JSON.stringify(ast)).toMatch(/363698007/);
    });

    test('a chained dot: <<A.B.C', () => {
      expect(JSON.stringify(parse('<<125605004.363698007.272741003'))).toMatch(/272741003/);
    });

    test('a decimal after #: still a number', () => {
      expect(types('< 763158003 : 1142135004 = #1.5')).toContain(ECLTokenType.DECIMAL);
      expect(types('< 763158003 : 1142135004 > #-0.25')).toContain(ECLTokenType.DECIMAL);
      expect(JSON.stringify(parse('< 763158003 : 1142135004 >= #2.75'))).toMatch(/"2\.75"/);
    });

    test('A MINUS B MINUS C is refused; with brackets, it\'s fine', () => {
      expect(() => parse('<<125605004 MINUS <<71620000 MINUS <<263225007')).toThrow(/MINUS/);
      expect(() => parse('(<<125605004 MINUS <<71620000) MINUS <<263225007')).not.toThrow();
      expect(() => parse('<<125605004 MINUS (<<71620000 MINUS <<263225007)')).not.toThrow();
      expect(() => parse('<<125605004 MINUS <<71620000')).not.toThrow();
    });

    test('AND and OR still chain', () => {
      expect(() => parse('<<125605004 AND <<71620000 AND <<263225007')).not.toThrow();
      expect(() => parse('<<125605004 OR <<71620000 OR <<263225007')).not.toThrow();
      expect(() => parse('<<125605004, <<71620000, <<263225007')).not.toThrow();
    });
  });

  // the SNOMED CT test edition as a sqlite-v2 file, built once for B8 and B9
  let sctDir = null;
  let sctFactory = null;
  async function sctTestEdition(op) {
    if (!sctFactory) {
      const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');
      const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
      sctDir = tmpDir('triage-b-sct-');
      sctFactory = new SnomedV2Factory(op.i18n, await importSnomedTestEdition(sctDir));
      await sctFactory.load();
    }
    return sctFactory;
  }
  afterAll(() => {
    if (sctFactory) sctFactory.store.close();
    if (sctDir) require('fs').rmSync(sctDir, { recursive: true, force: true });
  });

  // B8: a single concept written as an expression - with a term, or a definition status - has a
  // normal form: the concept id, with <<< if it was given (<<< X is a subtype of X, not X)
  describe('B8 SNOMED CT simple expressions are normalised', () => {
    const { OperationContext } = require('../../tx/operation-context');
    const { TestUtilities } = require('../test-utilities');

    test.each([
      ['64572001', '64572001'], ['64572001|Disease|', '64572001'], ['64572001 |Disease|', '64572001'],
      ['===64572001', '64572001'], ['=== 64572001 |Disease|', '64572001'], ['<<<64572001', '<<<64572001'], ['<<< 64572001 |Disease|', '<<<64572001'],
      ['64572001|Disease|:{363698007|Finding site|=39057004}', '64572001:{363698007=39057004}'],
      ['<<<64572001:{363698007=39057004}', '<<<64572001:{363698007=39057004}'],
      ['===64572001:{363698007=39057004}', '64572001:{363698007=39057004}']
    ])('%s: %s', async (code, normal) => {
      const op = new OperationContext('en', await TestUtilities.loadTranslations());
      const p = await (await sctTestEdition(op)).build(op, []);
      const r = await p.locate(code);
      expect(r.context).toBeTruthy();
      expect(await p.code(r.context)).toBe(normal);
    });
  });

  // B9: a post-coordinated expression's $lookup gives the refinement's attributes as properties only
  // when they're asked for - or when no property is asked for
  describe('B9 SNOMED CT expression lookup properties', () => {
    const { OperationContext } = require('../../tx/operation-context');
    const { TestUtilities } = require('../test-utilities');
    const EXPR = '64572001:{363698007=39057004}';

    const lookup = async (props) => {
      const op = new OperationContext('en', await TestUtilities.loadTranslations());
      const p = await (await sctTestEdition(op)).build(op, []);
      const r = await p.locate(EXPR);
      const params = [];
      await p.extendLookup(r.context, props, params);
      return params.filter(x => x.name === 'property').map(x => x.part.find(y => y.name === 'code').valueCode);
    };

    test('property=normalForm: the normal form, not the finding site', async () => {
      expect(await lookup(['normalForm'])).toEqual(['normalForm']);
    });
    test('property=363698007: the finding site', async () => {
      expect(await lookup(['363698007'])).toEqual(['363698007']);
    });
    test('no property asked for, or *: the finding site', async () => {
      expect(await lookup([])).toContain('363698007');
      expect(await lookup(['*'])).toContain('363698007');
    });
  });

  // B10: a display for a code that has no display, only other designations (synonyms), that is none
  // of them: the message says there's no known display, and what the code has - on every path
  // (tx-ecosystem no-display suite)
  describe('B10 no known display', () => {
    const CS = { resourceType: 'CodeSystem', url: 'http://example.org/cs/syn', version: '1.0', status: 'active', content: 'complete',
      concept: [{ code: 'SYN', designation: [{ language: 'de', use: { system: 'http://snomed.info/sct', code: '900000000000013009' }, value: 'Deutsches Synonym' }] },
        { code: 'SYN3', designation: [{ language: 'de', use: { system: 'http://snomed.info/sct', code: '900000000000013009' }, value: 'Drittes Synonym' }] }] };
    const VS = { resourceType: 'ValueSet', url: 'http://example.org/vs/syn', status: 'active', compose: { include: [{ system: CS.url, concept: [{ code: 'SYN' }] }] } };
    const res = (op, params) => post(op, [...params, { name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: VS }]);
    const NO_DISPLAY = "Wrong Display Name 'Wrong' for http://example.org/cs/syn#SYN. There is no known display for this code (for the language(s) '--'), only the designation 'Deutsches Synonym' (de)";
    const coding = (code, display) => ({ system: CS.url, code, display });

    test.each([
      ['CodeSystem, code', 'CodeSystem/$validate-code', [{ name: 'url', valueUri: CS.url }, { name: 'code', valueCode: 'SYN' }, { name: 'display', valueString: 'Wrong' }], 'display'],
      ['CodeSystem, Coding', 'CodeSystem/$validate-code', [{ name: 'coding', valueCoding: coding('SYN', 'Wrong') }], 'Coding.display'],
      ['CodeSystem, CodeableConcept', 'CodeSystem/$validate-code', [{ name: 'codeableConcept', valueCodeableConcept: { coding: [coding('SYN', 'Wrong')] } }], 'CodeableConcept.coding[0].display'],
      ['ValueSet, code', 'ValueSet/$validate-code', [{ name: 'url', valueUri: VS.url }, { name: 'system', valueUri: CS.url }, { name: 'code', valueCode: 'SYN' }, { name: 'display', valueString: 'Wrong' }], 'display'],
      ['ValueSet, Coding', 'ValueSet/$validate-code', [{ name: 'url', valueUri: VS.url }, { name: 'coding', valueCoding: coding('SYN', 'Wrong') }], 'Coding.display'],
      ['ValueSet, CodeableConcept', 'ValueSet/$validate-code', [{ name: 'url', valueUri: VS.url }, { name: 'codeableConcept', valueCodeableConcept: { coding: [coding('SYN', 'Wrong')] } }], 'CodeableConcept.coding[0].display']
    ])('%s: not valid, and the message says there is no known display', async (_label, op, params, expression) => {
      const r = await res(op, params);
      expect(r.status).toBe(200);
      expect(param(r, 'result').valueBoolean).toBe(false);
      expect(param(r, 'message').valueString).toBe(NO_DISPLAY);
      const issue = param(r, 'issues').resource.issue[0];
      expect([issue.severity, issue.extension[0].valueString, issue.expression]).toEqual(['error', 'NO_KNOWN_DISPLAY', [expression]]);
    });

    test('a code that is not in the value set: the same message about its display', async () => {
      const r = await res('ValueSet/$validate-code', [{ name: 'url', valueUri: VS.url }, { name: 'coding', valueCoding: coding('SYN3', 'Wrong') }]);
      expect(param(r, 'result').valueBoolean).toBe(false);
      expect(param(r, 'issues').resource.issue.map(i => i.extension[0].valueString)).toContain('NO_KNOWN_DISPLAY');
    });

    test('lenient-display-validation: a warning, and valid', async () => {
      const r = await res('CodeSystem/$validate-code', [{ name: 'coding', valueCoding: coding('SYN', 'Wrong') }, { name: 'lenient-display-validation', valueBoolean: true }]);
      expect(param(r, 'result').valueBoolean).toBe(true);
      expect(param(r, 'issues').resource.issue[0].severity).toBe('warning');
    });

    test('the synonym as the display: valid', async () => {
      const r = await res('CodeSystem/$validate-code', [{ name: 'coding', valueCoding: coding('SYN', 'Deutsches Synonym') }]);
      expect(param(r, 'result').valueBoolean).toBe(true);
      expect(param(r, 'issues')).toBeUndefined();
    });
  });

  // B11: a designation whose use is designation-usage#display is a display: valid as one, and among
  // the valid displays a wrong display is told about (tx-ecosystem designation-display suite)
  describe('B11 designation-usage#display', () => {
    const CS = { resourceType: 'CodeSystem', url: 'http://example.org/cs/du', version: '1.0', status: 'active', content: 'complete',
      concept: [{ code: 'B', display: 'Beta', designation: [{ use: { system: 'http://terminology.hl7.org/CodeSystem/designation-usage', code: 'display' }, value: 'Beta alt' }] }] };
    const v = (display) => post('CodeSystem/$validate-code', [{ name: 'url', valueUri: CS.url }, { name: 'code', valueCode: 'B' }, { name: 'display', valueString: display }, { name: 'tx-resource', resource: CS }]);

    test('a wrong display: both are named', async () => {
      const r = await v('Wrong');
      expect(param(r, 'result').valueBoolean).toBe(false);
      expect(param(r, 'message').valueString).toBe("Wrong Display Name 'Wrong' for http://example.org/cs/du#B. Valid display is one of 2 choices: 'Beta' or 'Beta alt' (for the language(s) '--')");
    });
    test('the designation as the display: valid', async () => {
      expect(param(await v('Beta alt'), 'result').valueBoolean).toBe(true);
    });
  });

  // B13: a code that isn't in a fragment code system with no version: no version 'null' in the message
  describe('B13 fragment with no version', () => {
    const FRAG = { resourceType: 'CodeSystem', url: 'http://example.org/cs/frag', status: 'active', content: 'fragment', concept: [{ code: 'A', display: 'A' }] };
    test.each([
      ['code', [{ name: 'url', valueUri: FRAG.url }, { name: 'code', valueCode: 'NOPE' }]],
      ['Coding', [{ name: 'coding', valueCoding: { system: FRAG.url, code: 'NOPE' } }]],
      ['CodeableConcept', [{ name: 'codeableConcept', valueCodeableConcept: { coding: [{ system: FRAG.url, code: 'NOPE' }] } }]]
    ])('%s', async (_label, params) => {
      const r = await post('CodeSystem/$validate-code', [...params, { name: 'tx-resource', resource: FRAG }]);
      const issue = param(r, 'issues').resource.issue.find(i => i.extension && i.extension[0].valueString.startsWith('UNKNOWN_CODE_IN_FRAGMENT'));
      expect(issue.extension[0].valueString).toBe('UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION');
      expect(issue.details.text).toBe("Unknown Code 'NOPE' in the CodeSystem 'http://example.org/cs/frag' - note that the code system is labeled as a fragment, so the code may be valid in some other fragment");
    });

    test('in a value set', async () => {
      const VS = { resourceType: 'ValueSet', url: 'http://example.org/vs/frag', status: 'active', compose: { include: [{ system: FRAG.url }] } };
      const r = await post('ValueSet/$validate-code', [{ name: 'url', valueUri: VS.url }, { name: 'coding', valueCoding: { system: FRAG.url, code: 'NOPE' } },
        { name: 'tx-resource', resource: FRAG }, { name: 'tx-resource', resource: VS }]);
      expect(JSON.stringify(r.body)).not.toMatch(/version 'null'|version ''/);
      expect(JSON.stringify(r.body)).toMatch(/UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION/);
    });

    test('with a version: as before', async () => {
      const r = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: FRAG.url }, { name: 'code', valueCode: 'NOPE' }, { name: 'tx-resource', resource: { ...FRAG, version: '2' } }]);
      expect(JSON.stringify(r.body)).toMatch(/in the CodeSystem 'http:\/\/example.org\/cs\/frag' version '2' - note/);
    });
  });

  // B14: UCUM's unit 1: its display isn't listed twice
  describe('B14 UCUM 1', () => {
    test('a wrong display for 1: one valid display', async () => {
      const r = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: 'http://unitsofmeasure.org' }, { name: 'code', valueCode: '1' }, { name: 'display', valueString: 'milligram' }]);
      expect(param(r, 'message').valueString).toBe("Wrong Display Name 'milligram' for http://unitsofmeasure.org#1. Valid display is '1' (en) (for the language(s) '--')");
    });
    test('mg: the code, and its analysis', async () => {
      const r = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: 'http://unitsofmeasure.org' }, { name: 'code', valueCode: 'mg' }, { name: 'display', valueString: 'Wrong' }]);
      expect(param(r, 'message').valueString).toMatch(/'mg' \(en\)/);
    });
  });

  // B15: an expansion with more than one version of a code system gives every code its version -
  // the codes of an imported value set too; with one version of each, no code has one
  describe('B15 versions of imported codes', () => {
    const cs = (version, code) => ({ resourceType: 'CodeSystem', url: 'http://example.org/cs/mix', version, status: 'active', content: 'complete', concept: [{ code, display: code }] });
    const expand = (include) => post('ValueSet/$expand', [{ name: 'valueSet', resource: { resourceType: 'ValueSet', url: 'http://example.org/vs/mix', status: 'active', compose: { include } } },
      { name: 'tx-resource', resource: cs('1', 'a') }, { name: 'tx-resource', resource: cs('2', 'b') }]);
    const G = { valueSet: ['http://hl7.org/fhir/ValueSet/administrative-gender'] };

    test('two versions, and an import: every code has its version', async () => {
      const r = await expand([{ system: 'http://example.org/cs/mix', version: '1', concept: [{ code: 'a' }] }, { system: 'http://example.org/cs/mix', version: '2', concept: [{ code: 'b' }] }, G]);
      expect(r.status).toBe(200);
      const contains = r.body.expansion.contains;
      expect(contains.find(c => c.code === 'a').version).toBe('1');
      expect(contains.find(c => c.code === 'b').version).toBe('2');
      const gender = contains.filter(c => c.system === 'http://hl7.org/fhir/administrative-gender');
      expect(gender.length).toBe(4);
      expect(gender.every(c => c.version === '5.0.0')).toBe(true);
    });

    test('one version of each: no code has a version', async () => {
      const r = await expand([{ system: 'http://example.org/cs/mix', version: '1', concept: [{ code: 'a' }] }, G]);
      expect(r.body.expansion.contains.every(c => c.version === undefined)).toBe(true);
    });

    test('the imported value set\'s own expansion is unchanged afterwards', async () => {
      await expand([{ system: 'http://example.org/cs/mix', version: '1', concept: [{ code: 'a' }] }, { system: 'http://example.org/cs/mix', version: '2', concept: [{ code: 'b' }] }, G]);
      const r = await post('ValueSet/$expand', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' }]);
      expect(r.body.expansion.contains.every(c => c.version === undefined)).toBe(true);
    });
  });

  // B16: a hierarchy that is not is-a doesn't describe subsumption: $subsumes can't be tested
  // (tx-ecosystem hierarchy-meaning suite), and $closure finds no subsumption in it
  describe('B16 hierarchyMeaning', () => {
    const cs = (hierarchyMeaning) => ({ resourceType: 'CodeSystem', url: 'http://example.org/cs/part', version: '1.0', status: 'active', content: 'complete',
      ...(hierarchyMeaning ? { hierarchyMeaning } : {}), concept: [{ code: 'A', display: 'A', concept: [{ code: 'A1', display: 'A1' }] }] });
    const subsumes = (meaning) => post('CodeSystem/$subsumes', [{ name: 'system', valueUri: 'http://example.org/cs/part' }, { name: 'codeA', valueCode: 'A' },
      { name: 'codeB', valueCode: 'A1' }, { name: 'tx-resource', resource: cs(meaning) }]);

    test.each(['part-of', 'grouped-by', 'classified-with'])('%s: 422, subsumption can\'t be tested', async (meaning) => {
      const r = await subsumes(meaning);
      expect(r.status).toBe(422);
      expect(msgId(r)).toBe('SUBSUMPTION_CS_HIERARCHY_MEANING');
      expect(r.body.issue[0].details.text).toBe(`The CodeSystem 'http://example.org/cs/part|1.0' has hierarchyMeaning = ${meaning}, so its hierarchy does not describe subsumption, and subsumption cannot be tested`);
    });
    test.each([['is-a'], [null]])('%s: subsumes', async (meaning) => {
      const r = await subsumes(meaning);
      expect(r.status).toBe(200);
      expect(param(r, 'outcome').valueCode).toBe('subsumes');
    });
  });

  // B17: the generalizes filter on a code system resource: the code and its ancestors
  describe('B17 generalizes', () => {
    const CS = { resourceType: 'CodeSystem', url: 'http://example.org/cs/gen', version: '1.0', status: 'active', content: 'complete', hierarchyMeaning: 'is-a',
      concept: [{ code: 'A', display: 'A', concept: [{ code: 'A1', display: 'A1', concept: [{ code: 'A1a', display: 'A1a' }] }, { code: 'A2', display: 'A2' }] }, { code: 'B', display: 'B' }] };
    const VS = (value) => ({ resourceType: 'ValueSet', url: 'http://example.org/vs/gen', status: 'active', compose: { include: [{ system: CS.url, filter: [{ property: 'concept', op: 'generalizes', value }] }] } });

    test('$expand: the code and its ancestors', async () => {
      const r = await post('ValueSet/$expand', [{ name: 'valueSet', resource: VS('A1a') }, { name: 'tx-resource', resource: CS }]);
      expect(r.status).toBe(200);
      expect(r.body.expansion.contains.map(c => c.code).sort()).toEqual(['A', 'A1', 'A1a']);
    });
    test('a root: only itself', async () => {
      const r = await post('ValueSet/$expand', [{ name: 'valueSet', resource: VS('B') }, { name: 'tx-resource', resource: CS }]);
      expect(r.body.expansion.contains.map(c => c.code)).toEqual(['B']);
    });
    test('$validate-code: an ancestor is in, a descendant or sibling is not', async () => {
      const v = async (code) => param(await post('ValueSet/$validate-code', [{ name: 'valueSet', resource: VS('A1') }, { name: 'coding', valueCoding: { system: CS.url, code } },
        { name: 'tx-resource', resource: CS }]), 'result').valueBoolean;
      expect(await v('A')).toBe(true);
      expect(await v('A1')).toBe(true);
      expect(await v('A1a')).toBe(false);
      expect(await v('A2')).toBe(false);
    });
  });

  // B12: a code system version that is known but can't be used for codes (content example or
  // not-present) is still listed among the versions, and the list says why it can't be used
  describe('B12 known but unusable versions', () => {
    const cs = (version, content) => ({ resourceType: 'CodeSystem', url: 'http://example.org/cs/ex', version, status: 'active', content, concept: [{ code: 'A', display: 'A' }] });
    const vs = { resourceType: 'ValueSet', url: 'http://example.org/vs/ex', status: 'active', compose: { include: [{ system: 'http://example.org/cs/ex', version: '2026-01' }] } };

    test('$expand: the example version is listed, as one that can\'t be used', async () => {
      const r = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }, { name: 'tx-resource', resource: cs('2026-01', 'example') }]);
      expect(r.status).toBe(422);
      expect(r.body.issue[0].details.text).toMatch(/Valid versions: 2026-01 \(known, but its content is example, so it can't be used\)$/);
    });

    test('with a usable version as well: only the unusable one is marked', async () => {
      const r = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }, { name: 'tx-resource', resource: cs('2026-01', 'not-present') },
        { name: 'tx-resource', resource: cs('2025-01', 'complete') }]);
      expect(r.body.issue[0].details.text).toMatch(/2025-01 or 2026-01 \(known, but its content is not-present, so it can't be used\)/);
    });

    test('$validate-code: the same', async () => {
      const r = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: 'http://example.org/cs/ex' }, { name: 'version', valueString: '2026-02' },
        { name: 'code', valueCode: 'A' }, { name: 'tx-resource', resource: cs('2026-01', 'example') }]);
      expect(JSON.stringify(r.body)).toMatch(/2026-01 \(known, but its content is example, so it can't be used\)/);
    });
  });

  // B1, continued: a Coding or CodeableConcept whose elements aren't what FHIR JSON says they are
  // (a code that is a number) is a 400 too - it was accepted and echoed back
  describe('B1 types inside a Coding or CodeableConcept', () => {
    const G = 'http://hl7.org/fhir/administrative-gender';
    test.each([
      ['a Coding code that is a number', 'CodeSystem/$validate-code', [{ name: 'url', valueUri: G }, { name: 'coding', valueCoding: { system: G, code: 42 } }],
        'Parameters.parameter[1].valueCoding.code', /'coding' has the value 42 as a Coding.code, which isn't valid: a Coding.code is a JSON string/],
      ['a CodeableConcept coding\'s code and display', 'ValueSet/$validate-code', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
        { name: 'codeableConcept', valueCodeableConcept: { coding: [{ system: G, code: 42, display: 7 }] } }],
        'Parameters.parameter[1].valueCodeableConcept.coding[0].code', /CodeableConcept.coding.code/],
      ['a CodeableConcept text', 'ValueSet/$validate-code', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
        { name: 'codeableConcept', valueCodeableConcept: { text: 3, coding: [{ system: G, code: 'male' }] } }],
        'Parameters.parameter[1].valueCodeableConcept.text', /CodeableConcept.text/],
      ['coding that isn\'t an array', 'ValueSet/$validate-code', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
        { name: 'codeableConcept', valueCodeableConcept: { coding: { system: G, code: 'male' } } }],
        'Parameters.parameter[1].valueCodeableConcept.coding', /a CodeableConcept.coding is a JSON array/],
      ['userSelected that isn\'t a boolean', 'CodeSystem/$validate-code', [{ name: 'coding', valueCoding: { system: G, code: 'male', userSelected: 'yes' } }],
        'Parameters.parameter[0].valueCoding.userSelected', /JSON boolean/],
      ['a batch entry\'s Coding', 'ValueSet/$batch-validate-code', [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
        { name: 'validation', resource: { resourceType: 'Parameters', parameter: [{ name: 'coding', valueCoding: { system: G, code: 42 } }] } }],
        'Parameters.parameter[1].resource.parameter[0].valueCoding.code', /Coding.code/]
    ])('%s: 400, not echoed', async (_label, op, params, expression, text) => {
      const res = await post(op, params);
      expect(res.status).toBe(400);
      expect(msgId(res)).toBe('TX_PARAM_INVALID_VALUE');
      expect(res.body.issue[0].expression).toEqual([expression]);
      expect(res.body.issue[0].details.text).toMatch(text);
    });

    test('a valid Coding is fine', async () => {
      const res = await post('CodeSystem/$validate-code', [{ name: 'coding', valueCoding: { system: G, code: 'male', display: 'Male', userSelected: true } }]);
      expect(res.status).toBe(200);
      expect(param(res, 'result').valueBoolean).toBe(true);
    });
  });
});
