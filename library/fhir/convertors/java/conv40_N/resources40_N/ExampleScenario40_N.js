//
// Generated from conv40_N/resources40_N/ExampleScenario40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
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
const Enumerations40_N = require('./Enumerations40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');

const VERSION_ALGORITHM = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.versionAlgorithm";
const TITLE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.title";
const DESCRIPTION = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.description";
const COPYRIGHT_LABEL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.copyrightLabel";
const WORKFLOW = "http://hl7.org/fhir/4.0/StructureDefinition/extension-ExampleScenario.workflow";
const INSTANCE_STRUCTURE_VERSION = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.instance.structureVersion";
const INSTANCE_STRUCTURE_PROFILE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.instance.structureProfile";
const INSTANCE_CONTENT = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.instance.content";
const INSTANCE_STRUCTURE_TYPE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.instance.structureType";
const INSTANCE_VERSION_TITLE = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.instance.version.title";
const INSTANCE_VERSION_CONTENT = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.instance.version.content";
const PROCESS_STEP_NUMBER = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.process.step.number";
const PROCESS_STEP_WORKFLOW = "http://hl7.org/fhir/5.0/StructureDefinition/extension-ExampleScenario.process.step.workflow";
const ACTOR_TYPE_EXTENSION_URL = "http://hl7.org/fhir/6.0/StructureDefinition/extension-ExampleScenario.actor.type";

