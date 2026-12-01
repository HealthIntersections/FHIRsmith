//
// Generated from conv40_N/resources40_N/BiologicallyDerivedProduct40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Identifier40_N = require('../datatypes40_N/general40_N/Identifier40_N');
const Reference40_N = require('../datatypes40_N/special40_N/Reference40_N');

const CATEGORY_SYSTEM = "http://hl7.org/fhir/product-category";
const STATUS_SYSTEM = "http://hl7.org/fhir/product-status";
const BDP = "BiologicallyDerivedProduct";
const R4_ONLY = ["quantity", "processing", "manipulation", "storage"];
const V5 = ["biologicalSourceEvent", "processingFacility", "division", "expirationDate", "storageTempRequirements", "property"];
const V6 = ["therapyIdentifier"];
const CATEGORY_URL = CrossVersionElements40_N.url(BDP, "6.0", "productCategory");
const STATUS_URL = CrossVersionElements40_N.url(BDP, "5.0", "productStatus");
const COLLECTION = "BiologicallyDerivedProduct.collection";

function convertBiologicallyDerivedProduct$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'BiologicallyDerivedProduct');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls(BDP, "5.0", V5, CrossVersionElements40_N.urls(BDP, "6.0", V6, CATEGORY_URL, STATUS_URL)));
  CrossVersionElements40_N.r4ElementsToExtensions(src, BDP, tgt.getExtension(), R4_ONLY);
  for (let t of $J.iter(src.getIdentifier())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$1(t));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", V6);
  if (src.hasProductCategory()) {
    let kept = CodeableConcept40_N.keptCodeableConcept(src.getProductCategoryElement(), CATEGORY_URL);
    tgt.addProductCategory((kept != null) ? kept : categoryFor(src.getProductCategoryElement()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "productCategory");
  if (src.hasProductCode()) {
    tgt.setProductCode(CodeableConcept40_N.convertCodeableConcept$1(src.getProductCode()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "biologicalSourceEvent", "processingFacility", "division");
  if (src.hasStatus()) {
    let kept = src.getStatusElement().getExtensionByUrl(STATUS_URL);
    if (kept != null) {
      tgt.setProductStatus(Coding40_N.convertCoding$1($J.cast(kept.getValue(), 'r4', 'Coding')));
    } else {
      tgt.setProductStatus(statusFor(src.getStatusElement()));
    }
  } else {
    CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "productStatus");
  }
  $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(STATUS_URL, "equals", e.getUrl()));
  for (let t of $J.iter(src.getRequest())) {
    tgt.addRequest(Reference40_N.convertReference$1(t));
  }
  for (let t of $J.iter(src.getParent())) {
    tgt.addParent(Reference40_N.convertReference$1(t));
  }
  if (src.hasCollection()) {
    tgt.setCollection(convertBiologicallyDerivedProductCollectionComponent$1(src.getCollection()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "expirationDate", "storageTempRequirements", "property");
  return tgt;
}

function convertBiologicallyDerivedProduct$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'BiologicallyDerivedProduct');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls(BDP, "4.0", R4_ONLY));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, BDP, R4_ONLY);
  for (let t of $J.iter(src.getIdentifierList())) {
    tgt.addIdentifier(Identifier40_N.convertIdentifier$2(t));
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", V6);
  for (let t of $J.iter(src.getProductCategoryList())) {
    let code = tgt.hasProductCategory() ? null : codeIn(t, CATEGORY_SYSTEM, "organ", "tissue", "fluid", "cells", "biologicalAgent");
    if (code != null) {
      $J.context('40_N').getVersionConvertor_40_N().copyElement(t, tgt.getProductCategoryElement());
      tgt.getProductCategoryElement().setValueAsString(code);
      CodeableConcept40_N.keepCodeableConcept(t, tgt.getProductCategoryElement(), categoryFor(tgt.getProductCategoryElement()), CATEGORY_URL);
    } else {
      tgt.addExtension(CATEGORY_URL, CodeableConcept40_N.convertCodeableConcept$2(t));
    }
  }
  if (src.hasProductCode()) {
    tgt.setProductCode(CodeableConcept40_N.convertCodeableConcept$2(src.getProductCode()));
  }
  if (src.hasProductStatus()) {
    let c = src.getProductStatus();
    if ((!c.hasSystem() || $J.m(STATUS_SYSTEM, "equals", c.getSystem())) && ($J.m("available", "equals", c.getCode()) || $J.m("unavailable", "equals", c.getCode()))) {
      $J.context('40_N').getVersionConvertor_40_N().copyElement(c, tgt.getStatusElement());
      tgt.getStatusElement().setValueAsString(c.getCode());
      if (!c.equalsDeep(statusFor(tgt.getStatusElement()))) {
        tgt.getStatusElement().addExtension(STATUS_URL, Coding40_N.convertCoding$2(c));
      }
    } else {
      CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "productStatus");
    }
  }
  for (let t of $J.iter(src.getRequestList())) {
    tgt.addRequest(Reference40_N.convertReference$2(t));
  }
  for (let t of $J.iter(src.getParentList())) {
    tgt.addParent(Reference40_N.convertReference$2(t));
  }
  if (src.hasCollection()) {
    tgt.setCollection(convertBiologicallyDerivedProductCollectionComponent$2(src.getCollection()));
  }
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  return tgt;
}

