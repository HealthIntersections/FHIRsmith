'use strict';

const path = require('path');
const fs = require('fs');

const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { SnomedServicesRenderOption } = require('../../tx/sct/expressions');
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

describe('ISS-36: expressions.js _isPreferredSynonym respects K.usRefset', () => {
  if (!cacheFile) {
    test.skip('needs the SNOMED CT test cache', () => {});
    return;
  }
  // 262797004 has two preferred synonyms in the test edition:
  // "Subcapsular liver haematoma" (GB English refset 900000000000508004, stored first)
  // "Subcapsular liver hematoma" (US English refset 900000000000509007, stored second)
  const HEMATOMA_CODE = '262797004';
  let factory;
  let provider;

  beforeAll(async () => {
    const langDefs = await LanguageDefinitions.fromFiles(path.resolve(__dirname, '../../tx/data'));
    const i18n = new I18nSupport(path.resolve(__dirname, '../../translations'), langDefs);
    await i18n.load();
    factory = new SnomedServicesFactory(i18n, cacheFile);
    await factory.load();
    const opContext = new OperationContext(Languages.fromAcceptLanguage('en', langDefs, false), i18n);
    provider = await factory.build(opContext, []);
  }, 60000);

  // the test edition displays from US English (cs-snomed.js _displayRefsetOrder)
  test('expressionServices.getDisplayName picks US English over GB English even when GB is stored first', async () => {
    const singleDisplay = await provider.display(HEMATOMA_CODE);
    const exprDisplay = provider.sct.expressionServices.getDisplayName(HEMATOMA_CODE);

    expect(singleDisplay).toBe('Subcapsular liver hematoma');
    expect(exprDisplay).toBe('Subcapsular liver hematoma');
    expect(exprDisplay).not.toContain('haematoma');
  });

  test('post-coordinated SCG display and rendered expression use US English preferred term', async () => {
    const scg = `64572001+${HEMATOMA_CODE}`;
    const located = await provider.locate(scg);
    expect(located.context).toBeTruthy();

    const display = await provider.display(located.context);
    expect(display).toContain('Subcapsular liver hematoma');
    expect(display).not.toContain('haematoma');

    const rendered = provider.sct.expressionServices.renderExpression(
      located.context.expression,
      SnomedServicesRenderOption.FillMissing
    );
    expect(rendered).toContain('Subcapsular liver hematoma');
    expect(rendered).not.toContain('haematoma');
  });

  test('listDisplayNames marks only the US English synonym as isPreferred when both US and GB exist', () => {
    const cr = provider.sct.concepts.findConcept(BigInt(HEMATOMA_CODE));
    expect(cr.found).toBe(true);
    const names = provider.sct.expressionServices.listDisplayNames(cr.index, 0);
    const preferred = names.filter(d => d.isPreferred).map(d => d.term);
    expect(preferred).toEqual(['Subcapsular liver hematoma']);
  });

  // An edition that displays from GB English (UK, 83821000000107): the expression's display uses
  // GB spelling, as the concept's own display does
  test('on an edition that displays from GB English, expression displays use GB English too', async () => {
    const gb = provider.sct.concepts.findConcept(900000000000508004n);
    expect(gb.found).toBe(true);
    const spy = jest.spyOn(provider.sct, '_displayRefsetOrder').mockReturnValue([gb.index]);
    try {
      expect(await provider.display(HEMATOMA_CODE)).toBe('Subcapsular liver haematoma');
      expect(provider.sct.expressionServices.getDisplayName(HEMATOMA_CODE)).toBe('Subcapsular liver haematoma');
      const cr = provider.sct.concepts.findConcept(BigInt(HEMATOMA_CODE));
      const names = provider.sct.expressionServices.listDisplayNames(cr.index, 0);
      expect(names.filter(d => d.isPreferred).map(d => d.term)).toEqual(['Subcapsular liver haematoma']);
      const located = await provider.locate(`64572001+${HEMATOMA_CODE}`);
      const rendered = provider.sct.expressionServices.renderExpression(located.context.expression, SnomedServicesRenderOption.FillMissing);
      expect(rendered).toContain('Subcapsular liver haematoma');
    } finally {
      spy.mockRestore();
    }
  });

  test('with no display order (an importer\'s expression services), a preferred synonym in any language reference set', () => {
    const services = provider.sct.expressionServices;
    const saved = services.displayRefsetOrder;
    services.displayRefsetOrder = null;
    try {
      const cr = provider.sct.concepts.findConcept(BigInt(HEMATOMA_CODE));
      const preferred = services.listDisplayNames(cr.index, 0).filter(d => d.isPreferred).map(d => d.term);
      expect(preferred).toEqual(expect.arrayContaining(['Subcapsular liver haematoma', 'Subcapsular liver hematoma']));
    } finally {
      services.displayRefsetOrder = saved;
    }
  });
});
