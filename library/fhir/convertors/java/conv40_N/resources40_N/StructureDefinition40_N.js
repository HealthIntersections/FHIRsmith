//
// Generated from conv40_N/resources40_N/StructureDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const ElementDefinition40_N = require('../datatypes40_N/special40_N/ElementDefinition40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Id40_N = require('../datatypes40_N/primitive40_N/Id40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertStructureDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, VersionConvertorConstants.EXT_VERSION_ALGORITHM, CrossVersionElements40_N.url("StructureDefinition", "5.0", "copyrightLabel"));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "copyrightLabel");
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
  for (let t of $J.iter(src.getKeyword())) {
    tgt.addKeyword(Coding40_N.convertCoding$1(t));
  }
  if (src.hasFhirVersion()) {
    tgt.setFhirVersionElement(Enumerations40_N.convertFHIRVersion$1(src.getFhirVersionElement()));
  }
  for (let t of $J.iter(src.getMapping())) {
    tgt.addMapping(convertStructureDefinitionMappingComponent$1(t));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR6Code(src.getKindElement(), convertStructureDefinitionKind$1(src.getKindElement()), src.fhirType(), "kind"));
  }
  if (src.hasAbstract()) {
    tgt.setAbstractElement(Boolean40_N.convertBoolean$1(src.getAbstractElement()));
  }
  for (let t of $J.iter(src.getContext())) {
    tgt.addContext(convertStructureDefinitionContextComponent$1(t));
  }
  for (let t of $J.iter(src.getContextInvariant())) {
    $J.m(tgt.getContextInvariantList(), "add", String40_N.convertString$1(t));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Uri40_N.convertUri$1(src.getTypeElement()));
  }
  if (src.hasBaseDefinition()) {
    tgt.setBaseDefinitionElement(Canonical40_N.convertCanonical$1(src.getBaseDefinitionElement()));
  }
  if (src.hasDerivation()) {
    tgt.setDerivationElement(CrossVersionElements40_N.toR6Code(src.getDerivationElement(), convertTypeDerivationRule$1(src.getDerivationElement()), src.fhirType(), "derivation"));
  }
  if (src.hasSnapshot()) {
    tgt.setSnapshot(convertStructureDefinitionSnapshotComponent$1(src.getSnapshot()));
  }
  if (src.hasDifferential()) {
    tgt.setDifferential(convertStructureDefinitionDifferentialComponent$1(src.getDifferential()));
  }
  return tgt;
}

function convertStructureDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "copyrightLabel");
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
  for (let t of $J.iter(src.getKeywordList())) {
    tgt.addKeyword(Coding40_N.convertCoding$2(t));
  }
  if (src.hasFhirVersion()) {
    tgt.setFhirVersionElement(Enumerations40_N.convertFHIRVersion$2(src.getFhirVersionElement()));
  }
  for (let t of $J.iter(src.getMappingList())) {
    tgt.addMapping(convertStructureDefinitionMappingComponent$2(t));
  }
  if (src.hasKind()) {
    tgt.setKindElement(CrossVersionElements40_N.toR4Code(src.getKindElement(), convertStructureDefinitionKind$2(src.getKindElement()), src.fhirType(), "kind"));
  }
  if (src.hasAbstract()) {
    tgt.setAbstractElement(Boolean40_N.convertBoolean$2(src.getAbstractElement()));
  }
  for (let t of $J.iter(src.getContextList())) {
    tgt.addContext(convertStructureDefinitionContextComponent$2(t));
  }
  for (let t of $J.iter(src.getContextInvariantList())) {
    $J.m(tgt.getContextInvariant(), "add", String40_N.convertString$2(t));
  }
  if (src.hasType()) {
    tgt.setTypeElement(Uri40_N.convertUri$2(src.getTypeElement()));
  }
  if (src.hasBaseDefinition()) {
    tgt.setBaseDefinitionElement(Canonical40_N.convertCanonical$2(src.getBaseDefinitionElement()));
  }
  if (src.hasDerivation()) {
    tgt.setDerivationElement(CrossVersionElements40_N.toR4Code(src.getDerivationElement(), convertTypeDerivationRule$2(src.getDerivationElement()), src.fhirType(), "derivation"));
  }
  if (src.hasSnapshot()) {
    tgt.setSnapshot(convertStructureDefinitionSnapshotComponent$2(src.getSnapshot()));
  }
  if (src.hasDifferential()) {
    tgt.setDifferential(convertStructureDefinitionDifferentialComponent$2(src.getDifferential()));
  }
  if (hasOmittedDiscriminatorType$1(tgt)) {
    tgt.setImplicitRules(VersionConvertorConstants.IMPLICIT_RULES_OMITTED_MANDATORY_CODE);
  }
  return tgt;
}

function convertStructureDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureDefinition'))) {
    return convertStructureDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureDefinition'))) {
    return convertStructureDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureDefinition for ' + $J.describeArgs(a));
}
function hasOmittedDiscriminatorType$1(sd) {
  return hasOmittedDiscriminatorType$2(sd.getSnapshot().getElement()) || hasOmittedDiscriminatorType$2(sd.getDifferential().getElement());
}

function hasOmittedDiscriminatorType$2(elements) {
  for (let ed of $J.iter(elements)) {
    for (let d of $J.iter(ed.getSlicing().getDiscriminator())) {
      if (d.getTypeElement().hasExtension(VersionConvertorConstants.EXT_DISCRIMINATOR_TYPE)) {
        return true;
      }
    }
  }
  return false;
}

function hasOmittedDiscriminatorType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureDefinition'))) {
    return hasOmittedDiscriminatorType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], null, 'java:List'))) {
    return hasOmittedDiscriminatorType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of hasOmittedDiscriminatorType for ' + $J.describeArgs(a));
}
function convertStructureDefinitionKind$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.StructureDefinition.StructureDefinitionKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "primitive-type":
        tgt.setValue("primitive-type");
        break;
      case "complex-type":
        tgt.setValue("complex-type");
        break;
      case "resource":
        tgt.setValue("resource");
        break;
      case "logical":
        tgt.setValue("logical");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureDefinitionKind$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.StructureDefinition.StructureDefinitionKind');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "primitive-type":
        tgt.setValue("primitive-type");
        break;
      case "complex-type":
        tgt.setValue("complex-type");
        break;
      case "resource":
        tgt.setValue("resource");
        break;
      case "logical":
        tgt.setValue("logical");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertStructureDefinitionKind(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertStructureDefinitionKind$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertStructureDefinitionKind$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureDefinitionKind for ' + $J.describeArgs(a));
}
function convertTypeDerivationRule$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.StructureDefinition.TypeDerivationRule');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "specialization":
        tgt.setValue("specialization");
        break;
      case "constraint":
        tgt.setValue("constraint");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTypeDerivationRule$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.StructureDefinition.TypeDerivationRule');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "specialization":
        tgt.setValue("specialization");
        break;
      case "constraint":
        tgt.setValue("constraint");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTypeDerivationRule(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTypeDerivationRule$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTypeDerivationRule$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTypeDerivationRule for ' + $J.describeArgs(a));
}
function convertStructureDefinitionMappingComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureDefinition.mapping');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasIdentity()) {
    tgt.setIdentityElement(Id40_N.convertId$1(src.getIdentityElement()));
  }
  if (src.hasUri()) {
    tgt.setUriElement(Uri40_N.convertUri$1(src.getUriElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$1(src.getCommentElement()));
  }
  return tgt;
}

function convertStructureDefinitionMappingComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureDefinition.mapping');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasIdentity()) {
    tgt.setIdentityElement(Id40_N.convertId$2(src.getIdentityElement()));
  }
  if (src.hasUri()) {
    tgt.setUriElement(Uri40_N.convertUri$2(src.getUriElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasComment()) {
    tgt.setCommentElement(String40_N.convertString$2(src.getCommentElement()));
  }
  return tgt;
}

function convertStructureDefinitionMappingComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureDefinition.mapping'))) {
    return convertStructureDefinitionMappingComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureDefinition.mapping'))) {
    return convertStructureDefinitionMappingComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureDefinitionMappingComponent for ' + $J.describeArgs(a));
}
function convertStructureDefinitionContextComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureDefinition.context');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertExtensionContextType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString$1(src.getExpressionElement()));
  }
  return tgt;
}

function convertStructureDefinitionContextComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureDefinition.context');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertExtensionContextType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasExpression()) {
    tgt.setExpressionElement(String40_N.convertString$2(src.getExpressionElement()));
  }
  return tgt;
}

function convertStructureDefinitionContextComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureDefinition.context'))) {
    return convertStructureDefinitionContextComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureDefinition.context'))) {
    return convertStructureDefinitionContextComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureDefinitionContextComponent for ' + $J.describeArgs(a));
}
function convertExtensionContextType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.StructureDefinition.ExtensionContextType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "fhirpath":
        tgt.setValue("fhirpath");
        break;
      case "element":
        tgt.setValue("element");
        break;
      case "extension":
        tgt.setValue("extension");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertExtensionContextType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.StructureDefinition.ExtensionContextType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "fhirpath":
        tgt.setValue("fhirpath");
        break;
      case "element":
        tgt.setValue("element");
        break;
      case "extension":
        tgt.setValue("extension");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertExtensionContextType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertExtensionContextType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertExtensionContextType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExtensionContextType for ' + $J.describeArgs(a));
}
function convertStructureDefinitionSnapshotComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureDefinition.snapshot');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getElement())) {
    tgt.addElement(ElementDefinition40_N.convertElementDefinition$1(t));
  }
  return tgt;
}

function convertStructureDefinitionSnapshotComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureDefinition.snapshot');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getElementList())) {
    tgt.addElement(ElementDefinition40_N.convertElementDefinition$2(t));
  }
  return tgt;
}

function convertStructureDefinitionSnapshotComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureDefinition.snapshot'))) {
    return convertStructureDefinitionSnapshotComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureDefinition.snapshot'))) {
    return convertStructureDefinitionSnapshotComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureDefinitionSnapshotComponent for ' + $J.describeArgs(a));
}
function convertStructureDefinitionDifferentialComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'StructureDefinition.differential');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getElement())) {
    tgt.addElement(ElementDefinition40_N.convertElementDefinition$1(t));
  }
  return tgt;
}

function convertStructureDefinitionDifferentialComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'StructureDefinition.differential');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getElementList())) {
    tgt.addElement(ElementDefinition40_N.convertElementDefinition$2(t));
  }
  return tgt;
}

function convertStructureDefinitionDifferentialComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'StructureDefinition.differential'))) {
    return convertStructureDefinitionDifferentialComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'StructureDefinition.differential'))) {
    return convertStructureDefinitionDifferentialComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertStructureDefinitionDifferentialComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertStructureDefinition,
  convertStructureDefinition$1,
  convertStructureDefinition$2,
  hasOmittedDiscriminatorType,
  hasOmittedDiscriminatorType$1,
  hasOmittedDiscriminatorType$2,
  convertStructureDefinitionKind,
  convertStructureDefinitionKind$1,
  convertStructureDefinitionKind$2,
  convertTypeDerivationRule,
  convertTypeDerivationRule$1,
  convertTypeDerivationRule$2,
  convertStructureDefinitionMappingComponent,
  convertStructureDefinitionMappingComponent$1,
  convertStructureDefinitionMappingComponent$2,
  convertStructureDefinitionContextComponent,
  convertStructureDefinitionContextComponent$1,
  convertStructureDefinitionContextComponent$2,
  convertExtensionContextType,
  convertExtensionContextType$1,
  convertExtensionContextType$2,
  convertStructureDefinitionSnapshotComponent,
  convertStructureDefinitionSnapshotComponent$1,
  convertStructureDefinitionSnapshotComponent$2,
  convertStructureDefinitionDifferentialComponent,
  convertStructureDefinitionDifferentialComponent$1,
  convertStructureDefinitionDifferentialComponent$2
});
