//
// Generated from conv40_N/resources40_N/MessageHeader40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const ContactPoint40_N = require('../datatypes40_N/general40_N/ContactPoint40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const Url40_N = require('../datatypes40_N/primitive40_N/Url40_N');
const VersionConvertorConstants = require('../../VersionConvertorConstants');

const ENTERER_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-MessageHeader.enterer";
const AUTHOR_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-MessageHeader.author";
const RESPONSIBLE_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-MessageHeader.responsible";
const DESTINATION_TARGET_EXTENSION_URL = "http://hl7.org/fhir/4.0/StructureDefinition/extension-MessageHeader.destination.target";
const DESTINATION_ENDPOINT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-MessageHeader.destination.endpoint";
const SOURCE_ENDPOINT_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-MessageHeader.source.endpoint";
const RESPONSE_IDENTIFIER_EXTENSION_URL = "http://hl7.org/fhir/5.0/StructureDefinition/extension-MessageHeader.response.identifier";

function convertMessageHeader$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MessageHeader');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  if (src.hasEnterer()) {
    tgt.addExtension(ENTERER_EXTENSION_URL, Reference40_N.convertReference$1(src.getEnterer()));
  }
  if (src.hasAuthor()) {
    tgt.addExtension(AUTHOR_EXTENSION_URL, Reference40_N.convertReference$1(src.getAuthor()));
  }
  if (src.hasResponsible()) {
    tgt.addExtension(RESPONSIBLE_EXTENSION_URL, Reference40_N.convertReference$1(src.getResponsible()));
  }
  if (src.hasEventUriType()) {
    if ($J.m("uri", "equals", src.getEventUriType().getExtensionString(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE))) {
      let u = Uri40_N.convertUri$1(src.getEventUriType());
      $J.m(u.getExtension(), "removeIf", (e) => $J.m(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, "equals", e.getUrl()));
      tgt.setEvent(u);
    } else {
      tgt.setEvent(Canonical40_N.convertUriToCanonical$1(src.getEventUriType()));
    }
  }
  if (src.hasEventCoding()) {
    tgt.setEvent(Coding40_N.convertCoding$1(src.getEventCoding()));
  }
  for (let t of $J.iter(src.getDestination())) {
    tgt.addDestination(convertMessageDestinationComponent$1(t));
  }
  if (src.hasSource()) {
    tgt.setSource(convertMessageSourceComponent$1(src.getSource()));
  }
  if (src.hasSender()) {
    tgt.getSource().setSender(Reference40_N.convertReference$1(src.getSender()));
  }
  if (src.hasReason()) {
    tgt.setReason(CodeableConcept40_N.convertCodeableConcept$1(src.getReason()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(convertMessageHeaderResponseComponent$1(src.getResponse()));
  }
  for (let t of $J.iter(src.getFocus())) {
    tgt.addFocus(Reference40_N.convertReference$1(t));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical$1(src.getDefinitionElement()));
  }
  return tgt;
}

