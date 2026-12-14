/**
 * Expressions found in published FHIR packages where Ontoserver's validation
 * disagreed with ours (October 2026). Each test pins Ontoserver's verdict; see the
 * notes on each for why, and for where our validation stood when they were added.
 *
 * These need the real international edition (the test distribution doesn't have
 * these concepts), as a sqlite-v2 file, so they are skipped when
 * sct_intl_20250201.db isn't in the terminology cache.
 */

const fs = require('fs');
const path = require('path');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { SnomedExpressionParser } = require('../../tx/sct/expressions');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const folders = require('../../library/server/folder-setup');

const dbPath = path.join(folders.subDir('terminology-cache'), 'sct_intl_20250201.db');

if (!fs.existsSync(dbPath)) {
  // eslint-disable-next-line no-console
  console.warn('sct_intl_20250201.db not present - Ontoserver expression comparison tests skipped');
}

describe('expressions where Ontoserver disagreed with us', () => {
  if (!fs.existsSync(dbPath)) {
    test.skip('needs the SNOMED CT international edition (sct_intl_20250201.db)', () => {});
    return;
  }
  let factory;
  let services;

  beforeAll(async () => {
    const opContext = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    factory = new SnomedV2Factory(opContext.i18n, dbPath);
    await factory.load();
    // the expression services the provider's locate() validates with
    services = (await factory.build(opContext, []))._native();
  }, 300000);

  afterAll(() => {
    if (factory) factory.store.close();
  });

  /** Validate exactly as locate() does - parser with no concept list, then checkExpression. */
  async function check(expression) {
    await services.checkExpression(new SnomedExpressionParser().parse(expression));
  }

  async function messageOf(expression) {
    try {
      await check(expression);
    } catch (e) {
      return e.message;
    }
    return '';
  }

  describe('attributes that are not in the concept model', () => {
    // None of these attributes has a domain rule in the MRCM attribute domain
    // reference set (for any content type), so the concept model doesn't allow them
    // on anything. |With|, |Permanence| and |Interpretation| aren't even concept
    // model attributes - they are linkage concepts under 246061005 |Attribute| -
    // and |Has definitional manifestation| is a concept model attribute with no rule.
    // Ontoserver rejects all of them; until Oct 2026 we accepted all of them, because
    // an attribute with no rule was not checked at all.

    test('|Has definitional manifestation| on a finding', async () => {
      expect(await messageOf('698595002:363705008=125149003')).toMatch(/does not define any domain for the attribute 363705008/);
    });

    test('|Permanence| on a finding', async () => {
      expect(await messageOf('249943000:260868000=6934004')).toMatch(/260868000/); // not a concept model attribute
    });

    test('|With| on a person', async () => {
      expect(await messageOf('116154003:20401003=(404684003)')).toMatch(/20401003/);
    });

    test('|Interpretation| (not |Has interpretation|) on a finding - difficulty', async () => {
      expect(await messageOf('365031000:280452008=371157007')).toMatch(/280452008/);
    });

    test('|Interpretation| (not |Has interpretation|) on a finding - unable', async () => {
      expect(await messageOf('365031000:280452008=371151008')).toMatch(/280452008/);
    });
  });

  describe('a grouped attribute used ungrouped in a nested expression', () => {
    // 47429007 |Associated with| is a grouped attribute in the MRCM, and here it is
    // used ungrouped inside the nested value of |Associated finding|. Ontoserver
    // accepts this (as does Snowstorm: ungrouped attributes that the MRCM says are
    // grouped are self-grouped when the expression is transformed to its normal
    // form). Until Oct 2026 we rejected it, insisting on {47429007 = ...}; now the
    // attribute is self-grouped (see selfGroupRefinements).
    test('413350009 context with a nested finding refined by |Associated with|', async () => {
      const e = new SnomedExpressionParser().parse('413350009:{246090004=(404684003:47429007=63653004),408729009=261665006,408732007=410604004,408731000=410512000}');
      await expect(services.checkExpression(e)).resolves.not.toThrow();
      const nested = e.refinementGroups[0].refinements[0].value;
      expect(nested.refinements).toHaveLength(0);
      expect(nested.refinementGroups).toHaveLength(1);
    });
  });
});
