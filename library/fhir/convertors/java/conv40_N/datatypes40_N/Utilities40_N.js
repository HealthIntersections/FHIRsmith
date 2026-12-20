//
// Generated from conv40_N/datatypes40_N/Utilities40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertType$1(src, tgt) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_BASE_TYPE_MARKERS);
  let code = src.primitiveValue();
  if (hasBaseMarker(src)) {
    tgt.setValue("Base");
  } else if ($J.Utilities.existsInList(code, "Media")) {
    setType(tgt, code, "DocumentReference");
  } else if ($J.Utilities.existsInList(code, "DeviceUseStatement")) {
    setType(tgt, code, "DeviceUsage");
  } else if ($J.Utilities.existsInList(code, "DocumentManifest")) {
    setType(tgt, code, "List");
  } else if ($J.Utilities.existsInList(code, "MedicinalProduct")) {
    setType(tgt, code, "MedicinalProductDefinition");
  } else if ($J.Utilities.existsInList(code, "MedicinalProductAuthorization")) {
    setType(tgt, code, "RegulatedAuthorization");
  } else if ($J.Utilities.existsInList(code, "RequestGroup")) {
    setType(tgt, code, "RequestOrchestration");
  } else if ($J.Utilities.existsInList(code, "MedicinalProductIngredient")) {
    setType(tgt, code, "Ingredient");
  } else if ($J.Utilities.existsInList(code, "MedicinalProductManufactured")) {
    setType(tgt, code, "ManufacturedItemDefinition");
  } else if ($J.Utilities.existsInList(code, "MedicinalProductPackaged")) {
    setType(tgt, code, "PackagedProductDefinition");
  } else if ($J.Utilities.existsInList(code, "MedicinalProductPharmaceutical")) {
    setType(tgt, code, "AdministrableProductDefinition");
  } else if ($J.Utilities.existsInList(code, "SubstanceSpecification")) {
    setType(tgt, code, "SubstanceDefinition");
  } else if ($J.Utilities.existsInList(code, "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductInteraction", "MedicinalProductUndesirableEffect", "ClinicalUseDefinition")) {
    setType(tgt, code, "SubstanceDefinition");
  } else if ($J.Utilities.existsInList(code, "EffectEvidenceSynthesis", "CatalogEntry", "ResearchDefinition", "ResearchElementDefinition", "RiskEvidenceSynthesis", "Contributor", "ProdCharacteristic", "SubstanceAmount")) {
    setType(tgt, code, "Basic");
  } else if ($J.Utilities.existsInList(code, "Any")) {
    setType(tgt, code, "Resource");
  } else {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.FHIRTypes', code));
  }
}

function convertType$2(src, tgt, baseMarker) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_OPDEF_ORIGINAL_TYPE);
  if (src.hasExtension(VersionConvertorConstants.EXT_OPDEF_ORIGINAL_TYPE)) {
    tgt.setValueAsString(src.getExtensionString(VersionConvertorConstants.EXT_OPDEF_ORIGINAL_TYPE));
  } else if (src.hasValue()) {
    setR4TypeCode(tgt, src.asStringValue(), baseMarker);
  }
}

function convertType(...a) {
  if (a.length === 3 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'CodeType')) && (a[2] == null || typeof a[2] === 'string')) {
    return convertType$2(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'PrimitiveType'))) {
    return convertType$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertType for ' + $J.describeArgs(a));
}
function setType(tgt, original, value) {
  tgt.setValueAsString(value);
  tgt.addExtension($J.create('r6', 'Extension').setUrl(VersionConvertorConstants.EXT_OPDEF_ORIGINAL_TYPE).setValue($J.prim('r6', 'code', original)));
}

function setR4TypeCode(tgt, code, baseMarker) {
  if ($J.m("Base", "equals", code)) {
    tgt.setValueAsString("Type");
    tgt.addExtension($J.create('r4', 'Extension').setUrl(baseMarker).setValue($J.prim('r4', 'code', "Base")));
  } else {
    tgt.setValueAsString(code);
  }
}

function hasBaseMarker(src) {
  for (let url of $J.iter(VersionConvertorConstants.EXT_BASE_TYPE_MARKERS)) {
    if (src.hasExtension(url) && $J.m("Base", "equals", src.getExtensionByUrl(url).getValue().primitiveValue())) {
      return true;
    }
  }
  return false;
}

function convertParameterType$1(src) {
  let tgt = src.hasValue() ? $J.prim('r6', 'uri', src.getValueAsString()) : $J.prim('r6', 'uri');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_BASE_TYPE_MARKERS);
  if (hasBaseMarker(src)) {
    tgt.setValue("Base");
  } else if ($J.m("Any", "equals", src.getValueAsString())) {
    tgt.setValue("Resource");
    tgt.addExtension($J.create('r6', 'Extension').setUrl(VersionConvertorConstants.EXT_OPDEF_ORIGINAL_TYPE).setValue($J.prim('r6', 'code', "Any")));
  }
  return tgt;
}

