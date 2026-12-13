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

describe('ISS-23: SNOMED concrete SCG refinements are preserved during ECL membership checks', () => {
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

  async function exprSatisfies(scg, ecl) {
    const expr = new SnomedExpressionParser(provider.sct.concepts).parse(scg);
    const ast = new ECLParser(new ECLLexer(ecl).tokenize()).parse();
    return await provider.sct._eclExpressionSatisfies(
      new SnomedExpressionContext(scg, expr),
      ast,
      opContext
    );
  }

  test('integer concrete refinements (#num) match numeric ECL comparisons', async () => {
    expect(await exprSatisfies('64572001 : 363698007 = #500', '<< 64572001 : 363698007 >= #100')).toBe(true);
    expect(await exprSatisfies('64572001 : 363698007 = #500', '<< 64572001 : 363698007 = #500')).toBe(true);
    expect(await exprSatisfies('64572001 : 363698007 = #500', '<< 64572001 : 363698007 < #100')).toBe(false);
    expect(await exprSatisfies('64572001 : 363698007 = #500', '<< 64572001 : 363698007 != #500')).toBe(false);
  });

  test('decimal concrete refinements (#3.5) match numeric ECL comparisons', async () => {
    expect(await exprSatisfies('64572001 : 363698007 = #3.5', '<< 64572001 : 363698007 > #3.0')).toBe(true);
    expect(await exprSatisfies('64572001 : 363698007 = #3.5', '<< 64572001 : 363698007 <= #3.5')).toBe(true);
    expect(await exprSatisfies('64572001 : 363698007 = #3.5', '<< 64572001 : 363698007 = #4')).toBe(false);
  });

  test('string concrete refinements ("str") match string ECL comparisons', async () => {
    expect(await exprSatisfies('64572001 : 363698007 = "tablet"', '<< 64572001 : 363698007 = "tablet"')).toBe(true);
    expect(await exprSatisfies('64572001 : 363698007 = "tablet"', '<< 64572001 : 363698007 = "capsule"')).toBe(false);
  });

  test('role-grouped concrete refinements match grouped ECL refinements', async () => {
    expect(await exprSatisfies('64572001 : { 363698007 = #250 }', '<< 64572001 : { 363698007 >= #100 }')).toBe(true);
    expect(await exprSatisfies('64572001 : { 363698007 = #50 }', '<< 64572001 : { 363698007 >= #100 }')).toBe(false);
  });
});
