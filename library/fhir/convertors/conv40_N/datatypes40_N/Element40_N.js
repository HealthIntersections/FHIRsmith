//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.Element40_N: the id and extensions of an
 * element (or of a primitive's holder: see conversion-support).
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/Element40_N
 */

const S = require('../../conversion-support');
const Extension40_N = require('./special40_N/Extension40_N');

class Element40_N {
  constructor(advisor) {
    this.advisor = advisor;
  }

  static isExemptExtension(url, extensionsToIgnore) {
    return extensionsToIgnore.includes(url);
  }

  copyElementToR6(src, tgt, extensionUrlsToIgnore = []) {
    this.copy(src, tgt, extensionUrlsToIgnore, 'R6');
  }

  copyElementToR4(src, tgt, extensionUrlsToIgnore = []) {
    this.copy(src, tgt, extensionUrlsToIgnore, 'R4');
  }

  copy(src, tgt, extensionUrlsToIgnore, to) {
    if (src.id !== undefined && src.id !== null && src.id !== '') {
      tgt.id = src.id;
    }
    for (const e of S.getList(src, 'extension')) {
      if (!Element40_N.isExemptExtension(e.url, extensionUrlsToIgnore)) {
        if (this.advisor.useAdvisorForExtension(e)) {
          const convertedExtension = {};
          this.advisor.handleExtension(e, convertedExtension, to);
          S.addExtension(tgt, convertedExtension);
        } else {
          S.addExtension(tgt, to === 'R6' ? Extension40_N.convertExtensionToR6(e) : Extension40_N.convertExtensionToR4(e));
        }
      }
    }
  }
}

module.exports = { Element40_N };
