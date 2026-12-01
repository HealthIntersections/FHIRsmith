//
// Generated from conv40_N/resources40_N/CodeSystem40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const Code40_N = require('../datatypes40_N/primitive40_N/Code40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const UnsignedInt40_N = require('../datatypes40_N/primitive40_N/UnsignedInt40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertCodeSystem$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeSystem');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("CodeSystem", "5.0", CrossVersionElements40_N.R5_METADATA, VersionConvertorConstants.EXT_VERSION_ALGORITHM));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", CrossVersionElements40_N.R5_METADATA);
  if (tgt.hasImplicitRules() && $J.m(VersionConvertorConstants.IMPLICIT_RULES_OMITTED_MANDATORY_CODE, "equals", tgt.getImplicitRules())) {
    tgt.setImplicitRulesElement(null);
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$1(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$1(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$1(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString$1(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail$1(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$1(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContext())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext$1(t));
  }
  for (let t of $J.iter(src.getJurisdiction())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$1(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$1(src.getCopyrightElement()));
  }
  if (src.hasCaseSensitive()) {
    tgt.setCaseSensitiveElement(Boolean40_N.convertBoolean$1(src.getCaseSensitiveElement()));
  }
  if (src.hasValueSet()) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$1(src.getValueSetElement()));
  }
  if (src.hasHierarchyMeaning()) {
    tgt.setHierarchyMeaningElement(CrossVersionElements40_N.toR6Code(src.getHierarchyMeaningElement(), convertCodeSystemHierarchyMeaning$1(src.getHierarchyMeaningElement()), src.fhirType(), "hierarchyMeaning"));
  }
  if (src.hasCompositional()) {
    tgt.setCompositionalElement(Boolean40_N.convertBoolean$1(src.getCompositionalElement()));
  }
  if (src.hasVersionNeeded()) {
    tgt.setVersionNeededElement(Boolean40_N.convertBoolean$1(src.getVersionNeededElement()));
  }
  if (src.hasContent()) {
    tgt.setContentElement(CrossVersionElements40_N.toR6Code(src.getContentElement(), convertCodeSystemContentMode$1(src.getContentElement()), src.fhirType(), "content"));
  }
  if (src.hasSupplements()) {
    tgt.setSupplementsElement(Canonical40_N.convertCanonical$1(src.getSupplementsElement()));
  }
  if (src.hasCount()) {
    tgt.setCountElement(UnsignedInt40_N.convertUnsignedInt$1(src.getCountElement()));
  }
  for (let t of $J.iter(src.getFilter())) {
    tgt.addFilter(convertCodeSystemFilterComponent$1(t));
  }
  for (let t of $J.iter(src.getProperty())) {
    tgt.addProperty(convertPropertyComponent$1(t));
  }
  for (let t of $J.iter(src.getConcept())) {
    tgt.addConcept(convertConceptDefinitionComponent$1(t));
  }
  return tgt;
}

function convertCodeSystem$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CodeSystem');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", CrossVersionElements40_N.R5_METADATA);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$2(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$2(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime$2(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString$2(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail$2(t));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContextList())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext$2(t));
  }
  for (let t of $J.iter(src.getJurisdictionList())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown$2(src.getPurposeElement()));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown$2(src.getCopyrightElement()));
  }
  if (src.hasCaseSensitive()) {
    tgt.setCaseSensitiveElement(Boolean40_N.convertBoolean$2(src.getCaseSensitiveElement()));
  }
  if (src.hasValueSet()) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$2(src.getValueSetElement()));
  }
  if (src.hasHierarchyMeaning()) {
    tgt.setHierarchyMeaningElement(CrossVersionElements40_N.toR4Code(src.getHierarchyMeaningElement(), convertCodeSystemHierarchyMeaning$2(src.getHierarchyMeaningElement()), src.fhirType(), "hierarchyMeaning"));
  }
  if (src.hasCompositional()) {
    tgt.setCompositionalElement(Boolean40_N.convertBoolean$2(src.getCompositionalElement()));
  }
  if (src.hasVersionNeeded()) {
    tgt.setVersionNeededElement(Boolean40_N.convertBoolean$2(src.getVersionNeededElement()));
  }
  if (src.hasContent()) {
    tgt.setContentElement(CrossVersionElements40_N.toR4Code(src.getContentElement(), convertCodeSystemContentMode$2(src.getContentElement()), src.fhirType(), "content"));
  }
  if (src.hasSupplements()) {
    tgt.setSupplementsElement(Canonical40_N.convertCanonical$2(src.getSupplementsElement()));
  }
  if (src.hasCount()) {
    tgt.setCountElement(UnsignedInt40_N.convertUnsignedInt$2(src.getCountElement()));
  }
  for (let t of $J.iter(src.getFilterList())) {
    let f = convertCodeSystemFilterComponent$2(t);
    tgt.addFilter(f);
    if (f.hasExtension(VersionConvertorConstants.EXT_CS_FILTER_OPERATOR) || f.hasExtension(VersionConvertorConstants.EXT_CS_FILTER_OPERATOR_R5)) {
      tgt.setImplicitRules(VersionConvertorConstants.IMPLICIT_RULES_OMITTED_MANDATORY_CODE);
    }
  }
  for (let t of $J.iter(src.getPropertyList())) {
    tgt.addProperty(convertPropertyComponent$2(t));
  }
  for (let t of $J.iter(src.getConceptList())) {
    tgt.addConcept(convertConceptDefinitionComponent$2(t));
  }
  return tgt;
}

