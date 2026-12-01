//
// Generated from conv40_N/resources40_N/Task40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Annotation40_N = require('../datatypes40_N/general40_N/Annotation40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const PositiveInt40_N = require('../datatypes40_N/primitive40_N/PositiveInt40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');


function convertTask$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Task');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Task", "5.0", ["doNotPerform", "requestedPeriod", "performer", "reason"], CrossVersionElements40_N.urls("Task", "6.0", ["statusReason"], VersionConvertorConstants.EXT_TASK_FOCUS)));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "doNotPerform", "requestedPeriod", "performer");
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Task", tgt.getExtension(), "instantiatesCanonical", "instantiatesUri");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  for (let t of $J.iter(src.getBasedOn())) {
    tgt.addBasedOn(Reference40_N.convertReference$1(t));
  }
  if (src.hasGroupIdentifier()) {
    tgt.setGroupIdentifier(Identifier40_N.convertIdentifier$1(src.getGroupIdentifier()));
  }
  for (let t of $J.iter(src.getPartOf())) {
    tgt.addPartOf(Reference40_N.convertReference$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertTaskStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasStatusReason()) {
    tgt.addStatusReason(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getStatusReason()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "statusReason");
  if (src.hasBusinessStatus()) {
    tgt.setBusinessStatus(CodeableConcept40_N.convertCodeableConcept$1(src.getBusinessStatus()));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR6Code(src.getIntentElement(), convertTaskIntent$1(src.getIntentElement()), src.fhirType(), "intent"));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR6Code(src.getPriorityElement(), convertTaskPriority$1(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertStringToMarkdown(src.getDescriptionElement()));
  }
  if (src.hasFocus()) {
    tgt.addFocus().setValue(Reference40_N.convertReference$1(src.getFocus()));
  }
  for (let ext of $J.iter(src.getExtensionsByUrl(VersionConvertorConstants.EXT_TASK_FOCUS))) {
    tgt.addFocus().setValue($J.context('40_N').getVersionConvertor_40_N().convertType(ext.getValue()));
  }
  if (src.hasFor()) {
    tgt.setFor(Reference40_N.convertReference$1(src.getFor()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$1(src.getEncounter()));
  }
  if (src.hasExecutionPeriod()) {
    tgt.setExecutionPeriod(Period40_N.convertPeriod$1(src.getExecutionPeriod()));
  }
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$1(src.getAuthoredOnElement()));
  }
  if (src.hasLastModified()) {
    tgt.setLastModifiedElement(DateTime40_N.convertDateTime$1(src.getLastModifiedElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$1(src.getRequester()));
  }
  for (let t of $J.iter(src.getPerformerType())) {
    tgt.addRequestedPerformer(CodeableConcept40_N.convertCodeableConceptToCodeableReference(t));
  }
  if (src.hasOwner()) {
    tgt.setOwner(Reference40_N.convertReference$1(src.getOwner()));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$1(src.getLocation()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "reason");
  let others = $J.JList.from(tgt.getReasonList());
  $J.m(tgt.getReasonList(), "clear");
  if (src.hasReasonCode()) {
    let r = CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getReasonCode());
    if ($J.m(others, "stream").noneMatch((o) => o.equalsDeep(r))) {
      tgt.addReason(r);
    }
  }
  if (src.hasReasonReference()) {
    let r = Reference40_N.convertReferenceToCodeableReference(src.getReasonReference());
    if ($J.m(others, "stream").noneMatch((o) => o.equalsDeep(r))) {
      tgt.addReason(r);
    }
  }
  $J.m(tgt.getReasonList(), "addAll", others);
  for (let t of $J.iter(src.getInsurance())) {
    tgt.addInsurance(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getNote())) {
    tgt.addNote(Annotation40_N.convertAnnotation$1(t));
  }
  for (let t of $J.iter(src.getRelevantHistory())) {
    tgt.addRelevantHistory(Reference40_N.convertReference$1(t));
  }
  if (src.hasRestriction()) {
    tgt.setRestriction(convertTaskRestrictionComponent$1(src.getRestriction()));
  }
  for (let t of $J.iter(src.getInput())) {
    tgt.addInput(convertParameterComponent$1(t));
  }
  for (let t of $J.iter(src.getOutput())) {
    tgt.addOutput(convertTaskOutputComponent$1(t));
  }
  return tgt;
}

function convertTask$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Task');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Task", "4.0", ["instantiatesCanonical", "instantiatesUri"]));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Task", "instantiatesCanonical", "instantiatesUri");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "doNotPerform", "requestedPeriod", "performer");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  for (let t of $J.iter(src.getBasedOnList())) {
    tgt.addBasedOn(Reference40_N.convertReference$2(t));
  }
  if (src.hasGroupIdentifier()) {
    tgt.setGroupIdentifier(Identifier40_N.convertIdentifier$2(src.getGroupIdentifier()));
  }
  for (let t of $J.iter(src.getPartOfList())) {
    tgt.addPartOf(Reference40_N.convertReference$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertTaskStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  for (let t of $J.iter(src.getStatusReasonList())) {
    if (!tgt.hasStatusReason()) {
      tgt.setStatusReason(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Task", "6.0", "statusReason"), t));
    }
  }
  if (src.hasBusinessStatus()) {
    tgt.setBusinessStatus(CodeableConcept40_N.convertCodeableConcept$2(src.getBusinessStatus()));
  }
  if (src.hasIntent()) {
    tgt.setIntentElement(CrossVersionElements40_N.toR4Code(src.getIntentElement(), convertTaskIntent$2(src.getIntentElement()), src.fhirType(), "intent"));
  }
  if (src.hasPriority()) {
    tgt.setPriorityElement(CrossVersionElements40_N.toR4Code(src.getPriorityElement(), convertTaskPriority$2(src.getPriorityElement()), src.fhirType(), "priority"));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  if (src.hasDescription()) {
    tgt.setDescriptionElement(String40_N.convertString$2(src.getDescriptionElement()));
  }
  for (let t of $J.iter(src.getFocusList())) {
    if (t.hasValue()) {
      if ((!tgt.hasFocus() && !tgt.hasExtension(VersionConvertorConstants.EXT_TASK_FOCUS)) && ($J.isInstance(t.getValue(), 'r6', 'Reference'))) {
        tgt.setFocus(Reference40_N.convertReference$2($J.cast(t.getValue(), 'r6', 'Reference')));
      } else {
        tgt.addExtension(VersionConvertorConstants.EXT_TASK_FOCUS, $J.context('40_N').getVersionConvertor_40_N().convertType(t.getValue()));
      }
    }
  }
  if (src.hasFor()) {
    tgt.setFor(Reference40_N.convertReference$2(src.getFor()));
  }
  if (src.hasEncounter()) {
    tgt.setEncounter(Reference40_N.convertReference$2(src.getEncounter()));
  }
  if (src.hasExecutionPeriod()) {
    tgt.setExecutionPeriod(Period40_N.convertPeriod$2(src.getExecutionPeriod()));
  }
  if (src.hasAuthoredOn()) {
    tgt.setAuthoredOnElement(DateTime40_N.convertDateTime$2(src.getAuthoredOnElement()));
  }
  if (src.hasLastModified()) {
    tgt.setLastModifiedElement(DateTime40_N.convertDateTime$2(src.getLastModifiedElement()));
  }
  if (src.hasRequester()) {
    tgt.setRequester(Reference40_N.convertReference$2(src.getRequester()));
  }
  for (let t of $J.iter(src.getRequestedPerformerList())) {
    tgt.addPerformerType(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(t));
  }
  if (src.hasOwner()) {
    tgt.setOwner(Reference40_N.convertReference$2(src.getOwner()));
  }
  if (src.hasLocation()) {
    tgt.setLocation(Reference40_N.convertReference$2(src.getLocation()));
  }
  let code = null;
  let ref = null;
  for (let t of $J.iter(src.getReasonList())) {
    if ((code == null) && t.hasConcept()) {
      code = t;
    } else if (((ref == null) && !t.hasConcept()) && t.hasReference()) {
      ref = t;
    }
  }
  let order = new $J.JList();
  if (code != null) {
    $J.m(order, "add", code);
  }
  if (ref != null) {
    $J.m(order, "add", ref);
  }
  for (let t of $J.iter(src.getReasonList())) {
    if ((!$J.same(t, code)) && (!$J.same(t, ref))) {
      $J.m(order, "add", t);
    }
  }
  let all = false;
  for (let i = 0; i < $J.m(order, "size"); i++) {
    all = all || (!$J.same($J.m(order, "get", i), $J.m(src.getReasonList(), "get", i)));
  }
  if (code != null) {
    tgt.setReasonCode(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(code));
  }
  if (ref != null) {
    tgt.setReasonReference(Reference40_N.convertReference$2(ref.getReference()));
  }
  for (let t of $J.iter(src.getReasonList())) {
    if (all || ((!$J.same(t, code)) && (!$J.same(t, ref)))) {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Task", "5.0", "reason"), t));
    }
  }
  for (let t of $J.iter(src.getInsuranceList())) {
    tgt.addInsurance(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getNoteList())) {
    tgt.addNote(Annotation40_N.convertAnnotation$2(t));
  }
  for (let t of $J.iter(src.getRelevantHistoryList())) {
    tgt.addRelevantHistory(Reference40_N.convertReference$2(t));
  }
  if (src.hasRestriction()) {
    tgt.setRestriction(convertTaskRestrictionComponent$2(src.getRestriction()));
  }
  for (let t of $J.iter(src.getInputList())) {
    tgt.addInput(convertParameterComponent$2(t));
  }
  for (let t of $J.iter(src.getOutputList())) {
    tgt.addOutput(convertTaskOutputComponent$2(t));
  }
  return tgt;
}

function convertTask(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Task'))) {
    return convertTask$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Task'))) {
    return convertTask$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTask for ' + $J.describeArgs(a));
}
function convertTaskStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Task.TaskStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "requested":
        tgt.setValue("requested");
        break;
      case "received":
        tgt.setValue("received");
        break;
      case "accepted":
        tgt.setValue("accepted");
        break;
      case "rejected":
        tgt.setValue("rejected");
        break;
      case "ready":
        tgt.setValue("ready");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "failed":
        tgt.setValue("failed");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTaskStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Task.TaskStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "requested":
        tgt.setValue("requested");
        break;
      case "received":
        tgt.setValue("received");
        break;
      case "accepted":
        tgt.setValue("accepted");
        break;
      case "rejected":
        tgt.setValue("rejected");
        break;
      case "ready":
        tgt.setValue("ready");
        break;
      case "cancelled":
        tgt.setValue("cancelled");
        break;
      case "in-progress":
        tgt.setValue("in-progress");
        break;
      case "on-hold":
        tgt.setValue("on-hold");
        break;
      case "failed":
        tgt.setValue("failed");
        break;
      case "completed":
        tgt.setValue("completed");
        break;
      case "entered-in-error":
        tgt.setValue("entered-in-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTaskStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTaskStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTaskStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTaskStatus for ' + $J.describeArgs(a));
}
function convertTaskIntent$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Task.TaskIntent');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "unknown":
        tgt.setValue("unknown");
        break;
      case "proposal":
        tgt.setValue("proposal");
        break;
      case "plan":
        tgt.setValue("plan");
        break;
      case "order":
        tgt.setValue("order");
        break;
      case "original-order":
        tgt.setValue("original-order");
        break;
      case "reflex-order":
        tgt.setValue("reflex-order");
        break;
      case "filler-order":
        tgt.setValue("filler-order");
        break;
      case "instance-order":
        tgt.setValue("instance-order");
        break;
      case "option":
        tgt.setValue("option");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTaskIntent$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Task.TaskIntent');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "unknown":
        tgt.setValue("unknown");
        break;
      case "proposal":
        tgt.setValue("proposal");
        break;
      case "plan":
        tgt.setValue("plan");
        break;
      case "order":
        tgt.setValue("order");
        break;
      case "original-order":
        tgt.setValue("original-order");
        break;
      case "reflex-order":
        tgt.setValue("reflex-order");
        break;
      case "filler-order":
        tgt.setValue("filler-order");
        break;
      case "instance-order":
        tgt.setValue("instance-order");
        break;
      case "option":
        tgt.setValue("option");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTaskIntent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTaskIntent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTaskIntent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTaskIntent for ' + $J.describeArgs(a));
}
function convertTaskPriority$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.RequestPriority');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "routine":
        tgt.setValue("routine");
        break;
      case "urgent":
        tgt.setValue("urgent");
        break;
      case "asap":
        tgt.setValue("asap");
        break;
      case "stat":
        tgt.setValue("stat");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTaskPriority$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Task.TaskPriority');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "routine":
        tgt.setValue("routine");
        break;
      case "urgent":
        tgt.setValue("urgent");
        break;
      case "asap":
        tgt.setValue("asap");
        break;
      case "stat":
        tgt.setValue("stat");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertTaskPriority(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertTaskPriority$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertTaskPriority$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTaskPriority for ' + $J.describeArgs(a));
}
function convertTaskRestrictionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Task.restriction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRepetitions()) {
    tgt.setRepetitionsElement(PositiveInt40_N.convertPositiveInt$1(src.getRepetitionsElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  for (let t of $J.iter(src.getRecipient())) {
    tgt.addRecipient(Reference40_N.convertReference$1(t));
  }
  return tgt;
}

function convertTaskRestrictionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Task.restriction');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRepetitions()) {
    tgt.setRepetitionsElement(PositiveInt40_N.convertPositiveInt$2(src.getRepetitionsElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  for (let t of $J.iter(src.getRecipientList())) {
    tgt.addRecipient(Reference40_N.convertReference$2(t));
  }
  return tgt;
}

function convertTaskRestrictionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Task.restriction'))) {
    return convertTaskRestrictionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Task.restriction'))) {
    return convertTaskRestrictionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTaskRestrictionComponent for ' + $J.describeArgs(a));
}
function convertParameterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Task.input');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertParameterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Task.input');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertParameterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Task.input'))) {
    return convertParameterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Task.input'))) {
    return convertParameterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertParameterComponent for ' + $J.describeArgs(a));
}
function convertTaskOutputComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Task.output');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertTaskOutputComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Task.output');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertTaskOutputComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Task.output'))) {
    return convertTaskOutputComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Task.output'))) {
    return convertTaskOutputComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTaskOutputComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertTask,
  convertTask$1,
  convertTask$2,
  convertTaskStatus,
  convertTaskStatus$1,
  convertTaskStatus$2,
  convertTaskIntent,
  convertTaskIntent$1,
  convertTaskIntent$2,
  convertTaskPriority,
  convertTaskPriority$1,
  convertTaskPriority$2,
  convertTaskRestrictionComponent,
  convertTaskRestrictionComponent$1,
  convertTaskRestrictionComponent$2,
  convertParameterComponent,
  convertParameterComponent$1,
  convertParameterComponent$2,
  convertTaskOutputComponent,
  convertTaskOutputComponent$1,
  convertTaskOutputComponent$2
});
