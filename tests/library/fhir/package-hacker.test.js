//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// The package hacker (library/fhir/package-hacker.js): Java's PackageHackerRNTest, and that the
// resource given is never changed

const { fixRegisteredResource, fixLoadedResource, fixPackageResource, EXT_FHIR_TYPE, EXT_TYPE_PROFILE_CONSTRAINTS } = require('../../../library/fhir/package-hacker');
const { StructureDefinitionContext } = require('../../../library/fhir/structure-definition-context');

const FHIRPATH_STRING = 'http://hl7.org/fhirpath/System.String';
const R4 = { id: 'hl7.fhir.r4.core', version: '4.0.1' };

/** an element based on Resource.id, with the fhir-type extension given (or none), and an Element.id */
function resourceWithId(fhirType, code = FHIRPATH_STRING) {
  const elements = () => {
    const t = { code };
    if (fhirType != null) {
      t.extension = [{ url: EXT_FHIR_TYPE, valueUrl: fhirType }];
    }
    return [
      { id: 'Patient.id', path: 'Patient.id', base: { path: 'Resource.id' }, type: [t] },
      { id: 'Patient.contact.id', path: 'Patient.contact.id', base: { path: 'Element.id' },
        type: [{ code: FHIRPATH_STRING, extension: [{ url: EXT_FHIR_TYPE, valueUrl: 'string' }] }] }
    ];
  };
  return {
    resourceType: 'StructureDefinition', url: 'http://example.org/StructureDefinition/test-patient', type: 'Patient',
    differential: { element: elements() }, snapshot: { element: elements() }
  };
}

const fhirTypeOf = (ed) => (ed.type[0].extension || []).filter(e => e.url === EXT_FHIR_TYPE).map(e => e.valueUrl);

/** quantity-confidenceInterval as published: sub-extension slices with no url */
function confidenceInterval(withDiffUrl) {
  const sd = { resourceType: 'StructureDefinition', url: 'http://hl7.org/fhir/StructureDefinition/quantity-confidenceInterval', type: 'Extension',
    differential: { element: [] }, snapshot: { element: [] } };
  for (const n of ['confidence', 'interval']) {
    sd.differential.element.push({ id: `Extension.extension:${n}`, path: 'Extension.extension' });
    if (withDiffUrl) {
      sd.differential.element.push({ id: `Extension.extension:${n}.url`, path: 'Extension.extension.url' });
    }
    sd.differential.element.push({ id: `Extension.extension:${n}.value[x]`, path: 'Extension.extension.value[x]' });
    sd.snapshot.element.push({ id: `Extension.extension:${n}`, path: 'Extension.extension' });
    sd.snapshot.element.push({ id: `Extension.extension:${n}.url`, path: 'Extension.extension.url' });
    sd.snapshot.element.push({ id: `Extension.extension:${n}.value[x]`, path: 'Extension.extension.value[x]' });
  }
  return sd;
}

