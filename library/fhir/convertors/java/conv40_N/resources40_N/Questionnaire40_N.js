//
// Generated from conv40_N/resources40_N/Questionnaire40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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
const Date40_N = require('../datatypes40_N/primitive40_N/Date40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Integer40_N = require('../datatypes40_N/primitive40_N/Integer40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const ANSWER_CONSTRAINT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-Questionnaire.item.answerConstraint";

function convertQuestionnaire$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Questionnaire');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, VersionConvertorConstants.EXT_VERSION_ALGORITHM, CrossVersionElements40_N.url("Questionnaire", "5.0", "copyrightLabel"));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "copyrightLabel");
  if (src.hasExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM)) {
    tgt.setVersionAlgorithm($J.context('40_N').getVersionConvertor_40_N().convertType(src.getExtensionByUrl(VersionConvertorConstants.EXT_VERSION_ALGORITHM).getValue()));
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
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$1(src.getTitleElement()));
  }
  for (let t of $J.iter(src.getDerivedFrom())) {
    $J.m(tgt.getDerivedFromList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$1(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$1(src.getExperimentalElement()));
  }
  for (let t of $J.iter(src.getSubjectType())) {
    $J.m(tgt.getSubjectTypeList(), "add", Code40_N.convertCode$1(t));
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
  if (src.hasApprovalDate()) {
    tgt.setApprovalDateElement(Date40_N.convertDate$1(src.getApprovalDateElement()));
  }
  if (src.hasLastReviewDate()) {
    tgt.setLastReviewDateElement(Date40_N.convertDate$1(src.getLastReviewDateElement()));
  }
  if (src.hasEffectivePeriod()) {
    tgt.setEffectivePeriod(Period40_N.convertPeriod$1(src.getEffectivePeriod()));
  }
  for (let t of $J.iter(src.getCode())) {
    tgt.addCode(Coding40_N.convertCoding$1(t));
  }
  for (let t of $J.iter(src.getItem())) {
    tgt.addItem(convertQuestionnaireItemComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaire$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Questionnaire');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "copyrightLabel");
  if (src.hasVersionAlgorithm()) {
    tgt.addExtension(VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType(src.getVersionAlgorithm()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString$2(src.getTitleElement()));
  }
  for (let t of $J.iter(src.getDerivedFromList())) {
    $J.m(tgt.getDerivedFrom(), "add", Canonical40_N.convertCanonical$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus$2(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean$2(src.getExperimentalElement()));
  }
  for (let t of $J.iter(src.getSubjectTypeList())) {
    $J.m(tgt.getSubjectType(), "add", Code40_N.convertCode$2(t));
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
  if (src.hasApprovalDate()) {
    tgt.setApprovalDateElement(Date40_N.convertDate$2(src.getApprovalDateElement()));
  }
  if (src.hasLastReviewDate()) {
    tgt.setLastReviewDateElement(Date40_N.convertDate$2(src.getLastReviewDateElement()));
  }
  if (src.hasEffectivePeriod()) {
    tgt.setEffectivePeriod(Period40_N.convertPeriod$2(src.getEffectivePeriod()));
  }
  for (let t of $J.iter(src.getCodeList())) {
    tgt.addCode(Coding40_N.convertCoding$2(t));
  }
  for (let t of $J.iter(src.getItemList())) {
    tgt.addItem(convertQuestionnaireItemComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaire(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Questionnaire'))) {
    return convertQuestionnaire$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Questionnaire'))) {
    return convertQuestionnaire$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaire for ' + $J.describeArgs(a));
}
function convertQuestionnaireItemComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Questionnaire.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, ANSWER_CONSTRAINT_EXTENSION_URL);
  if (src.hasLinkId()) {
    tgt.setLinkIdElement(String40_N.convertString$1(src.getLinkIdElement()));
  }
  if (src.hasDefinition()) {
    $J.m(tgt.getDefinitionList(), "add", Uri40_N.convertUri$1(src.getDefinitionElement()));
  }
  CrossVersionElements40_N.extraValuesToR6(src.getExtension(), tgt, "definition", tgt.getExtension());
  for (let t of $J.iter(src.getCode())) {
    tgt.addCode(Coding40_N.convertCoding$1(t));
  }
  if (src.hasPrefix()) {
    tgt.setPrefixElement(String40_N.convertString$1(src.getPrefixElement()));
  }
  if (src.hasText()) {
    tgt.setTextElement(MarkDown40_N.convertStringToMarkdown(src.getTextElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertQuestionnaireItemType$1(src.getTypeElement()), src.fhirType(), "type"));
    if (src.getType() === "open-choice") {
      tgt.setAnswerConstraint("optionsOrString");
    }
  }
  if (src.hasExtension(ANSWER_CONSTRAINT_EXTENSION_URL)) {
    let v = src.getExtensionByUrl(ANSWER_CONSTRAINT_EXTENSION_URL).getValue();
    if ((v != null) && (v.primitiveValue() != null)) {
      tgt.setAnswerConstraint($J.enumFromCode('org.hl7.fhir.model.core.Questionnaire.QuestionnaireAnswerConstraint', v.primitiveValue()));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(v, tgt.getAnswerConstraintElement());
    }
  }
  for (let t of $J.iter(src.getEnableWhen())) {
    tgt.addEnableWhen(convertQuestionnaireItemEnableWhenComponent$1(t));
  }
  if (src.hasEnableBehavior()) {
    tgt.setEnableBehaviorElement(CrossVersionElements40_N.toR6Code(src.getEnableBehaviorElement(), convertEnableWhenBehavior$1(src.getEnableBehaviorElement()), src.fhirType(), "enableBehavior"));
  }
  if (src.hasRequired()) {
    tgt.setRequiredElement(Boolean40_N.convertBoolean$1(src.getRequiredElement()));
  }
  if (src.hasRepeats()) {
    tgt.setRepeatsElement(Boolean40_N.convertBoolean$1(src.getRepeatsElement()));
  }
  if (src.hasReadOnly()) {
    tgt.setReadOnlyElement(Boolean40_N.convertBoolean$1(src.getReadOnlyElement()));
  }
  if (src.hasMaxLength()) {
    tgt.setMaxLengthElement(Integer40_N.convertInteger$1(src.getMaxLengthElement()));
  }
  if (src.hasAnswerValueSet()) {
    tgt.setAnswerValueSetElement(Canonical40_N.convertCanonical$1(src.getAnswerValueSetElement()));
  }
  for (let t of $J.iter(src.getAnswerOption())) {
    tgt.addAnswerOption(convertQuestionnaireItemAnswerOptionComponent$1(t));
  }
  for (let t of $J.iter(src.getInitial())) {
    tgt.addInitial(convertQuestionnaireItemInitialComponent$1(t));
  }
  for (let t of $J.iter(src.getItem())) {
    tgt.addItem(convertQuestionnaireItemComponent$1(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaireItemComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Questionnaire.item');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, ANSWER_CONSTRAINT_EXTENSION_URL);
  if (src.hasLinkId()) {
    tgt.setLinkIdElement(String40_N.convertString$2(src.getLinkIdElement()));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Uri40_N.convertUri$2($J.m(src.getDefinitionList(), "get", 0)));
  }
  CrossVersionElements40_N.extraValuesToR4(src, "definition", tgt.getExtension());
  for (let t of $J.iter(src.getCodeList())) {
    tgt.addCode(Coding40_N.convertCoding$2(t));
  }
  if (src.hasPrefix()) {
    tgt.setPrefixElement(String40_N.convertString$2(src.getPrefixElement()));
  }
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$2(src.getTextElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(convertQuestionnaireItemType$2(src.getTypeElement(), src.getAnswerConstraint()));
  }
  if (src.hasAnswerConstraint() && (((!((src.getAnswerConstraint() === "optionsOrString") && (tgt.getType() === "open-choice"))) || src.getAnswerConstraintElement().hasId()) || src.getAnswerConstraintElement().hasExtension())) {
    let code = $J.prim('r4', 'code', $J.m(src.getAnswerConstraint(), "toCode"));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getAnswerConstraintElement(), code);
    tgt.addExtension(ANSWER_CONSTRAINT_EXTENSION_URL, code);
  }
  for (let t of $J.iter(src.getEnableWhenList())) {
    tgt.addEnableWhen(convertQuestionnaireItemEnableWhenComponent$2(t));
  }
  if (src.hasEnableBehavior()) {
    tgt.setEnableBehaviorElement(CrossVersionElements40_N.toR4Code(src.getEnableBehaviorElement(), convertEnableWhenBehavior$2(src.getEnableBehaviorElement()), src.fhirType(), "enableBehavior"));
  }
  if (src.hasRequired()) {
    tgt.setRequiredElement(Boolean40_N.convertBoolean$2(src.getRequiredElement()));
  }
  if (src.hasRepeats()) {
    tgt.setRepeatsElement(Boolean40_N.convertBoolean$2(src.getRepeatsElement()));
  }
  if (src.hasReadOnly()) {
    tgt.setReadOnlyElement(Boolean40_N.convertBoolean$2(src.getReadOnlyElement()));
  }
  if (src.hasMaxLength()) {
    tgt.setMaxLengthElement(Integer40_N.convertInteger$2(src.getMaxLengthElement()));
  }
  if (src.hasAnswerValueSet()) {
    tgt.setAnswerValueSetElement(Canonical40_N.convertCanonical$2(src.getAnswerValueSetElement()));
  }
  for (let t of $J.iter(src.getAnswerOptionList())) {
    tgt.addAnswerOption(convertQuestionnaireItemAnswerOptionComponent$2(t));
  }
  for (let t of $J.iter(src.getInitialList())) {
    tgt.addInitial(convertQuestionnaireItemInitialComponent$2(t));
  }
  for (let t of $J.iter(src.getItemList())) {
    tgt.addItem(convertQuestionnaireItemComponent$2(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaireItemComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Questionnaire.item'))) {
    return convertQuestionnaireItemComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Questionnaire.item'))) {
    return convertQuestionnaireItemComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireItemComponent for ' + $J.describeArgs(a));
}
function convertQuestionnaireItemType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Questionnaire.QuestionnaireItemTypeUsable');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() === "question") {
    tgt.addExtension(VersionConvertorConstants.EXT_QUESTIONNAIRE_ITEM_TYPE_ORIGINAL, $J.prim('r6', 'code', src.getValueAsString()));
  }
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "group":
        tgt.setValue("group");
        break;
      case "display":
        tgt.setValue("display");
        break;
      case "question":
        tgt.setValue("group");
        break;
      case "boolean":
        tgt.setValue("boolean");
        break;
      case "decimal":
        tgt.setValue("decimal");
        break;
      case "integer":
        tgt.setValue("integer");
        break;
      case "date":
        tgt.setValue("date");
        break;
      case "dateTime":
        tgt.setValue("dateTime");
        break;
      case "time":
        tgt.setValue("time");
        break;
      case "string":
        tgt.setValue("string");
        break;
      case "text":
        tgt.setValue("text");
        break;
      case "url":
        tgt.setValue("url");
        break;
      case "choice":
        tgt.setValue("coding");
        break;
      case "open-choice":
        tgt.setValue("coding");
        break;
      case "attachment":
        tgt.setValue("attachment");
        break;
      case "reference":
        tgt.setValue("reference");
        break;
      case "quantity":
        tgt.setValue("quantity");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertQuestionnaireItemType$2(src, constraint) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Questionnaire.QuestionnaireItemType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, VersionConvertorConstants.EXT_QUESTIONNAIRE_ITEM_TYPE_ORIGINAL);
  if (src.hasExtension(VersionConvertorConstants.EXT_QUESTIONNAIRE_ITEM_TYPE_ORIGINAL)) {
    tgt.setValueAsString(src.getExtensionString(VersionConvertorConstants.EXT_QUESTIONNAIRE_ITEM_TYPE_ORIGINAL));
  } else {
    if (src.getValue() == null) {
      tgt.setValue(null);
    } else {
      switch (src.getValue()) {
        case "group":
          tgt.setValue("group");
          break;
        case "display":
          tgt.setValue("display");
          break;
        case "boolean":
          tgt.setValue("boolean");
          break;
        case "decimal":
          tgt.setValue("decimal");
          break;
        case "integer":
          tgt.setValue("integer");
          break;
        case "date":
          tgt.setValue("date");
          break;
        case "dateTime":
          tgt.setValue("dateTime");
          break;
        case "time":
          tgt.setValue("time");
          break;
        case "string":
          tgt.setValue("string");
          break;
        case "text":
          tgt.setValue("text");
          break;
        case "url":
          tgt.setValue("url");
          break;
        case "coding":
          if (constraint === "optionsOrString") {
            tgt.setValue("open-choice");
          } else {
            tgt.setValue("choice");
          }
          break;
        case "attachment":
          tgt.setValue("attachment");
          break;
        case "reference":
          tgt.setValue("reference");
          break;
        case "quantity":
          tgt.setValue("quantity");
          break;
        default:
          tgt.setValue(null);
          break;
      }
    }
  }
  return tgt;
}

function convertQuestionnaireItemType(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType')) && (a[1] == null || typeof a[1] === 'string')) {
    return convertQuestionnaireItemType$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertQuestionnaireItemType$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireItemType for ' + $J.describeArgs(a));
}
function convertEnableWhenBehavior$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Questionnaire.EnableWhenBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "all":
        tgt.setValue("all");
        break;
      case "any":
        tgt.setValue("any");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEnableWhenBehavior$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Questionnaire.EnableWhenBehavior');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "all":
        tgt.setValue("all");
        break;
      case "any":
        tgt.setValue("any");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEnableWhenBehavior(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEnableWhenBehavior$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEnableWhenBehavior$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEnableWhenBehavior for ' + $J.describeArgs(a));
}
function convertQuestionnaireItemEnableWhenComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Questionnaire.item.enableWhen');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasQuestion()) {
    tgt.setQuestionElement(String40_N.convertString$1(src.getQuestionElement()));
  }
  if (src.hasOperator()) {
    tgt.setOperatorElement(CrossVersionElements40_N.toR6Code(src.getOperatorElement(), convertQuestionnaireItemOperator$1(src.getOperatorElement()), src.fhirType(), "operator"));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "answer", tgt, tgt.getExtension());
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaireItemEnableWhenComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Questionnaire.item.enableWhen');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasQuestion()) {
    tgt.setQuestionElement(String40_N.convertString$2(src.getQuestionElement()));
  }
  if (src.hasOperator()) {
    tgt.setOperatorElement(CrossVersionElements40_N.toR4Code(src.getOperatorElement(), convertQuestionnaireItemOperator$2(src.getOperatorElement()), src.fhirType(), "operator"));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "answer", tgt, tgt.getExtension());
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaireItemEnableWhenComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Questionnaire.item.enableWhen'))) {
    return convertQuestionnaireItemEnableWhenComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Questionnaire.item.enableWhen'))) {
    return convertQuestionnaireItemEnableWhenComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireItemEnableWhenComponent for ' + $J.describeArgs(a));
}
function convertQuestionnaireItemOperator$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Questionnaire.QuestionnaireItemOperator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "exists":
        tgt.setValue("exists");
        break;
      case "=":
        tgt.setValue("=");
        break;
      case "!=":
        tgt.setValue("!=");
        break;
      case ">":
        tgt.setValue(">");
        break;
      case "<":
        tgt.setValue("<");
        break;
      case ">=":
        tgt.setValue(">=");
        break;
      case "<=":
        tgt.setValue("<=");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertQuestionnaireItemOperator$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Questionnaire.QuestionnaireItemOperator');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "exists":
        tgt.setValue("exists");
        break;
      case "=":
        tgt.setValue("=");
        break;
      case "!=":
        tgt.setValue("!=");
        break;
      case ">":
        tgt.setValue(">");
        break;
      case "<":
        tgt.setValue("<");
        break;
      case ">=":
        tgt.setValue(">=");
        break;
      case "<=":
        tgt.setValue("<=");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertQuestionnaireItemOperator(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertQuestionnaireItemOperator$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertQuestionnaireItemOperator$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireItemOperator for ' + $J.describeArgs(a));
}
function convertQuestionnaireItemAnswerOptionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Questionnaire.item.answerOption');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  if (src.hasInitialSelected()) {
    tgt.setInitialSelectedElement(Boolean40_N.convertBoolean$1(src.getInitialSelectedElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaireItemAnswerOptionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Questionnaire.item.answerOption');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  if (src.hasInitialSelected()) {
    tgt.setInitialSelectedElement(Boolean40_N.convertBoolean$2(src.getInitialSelectedElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaireItemAnswerOptionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Questionnaire.item.answerOption'))) {
    return convertQuestionnaireItemAnswerOptionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Questionnaire.item.answerOption'))) {
    return convertQuestionnaireItemAnswerOptionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireItemAnswerOptionComponent for ' + $J.describeArgs(a));
}
function convertQuestionnaireItemInitialComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Questionnaire.item.initial');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaireItemInitialComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Questionnaire.item.initial');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertQuestionnaireItemInitialComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Questionnaire.item.initial'))) {
    return convertQuestionnaireItemInitialComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Questionnaire.item.initial'))) {
    return convertQuestionnaireItemInitialComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertQuestionnaireItemInitialComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  ANSWER_CONSTRAINT_EXTENSION_URL,
  convertQuestionnaire,
  convertQuestionnaire$1,
  convertQuestionnaire$2,
  convertQuestionnaireItemComponent,
  convertQuestionnaireItemComponent$1,
  convertQuestionnaireItemComponent$2,
  convertQuestionnaireItemType,
  convertQuestionnaireItemType$1,
  convertQuestionnaireItemType$2,
  convertEnableWhenBehavior,
  convertEnableWhenBehavior$1,
  convertEnableWhenBehavior$2,
  convertQuestionnaireItemEnableWhenComponent,
  convertQuestionnaireItemEnableWhenComponent$1,
  convertQuestionnaireItemEnableWhenComponent$2,
  convertQuestionnaireItemOperator,
  convertQuestionnaireItemOperator$1,
  convertQuestionnaireItemOperator$2,
  convertQuestionnaireItemAnswerOptionComponent,
  convertQuestionnaireItemAnswerOptionComponent$1,
  convertQuestionnaireItemAnswerOptionComponent$2,
  convertQuestionnaireItemInitialComponent,
  convertQuestionnaireItemInitialComponent$1,
  convertQuestionnaireItemInitialComponent$2
});
