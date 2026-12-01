//
// Generated from conv40_N/datatypes40_N/special40_N/ElementDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const BackboneElement40_N = require('../BackboneElement40_N');
const Boolean40_N = require('../primitive40_N/Boolean40_N');
const Canonical40_N = require('../primitive40_N/Canonical40_N');
const Code40_N = require('../primitive40_N/Code40_N');
const Coding40_N = require('../general40_N/Coding40_N');
const CrossVersionElements40_N = require('./CrossVersionElements40_N');
const Enumerations40_N = require('../../resources40_N/Enumerations40_N');
const Id40_N = require('../primitive40_N/Id40_N');
const Integer40_N = require('../primitive40_N/Integer40_N');
const MarkDown40_N = require('../primitive40_N/MarkDown40_N');
const String40_N = require('../primitive40_N/String40_N');
const UnsignedInt40_N = require('../primitive40_N/UnsignedInt40_N');
const Uri40_N = require('../primitive40_N/Uri40_N');
const UsageContext40_N = require('../metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../../VersionConvertorConstants');


function convertElementDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition');
  BackboneElement40_N.copyBackboneElement$4(src, tgt, VersionConvertorConstants.EXT_MUST_VALUE, VersionConvertorConstants.EXT_VALUE_ALT);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$1(src.getPathElement()));
  }
  tgt.setRepresentationList($J.m(src.getRepresentation(), "stream").map((...a) => convertPropertyRepresentation(...a)).collect($J.Collectors.toList()));
  if (src.hasSliceName()) {
    tgt.setSliceNameElement(String40_N.convertString$1(src.getSliceNameElement()));
  }
  if (src.hasSliceIsConstraining()) {
    tgt.setSliceIsConstrainingElement(Boolean40_N.convertBoolean$1(src.getSliceIsConstrainingElement()));
  }
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$1(src.getLabelElement()));
  }
  for (let t of $J.iter(src.getCode())) {
    tgt.addCode(Coding40_N.convertCoding$1(t));
  }
  if (src.hasSlicing()) {
    tgt.setSlicing(convertElementDefinitionSlicingComponent$1(src.getSlicing()));
  }
  if (src.hasShort()) {
    tgt.setShortElement(String40_N.convertString$1(src.getShortElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(MarkDown40_N.convertMarkdown$1(src.getDefinitionElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(MarkDown40_N.convertMarkdown$1(src.getCommentElement()));
  }
  if (src.hasRequirements()) {
    tgt.setRequirementsElement(MarkDown40_N.convertMarkdown$1(src.getRequirementsElement()));
  }
  for (let t of $J.iter(src.getAlias())) {
    $J.m(tgt.getAliasList(), "add", String40_N.convertString$1(t));
  }
  if (src.hasMin()) {
    tgt.setMinElement(UnsignedInt40_N.convertUnsignedInt$1(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$1(src.getMaxElement()));
  }
  if (src.hasBase()) {
    tgt.setBase(convertElementDefinitionBaseComponent$1(src.getBase()));
  }
  if (src.hasContentReference()) {
    tgt.setContentReferenceElement(Uri40_N.convertUri$1(src.getContentReferenceElement()));
  }
  for (let t of $J.iter(src.getType())) {
    tgt.addType(convertTypeRefComponent$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "defaultValue", tgt, tgt.getExtension());
  if (src.hasMeaningWhenMissing()) {
    tgt.setMeaningWhenMissingElement(MarkDown40_N.convertMarkdown$1(src.getMeaningWhenMissingElement()));
  }
  if (src.hasOrderMeaning()) {
    tgt.setOrderMeaningElement(String40_N.convertString$1(src.getOrderMeaningElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "fixed", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "pattern", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getExample())) {
    tgt.addExample(convertElementDefinitionExampleComponent$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "minValue", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "maxValue", tgt, tgt.getExtension());
  if (src.hasMaxLength()) {
    tgt.setMaxLengthElement(Integer40_N.convertInteger$1(src.getMaxLengthElement()));
  }
  for (let t of $J.iter(src.getCondition())) {
    $J.m(tgt.getConditionList(), "add", Id40_N.convertId$1(t));
  }
  for (let t of $J.iter(src.getConstraint())) {
    tgt.addConstraint(convertElementDefinitionConstraintComponent$1(t));
  }
  if (src.hasMustSupport()) {
    tgt.setMustSupportElement(Boolean40_N.convertBoolean$1(src.getMustSupportElement()));
  }
  if (src.hasIsModifier()) {
    tgt.setIsModifierElement(Boolean40_N.convertBoolean$1(src.getIsModifierElement()));
  }
  if (src.hasIsModifierReason()) {
    tgt.setIsModifierReasonElement(String40_N.convertString$1(src.getIsModifierReasonElement()));
  }
  if (src.hasIsSummary()) {
    tgt.setIsSummaryElement(Boolean40_N.convertBoolean$1(src.getIsSummaryElement()));
  }
  if (src.hasBinding()) {
    tgt.setBinding(convertElementDefinitionBindingComponent$1(src.getBinding()));
  }
  for (let t of $J.iter(src.getMapping())) {
    tgt.addMapping(convertElementDefinitionMappingComponent$1(t));
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_MUST_VALUE)) {
    tgt.setMustHaveValueElement(Boolean40_N.convertBoolean$1($J.cast(src.getExtensionByUrl(VersionConvertorConstants.EXT_MUST_VALUE).getValueAsPrimitive(), 'r4', 'BooleanType')));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_VALUE_ALT))) {
    $J.m(tgt.getValueAlternativesList(), "add", Canonical40_N.convertCanonical$1($J.cast(ext.getValue(), 'r4', 'CanonicalType')));
  }
  return tgt;
}

function convertElementDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ElementDefinition');
  BackboneElement40_N.copyBackboneElement$3(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$2(src.getPathElement()));
  }
  tgt.setRepresentation($J.m(src.getRepresentationList(), "stream").map((...a) => convertPropertyRepresentation(...a)).collect($J.Collectors.toList()));
  if (src.hasSliceName()) {
    tgt.setSliceNameElement(String40_N.convertString$2(src.getSliceNameElement()));
  }
  if (src.hasSliceIsConstraining()) {
    tgt.setSliceIsConstrainingElement(Boolean40_N.convertBoolean$2(src.getSliceIsConstrainingElement()));
  }
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$2(src.getLabelElement()));
  }
  for (let t of $J.iter(src.getCodeList())) {
    tgt.addCode(Coding40_N.convertCoding$2(t));
  }
  if (src.hasSlicing()) {
    tgt.setSlicing(convertElementDefinitionSlicingComponent$2(src.getSlicing()));
  }
  if (src.hasShort()) {
    tgt.setShortElement(String40_N.convertString$2(src.getShortElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(MarkDown40_N.convertMarkdown$2(src.getDefinitionElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(MarkDown40_N.convertMarkdown$2(src.getCommentElement()));
  }
  if (src.hasRequirements()) {
    tgt.setRequirementsElement(MarkDown40_N.convertMarkdown$2(src.getRequirementsElement()));
  }
  for (let t of $J.iter(src.getAliasList())) {
    $J.m(tgt.getAlias(), "add", String40_N.convertString$2(t));
  }
  if (src.hasMin()) {
    tgt.setMinElement(UnsignedInt40_N.convertUnsignedInt$2(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$2(src.getMaxElement()));
  }
  if (src.hasBase()) {
    tgt.setBase(convertElementDefinitionBaseComponent$2(src.getBase()));
  }
  if (src.hasContentReference()) {
    tgt.setContentReferenceElement(Uri40_N.convertUri$2(src.getContentReferenceElement()));
  }
  for (let t of $J.iter(src.getTypeList())) {
    tgt.addType(convertTypeRefComponent$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "defaultValue", tgt, tgt.getExtension());
  if (src.hasMeaningWhenMissing()) {
    tgt.setMeaningWhenMissingElement(MarkDown40_N.convertMarkdown$2(src.getMeaningWhenMissingElement()));
  }
  if (src.hasOrderMeaning()) {
    tgt.setOrderMeaningElement(String40_N.convertString$2(src.getOrderMeaningElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "fixed", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "pattern", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getExampleList())) {
    tgt.addExample(convertElementDefinitionExampleComponent$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "minValue", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "maxValue", tgt, tgt.getExtension());
  if (src.hasMaxLength()) {
    tgt.setMaxLengthElement(Integer40_N.convertInteger$2(src.getMaxLengthElement()));
  }
  for (let t of $J.iter(src.getConditionList())) {
    $J.m(tgt.getCondition(), "add", Id40_N.convertId$2(t));
  }
  for (let t of $J.iter(src.getConstraintList())) {
    tgt.addConstraint(convertElementDefinitionConstraintComponent$2(t));
  }
  if (src.hasMustSupport()) {
    tgt.setMustSupportElement(Boolean40_N.convertBoolean$2(src.getMustSupportElement()));
  }
  if (src.hasIsModifier()) {
    tgt.setIsModifierElement(Boolean40_N.convertBoolean$2(src.getIsModifierElement()));
  }
  if (src.hasIsModifierReason()) {
    tgt.setIsModifierReasonElement(String40_N.convertString$2(src.getIsModifierReasonElement()));
  }
  if (src.hasIsSummary()) {
    tgt.setIsSummaryElement(Boolean40_N.convertBoolean$2(src.getIsSummaryElement()));
  }
  if (src.hasBinding()) {
    tgt.setBinding(convertElementDefinitionBindingComponent$2(src.getBinding()));
  }
  for (let t of $J.iter(src.getMappingList())) {
    tgt.addMapping(convertElementDefinitionMappingComponent$2(t));
  }
  if (src.hasMustHaveValue()) {
    tgt.addExtension(VersionConvertorConstants.EXT_MUST_VALUE, Boolean40_N.convertBoolean$2(src.getMustHaveValueElement()));
  }
  for (let ct of $J.iter(src.getValueAlternativesList())) {
    tgt.addExtension(VersionConvertorConstants.EXT_VALUE_ALT, Canonical40_N.convertCanonical$2(ct));
  }
  return tgt;
}

function convertElementDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ElementDefinition'))) {
    return convertElementDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition'))) {
    return convertElementDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertElementDefinition for ' + $J.describeArgs(a));
}
function convertPropertyRepresentation$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ElementDefinition.PropertyRepresentation');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "xmlAttr":
        tgt.setValue("xmlAttr");
        break;
      case "xmlText":
        tgt.setValue("xmlText");
        break;
      case "typeAttr":
        tgt.setValue("typeAttr");
        break;
      case "cdaText":
        tgt.setValue("cdaText");
        break;
      case "xhtml":
        tgt.setValue("xhtml");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertPropertyRepresentation$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ElementDefinition.PropertyRepresentation');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "xmlAttr":
        tgt.setValue("xmlAttr");
        break;
      case "xmlText":
        tgt.setValue("xmlText");
        break;
      case "typeAttr":
        tgt.setValue("typeAttr");
        break;
      case "cdaText":
        tgt.setValue("cdaText");
        break;
      case "xhtml":
        tgt.setValue("xhtml");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertPropertyRepresentation(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertPropertyRepresentation$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertPropertyRepresentation$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPropertyRepresentation for ' + $J.describeArgs(a));
}
function convertElementDefinitionSlicingComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition.slicing');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  for (let t of $J.iter(src.getDiscriminator())) {
    tgt.addDiscriminator(convertElementDefinitionSlicingDiscriminatorComponent$1(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasOrdered()) {
    tgt.setOrderedElement(Boolean40_N.convertBoolean$1(src.getOrderedElement()));
  }
  if (src.hasRules()) {
    tgt.setRulesElement(CrossVersionElements40_N.toR6Code(src.getRulesElement(), convertSlicingRules$1(src.getRulesElement()), src.fhirType(), "rules"));
  }
  return tgt;
}

function convertElementDefinitionSlicingComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ElementDefinition.slicing');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  for (let t of $J.iter(src.getDiscriminatorList())) {
    tgt.addDiscriminator(convertElementDefinitionSlicingDiscriminatorComponent$2(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasOrdered()) {
    tgt.setOrderedElement(Boolean40_N.convertBoolean$2(src.getOrderedElement()));
  }
  if (src.hasRules()) {
    tgt.setRulesElement(CrossVersionElements40_N.toR4Code(src.getRulesElement(), convertSlicingRules$2(src.getRulesElement()), src.fhirType(), "rules"));
  }
  return tgt;
}

function convertElementDefinitionSlicingComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ElementDefinition.slicing'))) {
    return convertElementDefinitionSlicingComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition.slicing'))) {
    return convertElementDefinitionSlicingComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertElementDefinitionSlicingComponent for ' + $J.describeArgs(a));
}
function convertSlicingRules$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ElementDefinition.SlicingRules');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "closed":
        tgt.setValue("closed");
        break;
      case "open":
        tgt.setValue("open");
        break;
      case "openAtEnd":
        tgt.setValue("openAtEnd");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSlicingRules$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ElementDefinition.SlicingRules');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "closed":
        tgt.setValue("closed");
        break;
      case "open":
        tgt.setValue("open");
        break;
      case "openAtEnd":
        tgt.setValue("openAtEnd");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSlicingRules(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSlicingRules$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSlicingRules$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSlicingRules for ' + $J.describeArgs(a));
}
function convertElementDefinitionSlicingDiscriminatorComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition.slicing.discriminator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertDiscriminatorType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$1(src.getPathElement()));
  }
  return tgt;
}

function convertElementDefinitionSlicingDiscriminatorComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ElementDefinition.slicing.discriminator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertDiscriminatorType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$2(src.getPathElement()));
  }
  return tgt;
}

function convertElementDefinitionSlicingDiscriminatorComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ElementDefinition.slicing.discriminator'))) {
    return convertElementDefinitionSlicingDiscriminatorComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition.slicing.discriminator'))) {
    return convertElementDefinitionSlicingDiscriminatorComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertElementDefinitionSlicingDiscriminatorComponent for ' + $J.describeArgs(a));
}
function convertDiscriminatorType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ElementDefinition.DiscriminatorType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_DISCRIMINATOR_TYPE);
  if (src.hasExtension(VersionConvertorConstants.EXT_DISCRIMINATOR_TYPE)) {
    tgt.setValue($J.enumFromCode('org.hl7.fhir.model.core.ElementDefinition.DiscriminatorType', src.getExtensionString(VersionConvertorConstants.EXT_DISCRIMINATOR_TYPE)));
  } else if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "value":
        tgt.setValue("value");
        break;
      case "exists":
        tgt.setValue("exists");
        break;
      case "pattern":
        tgt.setValue("pattern");
        break;
      case "type":
        tgt.setValue("type");
        break;
      case "profile":
        tgt.setValue("profile");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDiscriminatorType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ElementDefinition.DiscriminatorType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "value":
        tgt.setValue("value");
        break;
      case "exists":
        tgt.setValue("exists");
        break;
      case "pattern":
        tgt.setValue("pattern");
        break;
      case "type":
        tgt.setValue("type");
        break;
      case "profile":
        tgt.setValue("profile");
        break;
      case "position":
        tgt.addExtension(VersionConvertorConstants.EXT_DISCRIMINATOR_TYPE, $J.prim('r4', 'code', "position"));
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDiscriminatorType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDiscriminatorType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertDiscriminatorType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDiscriminatorType for ' + $J.describeArgs(a));
}
function convertElementDefinitionBaseComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition.base');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$1(src.getPathElement()));
  }
  if (src.hasMin()) {
    tgt.setMinElement(UnsignedInt40_N.convertUnsignedInt$1(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$1(src.getMaxElement()));
  }
  return tgt;
}

function convertElementDefinitionBaseComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ElementDefinition.base');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$2(src.getPathElement()));
  }
  if (src.hasMin()) {
    tgt.setMinElement(UnsignedInt40_N.convertUnsignedInt$2(src.getMinElement()));
  }
  if (src.hasMax()) {
    tgt.setMaxElement(String40_N.convertString$2(src.getMaxElement()));
  }
  return tgt;
}

function convertElementDefinitionBaseComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ElementDefinition.base'))) {
    return convertElementDefinitionBaseComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition.base'))) {
    return convertElementDefinitionBaseComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertElementDefinitionBaseComponent for ' + $J.describeArgs(a));
}
function convertTypeRefComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition.type');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Uri40_N.convertUri$1(src.getCodeElement()));
  }
  for (let t of $J.iter(src.getProfile())) {
    $J.m(tgt.getProfileList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  for (let t of $J.iter(src.getTargetProfile())) {
    $J.m(tgt.getTargetProfileList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  tgt.setAggregationList($J.m(src.getAggregation(), "stream").map((...a) => convertAggregationMode(...a)).collect($J.Collectors.toList()));
  if (src.hasVersioning()) {
    tgt.setVersioningElement(CrossVersionElements40_N.toR6Code(src.getVersioningElement(), convertReferenceVersionRules$1(src.getVersioningElement()), src.fhirType(), "versioning"));
  }
  return tgt;
}

function convertTypeRefComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ElementDefinition.type');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Uri40_N.convertUri$2(src.getCodeElement()));
  }
  for (let t of $J.iter(src.getProfileList())) {
    $J.m(tgt.getProfile(), "add", Canonical40_N.convertCanonical$2(t));
  }
  for (let t of $J.iter(src.getTargetProfileList())) {
    $J.m(tgt.getTargetProfile(), "add", Canonical40_N.convertCanonical$2(t));
  }
  tgt.setAggregation($J.m(src.getAggregationList(), "stream").map((...a) => convertAggregationMode(...a)).collect($J.Collectors.toList()));
  if (src.hasVersioning()) {
    tgt.setVersioningElement(CrossVersionElements40_N.toR4Code(src.getVersioningElement(), convertReferenceVersionRules$2(src.getVersioningElement()), src.fhirType(), "versioning"));
  }
  return tgt;
}

function convertTypeRefComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ElementDefinition.type'))) {
    return convertTypeRefComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition.type'))) {
    return convertTypeRefComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTypeRefComponent for ' + $J.describeArgs(a));
}
function convertAggregationMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ElementDefinition.AggregationMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "contained":
        tgt.setValue("contained");
        break;
      case "referenced":
        tgt.setValue("referenced");
        break;
      case "bundled":
        tgt.setValue("bundled");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAggregationMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ElementDefinition.AggregationMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "contained":
        tgt.setValue("contained");
        break;
      case "referenced":
        tgt.setValue("referenced");
        break;
      case "bundled":
        tgt.setValue("bundled");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAggregationMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAggregationMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAggregationMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAggregationMode for ' + $J.describeArgs(a));
}
function convertReferenceVersionRules$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ElementDefinition.ReferenceVersionRules');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "either":
        tgt.setValue("either");
        break;
      case "independent":
        tgt.setValue("independent");
        break;
      case "specific":
        tgt.setValue("specific");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertReferenceVersionRules$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ElementDefinition.ReferenceVersionRules');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "either":
        tgt.setValue("either");
        break;
      case "independent":
        tgt.setValue("independent");
        break;
      case "specific":
        tgt.setValue("specific");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertReferenceVersionRules(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertReferenceVersionRules$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertReferenceVersionRules$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertReferenceVersionRules for ' + $J.describeArgs(a));
}
function convertElementDefinitionExampleComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition.example');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$1(src.getLabelElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertElementDefinitionExampleComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ElementDefinition.example');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$2(src.getLabelElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertElementDefinitionExampleComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ElementDefinition.example'))) {
    return convertElementDefinitionExampleComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition.example'))) {
    return convertElementDefinitionExampleComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertElementDefinitionExampleComponent for ' + $J.describeArgs(a));
}
function convertElementDefinitionConstraintComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition.constraint');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_CONSTRAINT_SUPPRESS);
  if (src.hasKey()) {
    tgt.setKeyElement(Id40_N.convertId$1(src.getKeyElement()));
  }
  if (src.hasRequirements()) {
    tgt.setRequirementsElement(String40_N.convertStringToMarkdown(src.getRequirementsElement()));
  }
  if (src.hasSeverity()) {
    tgt.setSeverityElement(CrossVersionElements40_N.toR6Code(src.getSeverityElement(), convertConstraintSeverity$1(src.getSeverityElement()), src.fhirType(), "severity"));
  }
  if (src.hasHuman()) {
    tgt.setHumanElement(String40_N.convertString$1(src.getHumanElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString$1(src.getExpressionElement()));
  }
  if (src.hasXpath()) {
    tgt.addExtension($J.construct('r6', 'Extension', null, $J.Extensions.EXT_XPATH_CONSTRAINT, String40_N.convertString$1(src.getXpathElement())));
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_CONSTRAINT_SUPPRESS)) {
    tgt.setSuppressElement(Boolean40_N.convertBoolean$1($J.cast(src.getExtensionByUrl(VersionConvertorConstants.EXT_CONSTRAINT_SUPPRESS).getValueAsPrimitive(), 'r4', 'BooleanType')));
  }
  if (src.hasSource()) {
    tgt.setSourceElement(Canonical40_N.convertCanonical$1(src.getSourceElement()));
  }
  return tgt;
}

function convertElementDefinitionConstraintComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ElementDefinition.constraint');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, $J.Extensions.EXT_XPATH_CONSTRAINT);
  if (src.hasKey()) {
    tgt.setKeyElement(Id40_N.convertId$2(src.getKeyElement()));
  }
  if (src.hasRequirements()) {
    tgt.setRequirementsElement(String40_N.convertString$2(src.getRequirementsElement()));
  }
  if (src.hasSeverity()) {
    tgt.setSeverityElement(CrossVersionElements40_N.toR4Code(src.getSeverityElement(), convertConstraintSeverity$2(src.getSeverityElement()), src.fhirType(), "severity"));
  }
  if (src.hasHuman()) {
    tgt.setHumanElement(String40_N.convertString$2(src.getHumanElement()));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString$2(src.getExpressionElement()));
  }
  if ($J.Extensions.hasExtension(src, $J.Extensions.EXT_XPATH_CONSTRAINT)) {
    let xe = src.getExtensionByUrl($J.Extensions.EXT_XPATH_CONSTRAINT);
    if ($J.isInstance(xe.getValue(), 'r6', 'StringType')) {
      tgt.setXpathElement(String40_N.convertString$2($J.cast(xe.getValue(), 'r6', 'StringType')));
    } else {
      tgt.setXpath($J.Extensions.readStringExtension(src, $J.Extensions.EXT_XPATH_CONSTRAINT));
    }
  }
  if (src.hasSuppress()) {
    tgt.addExtension(VersionConvertorConstants.EXT_CONSTRAINT_SUPPRESS, Boolean40_N.convertBoolean$2(src.getSuppressElement()));
  }
  if (src.hasSource()) {
    tgt.setSourceElement(Canonical40_N.convertCanonical$2(src.getSourceElement()));
  }
  return tgt;
}

function convertElementDefinitionConstraintComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ElementDefinition.constraint'))) {
    return convertElementDefinitionConstraintComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition.constraint'))) {
    return convertElementDefinitionConstraintComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertElementDefinitionConstraintComponent for ' + $J.describeArgs(a));
}
function convertConstraintSeverity$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.ElementDefinition.ConstraintSeverity');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "error":
        tgt.setValue("error");
        break;
      case "warning":
        tgt.setValue("warning");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConstraintSeverity$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ElementDefinition.ConstraintSeverity');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "error":
        tgt.setValue("error");
        break;
      case "warning":
        tgt.setValue("warning");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConstraintSeverity(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertConstraintSeverity$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertConstraintSeverity$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConstraintSeverity for ' + $J.describeArgs(a));
}
function convertElementDefinitionBindingComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition.binding');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_ADDITIONAL_BINDING, $J.Extensions.EXT_BINDING_ADDITIONAL);
  if (src.hasStrength()) {
    tgt.setStrengthElement(Enumerations40_N.convertBindingStrength$1(src.getStrengthElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasValueSet()) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$1(src.getValueSetElement()));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_ADDITIONAL_BINDING))) {
    tgt.addAdditional(convertAdditional$1(ext));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl($J.Extensions.EXT_BINDING_ADDITIONAL))) {
    tgt.addAdditional(convertAdditional$1(ext));
  }
  return tgt;
}

function convertElementDefinitionBindingComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ElementDefinition.binding');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasStrength()) {
    tgt.setStrengthElement(Enumerations40_N.convertBindingStrength$2(src.getStrengthElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasValueSet()) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$2(src.getValueSetElement()));
  }
  for (let ab of $J.iter(src.getAdditionalList())) {
    tgt.addExtension(convertAdditional$2(ab));
  }
  return tgt;
}

function convertElementDefinitionBindingComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ElementDefinition.binding'))) {
    return convertElementDefinitionBindingComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition.binding'))) {
    return convertElementDefinitionBindingComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertElementDefinitionBindingComponent for ' + $J.describeArgs(a));
}
function convertAdditional$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition.binding.additional');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, "key", "valueSet", "purpose", "documentation", "shortDoco", "usage", "any");
  if (src.hasExtension("key")) {
    tgt.setKeyElement($J.prim('r6', 'id', src.getExtensionByUrl("key").getValue().primitiveValue()));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl("key").getValue(), tgt.getKeyElement());
  }
  if (src.hasExtension("purpose")) {
    tgt.getPurposeElement().setValueAsString(src.getExtensionByUrl("purpose").getValue().primitiveValue());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl("purpose").getValue(), tgt.getPurposeElement());
  }
  if (src.hasExtension("valueSet")) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$1($J.cast(src.getExtensionByUrl("valueSet").getValue(), 'r4', 'CanonicalType')));
  }
  if (src.hasExtension("documentation")) {
    tgt.setDocumentationElement(MarkDown40_N.convertMarkdown$1($J.cast(src.getExtensionByUrl("documentation").getValue(), 'r4', 'MarkdownType')));
  }
  if (src.hasExtension("shortDoco")) {
    tgt.setShortDocoElement(String40_N.convertString$1($J.cast(src.getExtensionByUrl("shortDoco").getValue(), 'r4', 'StringType')));
  }
  for (let t of $J.iter(src.getExtensionsByUrl("usage"))) {
    tgt.addUsage(UsageContext40_N.convertUsageContext$1($J.cast(t.getValue(), 'r4', 'UsageContext')));
  }
  if (src.hasExtension("any")) {
    tgt.setAnyElement(Boolean40_N.convertBoolean$1($J.cast(src.getExtensionByUrl("any").getValue(), 'r4', 'BooleanType')));
  }
  return tgt;
}