function convertBiologicallyDerivedProduct(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'BiologicallyDerivedProduct'))) {
    return convertBiologicallyDerivedProduct$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'BiologicallyDerivedProduct'))) {
    return convertBiologicallyDerivedProduct$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBiologicallyDerivedProduct for ' + $J.describeArgs(a));
}
function codeIn(cc, system, ...codes) {
  codes = $J.varargs(codes);
  for (let c of $J.iter(cc.getCodingList())) {
    if ((!c.hasSystem() || $J.m(system, "equals", c.getSystem())) && $J.m($J.Arrays.asList(codes), "contains", c.getCode())) {
      return c.getCode();
    }
  }
  return null;
}

function categoryFor(src) {
  let tgt = $J.create('r6', 'CodeableConcept');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CATEGORY_URL);
  tgt.addCoding().setSystem(CATEGORY_SYSTEM).setCode(src.getValueAsString());
  return tgt;
}

function statusFor(src) {
  let tgt = $J.create('r6', 'Coding');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, STATUS_URL);
  tgt.setSystem(STATUS_SYSTEM).setCode(src.getValueAsString());
  return tgt;
}

function convertBiologicallyDerivedProductCollectionComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'BiologicallyDerivedProduct.collection');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt, CrossVersionElements40_N.urls(COLLECTION, "6.0", ["sourcePatient", "sourceOrganization", "procedure"]));
  if (src.hasCollector()) {
    tgt.setCollector(Reference40_N.convertReference$1(src.getCollector()));
  }
  if (src.hasSource() && !src.hasExtension(CrossVersionElements40_N.url(COLLECTION, "6.0", "sourcePatient"))) {
    if ((src.getSource().getReference() != null) && $J.m(src.getSource().getReference(), "contains", "Organization/")) {
      tgt.setSourceOrganization(Reference40_N.convertReference$1(src.getSource()));
    } else {
      tgt.setSourcePatient(Reference40_N.convertReference$1(src.getSource()));
    }
  }
  CrossVersionElements40_N.extensionsToElementsForPath(src.getExtension(), tgt, COLLECTION, "6.0", "sourcePatient", "sourceOrganization", "procedure");
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "collected", tgt, tgt.getExtension());
  return tgt;
}

function convertBiologicallyDerivedProductCollectionComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'BiologicallyDerivedProduct.collection');
  $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, tgt);
  if (src.hasCollector()) {
    tgt.setCollector(Reference40_N.convertReference$2(src.getCollector()));
  }
  if (src.hasSourcePatient()) {
    tgt.setSource(Reference40_N.convertReference$2(src.getSourcePatient()));
    if (!isType(src.getSourcePatient(), false)) {
      CrossVersionElements40_N.elementsToExtensionsForPath(src, COLLECTION, tgt.getExtension(), "6.0", "sourcePatient");
    }
    if (src.hasSourceOrganization()) {
      CrossVersionElements40_N.elementsToExtensionsForPath(src, COLLECTION, tgt.getExtension(), "6.0", "sourceOrganization");
    }
  } else if (src.hasSourceOrganization()) {
    tgt.setSource(Reference40_N.convertReference$2(src.getSourceOrganization()));
    if (!isType(src.getSourceOrganization(), true)) {
      CrossVersionElements40_N.elementsToExtensionsForPath(src, COLLECTION, tgt.getExtension(), "6.0", "sourceOrganization");
    }
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, COLLECTION, tgt.getExtension(), "6.0", "procedure");
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "collected", tgt, tgt.getExtension());
  return tgt;
}

function convertBiologicallyDerivedProductCollectionComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'BiologicallyDerivedProduct.collection'))) {
    return convertBiologicallyDerivedProductCollectionComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'BiologicallyDerivedProduct.collection'))) {
    return convertBiologicallyDerivedProductCollectionComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBiologicallyDerivedProductCollectionComponent for ' + $J.describeArgs(a));
}
function isType(ref, organization) {
  let org = (ref.getReference() != null) && $J.m(ref.getReference(), "contains", "Organization/");
  return $J.same(org, organization);
}

Object.assign(module.exports, {
  CATEGORY_SYSTEM,
  STATUS_SYSTEM,
  BDP,
  R4_ONLY,
  V5,
  V6,
  CATEGORY_URL,
  STATUS_URL,
  COLLECTION,
  convertBiologicallyDerivedProduct,
  convertBiologicallyDerivedProduct$1,
  convertBiologicallyDerivedProduct$2,
  codeIn,
  categoryFor,
  statusFor,
  convertBiologicallyDerivedProductCollectionComponent,
  convertBiologicallyDerivedProductCollectionComponent$1,
  convertBiologicallyDerivedProductCollectionComponent$2,
  isType
});
