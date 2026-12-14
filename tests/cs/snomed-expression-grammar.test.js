/**
 * Compositional grammar: the comma before an attribute group is optional.
 *
 * The SCG ABNF is
 *   refinement   = (attributeSet / attributeGroup) *( ws ["," ws] attributeGroup )
 *   attributeSet = attribute *(ws "," ws attribute)
 * so a comma is REQUIRED between the ungrouped attributes of the attribute set, but is
 * OPTIONAL before each attribute group. The parser used one comma-separated loop for
 * both and so required it everywhere.
 *
 * That was not merely strict, it was self-contradictory: renderExpression(Minimal) put no
 * separator between the last ungrouped attribute and the first '{', so the server handed
 * back a `normalized-code` in $validate-code that it then rejected if you sent it straight
 * back. `249943000:260868000=6934004{363698007=72098002}` - the normal form of a perfectly
 * ordinary finding - failed to parse at all.
 *
 * Both halves are fixed: the parser takes either spelling, and the renderer now emits the
 * comma, so the normal form is the explicit one. (The renderer round-trip tests ran over the
 * classic SNOMED CT cache, and went with it.)
 *
 * The parser has always also accepted ungrouped attributes AFTER a group, which the ABNF
 * does not allow. That leniency is deliberately preserved - it is pinned below so that a
 * future tightening is a decision someone makes, not a side effect.
 */

const { SnomedExpressionParser } = require('../../tx/sct/expressions');

/** Parse with no concept list, so these tests need no SNOMED distribution loaded. */
function parse(expression) {
  return new SnomedExpressionParser().parse(expression);
}

function shape(expression) {
  const e = parse(expression);
  return { ungrouped: e.refinements.length, groups: e.refinementGroups.map(g => g.refinements.length) };
}

describe('SCG refinement syntax', () => {

  describe('the comma before an attribute group is optional', () => {
    test.each([
      ['with a comma', '249943000:260868000=6934004,{363698007=72098002}'],
      ['without a comma', '249943000:260868000=6934004{363698007=72098002}'],
      ['with whitespace and no comma', '249943000 : 260868000 = 6934004 { 363698007 = 72098002 }'],
      ['with terms and no comma',
        '249943000|Weakness of distal arms and legs|:260868000|Permanence|=6934004|Permanent|' +
        '{363698007|Finding site|=72098002|Entire left upper arm|}']
    ])('%s', (_name, expression) => {
      expect(() => parse(expression)).not.toThrow();
      expect(shape(expression)).toEqual({ ungrouped: 1, groups: [1] });
    });

    test('both spellings produce the same parse', () => {
      expect(shape('249943000:260868000=6934004,{363698007=72098002}'))
        .toEqual(shape('249943000:260868000=6934004{363698007=72098002}'));
    });

    test('and it is optional between two groups as well', () => {
      expect(shape('249943000:{363698007=72098002}{260868000=6934004}'))
        .toEqual({ ungrouped: 0, groups: [1, 1] });
      expect(shape('249943000:{363698007=72098002},{260868000=6934004}'))
        .toEqual({ ungrouped: 0, groups: [1, 1] });
    });
  });

  describe('the comma between ungrouped attributes is still required', () => {
    test('two ungrouped attributes separated by a comma', () => {
      expect(shape('249943000:260868000=6934004,363698007=72098002'))
        .toEqual({ ungrouped: 2, groups: [] });
    });

    test('two ungrouped attributes with no comma is not two attributes', () => {
      // 6934004363698007 runs together into one concept id, so this must not silently
      // parse as a pair - whatever it does, it does not produce two refinements.
      let parsed = null;
      try {
        parsed = shape('249943000:260868000=6934004 363698007=72098002');
      } catch (e) {
        parsed = null;
      }
      expect(parsed).not.toEqual({ ungrouped: 2, groups: [] });
    });
  });

  describe('malformed refinements are still rejected', () => {
    test.each([
      ['a trailing comma', '249943000:260868000=6934004,'],
      ['a colon with nothing after it', '249943000:'],
      ['an empty group', '249943000:{}'],
      ['a leading comma', '249943000:,{363698007=72098002}'],
      ['an unclosed group', '249943000:{363698007=72098002'],
      ['an attribute with no value', '249943000:260868000=']
    ])('rejects %s', (_name, expression) => {
      expect(() => parse(expression)).toThrow();
    });
  });

  describe('nested and multi-focus expressions are unaffected', () => {
    test('a nested sub-expression in an attribute value', () => {
      expect(() => parse('27658006:411116001=385049006{127489000=372687004,111115=(111115:111115=#500)}'))
        .not.toThrow();
    });

    test('a focus concept conjunction', () => {
      expect(shape('421720008+7946007:{363698007=72098002}')).toEqual({ ungrouped: 0, groups: [1] });
    });

    test('a definition status prefix', () => {
      expect(() => parse('===249943000:260868000=6934004{363698007=72098002}')).not.toThrow();
    });
  });

  describe('a refined or conjoined attribute value must be bracketed', () => {
    // attributeValue = expressionValue / ..., expressionValue = conceptReference / "(" subExpression ")"
    test.each([
      ['a refined value in a group', '367430006:{405813007=85562004:272741003=24028007}'],
      ['a refined value, ungrouped', '367430006:405813007=85562004:272741003=24028007'],
      ['a conjoined value', '367430006:405813007=85562004+7946007']
    ])('%s without brackets is rejected', (_name, expression) => {
      expect(() => parse(expression)).toThrow(/must be enclosed in brackets/);
    });

    test('the bracketed form parses, with the refinement on the value, not the focus', () => {
      const e = parse('367430006:{405813007=(85562004:272741003=24028007)}');
      expect(e.refinements.length).toBe(0);
      expect(e.refinementGroups.length).toBe(1);
      expect(e.refinementGroups[0].refinements.length).toBe(1);
      const value = e.refinementGroups[0].refinements[0].value;
      expect(value.concepts[0].code).toBe('85562004');
      expect(value.refinements.length).toBe(1);
    });

    test('brackets may carry whitespace and terms', () => {
      expect(() => parse('367430006 |Repair of tendon of hand| : { 405813007 |Procedure site - Direct| = ' +
        '( 85562004 |Hand structure| : 272741003 |Laterality| = 24028007 |Right| ) }')).not.toThrow();
    });

    test('a single bracketed concept is still fine', () => {
      expect(shape('367430006:{405813007=(85562004)}')).toEqual({ ungrouped: 0, groups: [1] });
    });

    test('describe() brackets a nested value', () => {
      const e = parse('367430006:{405813007=(85562004:272741003=24028007)}');
      // SnomedExpression.describe() is a diagnostic rendering, not SCG, so only the brackets are pinned
      expect(e.refinementGroups[0].refinements[0].describe()).toMatch(/^405813007=\(85562004.*\)$/);
    });
  });

  describe('leniency the parser has always had, pinned so it is not lost by accident', () => {
    test('ungrouped attributes after a group, which the ABNF does not permit', () => {
      expect(shape('249943000:{363698007=72098002},260868000=6934004'))
        .toEqual({ ungrouped: 1, groups: [1] });
    });
  });
});