function convertMessageHeader$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MessageHeader');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, ENTERER_EXTENSION_URL, AUTHOR_EXTENSION_URL, RESPONSIBLE_EXTENSION_URL);
  if (src.hasExtension(ENTERER_EXTENSION_URL)) {
    tgt.setEnterer(Reference40_N.convertReference$2($J.cast(src.getExtensionByUrl(ENTERER_EXTENSION_URL).getValue(), 'r6', 'Reference')));
  }
  if (src.hasExtension(AUTHOR_EXTENSION_URL)) {
    tgt.setAuthor(Reference40_N.convertReference$2($J.cast(src.getExtensionByUrl(AUTHOR_EXTENSION_URL).getValue(), 'r6', 'Reference')));
  }
  if (src.hasExtension(RESPONSIBLE_EXTENSION_URL)) {
    tgt.setResponsible(Reference40_N.convertReference$2($J.cast(src.getExtensionByUrl(RESPONSIBLE_EXTENSION_URL).getValue(), 'r6', 'Reference')));
  }
  if (src.hasEventCanonicalType()) {
    tgt.setEvent(Canonical40_N.convertCanonicalToUri$2(src.getEventCanonicalType()));
  }
  if (src.hasEvent() && $J.m("uri", "equals", src.getEvent().fhirType())) {
    let u = Uri40_N.convertUri$2($J.cast(src.getEvent(), 'r6', 'UriType'));
    u.addExtension(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, $J.prim('r4', 'code', "uri"));
    tgt.setEvent(u);
  }
  if (src.hasEventCoding()) {
    tgt.setEvent(Coding40_N.convertCoding$2(src.getEventCoding()));
  }
  for (let t of $J.iter(src.getDestinationList())) {
    tgt.addDestination(convertMessageDestinationComponent$2(t));
  }
  if (src.hasSource()) {
    tgt.setSource(convertMessageSourceComponent$2(src.getSource()));
  }
  if (src.hasSource() && src.getSource().hasSender()) {
    tgt.setSender(Reference40_N.convertReference$2(src.getSource().getSender()));
  }
  if (src.hasReason()) {
    tgt.setReason(CodeableConcept40_N.convertCodeableConcept$2(src.getReason()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(convertMessageHeaderResponseComponent$2(src.getResponse()));
  }
  for (let t of $J.iter(src.getFocusList())) {
    tgt.addFocus(Reference40_N.convertReference$2(t));
  }
  if (src.hasDefinition()) {
    tgt.setDefinitionElement(Canonical40_N.convertCanonical$2(src.getDefinitionElement()));
  }
  return tgt;
}

function convertMessageHeader(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MessageHeader'))) {
    return convertMessageHeader$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MessageHeader'))) {
    return convertMessageHeader$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMessageHeader for ' + $J.describeArgs(a));
}
function convertMessageDestinationComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MessageHeader.destination');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, DESTINATION_ENDPOINT_EXTENSION_URL);
  if (src.hasTarget()) {
    tgt.addExtension(DESTINATION_TARGET_EXTENSION_URL, Reference40_N.convertReference$1(src.getTarget()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasEndpoint()) {
    tgt.setEndpoint(Url40_N.convertUrl$1(src.getEndpointElement()));
  }
  if (src.hasExtension(DESTINATION_ENDPOINT_EXTENSION_URL)) {
    tgt.setEndpoint(Reference40_N.convertReference$1($J.cast(src.getExtensionByUrl(DESTINATION_ENDPOINT_EXTENSION_URL).getValue(), 'r4', 'Reference')));
  }
  if (src.hasReceiver()) {
    tgt.setReceiver(Reference40_N.convertReference$1(src.getReceiver()));
  }
  return tgt;
}

function convertMessageDestinationComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MessageHeader.destination');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, DESTINATION_TARGET_EXTENSION_URL);
  if (src.hasExtension(DESTINATION_TARGET_EXTENSION_URL)) {
    tgt.setTarget(Reference40_N.convertReference$2($J.cast(src.getExtensionByUrl(DESTINATION_TARGET_EXTENSION_URL).getValue(), 'r6', 'Reference')));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasEndpointUrlType()) {
    tgt.setEndpointElement(Url40_N.convertUrl$2(src.getEndpointUrlType()));
  } else if (src.hasEndpointReference()) {
    tgt.addExtension(DESTINATION_ENDPOINT_EXTENSION_URL, Reference40_N.convertReference$2(src.getEndpointReference()));
  }
  if (src.hasReceiver()) {
    tgt.setReceiver(Reference40_N.convertReference$2(src.getReceiver()));
  }
  return tgt;
}

function convertMessageDestinationComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MessageHeader.destination'))) {
    return convertMessageDestinationComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MessageHeader.destination'))) {
    return convertMessageDestinationComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMessageDestinationComponent for ' + $J.describeArgs(a));
}
function convertMessageSourceComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MessageHeader.source');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, SOURCE_ENDPOINT_EXTENSION_URL);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasSoftware()) {
    tgt.setSoftwareElement(String40_N.convertString$1(src.getSoftwareElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasContact()) {
    tgt.setContact(ContactPoint40_N.convertContactPoint$1(src.getContact()));
  }
  if (src.hasEndpoint()) {
    tgt.setEndpoint(Url40_N.convertUrl$1(src.getEndpointElement()));
  }
  if (src.hasExtension(SOURCE_ENDPOINT_EXTENSION_URL)) {
    tgt.setEndpoint(Reference40_N.convertReference$1($J.cast(src.getExtensionByUrl(SOURCE_ENDPOINT_EXTENSION_URL).getValue(), 'r4', 'Reference')));
  }
  return tgt;
}

function convertMessageSourceComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MessageHeader.source');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasSoftware()) {
    tgt.setSoftwareElement(String40_N.convertString$2(src.getSoftwareElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasContact()) {
    tgt.setContact(ContactPoint40_N.convertContactPoint$2(src.getContact()));
  }
  if (src.hasEndpointUrlType()) {
    tgt.setEndpointElement(Url40_N.convertUrl$2(src.getEndpointUrlType()));
  } else if (src.hasEndpointReference()) {
    tgt.addExtension(SOURCE_ENDPOINT_EXTENSION_URL, Reference40_N.convertReference$2(src.getEndpointReference()));
  }
  return tgt;
}

function convertMessageSourceComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MessageHeader.source'))) {
    return convertMessageSourceComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MessageHeader.source'))) {
    return convertMessageSourceComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMessageSourceComponent for ' + $J.describeArgs(a));
}
function convertMessageHeaderResponseComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'MessageHeader.response');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, RESPONSE_IDENTIFIER_EXTENSION_URL);
  if (src.hasExtension(RESPONSE_IDENTIFIER_EXTENSION_URL)) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$1($J.cast(src.getExtensionByUrl(RESPONSE_IDENTIFIER_EXTENSION_URL).getValue(), 'r4', 'Identifier')));
  } else if (src.hasIdentifier()) {
    let value = $J.prim('r6', 'string', src.getIdentifier());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getIdentifierElement(), value);
    tgt.setIdentifier($J.create('r6', 'Identifier').setValueElement(value));
  }
  if (src.hasCode()) {
    tgt.setCodeElement(CrossVersionElements40_N.toR6Code(src.getCodeElement(), convertResponseType$1(src.getCodeElement()), src.fhirType(), "code"));
  }
  if (src.hasDetails()) {
    tgt.setDetails(Reference40_N.convertReference$1(src.getDetails()));
  }
  return tgt;
}

function convertMessageHeaderResponseComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'MessageHeader.response');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasIdentifier()) {
    let id = $J.prim('r4', 'id', src.getIdentifier().getValue());
    if (src.getIdentifier().hasValueElement()) {
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getIdentifier().getValueElement(), id);
    }
    tgt.setIdentifierElement(id);
    if (!$J.m(src.getIdentifier().copy(null).setValue(null), "isEmpty")) {
      tgt.addExtension(RESPONSE_IDENTIFIER_EXTENSION_URL, Identifier40_N.convertIdentifier$2(src.getIdentifier()));
    }
  }
  if (src.hasCode()) {
    tgt.setCodeElement(CrossVersionElements40_N.toR4Code(src.getCodeElement(), convertResponseType$2(src.getCodeElement()), src.fhirType(), "code"));
  }
  if (src.hasDetails()) {
    tgt.setDetails(Reference40_N.convertReference$2(src.getDetails()));
  }
  return tgt;
}

function convertMessageHeaderResponseComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'MessageHeader.response'))) {
    return convertMessageHeaderResponseComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'MessageHeader.response'))) {
    return convertMessageHeaderResponseComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertMessageHeaderResponseComponent for ' + $J.describeArgs(a));
}
function convertResponseType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.MessageHeader.ResponseType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "ok":
        tgt.setValue("ok");
        break;
      case "transient-error":
        tgt.setValue("transient-error");
        break;
      case "fatal-error":
        tgt.setValue("fatal-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertResponseType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.MessageHeader.ResponseType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "ok":
        tgt.setValue("ok");
        break;
      case "transient-error":
        tgt.setValue("transient-error");
        break;
      case "fatal-error":
        tgt.setValue("fatal-error");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertResponseType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertResponseType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertResponseType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertResponseType for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  ENTERER_EXTENSION_URL,
  AUTHOR_EXTENSION_URL,
  RESPONSIBLE_EXTENSION_URL,
  DESTINATION_TARGET_EXTENSION_URL,
  DESTINATION_ENDPOINT_EXTENSION_URL,
  SOURCE_ENDPOINT_EXTENSION_URL,
  RESPONSE_IDENTIFIER_EXTENSION_URL,
  convertMessageHeader,
  convertMessageHeader$1,
  convertMessageHeader$2,
  convertMessageDestinationComponent,
  convertMessageDestinationComponent$1,
  convertMessageDestinationComponent$2,
  convertMessageSourceComponent,
  convertMessageSourceComponent$1,
  convertMessageSourceComponent$2,
  convertMessageHeaderResponseComponent,
  convertMessageHeaderResponseComponent$1,
  convertMessageHeaderResponseComponent$2,
  convertResponseType,
  convertResponseType$1,
  convertResponseType$2
});
