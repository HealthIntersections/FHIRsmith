/**
 * What a supplement has in the way of displays (cs-api.js supplementDisplays), gathered as the
 * supplement loads (CodeSystem buildMaps) and kept with it: CodeSystemProvider._hasAnySupplementDisplays walked every concept
 * of every supplement on each call, parsing each display designation's language, and
 * searchLanguage calls it once for each language a request names. tx.fhir.org, 2026-12: an
 * $expand of LOINC with a big supplement held the event loop for 1.2 s.
 */

const { CodeSystem } = require('../../tx/library/codesystem');
const { CodeSystemProvider, supplementDisplays } = require('../../tx/cs/cs-api');
const { Languages, Language } = require('../../library/i18n/languages');

const DISPLAY = { system: 'http://terminology.hl7.org/CodeSystem/designation-usage', code: 'display' };

function supplement(extra, concepts) {
  return new CodeSystem(Object.assign({
    resourceType: 'CodeSystem', url: 'http://example.org/cs/supp', version: '1.0', status: 'active',
    content: 'supplement', supplements: 'http://example.org/cs/base', concept: concepts
  }, extra));
}

const langs = (...codes) => {
  const l = new Languages();
  for (const c of codes) l.add(new Language(c));
  return l;
};

/** a provider with the supplements given, as _hasAnySupplementDisplays sees it */
function provider(...supplements) {
  const p = Object.create(CodeSystemProvider.prototype);
  p.supplements = supplements;
  return p;
}

describe('supplementDisplays: a supplement\'s displays, worked out once', () => {
  test('whether a concept has a display, and the distinct languages of display designations', () => {
    const s = supplement({ language: 'de' }, [
      { code: 'a', display: 'Ah', designation: [{ use: DISPLAY, value: 'x', language: 'fr-CA' }, { use: { code: 'synonym' }, value: 'y', language: 'es' }] },
      { code: 'b', designation: [{ use: DISPLAY, value: 'z' }, { value: 'no use', language: 'it' }, { use: DISPLAY, value: 'w', language: 'fr-CA' }] }
    ]);
    const summary = supplementDisplays(s);
    expect(summary.anyDisplay).toBe(true);
    // a designation without a language is in its supplement's; every use counts as a display, for
    // now (CodeSystem.isUseADisplay)
    expect([...summary.codes].sort()).toEqual(['de', 'es', 'fr-CA', 'it']);
    expect(summary.languages().map((l) => l.code).sort()).toEqual(['de', 'es', 'fr-CA', 'it']);
  });

  test('gathered as the supplement loads: no walk when it is used, the languages parsed once', () => {
    const s = supplement({}, [{ code: 'a', designation: [{ use: DISPLAY, value: 'x', language: 'nl' }] }]);
    expect(s.supplementDisplays).toBeTruthy();
    expect([...s.supplementDisplays.codes]).toEqual(['nl']);
    const walk = jest.spyOn(s, 'getAllConcepts');
    const first = supplementDisplays(s);
    expect(first).toBe(s.supplementDisplays);
    expect(first.languages()).toBe(first.languages());
    const p = provider(s);
    for (let i = 0; i < 5; i++) {
      p._hasAnySupplementDisplays(langs('nl'));
      p._hasAnySupplementDisplays(langs('ja'));
    }
    expect(walk).not.toHaveBeenCalled();
    // a shell made from the cached supplement shares it
    expect(supplementDisplays(s.cloneFromCached())).toBe(first);
  });

  test('a code system that is not a supplement gathers nothing', () => {
    const cs = new CodeSystem({ resourceType: 'CodeSystem', url: 'http://example.org/cs/base', status: 'active', content: 'complete', concept: [{ code: 'a', display: 'A' }] });
    expect(cs.supplementDisplays).toBeNull();
  });

  test('a supplement whose maps were not built: gathered once, when it is used', () => {
    const s = new CodeSystem({ resourceType: 'CodeSystem', url: 'http://example.org/cs/supp', status: 'active', content: 'supplement',
      supplements: 'http://example.org/cs/base', concept: [{ code: 'a', designation: [{ use: DISPLAY, value: 'x', language: 'nl' }] }] }, 'R5', true);
    expect(s.supplementDisplays).toBeUndefined();
    s.codeMap.set('a', s.jsonObj.concept[0]);
    const walk = jest.spyOn(s, 'getAllConcepts');
    expect([...supplementDisplays(s).codes]).toEqual(['nl']);
    expect(supplementDisplays(s)).toBe(supplementDisplays(s));
    expect(walk).toHaveBeenCalledTimes(1);
  });

  test('worked out again when the supplement has a different number of concepts', () => {
    const s = supplement({}, [{ code: 'a', designation: [{ use: DISPLAY, value: 'x', language: 'nl' }] }]);
    expect([...supplementDisplays(s).codes]).toEqual(['nl']);
    s.codeMap.set('b', { code: 'b', designation: [{ use: DISPLAY, value: 'y', language: 'sv' }] });
    expect([...supplementDisplays(s).codes].sort()).toEqual(['nl', 'sv']);
  });
});

describe('_hasAnySupplementDisplays: the same answers as before', () => {
  const de = supplement({ language: 'de' }, [{ code: 'a', display: 'Ah' }]);
  const noLang = supplement({}, [{ code: 'a', display: 'Ah' }]);
  const designations = supplement({}, [{ code: 'a', designation: [{ use: DISPLAY, value: 'x', language: 'fr-CA' }, { use: { code: 'synonym' }, value: 'y', language: 'es' }] }]);

  test.each([
    ['a display, in the supplement\'s language', [de], ['de'], true],
    ['a display, in another language', [de], ['fr'], false],
    ['a display, and the supplement says no language', [noLang], ['de'], false],
    ['a display designation, in the language asked for', [designations], ['fr'], true],
    ['a display designation, in a more general language', [designations], ['fr-FR'], false],
    ['a designation of another use', [designations], ['es'], true],
    ['a display, in the supplement\'s language, asked for with a region', [de], ['de-AT'], false],
    ['the second supplement', [noLang, designations], ['fr-CA'], true],
    ['no supplements', [], ['fr'], false]
  ])('%s', (_, supplements, requested, expected) => {
    expect(provider(...supplements)._hasAnySupplementDisplays(langs(...requested))).toBe(expected);
  });

  test('a big supplement in no language asked for: quick, after the first time', () => {
    const concepts = [];
    for (let i = 0; i < 100000; i++) {
      concepts.push({ code: 'c' + i, designation: [{ use: DISPLAY, value: 'v' + i, language: 'fr' }, { use: DISPLAY, value: 'w' + i, language: 'nl-BE' }] });
    }
    const p = provider(supplement({}, concepts));
    p._hasAnySupplementDisplays(langs('ja'));
    const start = performance.now();
    for (let i = 0; i < 100; i++) {
      expect(p._hasAnySupplementDisplays(langs('ja', 'ko', 'zh'))).toBe(false);
    }
    expect(performance.now() - start).toBeLessThan(100);
  });
});
