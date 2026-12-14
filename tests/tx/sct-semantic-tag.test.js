'use strict';

// The SNOMED CT importer's semantic tag rule (tx/importers/sct-v2-common.js semanticTagOf): the
// final bracketed group of a fully specified name, with the odd names real editions have.

const { semanticTagOf } = require('../../tx/importers/sct-v2-common');

describe('semanticTagOf', () => {
  test.each([
    ['Asthma (disorder)', 'disorder'],
    ['Product containing paracetamol (medicinal product)', 'medicinal product'],
    // brackets earlier in the name: the last group is the tag
    ['Fracture of (bone) of arm (disorder)', 'disorder'],
    // trailing white space after the tag, and space inside the brackets
    ['Asthma (disorder)  ', 'disorder'],
    ['Asthma ( disorder )', 'disorder'],
  ])('%j -> %j', (fsn, tag) => {
    expect(semanticTagOf(fsn)).toBe(tag);
  });

  test.each([
    ['Asthma'],
    // an empty or blank group is no tag
    ['Asthma ()'],
    ['Asthma (   )'],
    // a bracket inside the final group: brackets in the name, not a tag (from the international edition)
    ['Osteotomy first metatarsal base (& for hallux valgus (& Golden))'],
    ['Hallux excision arthroplasty (& first metatarsophalangeal joint (& [primary] or [Keller] or [Mayo]))'],
    // ends with something other than a bracket
    ['"Benefit, allowance or pension: [sickness] or [invalidity] or [disablement] (finding)"'],
    ['Dependence: [cannabis (including marihuana)] or [hallucinogen]'],
    ['disorder)'],
  ])('%j has no tag', (fsn) => {
    expect(semanticTagOf(fsn)).toBeNull();
  });
});
