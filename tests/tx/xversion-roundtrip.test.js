//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The tx module's own version conversion (tx/xversion) against the terminology cases in
 * fhir-test-cases conversion/roundtrip40_N (the cases the Java convertors are tested on).
 *
 * The tx conversions aren't full conversions: the internal form is R5 enough to work, with R4
 * elements left in it (ConceptMap keeps equivalence beside relationship, for one). So these
 * don't compare it with what the Java convertors make. What they check is what the tx module
 * promises:
 *   - R4 in comes out as the same R4 (nothing that matters is lost on the way through)
 *   - what goes out as R4 is R4: the R5 elements R4 doesn't have are in cross-version
 *     extensions, not left in (the r6 cases are taken as R5: for these resources they're the same,
 *     except for the R6-only elements in R6_ONLY)
 *   - converting from R5 doesn't change the stored resource (it's copy on write)
 *
 * Without a fhir-test-cases clone ($FHIR_TEST_CASES, or ../test-cases beside FHIRsmith) the cases
 * are downloaded into test-cache (tests/helpers/fhir-test-cases.js).
 */

const fs = require('fs');
const path = require('path');
const fhirJson = require('../../library/fhir/fhir-json');
const folders = require('../../library/server/folder-setup');
const { PackageManager } = require('../../library/fhir/package-manager');
const { testCaseSelection } = require('../helpers/fhir-test-cases');
const { convertResourceToR5, convertResourceFromR5 } = require('../../tx/xversion/xv-resource');

const TYPES = ['CodeSystem', 'ValueSet', 'ConceptMap', 'NamingSystem', 'TerminologyCapabilities', 'Parameters', 'OperationOutcome'];
const KINDS = ['resource', 'converted', 'returned'];

// R6 elements, in the r6 cases, that R5 doesn't have: tx doesn't know them (its internal form is
// R5), so they're not converted
const R6_ONLY = [
  'ConceptMap.allowedRelationship',
  'TerminologyCapabilities.supplements',
  'TerminologyCapabilities.codeSystem.supplement',
  'TerminologyCapabilities.codeSystem.versionAlgorithmString',
  'TerminologyCapabilities.codeSystem.versionAlgorithmCoding',
  'TerminologyCapabilities.codeSystem.version.value',
  'TerminologyCapabilities.codeSystem.version.content',
  'TerminologyCapabilities.codeSystem.version.supplement',
  'TerminologyCapabilities.implementation.fragmentSupport',
  'TerminologyCapabilities.implementation.supplementSupport',
  'ValueSet.compose.include.filter.filter',
  'ValueSet.compose.exclude.filter.filter'
];

const selection = testCaseSelection('conversion/roundtrip40_N',
  m => ['r4', 'r6'].flatMap(v => cases(m, v).flatMap(n => KINDS.map(k => `${v}/${k}/${n}`))));

/** The cases of a version that are terminology resources */
function cases(manifest, version) {
  return Object.entries(manifest[version] || {}).filter(([, type]) => TYPES.includes(type)).map(([n]) => n).sort();
}

function read(version, name) {
  return fhirJson.parse(fs.readFileSync(path.join(selection.folder, version, 'resource', name), 'utf8'));
}

// a deep copy, as if it had been read again (the conversions to R5 change what they're given)
function again(resource) {
  return fhirJson.parse(fhirJson.stringify(resource));
}

/**
 * The elements of a resource that its R4 definition doesn't have (names only: choice types,
 * primitive _x companions and nested types are followed; extension content isn't)
 */
function notR4(obj, type, definitions, base = type, out = []) {
  const def = definitions(type);
  if (!def) {
    return out;
  }
  const els = def.snapshot.element;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'resourceType') {
      continue;
    }
    const key = k.startsWith('_') ? k.slice(1) : k;
    let el = els.find(e => e.path === `${base}.${key}`);
    let choiceType = null;
    if (!el) {
      el = els.find(e => {
        const name = e.path.slice(base.length + 1, -3);
        return e.path.endsWith('[x]') && e.path.startsWith(base + '.') && !name.includes('.') && key.startsWith(name) &&
          e.type.some(t => cap(t.code) === key.slice(name.length));
      });
      if (el) {
        choiceType = key.slice(el.path.length - base.length - 4);
      }
    }
    if (!el) {
      out.push(`${base}.${key}`);
      continue;
    }
    if (k.startsWith('_') || ['extension', 'modifierExtension', 'contained'].includes(key)) {
      continue;
    }
    const tc = choiceType || (el.type && el.type[0].code);
    for (const item of (Array.isArray(v) ? v : [v])) {
      if (!item || typeof item !== 'object') {
        continue;
      }
      if (el.contentReference) {
        notR4(item, type, definitions, el.contentReference.slice(1), out);
      } else if (tc === 'BackboneElement' || tc === 'Element') {
        notR4(item, type, definitions, `${base}.${key}`, out);
      } else if (/^[A-Z]/.test(tc) && tc !== 'Resource') {
        notR4(item, tc, definitions, tc, out);
      }
    }
  }
  return out;
}

describe('tx version conversion (fhir-test-cases conversion/roundtrip40_N)', () => {
  let definitions;

  beforeAll(async () => {
    const cache = folders.ensureFolder('terminology-cache');
    const pm = new PackageManager(['https://packages2.fhir.org/packages', 'https://packages.fhir.org'], cache);
    const folder = path.join(cache, await pm.fetch('hl7.fhir.r4.core', '4.0.1'), 'package');
    const sds = {};
    definitions = type => {
      if (!(type in sds)) {
        const f = path.join(folder, `StructureDefinition-${type}.json`);
        sds[type] = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
      }
      return sds[type];
    };
  }, 120000);

  test('there are cases for both versions', () => {
    expect(cases(selection.manifest, 'r4').length).toBeGreaterThan(100);
    expect(cases(selection.manifest, 'r6').length).toBeGreaterThan(100);
  });

  describe('R4 in comes out as the same R4', () => {
    test.each(cases(selection.manifest, 'r4'))('%s', name => {
      const src = read('r4', name);
      const internal = convertResourceToR5(again(src), '4.0.1');
      const out = convertResourceFromR5(internal, '4.0.1');
      expect(fhirJson.stringify(again(out))).toEqual(fhirJson.stringify(src));
      expect(notR4(out, src.resourceType, definitions)).toEqual([]);
    });
  });

  describe('R5 goes out as R4, and the R5 resource is unchanged', () => {
    test.each(cases(selection.manifest, 'r6'))('%s', name => {
      const src = read('r6', name);
      const before = fhirJson.stringify(src);
      const out = convertResourceFromR5(src, '4.0.1');
      expect(fhirJson.stringify(src)).toEqual(before);
      expect(notR4(out, src.resourceType, definitions).filter(p => !R6_ONLY.includes(p))).toEqual([]);
    });
  });

  test('A3: the products of an unmatched target survive the trip through R5 (ConceptMap-102)', () => {
    const src = read('r4', 'ConceptMap-102.json');
    const products = cm => cm.group.flatMap(g => g.element.flatMap(e => (e.target || []).filter(t => t.product))).length;
    const internal = convertResourceToR5(again(src), '4.0.1');
    // in R5, a noMap with them on the element
    const bcyst = internal.group[0].element.find(e => e.code === 'BCYST');
    expect(bcyst.noMap).toBe(true);
    expect(bcyst.target).toBeUndefined();
    expect(bcyst.extension.map(e => e.url)).toEqual(['http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.product']);
    expect(products(convertResourceFromR5(internal, '4.0.1'))).toBe(products(src));
  });
});