function convertCodeSystem(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeSystem'))) {
    return convertCodeSystem$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeSystem'))) {
    return convertCodeSystem$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCodeSystem for ' + $J.describeArgs(a));
}
function convertCodeSystemHierarchyMeaning$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CodeSystem.CodeSystemHierarchyMeaning');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "grouped-by":
        tgt.setValue("grouped-by");
        break;
      case "is-a":
        tgt.setValue("is-a");
        break;
      case "part-of":
        tgt.setValue("part-of");
        break;
      case "classified-with":
        tgt.setValue("classified-with");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCodeSystemHierarchyMeaning$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CodeSystem.CodeSystemHierarchyMeaning');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "grouped-by":
        tgt.setValue("grouped-by");
        break;
      case "is-a":
        tgt.setValue("is-a");
        break;
      case "part-of":
        tgt.setValue("part-of");
        break;
      case "classified-with":
        tgt.setValue("classified-with");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCodeSystemHierarchyMeaning(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCodeSystemHierarchyMeaning$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCodeSystemHierarchyMeaning$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCodeSystemHierarchyMeaning for ' + $J.describeArgs(a));
}
function convertCodeSystemContentMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.CodeSystemContentMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "not-present":
        tgt.setValue("not-present");
        break;
      case "example":
        tgt.setValue("example");
        break;
      case "fragment":
        tgt.setValue("fragment");
        break;
      case "complete":
        tgt.setValue("complete");
        break;
      case "supplement":
        tgt.setValue("supplement");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCodeSystemContentMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CodeSystem.CodeSystemContentMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "not-present":
        tgt.setValue("not-present");
        break;
      case "example":
        tgt.setValue("example");
        break;
      case "fragment":
        tgt.setValue("fragment");
        break;
      case "complete":
        tgt.setValue("complete");
        break;
      case "supplement":
        tgt.setValue("supplement");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertCodeSystemContentMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertCodeSystemContentMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertCodeSystemContentMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCodeSystemContentMode for ' + $J.describeArgs(a));
}
function convertCodeSystemFilterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeSystem.filter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_CS_FILTER_OPERATOR, VersionConvertorConstants.EXT_CS_FILTER_OPERATOR_R5);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  tgt.setOperatorList($J.m(src.getOperator(), "stream").map((...a) => convertFilterOperator(...a)).collect($J.Collectors.toList()));
  for (let ex of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_CS_FILTER_OPERATOR_R5))) {
    if (ex.hasValue()) {
      tgt.addOperator($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.FilterOperator', ex.getValue().primitiveValue()));
    }
  }
  for (let ex of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_CS_FILTER_OPERATOR))) {
    if (ex.hasValue()) {
      tgt.addOperator($J.enumFromCode('org.hl7.fhir.model.core.Enumerations.FilterOperator', ex.getValue().primitiveValue()));
    }
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  return tgt;
}

function convertCodeSystemFilterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CodeSystem.filter');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getOperatorList())) {
    if ((t.getValue() == null) || isR4FilterOperator(t.getValue())) {
      $J.m(tgt.getOperator(), "add", convertFilterOperator$2(t));
    } else if ((t.getValue() === "child-of") || (t.getValue() === "descendent-leaf")) {
      tgt.addExtension(VersionConvertorConstants.EXT_CS_FILTER_OPERATOR_R5, $J.prim('r4', 'code', $J.m(t.getValue(), "toCode")));
    } else {
      tgt.addExtension(VersionConvertorConstants.EXT_CS_FILTER_OPERATOR, $J.prim('r4', 'code', $J.m(t.getValue(), "toCode")));
    }
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  return tgt;
}

function convertCodeSystemFilterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeSystem.filter'))) {
    return convertCodeSystemFilterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeSystem.filter'))) {
    return convertCodeSystemFilterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertCodeSystemFilterComponent for ' + $J.describeArgs(a));
}
function isR4FilterOperator(op) {
  switch (op) {
    case "=":
    case "is-a":
    case "descendent-of":
    case "is-not-a":
    case "regex":
    case "in":
    case "not-in":
    case "generalizes":
    case "exists":
      return true;
    default:
      return false;
  }
}

function convertFilterOperator$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.FilterOperator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "=":
        tgt.setValue("=");
        break;
      case "is-a":
        tgt.setValue("is-a");
        break;
      case "descendent-of":
        tgt.setValue("descendent-of");
        break;
      case "is-not-a":
        tgt.setValue("is-not-a");
        break;
      case "regex":
        tgt.setValue("regex");
        break;
      case "in":
        tgt.setValue("in");
        break;
      case "not-in":
        tgt.setValue("not-in");
        break;
      case "generalizes":
        tgt.setValue("generalizes");
        break;
      case "exists":
        tgt.setValue("exists");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFilterOperator$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CodeSystem.FilterOperator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "=":
        tgt.setValue("=");
        break;
      case "is-a":
        tgt.setValue("is-a");
        break;
      case "descendent-of":
        tgt.setValue("descendent-of");
        break;
      case "is-not-a":
        tgt.setValue("is-not-a");
        break;
      case "regex":
        tgt.setValue("regex");
        break;
      case "in":
        tgt.setValue("in");
        break;
      case "not-in":
        tgt.setValue("not-in");
        break;
      case "generalizes":
        tgt.setValue("generalizes");
        break;
      case "exists":
        tgt.setValue("exists");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFilterOperator(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertFilterOperator$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertFilterOperator$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertFilterOperator for ' + $J.describeArgs(a));
}
function convertPropertyComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeSystem.property');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasUri()) {
    tgt.setUriElement(Uri40_N.convertUri$1(src.getUriElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$1(src.getDescriptionElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertPropertyType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  return tgt;
}

function convertPropertyComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CodeSystem.property');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasUri()) {
    tgt.setUriElement(Uri40_N.convertUri$2(src.getUriElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertPropertyType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  return tgt;
}

function convertPropertyComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeSystem.property'))) {
    return convertPropertyComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeSystem.property'))) {
    return convertPropertyComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPropertyComponent for ' + $J.describeArgs(a));
}
function convertPropertyType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.CodeSystem.PropertyType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "code":
        tgt.setValue("code");
        break;
      case "Coding":
        tgt.setValue("Coding");
        break;
      case "string":
        tgt.setValue("string");
        break;
      case "integer":
        tgt.setValue("integer");
        break;
      case "boolean":
        tgt.setValue("boolean");
        break;
      case "dateTime":
        tgt.setValue("dateTime");
        break;
      case "decimal":
        tgt.setValue("decimal");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertPropertyType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.CodeSystem.PropertyType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "code":
        tgt.setValue("code");
        break;
      case "Coding":
        tgt.setValue("Coding");
        break;
      case "string":
        tgt.setValue("string");
        break;
      case "integer":
        tgt.setValue("integer");
        break;
      case "boolean":
        tgt.setValue("boolean");
        break;
      case "dateTime":
        tgt.setValue("dateTime");
        break;
      case "decimal":
        tgt.setValue("decimal");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertPropertyType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertPropertyType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertPropertyType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPropertyType for ' + $J.describeArgs(a));
}
function convertConceptDefinitionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeSystem.concept');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(String40_N.convertString$1(src.getDefinitionElement()));
  }
  for (let t of $J.iter(src.getDesignation())) {
    tgt.addDesignation(convertConceptDefinitionDesignationComponent$1(t));
  }
  for (let t of $J.iter(src.getProperty())) {
    tgt.addProperty(convertConceptPropertyComponent$1(t));
  }
  for (let t of $J.iter(src.getConcept())) {
    tgt.addConcept(convertConceptDefinitionComponent$1(t));
  }
  return tgt;
}

function convertConceptDefinitionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CodeSystem.concept');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$2(src.getDisplayElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(String40_N.convertString$2(src.getDefinitionElement()));
  }
  for (let t of $J.iter(src.getDesignationList())) {
    tgt.addDesignation(convertConceptDefinitionDesignationComponent$2(t));
  }
  for (let t of $J.iter(src.getPropertyList())) {
    tgt.addProperty(convertConceptPropertyComponent$2(t));
  }
  for (let t of $J.iter(src.getConceptList())) {
    tgt.addConcept(convertConceptDefinitionComponent$2(t));
  }
  return tgt;
}

function convertConceptDefinitionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeSystem.concept'))) {
    return convertConceptDefinitionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeSystem.concept'))) {
    return convertConceptDefinitionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptDefinitionComponent for ' + $J.describeArgs(a));
}
function convertConceptDefinitionDesignationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeSystem.concept.designation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, VersionConvertorConstants.EXT_CS_DESIGNATION_ADDITIONAL_USE);
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$1(src.getLanguageElement()));
  }
  if (src.hasUse()) {
    tgt.setUse(Coding40_N.convertCoding$1(src.getUse()));
  }
  for (let ex of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_CS_DESIGNATION_ADDITIONAL_USE))) {
    if (ex.hasValue() && ($J.isInstance(ex.getValue(), 'r4', 'Coding'))) {
      tgt.addAdditionalUse(Coding40_N.convertCoding$1($J.cast(ex.getValue(), 'r4', 'Coding')));
    }
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$1(src.getValueElement()));
  }
  return tgt;
}

function convertConceptDefinitionDesignationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CodeSystem.concept.designation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasLanguage()) {
    tgt.setLanguageElement(Code40_N.convertCode$2(src.getLanguageElement()));
  }
  if (src.hasUse()) {
    tgt.setUse(Coding40_N.convertCoding$2(src.getUse()));
  }
  for (let t of $J.iter(src.getAdditionalUseList())) {
    tgt.addExtension(VersionConvertorConstants.EXT_CS_DESIGNATION_ADDITIONAL_USE, Coding40_N.convertCoding$2(t));
  }
  if (src.hasValue()) {
    tgt.setValueElement(String40_N.convertString$2(src.getValueElement()));
  }
  return tgt;
}

function convertConceptDefinitionDesignationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeSystem.concept.designation'))) {
    return convertConceptDefinitionDesignationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeSystem.concept.designation'))) {
    return convertConceptDefinitionDesignationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptDefinitionDesignationComponent for ' + $J.describeArgs(a));
}
function convertConceptPropertyComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'CodeSystem.concept.property');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$1(src.getCodeElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertConceptPropertyComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'CodeSystem.concept.property');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCode()) {
    tgt.setCodeElement(Code40_N.convertCode$2(src.getCodeElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertConceptPropertyComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'CodeSystem.concept.property'))) {
    return convertConceptPropertyComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeSystem.concept.property'))) {
    return convertConceptPropertyComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertConceptPropertyComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertCodeSystem,
  convertCodeSystem$1,
  convertCodeSystem$2,
  convertCodeSystemHierarchyMeaning,
  convertCodeSystemHierarchyMeaning$1,
  convertCodeSystemHierarchyMeaning$2,
  convertCodeSystemContentMode,
  convertCodeSystemContentMode$1,
  convertCodeSystemContentMode$2,
  convertCodeSystemFilterComponent,
  convertCodeSystemFilterComponent$1,
  convertCodeSystemFilterComponent$2,
  isR4FilterOperator,
  convertFilterOperator,
  convertFilterOperator$1,
  convertFilterOperator$2,
  convertPropertyComponent,
  convertPropertyComponent$1,
  convertPropertyComponent$2,
  convertPropertyType,
  convertPropertyType$1,
  convertPropertyType$2,
  convertConceptDefinitionComponent,
  convertConceptDefinitionComponent$1,
  convertConceptDefinitionComponent$2,
  convertConceptDefinitionDesignationComponent,
  convertConceptDefinitionDesignationComponent$1,
  convertConceptDefinitionDesignationComponent$2,
  convertConceptPropertyComponent,
  convertConceptPropertyComponent$1,
  convertConceptPropertyComponent$2
});
