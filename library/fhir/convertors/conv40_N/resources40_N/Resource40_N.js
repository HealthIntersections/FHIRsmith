//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.resources40_N.Resource40_N: the elements every resource has,
 * and converting a resource by its type.
 *
 * RESOURCES lists the resource convertors that have been ported; any other type fails as Java
 * does for a type it doesn't handle ("The resource X cannot be converted").
 *
 * @module library/fhir/convertors/conv40_N/resources40_N/Resource40_N
 */

const S = require('../../conversion-support');
const P = require('../datatypes40_N/primitive40_N');
const Extension40_N = require('../datatypes40_N/special40_N/Extension40_N');

const special = name => require('../datatypes40_N/special40_N/' + name);
const resource = name => require('./' + name);

// resource type -> [function to R6, function to R4]
const RESOURCES = {
  ConceptMap: [r => resource('ConceptMap40_N').convertConceptMapToR6(r), r => resource('ConceptMap40_N').convertConceptMapToR4(r)]
};

class Resource40_N {
  constructor(advisor) {
    this.advisor = advisor;
  }

  copyResourceToR6(src, tgt) {
    if (S.hasPrimitive(S.getPrimitive(src, 'id'))) {
      S.setPrimitive(tgt, 'id', P.Id40_N.convertIdToR6(S.getPrimitive(src, 'id')));
    }
    if (!S.isEmpty(src.meta)) {
      S.setComplex(tgt, 'meta', special('Meta40_N').convertMetaToR6(src.meta));
    }
    if (S.hasPrimitive(S.getPrimitive(src, 'implicitRules'))) {
      S.setPrimitive(tgt, 'implicitRules', P.Uri40_N.convertUriToR6(S.getPrimitive(src, 'implicitRules')));
    }
    if (S.hasPrimitive(S.getPrimitive(src, 'language'))) {
      S.setPrimitive(tgt, 'language', P.Code40_N.convertCodeToR6(S.getPrimitive(src, 'language')));
    }
  }

  copyResourceToR4(src, tgt) {
    if (S.hasPrimitive(S.getPrimitive(src, 'id'))) {
      S.setPrimitive(tgt, 'id', P.Id40_N.convertIdToR4(S.getPrimitive(src, 'id')));
    }
    if (!S.isEmpty(src.meta)) {
      S.setComplex(tgt, 'meta', special('Meta40_N').convertMetaToR4(src.meta));
    }
    if (S.hasPrimitive(S.getPrimitive(src, 'implicitRules'))) {
      S.setPrimitive(tgt, 'implicitRules', P.Uri40_N.convertUriToR4(S.getPrimitive(src, 'implicitRules')));
    }
    if (S.hasPrimitive(S.getPrimitive(src, 'language'))) {
      S.setPrimitive(tgt, 'language', P.Code40_N.convertCodeToR4(S.getPrimitive(src, 'language')));
    }
  }

  convertResourceToR6(src) {
    if (!src) {
      return null;
    }
    const r = RESOURCES[src.resourceType];
    if (r) {
      return r[0](src);
    }
    if (this.advisor.failFastOnNullOrUnknownEntry()) {
      throw new S.FHIRException('The resource ' + src.resourceType + ' cannot be converted from R4 to RN');
    }
    return null;
  }

  convertResourceToR4(src) {
    if (!src) {
      return null;
    }
    const r = RESOURCES[src.resourceType];
    if (r) {
      return r[1](src);
    }
    if (this.advisor.failFastOnNullOrUnknownEntry()) {
      throw new S.FHIRException('The resource ' + src.resourceType + ' cannot be converted from RN to R4');
    }
    return null;
  }

  copyDomainResourceToR6(src, tgt, extensionUrlsToIgnore = []) {
    this.copyResourceToR6(src, tgt);
    if (!S.isEmpty(src.text)) {
      S.setComplex(tgt, 'text', special('Narrative40_N').convertNarrativeToR6(src.text));
    }
    for (const c of S.getList(src, 'contained')) {
      S.addComplex(tgt, 'contained', this.convertResourceToR6(c));
    }
    this.copyExtensions(src, tgt, extensionUrlsToIgnore, 'R6');
  }

  copyDomainResourceToR4(src, tgt, extensionUrlsToIgnore = []) {
    this.copyResourceToR4(src, tgt);
    if (!S.isEmpty(src.text)) {
      S.setComplex(tgt, 'text', special('Narrative40_N').convertNarrativeToR4(src.text));
    }
    for (const c of S.getList(src, 'contained')) {
      S.addComplex(tgt, 'contained', this.convertResourceToR4(c));
    }
    this.copyExtensions(src, tgt, extensionUrlsToIgnore, 'R4');
  }

  copyExtensions(src, tgt, extensionUrlsToIgnore, to) {
    const convert = to === 'R6' ? Extension40_N.convertExtensionToR6 : Extension40_N.convertExtensionToR4;
    for (const extension of S.getList(src, 'extension')) {
      if (this.advisor.useAdvisorForExtension(extension)) {
        const convertExtension = {};
        this.advisor.handleExtension(extension, convertExtension, to);
        S.addExtension(tgt, convertExtension);
      } else if (!this.advisor.ignoreExtension(extension) && !extensionUrlsToIgnore.includes(extension.url)) {
        S.addExtension(tgt, convert(extension));
      }
    }
    for (const extension of S.getList(src, 'modifierExtension')) {
      if (!this.advisor.ignoreExtension(extension)) {
        S.addModifierExtension(tgt, convert(extension));
      }
    }
  }
}

module.exports = { Resource40_N, RESOURCES };
