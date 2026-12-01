//
// Generated from conv40_N/datatypes40_N/BackboneElement40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Extension40_N = require('./special40_N/Extension40_N');


function copyBackboneElement$1(src, tgt, ...extensionUrlsToIgnore) {
  extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, extensionUrlsToIgnore);
  if (src.hasModifierExtension()) {
    for (let e of $J.iter(src.getModifierExtension())) {
      if (!isExemptExtension(e.getUrl(), extensionUrlsToIgnore)) {
        tgt.addModifierExtension(Extension40_N.convertExtension$1(e));
      }
    }
  }
}

function copyBackboneElement$2(src, tgt, ...extensionUrlsToIgnore) {
  extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, extensionUrlsToIgnore);
  if (src.hasModifierExtension()) {
    for (let e of $J.iter(src.getModifierExtensionList())) {
      if (!isExemptExtension(e.getUrl(), extensionUrlsToIgnore)) {
        tgt.addModifierExtension(Extension40_N.convertExtension$2(e));
      }
    }
  }
}

function copyBackboneElement$3(src, tgt, ...var_) {
  var_ = $J.varargs(var_);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, var_);
  if (src.hasModifierExtension()) {
    for (let e of $J.iter(src.getModifierExtensionList())) {
      tgt.addModifierExtension(Extension40_N.convertExtension$2(e));
    }
  }
}

function copyBackboneElement$4(src, tgt, ...var_) {
  var_ = $J.varargs(var_);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, var_);
  if (src.hasModifierExtension()) {
    for (let e of $J.iter(src.getModifierExtension())) {
      tgt.addModifierExtension(Extension40_N.convertExtension$1(e));
    }
  }
}

function copyBackboneElement(...a) {
  if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'BackboneElement')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'BackboneElement'))) {
    return copyBackboneElement$1(...a);
  }
  if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'BackboneElement')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'BackboneElement'))) {
    return copyBackboneElement$2(...a);
  }
  if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'BackboneType')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'BackboneType'))) {
    return copyBackboneElement$3(...a);
  }
  if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'BackboneType')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'BackboneType'))) {
    return copyBackboneElement$4(...a);
  }
  throw new $J.IllegalArgumentException('No overload of copyBackboneElement for ' + $J.describeArgs(a));
}
function isExemptExtension(url, extensionsToIgnore) {
  return $J.m($J.Arrays.asList(extensionsToIgnore), "contains", url);
}

Object.assign(module.exports, {
  copyBackboneElement,
  copyBackboneElement$1,
  copyBackboneElement$2,
  copyBackboneElement$3,
  copyBackboneElement$4,
  isExemptExtension
});
