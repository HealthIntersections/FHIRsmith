// SNOMED CT expression parser (tx/sct/expressions.js), without a loaded edition. The tests of the
// classic SNOMED CT provider and importer went with them.

const { SnomedExpressionParser, SnomedExpressionStatus } = require('../../tx/sct/expressions');

describe('SNOMED CT Expression Parser (Standalone Tests)', () => {
  let parser;

  beforeAll(async() => {
    parser = new SnomedExpressionParser(null);
  });

  /**
   * Helper function to parse and validate basic structure
   */
  function parseAndValidate(expression) {
    const result = parser.parse(expression);
    expect(result).toBeDefined();
    expect(result).not.toBeNull();
    return result;
  }

  describe('Basic Concept Parsing', () => {
    test('should parse simple concept', () => {
      const expr = parseAndValidate('116680003', 'Simple concept');
      expect(expr.concepts).toHaveLength(1);
      expect(expr.concepts[0].code).toBe('116680003');
      expect(expr.hasRefinements()).toBe(false);
      expect(expr.hasRefinementGroups()).toBe(false);
    });

    test('should parse concept with description', () => {
      const expr = parseAndValidate('116680003|Body structure|', 'Concept with description');
      expect(expr.concepts).toHaveLength(1);
      expect(expr.concepts[0].code).toBe('116680003');
      expect(expr.concepts[0].description).toBe('Body structure');
    });

    test('should parse multiple concepts with addition', () => {
      const expr = parseAndValidate('421720008 |spray dose form| + 7946007 |drug suspension|', 'Multiple concepts');
      expect(expr.concepts).toHaveLength(2);
      expect(expr.concepts[0].code).toBe('421720008');
      expect(expr.concepts[1].code).toBe('7946007');
      expect(expr.concepts[0].description).toBe('spray dose form');
      expect(expr.concepts[1].description).toBe('drug suspension');
    });
  });

  describe('Refinement Parsing', () => {
    test('should parse concept with grouped refinement', () => {
      const expr = parseAndValidate('128045006:{363698007=56459004}', 'Concept with refinement');
      expect(expr.concepts).toHaveLength(1);
      expect(expr.concepts[0].code).toBe('128045006');
      expect(expr.hasRefinementGroups()).toBe(true);
      expect(expr.refinementGroups).toHaveLength(1);
      expect(expr.refinementGroups[0].refinements).toHaveLength(1);
      expect(expr.refinementGroups[0].refinements[0].name.code).toBe('363698007');
      expect(expr.refinementGroups[0].refinements[0].value.concepts[0].code).toBe('56459004');
    });

    test('should parse concept with ungrouped refinement', () => {
      const expr = parseAndValidate('31978002: 272741003=7771000', 'Ungrouped refinement');
      expect(expr.concepts).toHaveLength(1);
      expect(expr.hasRefinements()).toBe(true);
      expect(expr.refinements).toHaveLength(1);
      expect(expr.refinements[0].name.code).toBe('272741003');
      expect(expr.refinements[0].value.concepts[0].code).toBe('7771000');
    });
  });

  describe('Expression Status Prefixes', () => {
    test('should parse expression with equivalence status', () => {
      const expr = parseAndValidate('=== 46866001 |fracture of lower limb| + 428881005 |injury of tibia| :116676008 |associated morphology| = 72704001 |fracture|,363698007 |finding site| = 12611008 |bone structure of tibia|', 'Expression with equivalence status');
      expect(expr.status).toBe(SnomedExpressionStatus.Equivalent);
      expect(expr.concepts).toHaveLength(2);
      expect(expr.refinements).toHaveLength(2);
    });

    test('should parse expression with subsumption status', () => {
      const expr = parseAndValidate('<<< 73211009 |diabetes mellitus| : 363698007 |finding site| = 113331007 |endocrine system|', 'Expression with subsumption status');
      expect(expr.status).toBe(SnomedExpressionStatus.SubsumedBy);
      expect(expr.concepts).toHaveLength(1);
      expect(expr.refinements).toHaveLength(1);
    });
  });

  describe('Error Handling', () => {
    test('should throw error for invalid concept format', () => {
      expect(() => {
        parser.parse('invalid_concept_format');
      }).toThrow();
    });

    test('should throw error for unclosed parentheses', () => {
      expect(() => {
        parser.parse('116680003:(128045006');
      }).toThrow();
    });

    test('should throw error for incomplete refinement', () => {
      expect(() => {
        parser.parse('116680003:363698007=');
      }).toThrow();
    });
  });
});