function convertParameterType$2(src) {
  let tgt = $J.prim('r4', 'code');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_OPDEF_ORIGINAL_TYPE);
  if (src.hasExtension(VersionConvertorConstants.EXT_OPDEF_ORIGINAL_TYPE)) {
    tgt.setValueAsString(src.getExtensionString(VersionConvertorConstants.EXT_OPDEF_ORIGINAL_TYPE));
  } else if (src.hasValue()) {
    setR4TypeCode(tgt, src.getValueAsString(), VersionConvertorConstants.EXT_OPDEF_PARAM_TYPE_R5);
  }
  return tgt;
}

function convertParameterType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeType'))) {
    return convertParameterType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'UriType'))) {
    return convertParameterType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertParameterType for ' + $J.describeArgs(a));
}
function convertPositiveIntOrStringToCodeableConcept$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.primitiveValue() != null) {
    tgt.setText(src.primitiveValue());
  }
  if ($J.isInstance(src, 'r4', 'PositiveIntType')) {
    tgt.addExtension($J.create('r6', 'Extension').setUrl(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE).setValue($J.prim('r6', 'code', "positiveInt")));
  }
  return tgt;
}

function convertPositiveIntOrStringToCodeableConcept$2(src, url) {
  let tgt = convertPositiveIntOrStringToCodeableConcept$1(src);
  if ((tgt != null) && (src).hasExtension(url)) {
    let kept = $J.cast($J.context('40_N').getVersionConvertor_40_N().convertType((src).getExtensionByUrl(url).getValue()), 'r6', 'CodeableConcept');
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url, "equals", e.getUrl()));
    tgt.setId(kept.getId());
    $J.m(tgt.getCodingList(), "addAll", kept.getCodingList());
    if (kept.hasText()) {
      tgt.setTextElement(kept.getTextElement());
    }
  }
  return tgt;
}

function convertPositiveIntOrStringToCodeableConcept(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Type')) && (a[1] == null || typeof a[1] === 'string')) {
    return convertPositiveIntOrStringToCodeableConcept$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Type'))) {
    return convertPositiveIntOrStringToCodeableConcept$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPositiveIntOrStringToCodeableConcept for ' + $J.describeArgs(a));
}
function convertCodeableConceptToPositiveIntOrString$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.m("positiveInt", "equals", src.getExtensionString(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE)) ? $J.prim('r4', 'positiveInt') : $J.prim('r4', 'string');
  if (src.hasText()) {
    tgt.setValueAsString(src.getText());
  }
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_ORIGINAL_DATATYPE);
  return tgt;
}

function convertCodeableConceptToPositiveIntOrString$2(src, url) {
  let tgt = convertCodeableConceptToPositiveIntOrString$1(src);
  if ((tgt != null) && ((src.hasCoding() || src.getTextElement().hasId()) || src.getTextElement().hasExtension())) {
    let cc = $J.cast($J.context('40_N').getVersionConvertor_40_N().convertType(src), 'r4', 'CodeableConcept');
    $J.m(cc.getExtension(), "removeIf", (e) => $J.m(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, "equals", e.getUrl()));
    (tgt).addExtension(url, cc);
  }
  return tgt;
}

function convertCodeableConceptToPositiveIntOrString(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept')) && (a[1] == null || typeof a[1] === 'string')) {
    return convertCodeableConceptToPositiveIntOrString$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeableConcept'))) {
    return convertCodeableConceptToPositiveIntOrString$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCodeableConceptToPositiveIntOrString for ' + $J.describeArgs(a));
}
function canHoldR4(tgt, value) {
  if (((!($J.isInstance(tgt, 'r4', 'Enumeration'))) || (value == null)) || $J.m(value, "isEmpty")) {
    return true;
  }
  try {
    (tgt).getEnumFactory().fromCode(value);
    return true;
  } catch ($e) {
    if ($J.isException($e, ["IllegalArgumentException", "FHIRException"])) {
      return false;
    } else {
      throw $e;
    }
  }
}

function canHoldR6(tgt, value) {
  if (((!($J.isInstance(tgt, 'r6', 'Enumeration'))) || (value == null)) || $J.m(value, "isEmpty")) {
    return true;
  }
  try {
    (tgt).getEnumFactory().fromCode(value);
    return true;
  } catch ($e) {
    if ($J.isException($e, ["IllegalArgumentException", "FHIRException"])) {
      return false;
    } else {
      throw $e;
    }
  }
}

Object.assign(module.exports, {
  convertType,
  convertType$1,
  convertType$2,
  setType,
  setR4TypeCode,
  hasBaseMarker,
  convertParameterType,
  convertParameterType$1,
  convertParameterType$2,
  convertPositiveIntOrStringToCodeableConcept,
  convertPositiveIntOrStringToCodeableConcept$1,
  convertPositiveIntOrStringToCodeableConcept$2,
  convertCodeableConceptToPositiveIntOrString,
  convertCodeableConceptToPositiveIntOrString$1,
  convertCodeableConceptToPositiveIntOrString$2,
  canHoldR4,
  canHoldR6
});