function convertAdditional$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.construct('r4', 'Extension', null, $J.Extensions.EXT_BINDING_ADDITIONAL);
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasKeyElement()) {
    let key = $J.prim('r4', 'id', src.getKey());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getKeyElement(), key);
    tgt.addExtension($J.construct('r4', 'Extension', null, "key", key));
  }
  if (src.hasPurposeElement()) {
    let purpose = $J.prim('r4', 'code', src.getPurposeElement().primitiveValue());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getPurposeElement(), purpose);
    tgt.addExtension($J.construct('r4', 'Extension', null, "purpose", purpose));
  }
  if (src.hasValueSet()) {
    tgt.addExtension($J.construct('r4', 'Extension', null, "valueSet", Canonical40_N.convertCanonical$2(src.getValueSetElement())));
  }
  if (src.hasDocumentation()) {
    tgt.addExtension($J.construct('r4', 'Extension', null, "documentation", MarkDown40_N.convertMarkdown$2(src.getDocumentationElement())));
  }
  if (src.hasShortDoco()) {
    tgt.addExtension($J.construct('r4', 'Extension', null, "shortDoco", String40_N.convertString$2(src.getShortDocoElement())));
  }
  for (let t of $J.iter(src.getUsageList())) {
    tgt.addExtension($J.construct('r4', 'Extension', null, "usage", UsageContext40_N.convertUsageContext$2(t)));
  }
  if (src.hasAny()) {
    tgt.addExtension($J.construct('r4', 'Extension', null, "any", Boolean40_N.convertBoolean$2(src.getAnyElement())));
  }
  return tgt;
}