describe('package hacker', () => {
  describe('Resource.id', () => {
    test.each([['string'], [null]])('an element based on Resource.id with fhir-type %s becomes id', (fhirType) => {
      const sd = resourceWithId(fhirType);
      const before = JSON.stringify(sd);
      const fixed = fixLoadedResource(sd);
      expect(fixed).not.toBe(sd);
      expect(JSON.stringify(sd)).toBe(before); // the one given isn't changed
      for (const list of [fixed.differential.element, fixed.snapshot.element]) {
        expect(list[0].type[0].code).toBe(FHIRPATH_STRING);
        expect(fhirTypeOf(list[0])).toEqual(['id']);
        expect(fhirTypeOf(list[1])).toEqual(['string']); // Element.id stays a string
      }
      expect(fixLoadedResource(fixed)).toBe(fixed); // idempotent: nothing more to do
    });

    test('already right: the same resource back', () => {
      const sd = resourceWithId('id');
      expect(fixLoadedResource(sd)).toBe(sd);
    });

    test('DSTU2 and STU3 give the type as id itself: left alone', () => {
      const sd = resourceWithId(null, 'id');
      expect(fixLoadedResource(sd)).toBe(sd);
    });
  });

  describe('sub-extension urls', () => {
    test.each([[false, 'confidence'], [false, 'interval'], [true, 'confidence'], [true, 'interval']])('withDiffUrl %s, %s', (withDiffUrl, name) => {
      const ext = { id: 'hl7.fhir.uv.extensions', version: '5.2.0' };
      const sd = fixRegisteredResource(fixRegisteredResource(confidenceInterval(withDiffUrl), ext), ext);
      const diff = sd.differential.element;
      const slice = diff.findIndex(ed => ed.id === `Extension.extension:${name}`);
      const urls = diff.filter(ed => ed.id === `Extension.extension:${name}.url`);
      expect(urls.length).toBe(1);
      expect(diff.indexOf(urls[0])).toBe(slice + 1);
      expect(urls[0].path).toBe('Extension.extension.url');
      expect(urls[0].fixedUri).toBe(name);
      expect(sd.snapshot.element.find(ed => ed.id === `Extension.extension:${name}.url`).fixedUri).toBe(name);
    });

    test('only from an extensions package', () => {
      const sd = confidenceInterval(false);
      expect(fixRegisteredResource(sd, R4)).toBe(sd);
    });
  });

  test.each([[true], [false]])('textLink root max (in the differential: %s)', (inDiff) => {
    const sd = { resourceType: 'StructureDefinition', url: 'http://hl7.org/fhir/StructureDefinition/textLink', type: 'Extension',
      differential: { element: [] }, snapshot: { element: [] } };
    if (inDiff) {
      sd.differential.element.push({ id: 'Extension', path: 'Extension', max: '1' });
    }
    sd.differential.element.push({ id: 'Extension.extension:htmlid', path: 'Extension.extension', max: '*' });
    sd.snapshot.element.push({ id: 'Extension', path: 'Extension', max: '1' });
    sd.snapshot.element.push({ id: 'Extension.extension:data', path: 'Extension.extension', max: '1' });
    const fixed = fixRegisteredResource(sd, { id: 'hl7.fhir.uv.extensions', version: '5.2.0' });
    expect(fixed.snapshot.element[0].max).toBe('*');
    expect(fixed.snapshot.element[1].max).toBe('1');
    if (inDiff) {
      expect(fixed.differential.element[0].max).toBe('*');
    } else {
      expect(fixed.differential.element.length).toBe(1); // no root element added to the differential
    }
  });

  test('fixPackageResource applies the registration and load fixes', () => {
    const cs = { resourceType: 'CodeSystem', url: 'http://terminology.hl7.org/CodeSystem/v2-0391|2.6', version: '2.6' };
    const fcs = fixPackageResource(cs, R4);
    expect(fcs.url).toBe('http://terminology.hl7.org/CodeSystem/v2-0391-2.6');
    expect(fcs.version).toBe('2.6');
    const sd = fixPackageResource(resourceWithId('string'), R4);
    expect(fhirTypeOf(sd.snapshot.element[0])).toEqual(['id']);
    expect(sd.url).toBe('http://example.org/StructureDefinition/test-patient');
  });

  test('fixPackageResource without package information: only the load fixes', () => {
    const cs = { resourceType: 'CodeSystem', url: 'http://terminology.hl7.org/CodeSystem/v2-0391|2.6' };
    expect(fixPackageResource(cs, null)).toBe(cs);
    expect(fhirTypeOf(fixPackageResource(resourceWithId('string'), null).snapshot.element[0])).toEqual(['id']);
  });

  describe('designation-use', () => {
    const designationUse = (url = 'http://hl7.org/fhir/ValueSet/designation-use') => ({
      resourceType: 'ValueSet', url, version: '5.0.0',
      compose: { include: [{ system: 'http://snomed.info/sct', concept: [{ code: '900000000000003001' }, { code: '900000000000013009' }] }] }
    });

    test('Acceptable is added', () => {
      const vs = fixLoadedResource(fixLoadedResource(designationUse()));
      const concepts = vs.compose.include[0].concept;
      expect(concepts.length).toBe(3);
      expect(concepts[2]).toEqual({ code: '900000000000549004', display: 'Acceptable' });
    });

    test('other value sets are left alone', () => {
      const vs = designationUse('http://example.org/ValueSet/other');
      expect(fixLoadedResource(vs)).toBe(vs);
    });
  });

  test('SimpleQuantity: sqty-1 added, and the profile marked as merged', () => {
    const sd = { resourceType: 'StructureDefinition', url: 'http://example.org/StructureDefinition/x', type: 'Observation',
      snapshot: { element: [{ id: 'Observation.valueQuantity', path: 'Observation.valueQuantity',
        type: [{ code: 'Quantity', profile: ['http://hl7.org/fhir/StructureDefinition/SimpleQuantity'] }] }] } };
    const fixed = fixLoadedResource(sd);
    const ed = fixed.snapshot.element[0];
    expect(ed.constraint.map(c => c.key)).toEqual(['sqty-1']);
    expect(ed.type[0]._profile[0].extension).toEqual([{ url: EXT_TYPE_PROFILE_CONSTRAINTS, valueCode: 'full' }]);
    expect(fixLoadedResource(fixed)).toBe(fixed);
    expect(sd.snapshot.element[0].constraint).toBeUndefined();
  });

  test('the R4 vital signs binding is backed off to extensible', () => {
    const sd = { resourceType: 'StructureDefinition', url: 'http://hl7.org/fhir/StructureDefinition/bp', version: '4.0.1', type: 'Observation',
      baseDefinition: 'http://hl7.org/fhir/StructureDefinition/vitalsigns',
      snapshot: { element: [{ path: 'Observation.component.value[x]', binding: { strength: 'required', valueSet: 'http://hl7.org/fhir/ValueSet/ucum-vitals-common|4.0.1' } }] } };
    expect(fixRegisteredResource(sd, R4).snapshot.element[0].binding.strength).toBe('extensible');
  });

  test('the R4 extensions pack loses the R5-only types', () => {
    const sd = { resourceType: 'StructureDefinition', url: 'http://hl7.org/fhir/StructureDefinition/x', type: 'Extension',
      snapshot: { element: [{ path: 'Extension.value[x]', type: [{ code: 'string' }, { code: 'integer64' }, { code: 'CodeableReference' }] }] } };
    expect(fixRegisteredResource(sd, { id: 'hl7.fhir.uv.extensions.r4', version: '5.2.0' }).snapshot.element[0].type).toEqual([{ code: 'string' }]);
  });

  test('StructureDefinitionContext applies the fixes to StructureDefinitions from a package', () => {
    const ctx = new StructureDefinitionContext();
    const sd = resourceWithId('string');
    ctx.see(sd, R4);
    const seen = ctx.fetchStructureDefinition('http://example.org/StructureDefinition/test-patient');
    expect(fhirTypeOf(seen.snapshot.element[0])).toEqual(['id']);
    expect(fhirTypeOf(sd.snapshot.element[0])).toEqual(['string']); // not the one given

    const loose = new StructureDefinitionContext();
    loose.see(resourceWithId('string'));
    expect(fhirTypeOf(loose.fetchStructureDefinition('http://example.org/StructureDefinition/test-patient').snapshot.element[0])).toEqual(['string']);
  });
});
