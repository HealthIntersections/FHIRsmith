//
// Generated from conv40_N/resources40_N/Endpoint40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Code40_N = require('../datatypes40_N/primitive40_N/Code40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const ContactPoint40_N = require('../datatypes40_N/general40_N/ContactPoint40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Period40_N = require('../datatypes40_N/general40_N/Period40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Url40_N = require('../datatypes40_N/primitive40_N/Url40_N');


function convertEndpoint$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Endpoint');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls("Endpoint", "5.0", ["description", "environmentType", "connectionType", "payload"], CrossVersionElements40_N.urls("Endpoint", "6.0", ["availability"], CrossVersionElements40_N.urls("Endpoint.payload", "6.0", ["profileCanonical", "profileUri"]))));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "description", "environmentType");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "availability");
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR6Code(src.getStatusElement(), convertEndpointStatus$1(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasExtension(CrossVersionElements40_N.url("Endpoint", "5.0", "connectionType"))) {
    CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "connectionType");
  } else if (src.hasConnectionType()) {
    tgt.addConnectionType(Coding40_N.convertCodingToCodeableConcept(src.getConnectionType()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference$1(src.getManagingOrganization()));
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(ContactPoint40_N.convertContactPoint$1(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$1(src.getPeriod()));
  }
  if (((src.hasPayloadType() || src.hasPayloadMimeType()) || src.hasExtension(CrossVersionElements40_N.url("Endpoint.payload", "6.0", "profileCanonical"))) || src.hasExtension(CrossVersionElements40_N.url("Endpoint.payload", "6.0", "profileUri"))) {
    let p = tgt.addPayload();
    for (let t of $J.iter(src.getPayloadType())) {
      p.addType(CodeableConcept40_N.convertCodeableConcept$1(t));
    }
    for (let t of $J.iter(src.getPayloadMimeType())) {
      $J.m(p.getMimeTypeList(), "add", Code40_N.convertCode$1(t));
    }
    CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), p, "Endpoint.payload", "6.0", "profileCanonical", "profileUri");
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "payload");
  if (src.hasAddress()) {
    tgt.setAddressElement(Url40_N.convertUrl$1(src.getAddressElement()));
  }
  for (let t of $J.iter(src.getHeader())) {
    $J.m(tgt.getHeaderList(), "add", String40_N.convertString$1(t));
  }
  return tgt;
}

function convertEndpoint$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Endpoint');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "description", "environmentType");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "availability");
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  if (src.hasStatus()) {
    tgt.setStatusElement(CrossVersionElements40_N.toR4Code(src.getStatusElement(), convertEndpointStatus$2(src.getStatusElement()), src.fhirType(), "status"));
  }
  if (src.hasConnectionType()) {
    let ct = src.getConnectionTypeFirstRep();
    if (ct.hasCoding()) {
      tgt.setConnectionType(Coding40_N.convertCoding$2(ct.getCodingFirstRep()));
    }
    if ((((($J.m(src.getConnectionTypeList(), "size") > 1) || ($J.m(ct.getCodingList(), "size") !== 1)) || ct.hasText()) || ct.hasId()) || ct.hasExtension()) {
      CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "connectionType");
    }
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
  }
  if (src.hasManagingOrganization()) {
    tgt.setManagingOrganization(Reference40_N.convertReference$2(src.getManagingOrganization()));
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(ContactPoint40_N.convertContactPoint$2(t));
  }
  if (src.hasPeriod()) {
    tgt.setPeriod(Period40_N.convertPeriod$2(src.getPeriod()));
  }
  let first = ((!$J.m(src.getPayloadList(), "isEmpty") && !$J.m(src.getPayloadList(), "get", 0).hasId()) && !$J.m(src.getPayloadList(), "get", 0).hasExtension()) && !$J.m(src.getPayloadList(), "get", 0).hasModifierExtension();
  for (let t of $J.iter(src.getPayloadList())) {
    if (first) {
      for (let c of $J.iter(t.getTypeList())) {
        tgt.addPayloadType(CodeableConcept40_N.convertCodeableConcept$2(c));
      }
      for (let c of $J.iter(t.getMimeTypeList())) {
        $J.m(tgt.getPayloadMimeType(), "add", Code40_N.convertCode$2(c));
      }
      CrossVersionElements40_N.elementsToExtensionsForPath(t, "Endpoint.payload", tgt.getExtension(), "6.0", "profileCanonical", "profileUri");
      first = false;
    } else {
      tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url("Endpoint", "5.0", "payload"), t));
    }
  }
  if (src.hasAddress()) {
    tgt.setAddressElement(Url40_N.convertUrl$2(src.getAddressElement()));
  }
  for (let t of $J.iter(src.getHeaderList())) {
    $J.m(tgt.getHeader(), "add", String40_N.convertString$2(t));
  }
  return tgt;
}

function convertEndpoint(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Endpoint'))) {
    return convertEndpoint$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Endpoint'))) {
    return convertEndpoint$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEndpoint for ' + $J.describeArgs(a));
}
function convertEndpointStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Endpoint.EndpointStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "suspended":
        tgt.setValue("suspended");
        break;
      case "error":
        tgt.setValue("error");
        break;
      case "off":
        tgt.setValue("off");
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

function convertEndpointStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Endpoint.EndpointStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "active":
        tgt.setValue("active");
        break;
      case "suspended":
        tgt.setValue("suspended");
        break;
      case "error":
        tgt.setValue("error");
        break;
      case "off":
        tgt.setValue("off");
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

function convertEndpointStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEndpointStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEndpointStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEndpointStatus for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertEndpoint,
  convertEndpoint$1,
  convertEndpoint$2,
  convertEndpointStatus,
  convertEndpointStatus$1,
  convertEndpointStatus$2
});
