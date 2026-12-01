//
// Generated from conv40_N/datatypes40_N/metadata40_N/RelatedArtifact40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Attachment40_N = require('../general40_N/Attachment40_N');
const Canonical40_N = require('../primitive40_N/Canonical40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const MarkDown40_N = require('../primitive40_N/MarkDown40_N');
const String40_N = require('../primitive40_N/String40_N');
const Url40_N = require('../primitive40_N/Url40_N');


function convertRelatedArtifact$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'RelatedArtifact');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CrossVersionElements40_N.urls("RelatedArtifact", "5.0", ["resourceReference"]));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "resourceReference");
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR6Code(src.getTypeElement(), convertRelatedArtifactType$1(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$1(src.getLabelElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$1(src.getDisplayElement()));
  }
  if (src.hasCitation()) {
    tgt.setCitationElement(MarkDown40_N.convertMarkdown$1(src.getCitationElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Url40_N.convertUrl$1(src.getUrlElement()));
  }
  if (src.hasDocument()) {
    tgt.setDocument(Attachment40_N.convertAttachment$1(src.getDocument()));
  }
  if (src.hasResource()) {
    tgt.setResourceElement(Canonical40_N.convertCanonical$1(src.getResourceElement()));
  }
  return tgt;
}

function convertRelatedArtifact$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'RelatedArtifact');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "resourceReference");
  if (src.hasType()) {
    tgt.setTypeElement(CrossVersionElements40_N.toR4Code(src.getTypeElement(), convertRelatedArtifactType$2(src.getTypeElement()), src.fhirType(), "type"));
  }
  if (src.hasLabel()) {
    tgt.setLabelElement(String40_N.convertString$2(src.getLabelElement()));
  }
  if (src.hasDisplay()) {
    tgt.setDisplayElement(String40_N.convertString$2(src.getDisplayElement()));
  }
  if (src.hasCitation()) {
    tgt.setCitationElement(MarkDown40_N.convertMarkdown$2(src.getCitationElement()));
  }
  if (src.hasUrl()) {
    tgt.setUrlElement(Url40_N.convertUrl$2(src.getUrlElement()));
  }
  if (src.hasDocument()) {
    tgt.setDocument(Attachment40_N.convertAttachment$2(src.getDocument()));
  }
  if (src.hasResource()) {
    tgt.setResourceElement(Canonical40_N.convertCanonical$2(src.getResourceElement()));
  }
  return tgt;
}

function convertRelatedArtifact(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'RelatedArtifact'))) {
    return convertRelatedArtifact$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'RelatedArtifact'))) {
    return convertRelatedArtifact$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRelatedArtifact for ' + $J.describeArgs(a));
}
function convertRelatedArtifactType$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.RelatedArtifact.RelatedArtifactType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "documentation":
        tgt.setValue("documentation");
        break;
      case "justification":
        tgt.setValue("justification");
        break;
      case "citation":
        tgt.setValue("citation");
        break;
      case "predecessor":
        tgt.setValue("predecessor");
        break;
      case "successor":
        tgt.setValue("successor");
        break;
      case "derived-from":
        tgt.setValue("derived-from");
        break;
      case "depends-on":
        tgt.setValue("depends-on");
        break;
      case "composed-of":
        tgt.setValue("composed-of");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRelatedArtifactType$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.RelatedArtifact.RelatedArtifactType');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "documentation":
        tgt.setValue("documentation");
        break;
      case "justification":
        tgt.setValue("justification");
        break;
      case "citation":
        tgt.setValue("citation");
        break;
      case "predecessor":
        tgt.setValue("predecessor");
        break;
      case "successor":
        tgt.setValue("successor");
        break;
      case "derived-from":
        tgt.setValue("derived-from");
        break;
      case "depends-on":
        tgt.setValue("depends-on");
        break;
      case "composed-of":
        tgt.setValue("composed-of");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertRelatedArtifactType(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertRelatedArtifactType$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertRelatedArtifactType$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertRelatedArtifactType for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertRelatedArtifact,
  convertRelatedArtifact$1,
  convertRelatedArtifact$2,
  convertRelatedArtifactType,
  convertRelatedArtifactType$1,
  convertRelatedArtifactType$2
});