function convertAdditional(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Extension'))) {
    return convertAdditional$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition.binding.additional'))) {
    return convertAdditional$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAdditional for ' + $J.describeArgs(a));
}
function convertElementDefinitionMappingComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ElementDefinition.mapping');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasIdentity()) {
    tgt.setIdentityElement(Id40_N.convertId$1(src.getIdentityElement()));
  }
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$1(src.getLanguageElement()));
  }
  if (src.hasMap()) {
    tgt.setMapElement(String40_N.convertString$1(src.getMapElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertStringToMarkdown(src.getCommentElement()));
  }
  return tgt;
}

function convertElementDefinitionMappingComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ElementDefinition.mapping');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasIdentity()) {
    tgt.setIdentityElement(Id40_N.convertId$2(src.getIdentityElement()));
  }
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$2(src.getLanguageElement()));
  }
  if (src.hasMap()) {
    tgt.setMapElement(String40_N.convertString$2(src.getMapElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  return tgt;
}

function convertElementDefinitionMappingComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ElementDefinition.mapping'))) {
    return convertElementDefinitionMappingComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ElementDefinition.mapping'))) {
    return convertElementDefinitionMappingComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertElementDefinitionMappingComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertElementDefinition,
  convertElementDefinition$1,
  convertElementDefinition$2,
  convertPropertyRepresentation,
  convertPropertyRepresentation$1,
  convertPropertyRepresentation$2,
  convertElementDefinitionSlicingComponent,
  convertElementDefinitionSlicingComponent$1,
  convertElementDefinitionSlicingComponent$2,
  convertSlicingRules,
  convertSlicingRules$1,
  convertSlicingRules$2,
  convertElementDefinitionSlicingDiscriminatorComponent,
  convertElementDefinitionSlicingDiscriminatorComponent$1,
  convertElementDefinitionSlicingDiscriminatorComponent$2,
  convertDiscriminatorType,
  convertDiscriminatorType$1,
  convertDiscriminatorType$2,
  convertElementDefinitionBaseComponent,
  convertElementDefinitionBaseComponent$1,
  convertElementDefinitionBaseComponent$2,
  convertTypeRefComponent,
  convertTypeRefComponent$1,
  convertTypeRefComponent$2,
  convertAggregationMode,
  convertAggregationMode$1,
  convertAggregationMode$2,
  convertReferenceVersionRules,
  convertReferenceVersionRules$1,
  convertReferenceVersionRules$2,
  convertElementDefinitionExampleComponent,
  convertElementDefinitionExampleComponent$1,
  convertElementDefinitionExampleComponent$2,
  convertElementDefinitionConstraintComponent,
  convertElementDefinitionConstraintComponent$1,
  convertElementDefinitionConstraintComponent$2,
  convertConstraintSeverity,
  convertConstraintSeverity$1,
  convertConstraintSeverity$2,
  convertElementDefinitionBindingComponent,
  convertElementDefinitionBindingComponent$1,
  convertElementDefinitionBindingComponent$2,
  convertAdditional,
  convertAdditional$1,
  convertAdditional$2,
  convertElementDefinitionMappingComponent,
  convertElementDefinitionMappingComponent$1,
  convertElementDefinitionMappingComponent$2
});
