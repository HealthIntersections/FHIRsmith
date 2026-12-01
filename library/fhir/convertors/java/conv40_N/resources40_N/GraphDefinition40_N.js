//
// Generated from conv40_N/resources40_N/GraphDefinition40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Boolean40_N = require('../datatypes40_N/primitive40_N/Boolean40_N');
const Canonical40_N = require('../datatypes40_N/primitive40_N/Canonical40_N');
const CodeableConcept40_N = require('../datatypes40_N/general40_N/CodeableConcept40_N');
const ContactDetail40_N = require('../datatypes40_N/metadata40_N/ContactDetail40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../datatypes40_N/primitive40_N/DateTime40_N');
const Enumerations40_N = require('./Enumerations40_N');
const MarkDown40_N = require('../datatypes40_N/primitive40_N/MarkDown40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Uri40_N = require('../datatypes40_N/primitive40_N/Uri40_N');
const UsageContext40_N = require('../datatypes40_N/metadata40_N/UsageContext40_N');

const GD = "GraphDefinition";
const V5 = ["identifier", "versionAlgorithm", "title", "copyright", "copyrightLabel"];
const NODE_ID_URL = CrossVersionElements40_N.url("GraphDefinition.node", "5.0", "nodeId");
const NODE_DESCRIPTION_URL = CrossVersionElements40_N.url("GraphDefinition.node", "5.0", "description");
const START_URL = CrossVersionElements40_N.url(GD, "5.0", "start");
class ToR6 {
  constructor(tgt) {
    this.tgt = null;
    this.counter = 0;
    this.tgt = tgt;
  }
  convert(src) {
    if (src.hasStart() || src.hasProfile()) {
      let node$ = this.node(src.getExtension());
      if (src.hasStart()) {
        node$.getTypeElement().setValueAsString(src.getStart());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getStartElement(), node$.getTypeElement());
      }
      if (src.hasProfile()) {
        node$.setProfileElement(Canonical40_N.convertCanonical$1(src.getProfileElement()));
      }
      this.tgt.setStart(node$.getNodeId());
      if (src.hasExtension(START_URL)) {
        $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getExtensionByUrl(START_URL).getValue(), this.tgt.getStartElement());
      }
      for (let link$ of $J.iter(src.getLink())) {
        this.link(node$.getNodeId(), link$);
      }
    }
    CrossVersionElements40_N.extensionsToElements(src.getExtension(), this.tgt, "5.0", "node", "link");
  }

  node(extensions) {
    let node$ = this.tgt.addNode();
    node$.setNodeId("node" + (this.counter++));
    for (let e of $J.iter(extensions)) {
      if ($J.m(NODE_ID_URL, "equals", e.getUrl())) {
        node$.setNodeId(e.getValue().primitiveValue());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(e.getValue(), node$.getNodeIdElement());
      }
      if ($J.m(NODE_DESCRIPTION_URL, "equals", e.getUrl())) {
        node$.setDescription(e.getValue().primitiveValue());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(e.getValue(), node$.getDescriptionElement());
      }
    }
    return node$;
  }

  link(sourceId, src) {
    if (!src.hasTarget()) {
      let link$ = this.tgt.addLink();
      $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, link$);
      CrossVersionElements40_N.copySameElements$1(src, link$, "description", "min", "max", "path", "sliceName");
      link$.setSourceId(sourceId);
    }
    let first = true;
    for (let target of $J.iter(src.getTarget())) {
      let link$ = this.tgt.addLink();
      if (first) {
        $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(src, link$);
      }
      first = false;
      CrossVersionElements40_N.copySameElements$1(src, link$, "description", "min", "max", "path", "sliceName");
      link$.setSourceId(sourceId);
      let node$ = this.node(target.getExtension());
      $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(target, node$, NODE_ID_URL, NODE_DESCRIPTION_URL);
      if (target.hasType()) {
        node$.getTypeElement().setValueAsString(target.getType());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(target.getTypeElement(), node$.getTypeElement());
      }
      if (target.hasProfile()) {
        node$.setProfileElement(Canonical40_N.convertCanonical$1(target.getProfileElement()));
      }
      link$.setTargetId(node$.getNodeId());
      if (target.hasParams()) {
        link$.setParamsElement(String40_N.convertString$1(target.getParamsElement()));
      }
      for (let c of $J.iter(target.getCompartment())) {
        let tc = link$.addCompartment();
        $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(c, tc);
        CrossVersionElements40_N.copySameElements$1(c, tc, "code", "rule", "expression", "description");
        if (c.hasUse()) {
          $J.context('40_N').getVersionConvertor_40_N().copyElement(c.getUseElement(), tc.getUseElement());
          tc.getUseElement().setValueAsString($J.m("condition", "equals", c.getUseElement().getValueAsString()) ? "where" : ($J.m("requirement", "equals", c.getUseElement().getValueAsString()) ? "requires" : c.getUseElement().getValueAsString()));
        }
      }
      for (let child of $J.iter(target.getLink())) {
        this.link(node$.getNodeId(), child);
      }
    }
  }

}
class ToR4 {
  constructor(src) {
    this.src = null;
    this.usedNodes = new $J.JSet();
    this.usedLinks = new $J.JSet();
    this.counter = 0;
    this.src = src;
  }
  convert(tgt) {
    let start = this.node(this.src.getStart());
    if (start != null) {
      $J.m(this.usedNodes, "add", start);
      if (start.hasType()) {
        tgt.setStart(start.getTypeElement().getValueAsString());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(start.getTypeElement(), tgt.getStartElement());
      }
      if (this.src.getStartElement().hasId() || this.src.getStartElement().hasExtension()) {
        let id = $J.prim('r4', 'id', this.src.getStart());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(this.src.getStartElement(), id);
        tgt.addExtension(START_URL, id);
      }
      if (start.hasProfile()) {
        tgt.setProfileElement(Canonical40_N.convertCanonical$2(start.getProfileElement()));
      }
      this.nodeExtensions(start, tgt.getExtension());
      let path = new $J.JList();
      $J.m(path, "add", start.getNodeId());
      this.links(start.getNodeId(), tgt.getLink(), path);
    }
    for (let n of $J.iter(this.src.getNodeList())) {
      if (!$J.m(this.usedNodes, "contains", n)) {
        tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url(GD, "5.0", "node"), n));
      }
    }
    for (let l of $J.iter(this.src.getLinkList())) {
      if (!$J.m(this.usedLinks, "contains", l)) {
        tgt.addExtension(CrossVersionDatatype40_N.convertToExtension(CrossVersionElements40_N.url(GD, "5.0", "link"), l));
      }
    }
  }

  node(id) {
    for (let n of $J.iter(this.src.getNodeList())) {
      if (n.hasNodeId() && $J.m(n.getNodeId(), "equals", id)) {
        return n;
      }
    }
    return null;
  }

  nodeExtensions(node$, tgt) {
    let id = "node" + (this.counter++);
    if ((!$J.m(id, "equals", node$.getNodeId()) || node$.getNodeIdElement().hasId()) || node$.getNodeIdElement().hasExtension()) {
      let nodeId = $J.prim('r4', 'id', node$.getNodeId());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(node$.getNodeIdElement(), nodeId);
      $J.m(tgt, "add", $J.construct('r4', 'Extension', null, NODE_ID_URL, nodeId));
    }
    if (node$.hasDescriptionElement()) {
      $J.m(tgt, "add", $J.construct('r4', 'Extension', null, NODE_DESCRIPTION_URL, String40_N.convertString$2(node$.getDescriptionElement())));
    }
  }

  links(sourceId, tgtList, path) {
    let current = null;
    let currentSrc = null;
    for (let l of $J.iter(this.src.getLinkList())) {
      if ($J.m(this.usedLinks, "contains", l) || !$J.m(sourceId, "equals", l.getSourceId())) {
        continue;
      }
      if (!l.hasTargetId()) {
        $J.m(this.usedLinks, "add", l);
        let link = $J.create('r4', 'GraphDefinition.link');
        $J.m(tgtList, "add", link);
        $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(l, link);
        CrossVersionElements40_N.copySameElements$2(l, link, "description", "min", "max", "path", "sliceName");
        current = null;
        continue;
      }
      let node$ = this.node(l.getTargetId());
      if (((node$ == null) || $J.m(path, "contains", node$.getNodeId())) || $J.m(this.usedNodes, "contains", node$)) {
        continue;
      }
      $J.m(this.usedLinks, "add", l);
      $J.m(this.usedNodes, "add", node$);
      if ((current == null) || !this.sameLink(currentSrc, l)) {
        current = $J.create('r4', 'GraphDefinition.link');
        $J.m(tgtList, "add", current);
        $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(l, current);
        CrossVersionElements40_N.copySameElements$2(l, current, "description", "min", "max", "path", "sliceName");
        currentSrc = l;
      }
      let target = current.addTarget();
      $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(node$, target);
      this.nodeExtensions(node$, target.getExtension());
      if (node$.hasType()) {
        target.setType(node$.getTypeElement().getValueAsString());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(node$.getTypeElement(), target.getTypeElement());
      }
      if (node$.hasProfile()) {
        target.setProfileElement(Canonical40_N.convertCanonical$2(node$.getProfileElement()));
      }
      if (l.hasParams()) {
        target.setParamsElement(String40_N.convertString$2(l.getParamsElement()));
      }
      for (let c of $J.iter(l.getCompartmentList())) {
        let tc = target.addCompartment();
        $J.context('40_N').getVersionConvertor_40_N().copyBackboneElement(c, tc);
        CrossVersionElements40_N.copySameElements$2(c, tc, "code", "rule", "expression", "description");
        if (c.hasUse()) {
          $J.context('40_N').getVersionConvertor_40_N().copyElement(c.getUseElement(), tc.getUseElement());
          tc.getUseElement().setValueAsString($J.m("where", "equals", c.getUseElement().getValueAsString()) ? "condition" : ($J.m("requires", "equals", c.getUseElement().getValueAsString()) ? "requirement" : c.getUseElement().getValueAsString()));
        }
      }
      $J.m(path, "add", node$.getNodeId());
      this.links(node$.getNodeId(), target.getLink(), path);
      $J.m(path, "remove", $J.m(path, "size") - 1);
    }
  }

  sameLink(a, b) {
    let ca = $J.create('r6', 'GraphDefinition.link');
    let cb = $J.create('r6', 'GraphDefinition.link');
    for (let n of $J.iter(["description", "min", "max", "path", "sliceName"])) {
      for (let v of $J.iter(a.getChildByName(n).getValues())) {
        ca.setProperty(n, v);
      }
      for (let v of $J.iter(b.getChildByName(n).getValues())) {
        cb.setProperty(n, v);
      }
    }
    return ((ca.equalsDeep(cb) && $J.m(b.getExtensionList(), "isEmpty")) && $J.m(b.getModifierExtensionList(), "isEmpty")) && !b.hasId();
  }

}

