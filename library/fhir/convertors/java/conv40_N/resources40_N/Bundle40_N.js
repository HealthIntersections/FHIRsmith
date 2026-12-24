//
// Generated from conv40_N/resources40_N/Bundle40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Decimal40_N = require('../datatypes40_N/primitive40_N/Decimal40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const Signature40_N = require('../datatypes40_N/general40_N/Signature40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const UnsignedInt40_N = require('../datatypes40_N/primitive40_N/UnsignedInt40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');

const EXT_SIGNATURE = "http://hl7.org/fhir/4.0/StructureDefinition/extension-Bundle.signature";

function convertBundle$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Bundle');
  $J.context('40_N').getVersionConvertor_40_N().copyResource(src, tgt);
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$1(src.getIdentifier()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertBundleType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasTimestamp()) {
    tgt.setTimestampElement(Instant40_N.convertInstant$1(src.getTimestampElement()));
  }
  if (src.hasTotal()) {
    tgt.setTotalElement(UnsignedInt40_N.convertUnsignedInt$1(src.getTotalElement()));
  }
  for (let t of $J.iter(src.getLink())) {
    tgt.addLink(convertBundleLinkComponent$1(t));
  }
  for (let t of $J.iter(src.getEntry())) {
    if (($J.same(t, $J.m(src.getEntry(), "get", $J.m(src.getEntry(), "size") - 1))) && isIssues(t)) {
      tgt.setIssues($J.context('40_N').getVersionConvertor_40_N().convertResource(t.getResource()));
    } else {
      tgt.addEntry(convertBundleEntryComponent$1(t));
    }
  }
  if (src.hasSignature()) {
    tgt.getMeta().addExtension(EXT_SIGNATURE, Signature40_N.convertSignature$1(src.getSignature()));
  }
  return tgt;
}

function convertBundle$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Bundle');
  $J.context('40_N').getVersionConvertor_40_N().copyResource(src, tgt);
  if (src.hasIdentifier()) {
    tgt.setIdentifier(Identifier40_N.convertIdentifier$2(src.getIdentifier()));
  }
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertBundleType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasTimestamp()) {
    tgt.setTimestampElement(Instant40_N.convertInstant$2(src.getTimestampElement()));
  }
  if (src.hasTotal()) {
    tgt.setTotalElement(UnsignedInt40_N.convertUnsignedInt$2(src.getTotalElement()));
  }
  for (let t of $J.iter(src.getLinkList())) {
    tgt.addLink(convertBundleLinkComponent$2(t));
  }
  for (let t of $J.iter(src.getEntryList())) {
    tgt.addEntry(convertBundleEntryComponent$2(t));
  }
  if (src.hasIssues()) {
    let e = tgt.addEntry();
    e.setResource($J.context('40_N').getVersionConvertor_40_N().convertResource(src.getIssues()));
    e.getSearch().setMode("outcome");
  }
  if (tgt.hasMeta()) {
    restoreSignature(tgt);
  }
  return tgt;
}

function convertBundle(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Bundle'))) {
    return convertBundle$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Bundle'))) {
    return convertBundle$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBundle for ' + $J.describeArgs(a));
}
function restoreSignature(tgt) {
  let signature;
  let extensions = tgt.getMeta().getExtension();
  for (let i = $J.m(extensions, "size") - 1; i >= 0; i--) {
    if ($J.m(EXT_SIGNATURE, "equals", $J.m(extensions, "get", i).getUrl()) && ($J.isInstance((signature = $J.m(extensions, "get", i).getValue()), 'r4', 'Signature'))) {
      tgt.setSignature(signature);
      $J.m(extensions, "remove", i);
      return;
    }
  }
}

function isIssues(e) {
  if (((!($J.isInstance(e.getResource(), 'r4', 'OperationOutcome'))) || !e.hasSearch()) || (e.getSearch().getMode() !== "outcome")) {
    return false;
  }
  let rest = e.copy();
  rest.setResource(null);
  rest.getSearch().setModeElement(null);
  if ($J.m(rest.getSearch(), "isEmpty")) {
    rest.setSearch(null);
  }
  return $J.m(rest, "isEmpty");
}

function convertBundleType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Bundle.BundleType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "document":
        tgt.setValue("document");
        break;
      case "message":
        tgt.setValue("message");
        break;
      case "transaction":
        tgt.setValue("transaction");
        break;
      case "transaction-response":
        tgt.setValue("transaction-response");
        break;
      case "batch":
        tgt.setValue("batch");
        break;
      case "batch-response":
        tgt.setValue("batch-response");
        break;
      case "history":
        tgt.setValue("history");
        break;
      case "searchset":
        tgt.setValue("searchset");
        break;
      case "collection":
        tgt.setValue("collection");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertBundleType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Bundle.BundleType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "document":
        tgt.setValue("document");
        break;
      case "message":
        tgt.setValue("message");
        break;
      case "transaction":
        tgt.setValue("transaction");
        break;
      case "transaction-response":
        tgt.setValue("transaction-response");
        break;
      case "batch":
        tgt.setValue("batch");
        break;
      case "batch-response":
        tgt.setValue("batch-response");
        break;
      case "history":
        tgt.setValue("history");
        break;
      case "searchset":
        tgt.setValue("searchset");
        break;
      case "collection":
        tgt.setValue("collection");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertBundleType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertBundleType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertBundleType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBundleType for ' + $J.describeArgs(a));
}
function convertBundleLinkComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Bundle.link');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRelation()) {
    tgt.setRelation($J.enumFromCode('org.hl7.fhir.model.core.Bundle.LinkRelationTypes', src.getRelation()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  return tgt;
}

function convertBundleLinkComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Bundle.link');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasRelation()) {
    tgt.setRelation(($J.m(src.getRelation(), "toCode")));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  return tgt;
}

function convertBundleLinkComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Bundle.link'))) {
    return convertBundleLinkComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Bundle.link'))) {
    return convertBundleLinkComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBundleLinkComponent for ' + $J.describeArgs(a));
}
function convertBundleEntryComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Bundle.entry');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getLink())) {
    tgt.addLink(convertBundleLinkComponent$1(t));
  }
  if (src.hasFullUrl()) {
    tgt.setFullUrlElement(Uri40_N.convertUri$1(src.getFullUrlElement()));
  }
  if (src.hasResource()) {
    tgt.setResource($J.context('40_N').getVersionConvertor_40_N().convertResource(src.getResource()));
  }
  if (src.hasSearch()) {
    tgt.setSearch(convertBundleEntrySearchComponent$1(src.getSearch()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(convertBundleEntryRequestComponent$1(src.getRequest()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(convertBundleEntryResponseComponent$1(src.getResponse()));
  }
  return tgt;
}

function convertBundleEntryComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Bundle.entry');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  for (let t of $J.iter(src.getLinkList())) {
    tgt.addLink(convertBundleLinkComponent$2(t));
  }
  if (src.hasFullUrl()) {
    tgt.setFullUrlElement(Uri40_N.convertUri$2(src.getFullUrlElement()));
  }
  if (src.hasResource()) {
    tgt.setResource($J.context('40_N').getVersionConvertor_40_N().convertResource(src.getResource()));
  }
  if (src.hasSearch()) {
    tgt.setSearch(convertBundleEntrySearchComponent$2(src.getSearch()));
  }
  if (src.hasRequest()) {
    tgt.setRequest(convertBundleEntryRequestComponent$2(src.getRequest()));
  }
  if (src.hasResponse()) {
    tgt.setResponse(convertBundleEntryResponseComponent$2(src.getResponse()));
  }
  return tgt;
}

function convertBundleEntryComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Bundle.entry'))) {
    return convertBundleEntryComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Bundle.entry'))) {
    return convertBundleEntryComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBundleEntryComponent for ' + $J.describeArgs(a));
}
function convertBundleEntrySearchComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Bundle.entry.search');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR6Code(src.getModeElement(), convertSearchEntryMode$1(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasScore()) {
    tgt.setScoreElement(Decimal40_N.convertDecimal$1(src.getScoreElement()));
  }
  return tgt;
}

function convertBundleEntrySearchComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Bundle.entry.search');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMode()) {
    tgt.setModeElement(CrossVersionElements40_N.toR4Code(src.getModeElement(), convertSearchEntryMode$2(src.getModeElement()), src.fhirType(), "mode"));
  }
  if (src.hasScore()) {
    tgt.setScoreElement(Decimal40_N.convertDecimal$2(src.getScoreElement()));
  }
  return tgt;
}

function convertBundleEntrySearchComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Bundle.entry.search'))) {
    return convertBundleEntrySearchComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Bundle.entry.search'))) {
    return convertBundleEntrySearchComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBundleEntrySearchComponent for ' + $J.describeArgs(a));
}
function convertSearchEntryMode$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Bundle.SearchEntryMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "match":
        tgt.setValue("match");
        break;
      case "include":
        tgt.setValue("include");
        break;
      case "outcome":
        tgt.setValue("outcome");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSearchEntryMode$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Bundle.SearchEntryMode');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "match":
        tgt.setValue("match");
        break;
      case "include":
        tgt.setValue("include");
        break;
      case "outcome":
        tgt.setValue("outcome");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSearchEntryMode(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSearchEntryMode$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSearchEntryMode$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSearchEntryMode for ' + $J.describeArgs(a));
}
function convertBundleEntryRequestComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Bundle.entry.request');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMethod()) {
    tgt.setMethodElement(CrossVersionElements40_N.toR6Code(src.getMethodElement(), convertHTTPVerb$1(src.getMethodElement()), src.fhirType(), "method"));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  if (src.hasIfNoneMatch()) {
    tgt.setIfNoneMatchElement(String40_N.convertString$1(src.getIfNoneMatchElement()));
  }
  if (src.hasIfModifiedSince()) {
    tgt.setIfModifiedSinceElement(Instant40_N.convertInstant$1(src.getIfModifiedSinceElement()));
  }
  if (src.hasIfMatch()) {
    tgt.setIfMatchElement(String40_N.convertString$1(src.getIfMatchElement()));
  }
  if (src.hasIfNoneExist()) {
    tgt.setIfNoneExistElement(String40_N.convertString$1(src.getIfNoneExistElement()));
  }
  return tgt;
}

function convertBundleEntryRequestComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Bundle.entry.request');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasMethod()) {
    tgt.setMethodElement(CrossVersionElements40_N.toR4Code(src.getMethodElement(), convertHTTPVerb$2(src.getMethodElement()), src.fhirType(), "method"));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  if (src.hasIfNoneMatch()) {
    tgt.setIfNoneMatchElement(String40_N.convertString$2(src.getIfNoneMatchElement()));
  }
  if (src.hasIfModifiedSince()) {
    tgt.setIfModifiedSinceElement(Instant40_N.convertInstant$2(src.getIfModifiedSinceElement()));
  }
  if (src.hasIfMatch()) {
    tgt.setIfMatchElement(String40_N.convertString$2(src.getIfMatchElement()));
  }
  if (src.hasIfNoneExist()) {
    tgt.setIfNoneExistElement(String40_N.convertString$2(src.getIfNoneExistElement()));
  }
  return tgt;
}

function convertBundleEntryRequestComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Bundle.entry.request'))) {
    return convertBundleEntryRequestComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Bundle.entry.request'))) {
    return convertBundleEntryRequestComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBundleEntryRequestComponent for ' + $J.describeArgs(a));
}
function convertHTTPVerb$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Bundle.HTTPVerb');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "GET":
        tgt.setValue("GET");
        break;
      case "HEAD":
        tgt.setValue("HEAD");
        break;
      case "POST":
        tgt.setValue("POST");
        break;
      case "PUT":
        tgt.setValue("PUT");
        break;
      case "DELETE":
        tgt.setValue("DELETE");
        break;
      case "PATCH":
        tgt.setValue("PATCH");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertHTTPVerb$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Bundle.HTTPVerb');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "GET":
        tgt.setValue("GET");
        break;
      case "HEAD":
        tgt.setValue("HEAD");
        break;
      case "POST":
        tgt.setValue("POST");
        break;
      case "PUT":
        tgt.setValue("PUT");
        break;
      case "DELETE":
        tgt.setValue("DELETE");
        break;
      case "PATCH":
        tgt.setValue("PATCH");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertHTTPVerb(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertHTTPVerb$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertHTTPVerb$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertHTTPVerb for ' + $J.describeArgs(a));
}
function convertBundleEntryResponseComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Bundle.entry.response');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasStatus()) {
    tgt.setStatusElement(String40_N.convertString$1(src.getStatusElement()));
  }
  if (src.hasLocation()) {
    tgt.setLocationElement(Uri40_N.convertUri$1(src.getLocationElement()));
  }
  if (src.hasEtag()) {
    tgt.setEtagElement(String40_N.convertString$1(src.getEtagElement()));
  }
  if (src.hasLastModified()) {
    tgt.setLastModifiedElement(Instant40_N.convertInstant$1(src.getLastModifiedElement()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcome($J.context('40_N').getVersionConvertor_40_N().convertResource(src.getOutcome()));
  }
  return tgt;
}

function convertBundleEntryResponseComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Bundle.entry.response');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasStatus()) {
    tgt.setStatusElement(String40_N.convertString$2(src.getStatusElement()));
  }
  if (src.hasLocation()) {
    tgt.setLocationElement(Uri40_N.convertUri$2(src.getLocationElement()));
  }
  if (src.hasEtag()) {
    tgt.setEtagElement(String40_N.convertString$2(src.getEtagElement()));
  }
  if (src.hasLastModified()) {
    tgt.setLastModifiedElement(Instant40_N.convertInstant$2(src.getLastModifiedElement()));
  }
  if (src.hasOutcome()) {
    tgt.setOutcome($J.context('40_N').getVersionConvertor_40_N().convertResource(src.getOutcome()));
  }
  return tgt;
}

function convertBundleEntryResponseComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Bundle.entry.response'))) {
    return convertBundleEntryResponseComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Bundle.entry.response'))) {
    return convertBundleEntryResponseComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBundleEntryResponseComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  EXT_SIGNATURE,
  convertBundle,
  convertBundle$1,
  convertBundle$2,
  restoreSignature,
  isIssues,
  convertBundleType,
  convertBundleType$1,
  convertBundleType$2,
  convertBundleLinkComponent,
  convertBundleLinkComponent$1,
  convertBundleLinkComponent$2,
  convertBundleEntryComponent,
  convertBundleEntryComponent$1,
  convertBundleEntryComponent$2,
  convertBundleEntrySearchComponent,
  convertBundleEntrySearchComponent$1,
  convertBundleEntrySearchComponent$2,
  convertSearchEntryMode,
  convertSearchEntryMode$1,
  convertSearchEntryMode$2,
  convertBundleEntryRequestComponent,
  convertBundleEntryRequestComponent$1,
  convertBundleEntryRequestComponent$2,
  convertHTTPVerb,
  convertHTTPVerb$1,
  convertHTTPVerb$2,
  convertBundleEntryResponseComponent,
  convertBundleEntryResponseComponent$1,
  convertBundleEntryResponseComponent$2
});
