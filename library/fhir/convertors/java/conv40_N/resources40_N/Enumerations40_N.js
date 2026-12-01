//
// Generated from conv40_N/resources40_N/Enumerations40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Extension40_N = require('../datatypes40_N/special40_N/Extension40_N');


function copyEnumeration$1(src, tgt) {
  if (src.hasId()) {
    tgt.setId(src.getId());
  }
  for (let e of $J.iter(src.getExtension())) {
    tgt.addExtension(Extension40_N.convertExtension$1(e));
  }
}

function copyEnumeration$2(src, tgt) {
  if (src.hasId()) {
    tgt.setId(src.getId());
  }
  for (let e of $J.iter(src.getExtensionList())) {
    tgt.addExtension(Extension40_N.convertExtension$2(e));
  }
}

function copyEnumeration(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'PrimitiveType'))) {
    return copyEnumeration$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'PrimitiveType'))) {
    return copyEnumeration$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of copyEnumeration for ' + $J.describeArgs(a));
}
function convertBindingStrength$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.BindingStrength');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "required":
        tgt.setValue("required");
        break;
      case "extensible":
        tgt.setValue("extensible");
        break;
      case "preferred":
        tgt.setValue("preferred");
        break;
      case "example":
        tgt.setValue("example");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertBindingStrength$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.BindingStrength');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "required":
        tgt.setValue("required");
        break;
      case "extensible":
        tgt.setValue("extensible");
        break;
      case "preferred":
        tgt.setValue("preferred");
        break;
      case "example":
        tgt.setValue("example");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertBindingStrength(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertBindingStrength$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertBindingStrength$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertBindingStrength for ' + $J.describeArgs(a));
}
function convertPublicationStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.PublicationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "retired":
        tgt.setValue("retired");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertPublicationStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.PublicationStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "draft":
        tgt.setValue("draft");
        break;
      case "active":
        tgt.setValue("active");
        break;
      case "retired":
        tgt.setValue("retired");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertPublicationStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertPublicationStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertPublicationStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertPublicationStatus for ' + $J.describeArgs(a));
}
function convertFHIRVersion$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.FHIRVersion');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "0.01":
        tgt.setValue("0.01");
        break;
      case "0.05":
        tgt.setValue("0.05");
        break;
      case "0.06":
        tgt.setValue("0.06");
        break;
      case "0.11":
        tgt.setValue("0.11");
        break;
      case "0.0.80":
        tgt.setValue("0.0.80");
        break;
      case "0.0.81":
        tgt.setValue("0.0.81");
        break;
      case "0.0.82":
        tgt.setValue("0.0.82");
        break;
      case "0.4.0":
        tgt.setValue("0.4.0");
        break;
      case "0.5.0":
        tgt.setValue("0.5.0");
        break;
      case "1.0.0":
        tgt.setValue("1.0.0");
        break;
      case "1.0.1":
        tgt.setValue("1.0.1");
        break;
      case "1.0.2":
        tgt.setValue("1.0.2");
        break;
      case "1.1.0":
        tgt.setValue("1.1.0");
        break;
      case "1.4.0":
        tgt.setValue("1.4.0");
        break;
      case "1.6.0":
        tgt.setValue("1.6.0");
        break;
      case "1.8.0":
        tgt.setValue("1.8.0");
        break;
      case "3.0.0":
        tgt.setValue("3.0.0");
        break;
      case "3.0.1":
        tgt.setValue("3.0.1");
        break;
      case "3.0.2":
        tgt.setValue("3.0.2");
        break;
      case "3.3.0":
        tgt.setValue("3.3.0");
        break;
      case "3.5.0":
        tgt.setValue("3.5.0");
        break;
      case "4.0.0":
        tgt.setValue("4.0.0");
        break;
      case "4.0.1":
        tgt.setValue("4.0.1");
        break;
      case "4.1.0":
        tgt.setValue("4.1.0");
        break;
      case "4.3.0":
        tgt.setValue("4.3.0");
        break;
      case "5.0.0":
        tgt.setValue("5.0.0");
        break;
      case "5.0.0-snapshot1":
        tgt.setValue("5.0.0-snapshot1");
        break;
      case "5.0.0-snapshot2":
        tgt.setValue("5.0.0-snapshot2");
        break;
      case "5.0.0-ballot":
        tgt.setValue("5.0.0-ballot");
        break;
      case "5.0.0-snapshot3":
        tgt.setValue("5.0.0-snapshot3");
        break;
      case "5.0.0-draft-final":
        tgt.setValue("5.0.0-draft-final");
        break;
      case "6.0.0":
        tgt.setValue("6.0.0");
        break;
      case "6.0.0-ballot1":
        tgt.setValue("6.0.0-ballot1");
        break;
      case "6.0.0-ballot2":
        tgt.setValue("6.0.0-ballot2");
        break;
      case "6.0.0-ballot3":
        tgt.setValue("6.0.0-ballot3");
        break;
      case "6.0.0-ballot4":
        tgt.setValue("6.0.0-ballot4");
        break;
      case "6.0.0-ballot5":
        tgt.setValue("6.0.0-ballot5");
        break;
      case "6.0.0-snapshot1":
        tgt.setValue("6.0.0-snapshot1");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFHIRVersion$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.FHIRVersion');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "0.01":
        tgt.setValue("0.01");
        break;
      case "0.05":
        tgt.setValue("0.05");
        break;
      case "0.06":
        tgt.setValue("0.06");
        break;
      case "0.11":
        tgt.setValue("0.11");
        break;
      case "0.0.80":
        tgt.setValue("0.0.80");
        break;
      case "0.0.81":
        tgt.setValue("0.0.81");
        break;
      case "0.0.82":
        tgt.setValue("0.0.82");
        break;
      case "0.4.0":
        tgt.setValue("0.4.0");
        break;
      case "0.5.0":
        tgt.setValue("0.5.0");
        break;
      case "1.0.0":
        tgt.setValue("1.0.0");
        break;
      case "1.0.1":
        tgt.setValue("1.0.1");
        break;
      case "1.0.2":
        tgt.setValue("1.0.2");
        break;
      case "1.1.0":
        tgt.setValue("1.1.0");
        break;
      case "1.4.0":
        tgt.setValue("1.4.0");
        break;
      case "1.6.0":
        tgt.setValue("1.6.0");
        break;
      case "1.8.0":
        tgt.setValue("1.8.0");
        break;
      case "3.0.0":
        tgt.setValue("3.0.0");
        break;
      case "3.0.1":
        tgt.setValue("3.0.1");
        break;
      case "3.0.2":
        tgt.setValue("3.0.2");
        break;
      case "3.3.0":
        tgt.setValue("3.3.0");
        break;
      case "3.5.0":
        tgt.setValue("3.5.0");
        break;
      case "4.0.0":
        tgt.setValue("4.0.0");
        break;
      case "4.0.1":
        tgt.setValue("4.0.1");
        break;
      case "4.1.0":
        tgt.setValue("4.1.0");
        break;
      case "4.3.0":
        tgt.setValue("4.3.0");
        break;
      case "5.0.0":
        tgt.setValue("5.0.0");
        break;
      case "5.0.0-snapshot1":
        tgt.setValue("5.0.0-snapshot1");
        break;
      case "5.0.0-snapshot2":
        tgt.setValue("5.0.0-snapshot2");
        break;
      case "5.0.0-ballot":
        tgt.setValue("5.0.0-ballot");
        break;
      case "5.0.0-snapshot3":
        tgt.setValue("5.0.0-snapshot3");
        break;
      case "5.0.0-draft-final":
        tgt.setValue("5.0.0-draft-final");
        break;
      case "6.0.0":
        tgt.setValue("6.0.0");
        break;
      case "6.0.0-ballot1":
        tgt.setValue("6.0.0-ballot1");
        break;
      case "6.0.0-ballot2":
        tgt.setValue("6.0.0-ballot2");
        break;
      case "6.0.0-ballot3":
        tgt.setValue("6.0.0-ballot3");
        break;
      case "6.0.0-ballot4":
        tgt.setValue("6.0.0-ballot4");
        break;
      case "6.0.0-ballot5":
        tgt.setValue("6.0.0-ballot5");
        break;
      case "6.0.0-snapshot1":
        tgt.setValue("6.0.0-snapshot1");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertFHIRVersion(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertFHIRVersion$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertFHIRVersion$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertFHIRVersion for ' + $J.describeArgs(a));
}
function convertSearchParamType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.SearchParamType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "number":
        tgt.setValue("number");
        break;
      case "date":
        tgt.setValue("date");
        break;
      case "string":
        tgt.setValue("string");
        break;
      case "token":
        tgt.setValue("token");
        break;
      case "reference":
        tgt.setValue("reference");
        break;
      case "composite":
        tgt.setValue("composite");
        break;
      case "quantity":
        tgt.setValue("quantity");
        break;
      case "uri":
        tgt.setValue("uri");
        break;
      case "special":
        tgt.setValue("special");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSearchParamType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.SearchParamType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "number":
        tgt.setValue("number");
        break;
      case "date":
        tgt.setValue("date");
        break;
      case "string":
        tgt.setValue("string");
        break;
      case "token":
        tgt.setValue("token");
        break;
      case "reference":
        tgt.setValue("reference");
        break;
      case "composite":
        tgt.setValue("composite");
        break;
      case "quantity":
        tgt.setValue("quantity");
        break;
      case "uri":
        tgt.setValue("uri");
        break;
      case "special":
        tgt.setValue("special");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSearchParamType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSearchParamType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSearchParamType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSearchParamType for ' + $J.describeArgs(a));
}
function convertNoteType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.PaymentReconciliation.NoteType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "display":
        tgt.setValue("display");
        break;
      case "print":
        tgt.setValue("print");
        break;
      case "printoper":
        tgt.setValue("printoper");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNoteType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.NoteType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "display":
        tgt.setValue("display");
        break;
      case "print":
        tgt.setValue("print");
        break;
      case "printoper":
        tgt.setValue("printoper");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertNoteType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertNoteType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertNoteType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertNoteType for ' + $J.describeArgs(a));
}
function convertConceptMapRelationship(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.ConceptMapRelationship');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "relatedto":
        tgt.setValue("related-to");
        break;
      case "equivalent":
        tgt.setValue("equivalent");
        break;
      case "equal":
        tgt.setValue("equivalent");
        break;
      case "wider":
        tgt.setValue("source-is-narrower-than-target");
        break;
      case "subsumes":
        tgt.setValue("source-is-narrower-than-target");
        break;
      case "narrower":
        tgt.setValue("source-is-broader-than-target");
        break;
      case "specializes":
        tgt.setValue("source-is-broader-than-target");
        break;
      case "inexact":
        tgt.setValue("related-to");
        break;
      case "unmatched":
        tgt.setValue(null);
        break;
      case "disjoint":
        tgt.setValue("not-related-to");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertConceptMapEquivalence(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.ConceptMapEquivalence');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "related-to":
        tgt.setValue("relatedto");
        break;
      case "equivalent":
        tgt.setValue("equivalent");
        break;
      case "source-is-narrower-than-target":
        tgt.setValue("wider");
        break;
      case "source-is-broader-than-target":
        tgt.setValue("narrower");
        break;
      case "not-related-to":
        tgt.setValue("disjoint");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDocumentReferenceStatus$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.DocumentReference.DocumentReferenceStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "current":
        tgt.setValue("current");
        break;
      case "superseded":
        tgt.setValue("superseded");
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

function convertDocumentReferenceStatus$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.DocumentReferenceStatus');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "current":
        tgt.setValue("current");
        break;
      case "superseded":
        tgt.setValue("superseded");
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

function convertDocumentReferenceStatus(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDocumentReferenceStatus$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertDocumentReferenceStatus$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDocumentReferenceStatus for ' + $J.describeArgs(a));
}
function convertAdministrativeGender$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.AdministrativeGender');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "male":
        tgt.setValue("male");
        break;
      case "female":
        tgt.setValue("female");
        break;
      case "other":
        tgt.setValue("other");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAdministrativeGender$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.AdministrativeGender');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "male":
        tgt.setValue("male");
        break;
      case "female":
        tgt.setValue("female");
        break;
      case "other":
        tgt.setValue("other");
        break;
      case "unknown":
        tgt.setValue("unknown");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertAdministrativeGender(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertAdministrativeGender$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertAdministrativeGender$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertAdministrativeGender for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  copyEnumeration,
  copyEnumeration$1,
  copyEnumeration$2,
  convertBindingStrength,
  convertBindingStrength$1,
  convertBindingStrength$2,
  convertPublicationStatus,
  convertPublicationStatus$1,
  convertPublicationStatus$2,
  convertFHIRVersion,
  convertFHIRVersion$1,
  convertFHIRVersion$2,
  convertSearchParamType,
  convertSearchParamType$1,
  convertSearchParamType$2,
  convertNoteType,
  convertNoteType$1,
  convertNoteType$2,
  convertConceptMapRelationship,
  convertConceptMapEquivalence,
  convertDocumentReferenceStatus,
  convertDocumentReferenceStatus$1,
  convertDocumentReferenceStatus$2,
  convertAdministrativeGender,
  convertAdministrativeGender$1,
  convertAdministrativeGender$2
});
