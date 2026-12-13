'use strict';

const path = require('path');
const fs = require('fs');

const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { SnomedExpressionParser, SnomedExpressionContext } = require('../../tx/sct/expressions');
const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');
const { SnomedFileReader } = require('../../tx/sct/structures');
const { OperationContext } = require('../../tx/operation-context');
const { LanguageDefinitions, Languages } = require('../../library/i18n/languages');
const { I18nSupport } = require('../../library/i18n/i18nsupport');
const folders = require('../../library/server/folder-setup');

const testCachePath = folders.ensureFilePath('snomed-testing.cache');
const committedCachePath = path.resolve(__dirname, '../../tx/data/snomed-testing.cache');
const cacheFile = fs.existsSync(testCachePath) && SnomedFileReader.isCurrent(testCachePath)
  ? testCachePath
  : (fs.existsSync(committedCachePath) ? committedCachePath : null);

describe('ISS-06: SNOMED _eclExprNode handles DottedExpressionConstraint', () => {
  if (!cacheFile) {
    test.skip('needs the SNOMED CT test cache', () => {});
    return;
  }
  let factory;
  let provider;
  let opContext;

  beforeAll(async () => {
    const langDefs = await LanguageDefinitions.fromFiles(path.resolve(__dirname, '../../tx/data'));
    const i18n = new I18nSupport(path.resolve(__dirname, '../../translations'), langDefs);
    await i18n.load();
    factory = new SnomedServicesFactory(i18n, cacheFile);
    await factory.load();
    opContext = new OperationContext(Languages.fromAcceptLanguage('en', langDefs, false), i18n);
    provider = await factory.build(opContext, []);
  }, 60000);

  async function isMember(ecl, code) {
    const prep = await provider.getPrepContext(false);
    await provider.filter(prep, false, 'constraint', '=', ecl);
    const [set] = await provider.executeFilters(prep);
    const loc = await provider.filterLocate(prep, set, code);
    return loc != null && typeof loc === 'object';
  }

  async function exprSatisfies(scg, ecl) {
    const expr = new SnomedExpressionParser(provider.sct.concepts).parse(scg);
    const ast = new ECLParser(new ECLLexer(ecl).tokenize()).parse();
    return await provider.sct._eclExpressionSatisfies(
      new SnomedExpressionContext(scg, expr),
      ast,
      opContext
    );
  }

  test('post-coordinated SCG against single-hop and multi-hop dotted ECL returns false without throwing', async () => {
    expect(await isMember('(<< 40468003).363698007', '40468003:{363698007=181268008}')).toBe(false);
    expect(await isMember('(<< 404684003).363698007.272741003', '40468003:{363698007=181268008}')).toBe(false);
  });

  test('compound ECL containing a dotted branch evaluates cleanly for a post-coordinated SCG', async () => {
    expect(await isMember('((<< 40468003).363698007) OR (<< 404684003)', '40468003:{363698007=181268008}')).toBe(true);
  });

  test('simple equivalent expressions match dotted targets, while subsumed-by and refined expressions require << or <', async () => {
    const dotted = '(<< 40468003).363698007';
    const belowDotted = '<< ((<< 40468003).363698007)';

    expect(await isMember(dotted, '=== 10200004')).toBe(true);
    expect(await isMember(dotted, '=== 64572001')).toBe(false);

    expect(await exprSatisfies('40468003:{363698007=181268008}', dotted)).toBe(false);
    expect(await exprSatisfies('10200004:{272741003=182353008}', dotted)).toBe(false);
    expect(await exprSatisfies('10200004:{272741003=182353008}', belowDotted)).toBe(true);
    expect(await exprSatisfies('181268008:{272741003=182353008}', belowDotted)).toBe(true);
    expect(await exprSatisfies('=== 10200004', dotted)).toBe(true);
    expect(await exprSatisfies('=== 64572001', dotted)).toBe(false);
    expect(await exprSatisfies('<<< 10200004', dotted)).toBe(false);
  });
});
