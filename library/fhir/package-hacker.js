//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Workarounds for problems in published packages that can't (practically) be fixed in the packages
 * themselves. All the hacks live here, so that there's one place to look. A port of Java's
 * org.hl7.fhir.services.utilities.PackageHackerRN (core commit 51c48e6c9c), on resources as JSON:
 *
 *  - fixRegisteredResource(resource, packageInfo): what Java does when a resource is registered
 *    from a package (fixes keyed by url, version and package)
 *  - fixLoadedResource(resource): what Java does when a resource is loaded from a package (Resource.id
 *    typed as id, SimpleQuantity's sqty-1, binding-definition as markdown, designation-use)
 *  - fixPackageResource(resource, packageInfo): both (as Java, the registration fixes only when there's
 *    package information)
 *
 * Not ported: fixBindingDescriptions, which Java applies when it renders a binding description.
 *
 * Unlike Java, these never change the resource they are given: a resource that needs a fix is
 * copied, and the copy fixed and returned; one that doesn't is returned as it is. (Java changes the
 * resource in place, and has had to take care that shared definitions aren't changed - core #2470.)
 * Each fix is written to run twice: first to see whether it would change anything, then, on the copy,
 * to change it.
 *
 * Applied by StructureDefinitionContext.see(), for StructureDefinitions from a package; anything else
 * that loads resources from packages should call fixPackageResource itself.
 *
 * @module library/fhir/package-hacker
 */

const EXT_FHIR_TYPE = 'http://hl7.org/fhir/StructureDefinition/structuredefinition-fhir-type';
const EXT_BINDING_DEFINITION = 'http://hl7.org/fhir/tools/StructureDefinition/binding-definition';
const EXT_TYPE_PROFILE_CONSTRAINTS = 'http://hl7.org/fhir/tools/StructureDefinition/type-profile-constraints';
const FHIRPATH_STRING = 'http://hl7.org/fhirpath/System.String';
const DESIGNATION_USE = 'http://hl7.org/fhir/ValueSet/designation-use';
const SNOMED_CT = 'http://snomed.info/sct';
const ACCEPTABLE = '900000000000549004';
const SIMPLE_QUANTITY = 'http://hl7.org/fhir/StructureDefinition/SimpleQuantity';

// code systems registered with a version in their url: the url and version they should have
const URL_HACKS = {
  'http://terminology.hl7.org/CodeSystem/v2-0391|2.6': ['http://terminology.hl7.org/CodeSystem/v2-0391-2.6', '2.6'],
  'http://terminology.hl7.org/CodeSystem/v2-0391|2.4': ['http://terminology.hl7.org/CodeSystem/v2-0391-2.4', '2.4'],
  'http://terminology.hl7.org/CodeSystem/v2-0360|2.7': ['http://terminology.hl7.org/CodeSystem/v2-0360-2.7', '2.7'],
  'http://terminology.hl7.org/CodeSystem/v2-0006|2.1': ['http://terminology.hl7.org/CodeSystem/v2-0006-2.1', '2.1'],
  'http://terminology.hl7.org/CodeSystem/v2-0006|2.4': ['http://terminology.hl7.org/CodeSystem/v2-0006-2.4', '2.4'],
  'http://terminology.hl7.org/CodeSystem/v2-0360|2.3.1': ['http://terminology.hl7.org/CodeSystem/v2-0360-2.3.1', '2.3.1']
};

const SERVICE_REQUEST_DESCRIPTION = 'Codes for tests or services that can be carried out by a designated individual, organization or healthcare service.  For laboratory, LOINC is  (preferred)[http://build.fhir.org/terminologies.html#preferred] and a valueset using LOINC Order codes is available [here](valueset-diagnostic-requests.html).';
const SERVICE_REQUEST_FIXED = 'Codes for tests or services that can be carried out by a designated individual, organization or healthcare service.  For laboratory, LOINC is  (preferred)[http://build.fhir.org/terminologies.html#preferred].';

const R5_ONLY_TYPES = ['integer64', 'CodeableReference', 'RatioRange', 'Availability', 'ExtendedContactDetail'];

const snapshotOf = (sd) => (sd.snapshot && Array.isArray(sd.snapshot.element) ? sd.snapshot.element : []);
const differentialOf = (sd) => (sd.differential && Array.isArray(sd.differential.element) ? sd.differential.element : []);
const allElements = (sd) => [...snapshotOf(sd), ...differentialOf(sd)];
const hasFixed = (ed) => Object.keys(ed).some(k => k.startsWith('fixed'));
const extensionValue = (ext) => {
  const k = Object.keys(ext).find(n => n.startsWith('value'));
  return k ? ext[k] : undefined;
};

/**
 * A run of the fixes: with write false, whether any would change anything (stopping at the first);
 * with write true, making the changes. A fix calls change(() => ...) where it would change something
 */
class Run {
  constructor(write) {
    this.write = write;
    this.changed = false;
  }

  /** returns false when the fixes can stop: a dry run has found a change */
  change(fn) {
    this.changed = true;
    if (this.write) {
      fn();
    }
    return this.write;
  }
}

// ---- registration ---------------------------------------------------------------------------------

function registered(r, packageInfo, run) {
  const hack = URL_HACKS[r.url];
  if (hack) {
    run.change(() => {
      r.url = hack[0];
      r.version = hack[1];
    });
  }
  if (r.url === 'http://hl7.org/fhir/ValueSet/languages' && r.experimental !== false) {
    run.change(() => {
      r.experimental = false;
    });
  }
  const isSD = r.resourceType === 'StructureDefinition';
  if (isSD && r.url === 'http://hl7.org/fhir/StructureDefinition/iso21090-nullFlavor' && r.version === '4.0.1') {
    for (const ed of allElements(r)) {
      if (ed.binding && ed.binding.valueSet === 'http://terminology.hl7.org/ValueSet/v3-NullFlavor|4.0.1') {
        run.change(() => {
          ed.binding.valueSet = 'http://terminology.hl7.org/ValueSet/v3-NullFlavor';
        });
      }
    }
  }
  if (isSD && r.url === 'http://hl7.org/fhir/StructureDefinition/DeviceUseStatement' && r.version === '4.0.1') {
    const from = '[http://hl7.org/fhir/StructureDefinition/bodySite](null.html)';
    for (const ed of allElements(r)) {
      if (typeof ed.requirements === 'string' && ed.requirements.includes(from)) {
        run.change(() => {
          ed.requirements = ed.requirements.split(from).join('[http://hl7.org/fhir/StructureDefinition/bodySite](http://hl7.org/fhir/extension-bodysite.html)');
        });
      }
    }
  }
  if (isSD && r.url === 'http://hl7.org/fhir/StructureDefinition/ServiceRequest' && r.version === '4.0.1') {
    for (const ed of allElements(r)) {
      if (ed.binding && ed.binding.description === SERVICE_REQUEST_DESCRIPTION) {
        run.change(() => {
          ed.binding.description = SERVICE_REQUEST_FIXED;
        });
      }
    }
  }
  if (isSD && typeof r.url === 'string' && r.url.startsWith('http://hl7.org/fhir/StructureDefinition/') && r.version === '4.0.1') {
    // the R4 profile wrongly applies this value set to all types: back off the binding strength
    const vitals = 'http://hl7.org/fhir/StructureDefinition/vitalsigns';
    if (r.type === 'Observation' && (r.url === vitals || r.baseDefinition === vitals)) {
      for (const ed of allElements(r)) {
        if (ed.path === 'Observation.component.value[x]' && ed.binding && ed.binding.valueSet === 'http://hl7.org/fhir/ValueSet/ucum-vitals-common|4.0.1'
          && ed.binding.strength !== 'extensible') {
          run.change(() => {
            ed.binding.strength = 'extensible';
          });
        }
      }
    }
  }
  // work around an r2b issue (snapshot only)
  if (isSD && packageInfo.id === 'hl7.fhir.r2b.core') {
    for (const ed of snapshotOf(r)) {
      if (ed.path === r.type + '.id' && !(ed.base && ed.base.max === '1')) {
        run.change(() => {
          ed.base = { ...(ed.base || {}), max: '1' };
        });
      }
    }
  }
  // work around an issue in the r4 version of the extensions pack
  if (isSD && packageInfo.id === 'hl7.fhir.uv.extensions.r4') {
    for (const ed of allElements(r)) {
      if (Array.isArray(ed.type) && ed.type.some(tr => R5_ONLY_TYPES.includes(tr.code))) {
        run.change(() => {
          ed.type = ed.type.filter(tr => !R5_ONLY_TYPES.includes(tr.code));
        });
      }
    }
  }
  // quantity-confidenceInterval doesn't fix the url of its sub-extensions, so they don't identify an
  // extension. Fixed in the extensions source 2026-10-01 - remove once all the versions in use have
  // been republished
  if (isSD && r.url === 'http://hl7.org/fhir/StructureDefinition/quantity-confidenceInterval'
    && typeof packageInfo.id === 'string' && packageInfo.id.startsWith('hl7.fhir.uv.extensions')) {
    subExtensionUrl(r, 'confidence', run);
    subExtensionUrl(r, 'interval', run);
  }
  // pre-adopt FHIR-59812: textLink repeats on Narrative (max 1 -> *). Remove once the extensions
  // packages in use have been republished with the change
  if (isSD && r.url === 'http://hl7.org/fhir/StructureDefinition/textLink') {
    rootMax(r, '*', run);
  }
}

/** set the max cardinality of the root element, in both the differential and the snapshot */
function rootMax(sd, max, run) {
  for (const ed of allElements(sd)) {
    if (ed.path === sd.type && ed.max !== max) {
      run.change(() => {
        ed.max = max;
      });
    }
  }
}

/**
 * make sure the sub-extension slice Extension.extension:{name} fixes its url to {name}, in both the
 * differential (adding the url element if it's missing) and the snapshot
 */
function subExtensionUrl(sd, name, run) {
  const sliceId = 'Extension.extension:' + name;
  const urlId = sliceId + '.url';
  const diff = differentialOf(sd);
  const slice = diff.findIndex(ed => ed.id === sliceId);
  if (slice > -1) {
    let url = diff.find(ed => ed.id === urlId);
    if (url == null) {
      run.change(() => {
        // straight after the slice (the sub-extensions don't constrain the slice's own extension)
        url = { id: urlId, path: 'Extension.extension.url' };
        diff.splice(slice + 1, 0, url);
      });
    }
    if (url == null || !hasFixed(url)) {
      run.change(() => {
        url.fixedUri = name;
      });
    }
  }
  for (const ed of snapshotOf(sd)) {
    if (ed.id === urlId && !hasFixed(ed)) {
      run.change(() => {
        ed.fixedUri = name;
      });
    }
  }
}

// ---- loading --------------------------------------------------------------------------------------

function loaded(r, run) {
  if (r.resourceType === 'StructureDefinition') {
    for (const ed of differentialOf(r)) {
      loadedElement(ed, run);
    }
    for (const ed of snapshotOf(r)) {
      loadedElement(ed, run);
      simpleQuantity(ed, run);
    }
  }
  if (r.resourceType === 'ValueSet' && r.url === DESIGNATION_USE) {
    designationUse(r, run);
  }
}

function loadedElement(ed, run) {
  if (typeof ed.definition === 'string' && ed.definition.includes('http://hl7.org/fhir/5.0.0-snapshot3/')) {
    run.change(() => {
      ed.definition = ed.definition.split('http://hl7.org/fhir/5.0.0-snapshot3/').join('http://hl7.org/fhir/R5/');
    });
  }
  // the binding-definition extension's value is markdown
  if (ed.binding && Array.isArray(ed.binding.extension)) {
    const ext = ed.binding.extension.find(e => e.url === EXT_BINDING_DEFINITION);
    if (ext && (ext.valueMarkdown === undefined || Object.keys(ext).filter(k => k.startsWith('value')).length > 1)) {
      const v = extensionValue(ext);
      if (v !== undefined) {
        run.change(() => {
          for (const k of Object.keys(ext).filter(n => n.startsWith('value'))) {
            delete ext[k];
          }
          ext.valueMarkdown = String(v);
        });
      }
    }
  }
  resourceIdType(ed, run);
}

/**
 * In R6, Resource.id is an id and Element.id is a string, but the published definitions don't say
 * so consistently: in 6.0.0-ballot5 only 8 of the 124 resource StructureDefinitions give their id
 * the fhir-type 'id'; the rest say 'string', though their base is Resource.id. So force it, for
 * every element based on Resource.id typed as FHIRPath's System.String (R4 and later; DSTU2 and
 * STU3 give the type as id itself, and are left alone). Remove once the spec build is consistent
 */
function resourceIdType(ed, run) {
  if (ed.base && ed.base.path === 'Resource.id' && Array.isArray(ed.type) && ed.type.length === 1 && ed.type[0].code === FHIRPATH_STRING) {
    const t = ed.type[0];
    const exts = (t.extension || []).filter(e => e.url === EXT_FHIR_TYPE);
    if (exts.length === 0 || extensionValue(exts[0]) !== 'id') {
      run.change(() => {
        t.extension = [...(t.extension || []).filter(e => e.url !== EXT_FHIR_TYPE), { url: EXT_FHIR_TYPE, valueUrl: 'id' }];
      });
    }
  }
}

/**
 * Snapshots made before the constraints on the root of a datatype profile were merged into the
 * element that references it are missing them. The only datatype profile in the core specifications
 * is SimpleQuantity, and all its root adds to Quantity is sqty-1: add that, and mark the profile as
 * fully merged. Only for elements with one type, Quantity, with one profile, SimpleQuantity
 */
function simpleQuantity(ed, run) {
  if (!Array.isArray(ed.type) || ed.type.length !== 1) {
    return;
  }
  const t = ed.type[0];
  if (t.code !== 'Quantity' || !Array.isArray(t.profile) || t.profile.length !== 1) {
    return;
  }
  const url = t.profile[0];
  const ext = Array.isArray(t._profile) && t._profile[0] && Array.isArray(t._profile[0].extension) ? t._profile[0].extension : [];
  if (typeof url !== 'string' || !(url === SIMPLE_QUANTITY || url.startsWith(SIMPLE_QUANTITY + '|')) || ext.some(e => e.url === EXT_TYPE_PROFILE_CONSTRAINTS)) {
    return;
  }
  run.change(() => {
    if (!(ed.constraint || []).some(inv => inv.key === 'sqty-1')) {
      ed.constraint = [...(ed.constraint || []), {
        key: 'sqty-1', severity: 'error', human: 'The comparator is not used on a SimpleQuantity', expression: 'comparator.empty()', source: SIMPLE_QUANTITY
      }];
    }
    const p = Array.isArray(t._profile) && t._profile[0] ? { ...t._profile[0] } : {};
    p.extension = [...(p.extension || []), { url: EXT_TYPE_PROFILE_CONSTRAINTS, valueCode: 'full' }];
    t._profile = [p];
  });
}

/**
 * The terminology committee decided an expansion gives the code system's display, where it differs,
 * as a designation with use SNOMED CT 900000000000549004 (Acceptable). Published versions of
 * designation-use don't list it: add it to the enumerated SNOMED CT include
 */
function designationUse(vs, run) {
  for (const inc of (vs.compose && vs.compose.include) || []) {
    if (inc.system === SNOMED_CT && !inc.version && Array.isArray(inc.concept) && inc.concept.length > 0 && !inc.filter && !inc.valueSet) {
      if (!inc.concept.some(c => c.code === ACCEPTABLE)) {
        run.change(() => {
          inc.concept.push({ code: ACCEPTABLE, display: 'Acceptable' });
        });
      }
      return;
    }
  }
}

// ---- the entry points -----------------------------------------------------------------------------

/** the resource, or a fixed copy of it, if fix (run => ...) would change it */
function apply(resource, fix) {
  if (resource == null || typeof resource !== 'object') {
    return resource;
  }
  const dry = new Run(false);
  fix(resource, dry);
  if (!dry.changed) {
    return resource;
  }
  const copy = structuredClone(resource);
  fix(copy, new Run(true));
  return copy;
}

/** The fixes Java makes when a resource is registered from a package */
function fixRegisteredResource(resource, packageInfo) {
  return apply(resource, (r, run) => registered(r, packageInfo || {}, run));
}

/** The fixes Java makes when a resource is loaded from a package */
function fixLoadedResource(resource) {
  return apply(resource, (r, run) => loaded(r, run));
}

/** Both: the registration fixes only when there's package information */
function fixPackageResource(resource, packageInfo) {
  return apply(resource, (r, run) => {
    if (packageInfo) {
      registered(r, packageInfo, run);
    }
    loaded(r, run);
  });
}

module.exports = { fixRegisteredResource, fixLoadedResource, fixPackageResource, EXT_FHIR_TYPE, EXT_TYPE_PROFILE_CONSTRAINTS };