function convertGraphDefinition$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'GraphDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls(GD, "5.0", V5, CrossVersionElements40_N.urls(GD, "5.0", ["node", "link"], NODE_ID_URL, NODE_DESCRIPTION_URL, START_URL)));
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$1(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$1(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$1(src.getNameElement()));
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
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  new ToR6(tgt).convert(src);
  return tgt;
}

function convertGraphDefinition$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'GraphDefinition');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt);
  if (src.hasUrl()) {
    tgt.setUrlElement(Uri40_N.convertUri$2(src.getUrlElement()));
  }
  if (src.hasVersion()) {
    tgt.setVersionElement(String40_N.convertString$2(src.getVersionElement()));
  }
  if (src.hasName()) {
    tgt.setNameElement(String40_N.convertString$2(src.getNameElement()));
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
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  new ToR4(src).convert(tgt);
  return tgt;
}

function convertGraphDefinition(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'GraphDefinition'))) {
    return convertGraphDefinition$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'GraphDefinition'))) {
    return convertGraphDefinition$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertGraphDefinition for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  GD,
  V5,
  NODE_ID_URL,
  NODE_DESCRIPTION_URL,
  START_URL,
  ToR6,
  ToR4,
  convertGraphDefinition,
  convertGraphDefinition$1,
  convertGraphDefinition$2
});