function convertExampleScenario$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExampleScenario');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, VERSION_ALGORITHM, TITLE, DESCRIPTION, COPYRIGHT_LABEL);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString(src.getVersionElement()));
  }
  if (src.hasExtension(VERSION_ALGORITHM)) {
    if ($J.isInstance(src.getExtensionByUrl(VERSION_ALGORITHM).getValue(), 'r4', 'StringType')) {
      tgt.setVersionAlgorithm(String40_N.convertString($J.cast(src.getExtensionByUrl(VERSION_ALGORITHM).getValue(), 'r4', 'StringType')));
    } else {
      tgt.setVersionAlgorithm(Coding40_N.convertCoding($J.cast(src.getExtensionByUrl(VERSION_ALGORITHM).getValue(), 'r4', 'Coding')));
    }
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasExtension(TITLE)) {
    tgt.setTitleElement(String40_N.convertString($J.cast(src.getExtensionByUrl(TITLE).getValue(), 'r4', 'StringType')));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail(t));
  }
  if (src.hasExtension(DESCRIPTION)) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown($J.cast(src.getExtensionByUrl(DESCRIPTION).getValue(), 'r4', 'MarkdownType')));
  }
  for (let t of $J.iter(src.getUseContext())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext(t));
  }
  for (let t of $J.iter(src.getJurisdiction())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown(src.getCopyrightElement()));
  }
  if (src.hasExtension(COPYRIGHT_LABEL)) {
    tgt.setCopyrightLabelElement(String40_N.convertString($J.cast(src.getExtensionByUrl(COPYRIGHT_LABEL).getValue(), 'r4', 'StringType')));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown(src.getPurposeElement()));
  }
  for (let t of $J.iter(src.getActor())) {
    tgt.addActor(convertExampleScenarioActorComponent(t));
  }
  for (let t of $J.iter(src.getInstance())) {
    tgt.addInstance(convertExampleScenarioInstanceComponent(t));
  }
  for (let t of $J.iter(src.getProcess())) {
    tgt.addProcess(convertExampleScenarioProcessComponent(t));
  }
  for (let t of $J.iter(src.getWorkflow())) {
    tgt.addExtension(WORKFLOW, Canonical40_N.convertCanonical(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenario$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExampleScenario');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, WORKFLOW);
  if (src.hasVersionAlgorithm()) {
    if ($J.isInstance(src.getVersionAlgorithm(), 'r6', 'StringType')) {
      tgt.addExtension(VERSION_ALGORITHM, String40_N.convertString($J.cast(src.getVersionAlgorithm(), 'r6', 'StringType')));
    } else {
      tgt.addExtension(VERSION_ALGORITHM, Coding40_N.convertCoding($J.cast(src.getVersionAlgorithm(), 'r6', 'Coding')));
    }
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri(src.getUrlElement()));
  }
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier(t));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasTitle()) {
    tgt.addExtension(TITLE, String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(Enumerations40_N.convertPublicationStatus(src.getStatusElement()));
  }
  if (src.hasExperimental()) {
    tgt.setExperimentalElement(Boolean40_N.convertBoolean(src.getExperimentalElement()));
  }
  if (src.hasDate()) {
    tgt.setDateElement(DateTime40_N.convertDateTime(src.getDateElement()));
  }
  if (src.hasPublisher()) {
    tgt.setPublisherElement(String40_N.convertString(src.getPublisherElement()));
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(ContactDetail40_N.convertContactDetail(t));
  }
  if (src.hasDescription()) {
    tgt.addExtension(DESCRIPTION, MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getUseContextList())) {
    tgt.addUseContext(UsageContext40_N.convertUsageContext(t));
  }
  for (let t of $J.iter(src.getJurisdictionList())) {
    tgt.addJurisdiction(CodeableConcept40_N.convertCodeableConcept(t));
  }
  if (src.hasCopyright()) {
    tgt.setCopyrightElement(MarkDown40_N.convertMarkdown(src.getCopyrightElement()));
  }
  if (src.hasCopyrightLabel()) {
    tgt.addExtension(COPYRIGHT_LABEL, String40_N.convertString(src.getCopyrightLabelElement()));
  }
  if (src.hasPurpose()) {
    tgt.setPurposeElement(MarkDown40_N.convertMarkdown(src.getPurposeElement()));
  }
  for (let t of $J.iter(src.getActorList())) {
    tgt.addActor(convertExampleScenarioActorComponent(t));
  }
  for (let t of $J.iter(src.getInstanceList())) {
    tgt.addInstance(convertExampleScenarioInstanceComponent(t));
  }
  for (let t of $J.iter(src.getProcessList())) {
    tgt.addProcess(convertExampleScenarioProcessComponent(t));
  }
  for (let e of $J.iter(src.getExtensionsByUrl(WORKFLOW))) {
    $J.m(tgt.getWorkflow(), "add", Canonical40_N.convertCanonical(e.getValueCanonicalType()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenario(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExampleScenario'))) {
    return convertExampleScenario$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExampleScenario'))) {
    return convertExampleScenario$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenario for ' + $J.describeArgs(a));
}
function convertExampleScenarioActorComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExampleScenario.actor');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasActorId()) {
    tgt.setKeyElement(String40_N.convertString(src.getActorIdElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertExampleScenarioActorType(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasName()) {
    tgt.setTitleElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioActorComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExampleScenario.actor');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasKey()) {
    tgt.setActorIdElement(String40_N.convertString(src.getKeyElement()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertExampleScenarioActorType(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasTitle()) {
    tgt.setNameElement(String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioActorComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExampleScenario.actor'))) {
    return convertExampleScenarioActorComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExampleScenario.actor'))) {
    return convertExampleScenarioActorComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenarioActorComponent for ' + $J.describeArgs(a));
}
function convertExampleScenarioActorType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ActorDefinitionActorType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, ACTOR_TYPE_EXTENSION_URL);
  if (src.hasExtension(ACTOR_TYPE_EXTENSION_URL)) {
    tgt.setValueAsString(src.getExtensionByUrl(ACTOR_TYPE_EXTENSION_URL).getValue().primitiveValue());
  } else if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "person":
        tgt.setValue("person");
        break;
      case "entity":
        tgt.setValue("system");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertExampleScenarioActorType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ExampleScenario.ExampleScenarioActorType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "person":
        tgt.setValue("person");
        break;
      case "system":
        tgt.setValue("entity");
        break;
      case "collective":
      case "other":
        tgt.setValue("entity");
        tgt.addExtension(ACTOR_TYPE_EXTENSION_URL, $J.prim('r4', 'code', src.getValueAsString()));
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertExampleScenarioActorType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertExampleScenarioActorType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertExampleScenarioActorType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenarioActorType for ' + $J.describeArgs(a));
}
function convertExampleScenarioInstanceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExampleScenario.instance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, INSTANCE_STRUCTURE_VERSION, INSTANCE_STRUCTURE_PROFILE, INSTANCE_CONTENT, INSTANCE_STRUCTURE_TYPE);
  if (src.hasResourceId()) {
    tgt.setKeyElement(String40_N.convertString(src.getResourceIdElement()));
  }
  if (src.hasExtension(INSTANCE_STRUCTURE_TYPE)) {
    tgt.setStructureType(Coding40_N.convertCoding($J.cast(src.getExtensionByUrl(INSTANCE_STRUCTURE_TYPE).getValue(), 'r4', 'Coding')));
  } else if (src.hasResourceType()) {
    tgt.getStructureType().setCode($J.m(src.getResourceType(), "toCode"));
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getResourceTypeElement(), tgt.getStructureType().getCodeElement());
    tgt.getStructureType().setSystem("http://hl7.org/fhir/fhir-types");
  }
  if (src.hasExtension(INSTANCE_STRUCTURE_VERSION)) {
    tgt.setStructureVersionElement(String40_N.convertString($J.cast(src.getExtensionByUrl(INSTANCE_STRUCTURE_VERSION).getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension(INSTANCE_STRUCTURE_PROFILE)) {
    if ($J.isInstance(src.getExtensionByUrl(INSTANCE_STRUCTURE_PROFILE).getValue(), 'r4', 'CanonicalType')) {
      tgt.setStructureProfile(Canonical40_N.convertCanonical($J.cast(src.getExtensionByUrl(INSTANCE_STRUCTURE_PROFILE).getValue(), 'r4', 'CanonicalType')));
    } else {
      tgt.setStructureProfile(Uri40_N.convertUri($J.cast(src.getExtensionByUrl(INSTANCE_STRUCTURE_PROFILE).getValue(), 'r4', 'UriType')));
    }
  }
  if (src.hasName()) {
    tgt.setTitleElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  if (src.hasExtension(INSTANCE_CONTENT)) {
    tgt.setContent(Reference40_N.convertReference($J.cast(src.getExtensionByUrl(INSTANCE_CONTENT).getValue(), 'r4', 'Reference')));
  }
  for (let t of $J.iter(src.getVersion())) {
    tgt.addVersion(convertExampleScenarioInstanceVersionComponent(t));
  }
  for (let t of $J.iter(src.getContainedInstance())) {
    tgt.addContainedInstance(convertExampleScenarioInstanceContainedInstanceComponent(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioInstanceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExampleScenario.instance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasStructureVersion()) {
    tgt.addExtension(INSTANCE_STRUCTURE_VERSION, String40_N.convertString(src.getStructureVersionElement()));
  }
  if (src.hasStructureProfile()) {
    if ($J.isInstance(src.getStructureProfile(), 'r6', 'CanonicalType')) {
      tgt.addExtension(INSTANCE_STRUCTURE_PROFILE, Canonical40_N.convertCanonical($J.cast(src.getStructureProfile(), 'r6', 'CanonicalType')));
    } else {
      tgt.addExtension(INSTANCE_STRUCTURE_PROFILE, Uri40_N.convertUri($J.cast(src.getStructureProfile(), 'r6', 'UriType')));
    }
  }
  if (src.hasContent()) {
    tgt.addExtension(INSTANCE_CONTENT, Reference40_N.convertReference(src.getContent()));
  }
  if (src.hasKey()) {
    tgt.setResourceIdElement(String40_N.convertString(src.getKeyElement()));
  }
  if (src.hasStructureType()) {
    let st = src.getStructureType();
    let rt = null;
    if ($J.m("http://hl7.org/fhir/fhir-types", "equals", st.getSystem()) && st.hasCode()) {
      try {
        rt = $J.enumFromCode('org.hl7.fhir.r4.model.ExampleScenario.FHIRResourceType', st.getCode());
      } catch ($e) {
        if ($J.isException($e, ["FHIRException"])) {
          rt = null;
        } else {
          throw $e;
        }
      }
    }
    if (rt != null) {
      tgt.setResourceType(rt);
      $J.context('40_N').getVersionConvertor_40_N().copyElement(st.getCodeElement(), tgt.getResourceTypeElement());
    }
    if ((rt == null) || Coding40_N.hasMoreThanCode(st, "http://hl7.org/fhir/fhir-types")) {
      tgt.addExtension(INSTANCE_STRUCTURE_TYPE, Coding40_N.convertCoding(st));
    }
  }
  if (src.hasTitle()) {
    tgt.setNameElement(String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getVersionList())) {
    tgt.addVersion(convertExampleScenarioInstanceVersionComponent(t));
  }
  for (let t of $J.iter(src.getContainedInstanceList())) {
    tgt.addContainedInstance(convertExampleScenarioInstanceContainedInstanceComponent(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioInstanceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExampleScenario.instance'))) {
    return convertExampleScenarioInstanceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExampleScenario.instance'))) {
    return convertExampleScenarioInstanceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenarioInstanceComponent for ' + $J.describeArgs(a));
}
function convertFHIRResourceType$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.prim('r6', 'code', src.asStringValue());
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertFHIRResourceType$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.ExampleScenario.FHIRResourceType', src.getCode());
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  return tgt;
}

function convertFHIRResourceType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'CodeType'))) {
    return convertFHIRResourceType$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertFHIRResourceType$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertFHIRResourceType for ' + $J.describeArgs(a));
}
function convertExampleScenarioInstanceVersionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExampleScenario.instance.version');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, INSTANCE_VERSION_TITLE, INSTANCE_VERSION_CONTENT);
  if (src.hasVersionId()) {
    tgt.setKeyElement(String40_N.convertString(src.getVersionIdElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  if (src.hasExtension(INSTANCE_VERSION_TITLE)) {
    tgt.setTitleElement(String40_N.convertString($J.cast(src.getExtensionByUrl(INSTANCE_VERSION_TITLE).getValue(), 'r4', 'StringType')));
  }
  if (src.hasExtension(INSTANCE_VERSION_CONTENT)) {
    tgt.setContent(Reference40_N.convertReference($J.cast(src.getExtensionByUrl(INSTANCE_VERSION_CONTENT).getValue(), 'r4', 'Reference')));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioInstanceVersionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExampleScenario.instance.version');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasKey()) {
    tgt.setVersionIdElement(String40_N.convertString(src.getKeyElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  if (src.hasTitle()) {
    tgt.addExtension(INSTANCE_VERSION_TITLE, String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasContent()) {
    tgt.addExtension(INSTANCE_VERSION_CONTENT, Reference40_N.convertReference(src.getContent()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioInstanceVersionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExampleScenario.instance.version'))) {
    return convertExampleScenarioInstanceVersionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExampleScenario.instance.version'))) {
    return convertExampleScenarioInstanceVersionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenarioInstanceVersionComponent for ' + $J.describeArgs(a));
}
function convertExampleScenarioInstanceContainedInstanceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExampleScenario.instance.containedInstance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasResourceId()) {
    tgt.setInstanceReferenceElement(String40_N.convertString(src.getResourceIdElement()));
  }
  if (src.hasVersionId()) {
    tgt.setVersionReferenceElement(String40_N.convertString(src.getVersionIdElement()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioInstanceContainedInstanceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExampleScenario.instance.containedInstance');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasInstanceReference()) {
    tgt.setResourceIdElement(String40_N.convertString(src.getInstanceReferenceElement()));
  }
  if (src.hasVersionReference()) {
    tgt.setVersionIdElement(String40_N.convertString(src.getVersionReferenceElement()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioInstanceContainedInstanceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExampleScenario.instance.containedInstance'))) {
    return convertExampleScenarioInstanceContainedInstanceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExampleScenario.instance.containedInstance'))) {
    return convertExampleScenarioInstanceContainedInstanceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenarioInstanceContainedInstanceComponent for ' + $J.describeArgs(a));
}
function convertExampleScenarioProcessComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExampleScenario.process');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  if (src.hasPreConditions()) {
    tgt.setPreConditionsElement(MarkDown40_N.convertMarkdown(src.getPreConditionsElement()));
  }
  if (src.hasPostConditions()) {
    tgt.setPostConditionsElement(MarkDown40_N.convertMarkdown(src.getPostConditionsElement()));
  }
  for (let t of $J.iter(src.getStep())) {
    tgt.addStep(convertExampleScenarioProcessStepComponent(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioProcessComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExampleScenario.process');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  if (src.hasPreConditions()) {
    tgt.setPreConditionsElement(MarkDown40_N.convertMarkdown(src.getPreConditionsElement()));
  }
  if (src.hasPostConditions()) {
    tgt.setPostConditionsElement(MarkDown40_N.convertMarkdown(src.getPostConditionsElement()));
  }
  for (let t of $J.iter(src.getStepList())) {
    tgt.addStep(convertExampleScenarioProcessStepComponent(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioProcessComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExampleScenario.process'))) {
    return convertExampleScenarioProcessComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExampleScenario.process'))) {
    return convertExampleScenarioProcessComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenarioProcessComponent for ' + $J.describeArgs(a));
}
function convertExampleScenarioProcessStepComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExampleScenario.process.step');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, PROCESS_STEP_NUMBER, PROCESS_STEP_WORKFLOW);
  if (src.hasOperation()) {
    tgt.setNumberElement(String40_N.convertString(src.getOperation().getNumberElement()));
  } else if (src.hasExtension(PROCESS_STEP_NUMBER)) {
    tgt.setNumberElement(String40_N.convertString($J.cast(src.getExtensionByUrl(PROCESS_STEP_NUMBER).getValue(), 'r4', 'StringType')));
  }
  for (let t of $J.iter(src.getProcess())) {
    tgt.setProcess(convertExampleScenarioProcessComponent(t));
  }
  if (src.hasExtension(PROCESS_STEP_WORKFLOW)) {
    tgt.setWorkflowElement(Canonical40_N.convertCanonical($J.cast(src.getExtensionByUrl(PROCESS_STEP_WORKFLOW).getValue(), 'r4', 'CanonicalType')));
  }
  if (src.hasPause()) {
    tgt.setPauseElement(Boolean40_N.convertBoolean(src.getPauseElement()));
  }
  if (src.hasOperation()) {
    tgt.setOperation(convertExampleScenarioProcessStepOperationComponent(src.getOperation()));
  }
  for (let t of $J.iter(src.getAlternative())) {
    tgt.addAlternative(convertExampleScenarioProcessStepAlternativeComponent(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioProcessStepComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExampleScenario.process.step');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasProcess()) {
    tgt.addProcess(convertExampleScenarioProcessComponent(src.getProcess()));
  }
  if (src.hasWorkflow()) {
    tgt.addExtension(PROCESS_STEP_WORKFLOW, Canonical40_N.convertCanonical(src.getWorkflowElement()));
  }
  if (src.hasPause()) {
    tgt.setPauseElement(Boolean40_N.convertBoolean(src.getPauseElement()));
  }
  if (src.hasOperation()) {
    tgt.setOperation(convertExampleScenarioProcessStepOperationComponent(src.getOperation(), src.hasNumber() ? src.getNumberElement() : null));
  } else if (src.hasNumber()) {
    tgt.addExtension(PROCESS_STEP_NUMBER, String40_N.convertString(src.getNumberElement()));
  }
  for (let t of $J.iter(src.getAlternativeList())) {
    tgt.addAlternative(convertExampleScenarioProcessStepAlternativeComponent(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioProcessStepComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExampleScenario.process.step'))) {
    return convertExampleScenarioProcessStepComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExampleScenario.process.step'))) {
    return convertExampleScenarioProcessStepComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenarioProcessStepComponent for ' + $J.describeArgs(a));
}
function convertExampleScenarioProcessStepOperationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExampleScenario.process.step.operation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  let typeUrl = CrossVersionElements40_N.url("ExampleScenario.process.step.operation", "5.0", "type");
  if (src.getTypeElement().hasExtension(typeUrl)) {
    tgt.setType(Coding40_N.convertCoding($J.cast(src.getTypeElement().getExtensionByUrl(typeUrl).getValue(), 'r4', 'Coding')));
  } else if (src.hasType()) {
    tgt.getType().setSystem("http://hl7.org/fhir/restful-interaction");
    tgt.getType().setCode(src.getType());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getTypeElement(), tgt.getType().getCodeElement(), typeUrl);
  }
  if (src.hasName()) {
    tgt.setTitleElement(String40_N.convertString(src.getNameElement()));
  }
  if (src.hasInitiator()) {
    tgt.setInitiatorElement(String40_N.convertString(src.getInitiatorElement()));
  }
  if (src.hasReceiver()) {
    tgt.setReceiverElement(String40_N.convertString(src.getReceiverElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  if (src.hasInitiatorActive()) {
    tgt.setInitiatorActiveElement(Boolean40_N.convertBoolean(src.getInitiatorActiveElement()));
  }
  if (src.hasReceiverActive()) {
    tgt.setReceiverActiveElement(Boolean40_N.convertBoolean(src.getReceiverActiveElement()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(convertExampleScenarioInstanceContainedInstanceComponent(src.getRequest()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(convertExampleScenarioInstanceContainedInstanceComponent(src.getResponse()));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioProcessStepOperationComponent$2(src, stepPosition) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExampleScenario.process.step.operation');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasExtension("http://hl7.org/fhir/4.0/StructureDefinition/extension-ExampleScenario.process.step.operation.number")) {
    tgt.setNumber($J.m(src.getExtensionByUrl("http://hl7.org/fhir/4.0/StructureDefinition/extension-ExampleScenario.process.step.operation.number").getValueStringType(), "toString"));
  } else if (stepPosition != null) {
    tgt.setNumberElement(String40_N.convertString(stepPosition));
  }
  if (src.hasType()) {
    tgt.setType(src.getType().getCode());
    if (src.getType().hasCodeElement()) {
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getType().getCodeElement(), tgt.getTypeElement());
    }
    let c = src.getType();
    if (Coding40_N.hasMoreThanCode(c, "http://hl7.org/fhir/restful-interaction")) {
      tgt.getTypeElement().addExtension(CrossVersionElements40_N.url("ExampleScenario.process.step.operation", "5.0", "type"), Coding40_N.convertCoding(c));
    }
  }
  if (src.hasTitle()) {
    tgt.setNameElement(String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasInitiator()) {
    tgt.setInitiatorElement(String40_N.convertString(src.getInitiatorElement()));
  }
  if (src.hasReceiver()) {
    tgt.setReceiverElement(String40_N.convertString(src.getReceiverElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  if (src.hasInitiatorActive()) {
    tgt.setInitiatorActiveElement(Boolean40_N.convertBoolean(src.getInitiatorActiveElement()));
  }
  if (src.hasReceiverActive()) {
    tgt.setReceiverActiveElement(Boolean40_N.convertBoolean(src.getReceiverActiveElement()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(convertExampleScenarioInstanceContainedInstanceComponent(src.getRequest()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(convertExampleScenarioInstanceContainedInstanceComponent(src.getResponse()));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioProcessStepOperationComponent(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExampleScenario.process.step.operation')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'StringType'))) {
    return convertExampleScenarioProcessStepOperationComponent$2(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExampleScenario.process.step.operation'))) {
    return convertExampleScenarioProcessStepOperationComponent$1(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenarioProcessStepOperationComponent for ' + $J.describeArgs(a));
}
function convertExampleScenarioProcessStepAlternativeComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'ExampleScenario.process.step.alternative');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getStep())) {
    tgt.addStep(convertExampleScenarioProcessStepComponent(t));
  }
  CrossVersionElements40_N.newElementsToR6(src.getExtension(), tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioProcessStepAlternativeComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'ExampleScenario.process.step.alternative');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasTitle()) {
    tgt.setTitleElement(String40_N.convertString(src.getTitleElement()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(MarkDown40_N.convertMarkdown(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getStepList())) {
    tgt.addStep(convertExampleScenarioProcessStepComponent(t));
  }
  CrossVersionElements40_N.newElementsToR4(src, tgt, tgt.getExtension());
  return tgt;
}

function convertExampleScenarioProcessStepAlternativeComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'ExampleScenario.process.step.alternative'))) {
    return convertExampleScenarioProcessStepAlternativeComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'ExampleScenario.process.step.alternative'))) {
    return convertExampleScenarioProcessStepAlternativeComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertExampleScenarioProcessStepAlternativeComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  VERSION_ALGORITHM,
  TITLE,
  DESCRIPTION,
  COPYRIGHT_LABEL,
  WORKFLOW,
  INSTANCE_STRUCTURE_VERSION,
  INSTANCE_STRUCTURE_PROFILE,
  INSTANCE_CONTENT,
  INSTANCE_STRUCTURE_TYPE,
  INSTANCE_VERSION_TITLE,
  INSTANCE_VERSION_CONTENT,
  PROCESS_STEP_NUMBER,
  PROCESS_STEP_WORKFLOW,
  ACTOR_TYPE_EXTENSION_URL,
  convertExampleScenario,
  convertExampleScenarioActorComponent,
  convertExampleScenarioActorType,
  convertExampleScenarioInstanceComponent,
  convertFHIRResourceType,
  convertExampleScenarioInstanceVersionComponent,
  convertExampleScenarioInstanceContainedInstanceComponent,
  convertExampleScenarioProcessComponent,
  convertExampleScenarioProcessStepComponent,
  convertExampleScenarioProcessStepOperationComponent,
  convertExampleScenarioProcessStepAlternativeComponent
});
