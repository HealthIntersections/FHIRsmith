//
// Generated from conv40_N/datatypes40_N/metadata40_N/TriggerDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const DataRequirement40_N = require('./DataRequirement40_N');
const Expression40_N = require('./Expression40_N');
const String40_N = require('../primitive40_N/String40_N');


function convertTriggerDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'TriggerDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CrossVersionElements40_N.urls("TriggerDefinition", "5.0", ["code", "subscriptionTopic"], CrossVersionElements40_N.urls("TriggerDefinition", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "code", "subscriptionTopic");
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertTriggerType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), "TriggerDefinition", "timing", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getData())) {
    tgt.addData(DataRequirement40_N.convertDataRequirement$1(t));
  }
  if (src.hasCondition()) {
    tgt.setCondition(Expression40_N.convertExpression$1(src.getCondition()));
  }
  return tgt;
}

function convertTriggerDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'TriggerDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "code", "subscriptionTopic");
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertTriggerType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), "TriggerDefinition", "timing", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getDataList())) {
    tgt.addData(DataRequirement40_N.convertDataRequirement$2(t));
  }
  if (src.hasCondition()) {
    tgt.setCondition(Expression40_N.convertExpression$3(src.getCondition()));
  }
  return tgt;
}

function convertTriggerDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'TriggerDefinition'))) {
    return convertTriggerDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'TriggerDefinition'))) {
    return convertTriggerDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTriggerDefinition for ' + $J.describeArgs(a));
}
function convertTriggerType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.TriggerDefinition.TriggerType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "named-event":
        tgt.setValue("named-event");
        break;
      case "periodic":
        tgt.setValue("periodic");
        break;
      case "data-changed":
        tgt.setValue("data-changed");
        break;
      case "data-added":
        tgt.setValue("data-added");
        break;
      case "data-modified":
        tgt.setValue("data-modified");
        break;
      case "data-removed":
        tgt.setValue("data-removed");
        break;
      case "data-accessed":
        tgt.setValue("data-accessed");
        break;
      case "data-access-ended":
        tgt.setValue("data-access-ended");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTriggerType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.TriggerDefinition.TriggerType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "named-event":
        tgt.setValue("named-event");
        break;
      case "periodic":
        tgt.setValue("periodic");
        break;
      case "data-changed":
        tgt.setValue("data-changed");
        break;
      case "data-added":
        tgt.setValue("data-added");
        break;
      case "data-modified":
        tgt.setValue("data-modified");
        break;
      case "data-removed":
        tgt.setValue("data-removed");
        break;
      case "data-accessed":
        tgt.setValue("data-accessed");
        break;
      case "data-access-ended":
        tgt.setValue("data-access-ended");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTriggerType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTriggerType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTriggerType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTriggerType for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertTriggerDefinition,
  convertTriggerDefinition$1,
  convertTriggerDefinition$2,
  convertTriggerType,
  convertTriggerType$1,
  convertTriggerType$2
});
