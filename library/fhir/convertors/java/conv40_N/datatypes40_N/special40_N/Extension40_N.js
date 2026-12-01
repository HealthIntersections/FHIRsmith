//
// Generated from conv40_N/datatypes40_N/special40_N/Extension40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionDatatype40_N = require('./CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('./CrossVersionElements40_N');
const Uri40_N = require('../primitive40_N/Uri40_N');
const VersionConvertorConstants = require('../../../VersionConvertorConstants');

const VALUE_ID = "id";

function convertExtension$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Extension');
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  if (src.hasValue() && src.getValue().hasExtension(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE)) {
    try {
      let v = $J.createType('r6', src.getValue().getExtensionString(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getValue(), v, VersionConvertorConstants.EXT_ORIGINAL_DATATYPE);
      ($J.cast(v, 'r6', 'PrimitiveType')).setValueAsString(src.getValue().primitiveValue());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
      tgt.setValue(v);
      return tgt;
    } catch ($e) {
      if ($J.isException($e, ["FHIRException", "ClassCastException"])) {
        // (nothing - as in the Java)
      } else {
        throw $e;
      }
    }
  }
  if (!src.hasValue() && src.hasExtension(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE)) {
    let type = src.getExtensionString(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE);
    try {
      let content = $J.create('r4', 'Extension');
      for (let sub of $J.iter(src.getExtension())) {
        if (!$J.m(VALUE_ID, "equals", sub.getUrl())) {
          content.addExtension(sub);
        }
      }
      let v = CrossVersionDatatype40_N.convertFromExtension(content, type, VersionConvertorConstants.EXT_ORIGINAL_DATATYPE);
      if (src.hasExtension(VALUE_ID)) {
        v.setId(src.getExtensionString(VALUE_ID));
      }
      tgt.setValue(v);
      if (src.hasId()) {
        tgt.setId(src.getId());
      }
      return tgt;
    } catch ($e) {
      if ($J.isException($e, ["FHIRException"])) {
        tgt.setValue(null);
      } else {
        throw $e;
      }
    }
  }
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertExtension$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Extension');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  if (src.hasValue()) {
    if (CrossVersionDatatype40_N.isR4Type(src.getValue())) {
      tgt.setValue($J.context('40_N').getVersionConvertor_40_N().convertType(src.getValue()));
    } else if (src.getValue().isPrimitive()) {
      let str = $J.prim('r4', 'string', src.getValue().primitiveValue());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getValue(), str);
      str.addExtension(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, $J.prim('r4', 'code', src.getValue().fhirType()));
      tgt.setValue(str);
    } else {
      tgt.addExtension(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, $J.prim('r4', 'code', src.getValue().fhirType()));
      let content = $J.create('r4', 'Extension');
      CrossVersionDatatype40_N.populateExtension(src.getValue(), content);
      $J.m(tgt.getExtension(), "addAll", content.getExtension());
      if (src.getValue().hasId()) {
        tgt.addExtension(VALUE_ID, $J.prim('r4', 'string', src.getValue().getId()));
      }
    }
  }
  let url4 = CrossVersionElements40_N.url("Extension", "4.0", "value");
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url4, "equals", e.getUrl()));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Extension", "value");
  return tgt;
}

function convertExtension(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension'))) {
    return convertExtension$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Extension'))) {
    return convertExtension$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExtension for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  VALUE_ID,
  convertExtension,
  convertExtension$1,
  convertExtension$2
});
