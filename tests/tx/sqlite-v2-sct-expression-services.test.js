'use strict';

// SNOMED CT on sqlite-v2: the expression services (tx/sqlite-v2/sct-native.js) over the test edition
// (the RF2 in tx/data/snomed, xsct 31000003106) - MRCM attribute domains, MRCM grouping, the
// soundness of postcoordinated subsumption, and concrete refinements in ECL membership (ISS-23). Expressions are validated as locate() does: the parser
// with no concept list, then checkExpression.

const fs = require('fs');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { SnomedExpressionParser } = require('../../tx/sct/expressions');
const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

let dir, factory, provider, services;

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-sct-expression-services-');
  const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
  factory = new SnomedV2Factory(op.i18n, await importSnomedTestEdition(dir));
  await factory.load();
  provider = await factory.build(op, []);
  services = provider._native();
}, 180000);

afterAll(() => {
  if (factory) factory.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

/** Validate exactly as locate() does - parser with no concept list, then checkExpression. */
async function check(expression) {
  await services.checkExpression(new SnomedExpressionParser().parse(expression));
}

/** Validate, and return the (possibly transformed) expression. */
async function checked(expression) {
  const e = new SnomedExpressionParser().parse(expression);
  await services.checkExpression(e);
  return e;
}

async function messageOf(expression) {
  try {
    await check(expression);
  } catch (e) {
    return e.message;
  }
  return '';
}

/**
 * MRCM attribute domains: an attribute with more than one domain rule may be used in ANY of its
 * domains (issue #287). `42752001 |Due to|` has two mandatory rules, one for `404684003 |Clinical
 * finding|` and one for `272379006 |Event|`. Optional rules narrow the mandatory one: the only one
 * internationally narrows |Laterality| from |Anatomical structure| to the lateralizable body
 * structure refset, and that restriction still has to hold.
 */
describe('MRCM attribute domains', () => {
  describe('an attribute with several mandatory domains is valid in any of them', () => {
    test('|Due to| on a clinical finding', async () => {
      await expect(check('197270009:{42752001=789750003}')).resolves.not.toThrow();
    });

    test('|Due to| on an event', async () => {
      await expect(check('789750003:{42752001=197270009}')).resolves.not.toThrow();
    });

    test('|Due to| on a procedure is outside every domain, and the message names them all', async () => {
      const message = await messageOf('367430006:{42752001=789750003}');
      expect(message).toContain('does not allow the attribute 42752001');
      expect(message).toMatch(/in the domain 404684003 [^,]*, or in the domain 272379006/);
    });
  });

  describe('an optional rule still narrows the mandatory one', () => {
    test('|Laterality| on a lateralizable body structure', async () => {
      await expect(check('85562004:272741003=24028007')).resolves.not.toThrow();
    });

    test('|Laterality| on a body structure that is not lateralizable', async () => {
      const message = await messageOf('10200004:272741003=24028007');
      expect(message).toContain('only valid for concepts in 723264001');
      expect(message).not.toContain('in the domain 91723000');
    });

    test('|Laterality| on a disorder breaks both the domain and the restriction', async () => {
      const message = await messageOf('197270009:272741003=24028007');
      expect(message).toContain('in the domain 91723000');
      expect(message).toContain('for concepts in 723264001');
    });
  });

  describe('cardinality comes from the domain the focus concept is in', () => {
    // The international MRCM's differing limits (|Procedure device|, |Using device|, |Property|)
    // have no usable values in the test edition, so give |Due to| a tighter in-group limit on
    // events only, and put it back afterwards.
    let rules;
    let saved;

    beforeAll(() => {
      rules = services.mrcmAttributeDomains().get(services.conceptIndexOf(42752001n));
      saved = rules.map(rule => ({ ...rule }));
      const eventIndex = services.conceptIndexOf(272379006n);
      for (const rule of rules) {
        rule.maxInGroup = rule.domain === eventIndex ? 1 : Infinity;
      }
    });

    afterAll(() => {
      rules.forEach((rule, i) => Object.assign(rule, saved[i]));
    });

    test('a finding gets the finding limit', async () => {
      await expect(check('197270009:{42752001=789750003,42752001=773760007}')).resolves.not.toThrow();
    });

    test('an event gets the event limit', async () => {
      expect(await messageOf('789750003:{42752001=197270009,42752001=773760007}'))
        .toMatch(/at most 1 time\(s\) in one relationship group/);
    });
  });
});

/**
 * MRCM grouping: an attribute the concept model marks as grouped, written outside a relationship
 * group, is moved into a group of its own (Close To User Form -> Classifiable Form, "Adding a
 * Self-grouped Attribute", as Ontoserver and Snowstorm do). `272741003 |Laterality|` is ungrouped in
 * the MRCM, so writing it outside a group is correct and it stays there. In the test edition's MRCM
 * refset |Finding site| and |Associated morphology| carry grouped = 1, |Laterality| grouped = 0.
 */
describe('MRCM attribute grouping', () => {
  describe('attributes the MRCM marks as grouped are self-grouped when written ungrouped', () => {
    test('accepts an ungrouped |Finding site|, and moves it into a group of its own', async () => {
      const e = await checked('40468003:363698007=10200004');
      expect(e.refinements).toHaveLength(0);
      expect(e.refinementGroups).toHaveLength(1);
      expect(e.refinementGroups[0].refinements).toHaveLength(1);
      expect(e.refinementGroups[0].refinements[0].name.code).toBe('363698007');
    });

    test('accepts the same refinement inside a group, unchanged', async () => {
      const e = await checked('40468003:{363698007=10200004}');
      expect(e.refinements).toHaveLength(0);
      expect(e.refinementGroups).toHaveLength(1);
    });

    test('self-groups an ungrouped |Associated morphology| too, so the rule is not hard-coded to one attribute', async () => {
      const e = await checked('64572001:116676008=57977008');
      expect(e.refinements).toHaveLength(0);
      expect(e.refinementGroups).toHaveLength(1);
    });

    test('accepts several grouped attributes together', async () => {
      await expect(check('64572001:{363698007=10200004,116676008=57977008}')).resolves.not.toThrow();
    });

    test('a mixed expression where one refinement escaped the braces gets a second group, not a merged one', async () => {
      const e = await checked('64572001:{363698007=10200004},116676008=57977008');
      expect(e.refinements).toHaveLength(0);
      expect(e.refinementGroups).toHaveLength(2);
      expect(e.refinementGroups[1].refinements[0].name.code).toBe('116676008');
    });

    test('the self-grouped form renders with braces', async () => {
      const e = await checked('40468003:363698007=10200004');
      expect(services.renderExpression(e)).toContain('{');
    });
  });

  describe('attributes the MRCM marks as ungrouped', () => {
    test('leaves |Laterality| outside a group, because the concept model says it is ungrouped', async () => {
      const e = await checked('39607008:272741003=24028007');
      expect(e.refinements).toHaveLength(1);
      expect(e.refinementGroups).toHaveLength(0);
    });

    test('accepts a lateralised body structure nested inside a grouped |Finding site|', async () => {
      await expect(check('64572001:{363698007=(39607008:272741003=24028007)}')).resolves.not.toThrow();
    });
  });

  describe('expressions with no refinements are unaffected', () => {
    test.each([
      ['a plain concept', '40468003'],
      ['a conjunction', '40468003+3738000']
    ])('%s', async (_label, expression) => {
      await expect(check(expression)).resolves.not.toThrow();
    });
  });
});

/**
 * Two soundness properties of postcoordinated $subsumes.
 *
 * 1. A PRIMITIVE concept's defining attributes are necessary conditions, so they count when
 *    deciding whether something subsumes it - even though the concept itself may not be
 *    substituted for its definition: `64572001:{363698007=10200004}` subsumes `4846001
 *    |Anicteric viral hepatitis|`.
 *
 * 2. Structural comparison of normal forms is sound when it SUCCEEDS and not when it fails (the
 *    OWL axioms' GCIs and property chains are baked into the inferred relationships of
 *    precoordinated concepts only), so a structural miss proves nothing and the server declines
 *    rather than answer not-subsumed.
 */
describe('postcoordinated subsumption soundness', () => {
  function parse(code) {
    return new SnomedExpressionParser(services.conceptList).parse(code);
  }
  function subsumes(a, b) {
    return services.expressionSubsumes(parse(a), parse(b));
  }
  function refOf(id) {
    const found = services.conceptList.findConcept(id);
    expect(found.found).toBe(true);
    return found.index;
  }

  describe('a primitive concept keeps its entailed attributes', () => {
    // Guards the premise of the tests below: if the test distribution ever changes so that this
    // concept is fully defined, these tests would pass for the wrong reason.
    test('4846001 |Anicteric viral hepatitis| is primitive and carries a finding site', () => {
      expect(services.isPrimitive(refOf('4846001'))).toBe(true);
      const rels = services.getDefiningRelationships(refOf('4846001'));
      const attributes = rels.map(i => {
        const rel = services.relationships.getRelationship(i);
        return String(services.getConceptId(rel.relType)) + '=' + String(services.getConceptId(rel.target));
      });
      expect(attributes).toContain('363698007=10200004');
    });

    test('an expression on those attributes subsumes it', () => {
      expect(subsumes('64572001:{363698007=10200004}', '4846001')).toBe(true);
    });

    test('but the primitive does not subsume the expression, so they are not equivalent', () => {
      // the concept stays in the focus as an atom nothing else can match, so its conditions
      // never become sufficient
      expect(subsumes('4846001', '64572001:{363698007=10200004}')).toBe(false);
    });

    test('a fully defined concept still behaves as before', () => {
      expect(subsumes('64572001:{363698007=10200004}', '19943007')).toBe(true);
    });

    test('$subsumes through the provider: the expression subsumes the primitive', async () => {
      expect(await provider.subsumesTest('64572001:{363698007=10200004}', '4846001')).toBe('subsumes');
      expect(await provider.subsumesTest('4846001', '64572001:{363698007=10200004}')).toBe('subsumed-by');
    });
  });

  describe('structural comparison is sound in the positive direction only', () => {
    test.each([
      ['unrelated attribute values', '64572001:{363698007=10200004}', '64572001:{363698007=39607008}'],
      ['each side says something the other does not', '64572001:{116676008=57977008}', '64572001:{363698007=10200004}']
    ])('%s: neither direction is provable, and $subsumes declines', async (_label, a, b) => {
      expect(subsumes(a, b)).toBe(false);
      expect(subsumes(b, a)).toBe(false);
      // the caller turns this pair of falses into a declined answer, not into not-subsumed
      await expect(provider.subsumesTest(a, b)).rejects.toThrow(/Unable to determine the subsumption relationship/);
    });
  });
});

describe('ISS-23: SNOMED concrete SCG refinements are preserved during ECL membership checks', () => {
  async function exprSatisfies(scg, ecl) {
    const expr = new SnomedExpressionParser(services.conceptList).parse(scg);
    const ast = new ECLParser(new ECLLexer(ecl).tokenize()).parse();
    return await services.exprSatisfiesAsync(expr, ast);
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
