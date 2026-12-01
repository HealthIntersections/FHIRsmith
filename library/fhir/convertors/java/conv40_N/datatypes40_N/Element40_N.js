//
// Generated from conv40_N/datatypes40_N/Element40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Extension40_N = require('./special40_N/Extension40_N');

class Element40_N {
  constructor(advisor) {
    this.advisor = null;
    this.advisor = advisor;
  }
  static isExemptExtension(url, extensionsToIgnore) {
    return $J.m($J.Arrays.asList(extensionsToIgnore), "contains", url);
  }

  copyElement$1(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    if (src.hasId()) {
      tgt.setId(src.getId());
    }
    if (src.hasExtension()) {
      for (let e of $J.iter(src.getExtension())) {
        if (!Element40_N.isExemptExtension(e.getUrl(), extensionUrlsToIgnore)) {
          if (this.advisor.useAdvisorForExtension(e)) {
            let convertedExtension = $J.create('r6', 'Extension');
            this.advisor.handleExtension(e, convertedExtension);
            tgt.addExtension(convertedExtension);
          } else {
            tgt.addExtension(Extension40_N.convertExtension$1(e));
          }
        }
      }
    }
  }

  copyElement$2(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    if (src.hasId()) {
      tgt.setId(src.getId());
    }
    if (src.hasExtension()) {
      for (let e of $J.iter(src.getExtension())) {
        if (!Element40_N.isExemptExtension(e.getUrl(), extensionUrlsToIgnore)) {
          if (this.advisor.useAdvisorForExtension(e)) {
            let convertedExtension = $J.create('r4', 'Extension');
            this.advisor.handleExtension(e, convertedExtension);
            tgt.addExtension(convertedExtension);
          } else {
            tgt.addExtension(Extension40_N.convertExtension$2(e));
          }
        }
      }
    }
  }

  copyElement(...a) {
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Element')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Element'))) {
      return this.copyElement$1(...a);
    }
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Element')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Element'))) {
      return this.copyElement$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of copyElement for ' + $J.describeArgs(a));
  }
}
Object.assign(module.exports, { Element40_N, isExemptExtension: Element40_N.isExemptExtension });
