//
// Generated from conv40_N/resources40_N/Subscription40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Coding40_N = require('../datatypes40_N/general40_N/Coding40_N');
const ContactPoint40_N = require('../datatypes40_N/general40_N/ContactPoint40_N');
const CrossVersionDatatype40_N = require('../datatypes40_N/special40_N/CrossVersionDatatype40_N');
const CrossVersionElements40_N = require('../datatypes40_N/special40_N/CrossVersionElements40_N');
const Instant40_N = require('../datatypes40_N/primitive40_N/Instant40_N');
const String40_N = require('../datatypes40_N/primitive40_N/String40_N');
const Utilities40_N = require('../datatypes40_N/Utilities40_N');

const EVERYTHING_TOPIC = "http://hl7.org/fhir/SubscriptionTopic/everything";
const BACKPORT = "http://hl7.org/fhir/uv/subscriptions-backport/StructureDefinition/";
const EXT_FILTER_CRITERIA = BACKPORT + "backport-filter-criteria";
const EXT_CHANNEL_TYPE = BACKPORT + "backport-channel-type";
const EXT_PAYLOAD_CONTENT = BACKPORT + "backport-payload-content";
const EXT_HEARTBEAT_PERIOD = BACKPORT + "backport-heartbeat-period";
const EXT_TIMEOUT = BACKPORT + "backport-timeout";
const EXT_MAX_COUNT = BACKPORT + "backport-max-count";
const CHANNEL_TYPE_SYSTEM = "http://terminology.hl7.org/CodeSystem/subscription-channel-type";
const SD_PREFIX = "http://hl7.org/fhir/StructureDefinition/";
const COMPARATORS = ["eq", "ne", "gt", "lt", "ge", "le", "sa", "eb", "ap"];
const SUB = "Subscription";
const CRITERIA_URL = CrossVersionElements40_N.url(SUB, "4.0", "criteria");
const ERROR_URL = CrossVersionElements40_N.url(SUB, "4.0", "error");
const HEADER_URL = CrossVersionElements40_N.url("Subscription.channel", "4.0", "header");
const STATUS_URL = CrossVersionElements40_N.url(SUB, "5.0", "status");
const TOPIC_URL = CrossVersionElements40_N.url(SUB, "5.0", "topic");
const V5 = ["identifier", "name", "managingEntity"];
const PARAMETER_URL = CrossVersionElements40_N.url(SUB, "5.0", "parameter");

function convertSubscription$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Subscription');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CrossVersionElements40_N.urls(SUB, "5.0", V5, CrossVersionElements40_N.url(SUB, "5.0", "filterBy"), TOPIC_URL));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", V5);
  if (src.hasStatus()) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getStatusElement(), tgt.getStatusElement(), STATUS_URL);
    tgt.getStatusElement().setValueAsString(src.getStatusElement().hasExtension(STATUS_URL) ? src.getStatusElement().getExtensionString(STATUS_URL) : src.getStatusElement().getValueAsString());
  }
  for (let t of $J.iter(src.getContact())) {
    tgt.addContact(ContactPoint40_N.convertContactPoint$1(t));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(Instant40_N.convertInstant$1(src.getEndElement()));
  }
  if (src.hasReason()) {
    tgt.setReasonElement(String40_N.convertString$1(src.getReasonElement()));
  }
  CrossVersionElements40_N.r4ElementsToExtensions(src, SUB, tgt.getExtension(), "error");
  if (src.hasCriteria()) {
    let criteria = src.getCriteria();
    if (isTopic(criteria)) {
      $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getCriteriaElement(), tgt.getTopicElement(), EXT_FILTER_CRITERIA);
      tgt.setTopic(criteria);
      let keep = false;
      for (let e of $J.iter(src.getCriteriaElement().getExtensionsByUrl(EXT_FILTER_CRITERIA))) {
        let fc = e.getValue().primitiveValue();
        let filters = decompose(fc);
        $J.m(tgt.getFilterByList(), "addAll", filters);
        keep = keep || !$J.m(fc, "equals", compose(filters));
      }
      if (keep) {
        for (let e of $J.iter(src.getCriteriaElement().getExtensionsByUrl(EXT_FILTER_CRITERIA))) {
          tgt.getTopicElement().addExtension(EXT_FILTER_CRITERIA, $J.prim('r6', 'string', e.getValue().primitiveValue()));
        }
      }
    } else {
      tgt.addExtension(CrossVersionElements40_N.url(SUB, "4.0", "criteria"), String40_N.convertString$1(src.getCriteriaElement()));
      tgt.setTopic(EVERYTHING_TOPIC);
      $J.m(tgt.getFilterByList(), "addAll", decompose(criteria));
    }
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "topic");
  if (src.hasExtension(CrossVersionElements40_N.url(SUB, "5.0", "filterBy"))) {
    $J.m(tgt.getFilterByList(), "clear");
    CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "filterBy");
  }
  if (src.hasChannel()) {
    let ch = src.getChannel();
    if (ch.getTypeElement().hasExtension(EXT_CHANNEL_TYPE)) {
      tgt.setChannelType(Coding40_N.convertCoding$1($J.cast(ch.getTypeElement().getExtensionByUrl(EXT_CHANNEL_TYPE).getValue(), 'r4', 'Coding')));
    } else if (ch.hasType()) {
      tgt.setChannelType($J.construct('r6', 'Coding', null, CHANNEL_TYPE_SYSTEM, ch.getTypeElement().getValueAsString(), null));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(ch.getTypeElement(), tgt.getChannelType().getCodeElement());
    }
    if (ch.hasEndpoint()) {
      tgt.getEndpointElement().setValue(ch.getEndpoint());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(ch.getEndpointElement(), tgt.getEndpointElement());
    }
    for (let h of $J.iter(ch.getHeader())) {
      if (h.hasExtension(PARAMETER_URL)) {
        let p = $J.create('r6', 'Subscription.parameter');
        CrossVersionDatatype40_N.populateDatatype(h.getExtensionByUrl(PARAMETER_URL), p);
        $J.m(tgt.getParameterList(), "add", p);
        continue;
      }
      let p = headerToParameter(h.getValue());
      if ((((p != null) && $J.m(h.getValue(), "equals", parameterToHeader(p))) && !h.hasExtension()) && !h.hasId()) {
        $J.m(tgt.getParameterList(), "add", p);
      } else {
        tgt.addExtension(HEADER_URL, String40_N.convertString$1(h));
      }
    }
    if (ch.hasPayload()) {
      tgt.setContentType(ch.getPayload());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(ch.getPayloadElement(), tgt.getContentTypeElement(), EXT_PAYLOAD_CONTENT);
    }
    if (ch.getPayloadElement().hasExtension(EXT_PAYLOAD_CONTENT)) {
      tgt.getContentElement().setValueAsString(ch.getPayloadElement().getExtensionString(EXT_PAYLOAD_CONTENT));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(ch.getPayloadElement().getExtensionByUrl(EXT_PAYLOAD_CONTENT).getValue(), tgt.getContentElement());
    }
    if (ch.hasExtension(EXT_HEARTBEAT_PERIOD)) {
      tgt.getHeartbeatPeriodElement().setValueAsString(ch.getExtensionString(EXT_HEARTBEAT_PERIOD));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(ch.getExtensionByUrl(EXT_HEARTBEAT_PERIOD).getValue(), tgt.getHeartbeatPeriodElement());
    }
    if (ch.hasExtension(EXT_TIMEOUT)) {
      tgt.getTimeoutElement().setValueAsString(ch.getExtensionString(EXT_TIMEOUT));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(ch.getExtensionByUrl(EXT_TIMEOUT).getValue(), tgt.getTimeoutElement());
    }
    if (ch.hasExtension(EXT_MAX_COUNT)) {
      tgt.getMaxCountElement().setValueAsString(ch.getExtensionString(EXT_MAX_COUNT));
      $J.context('40_N').getVersionConvertor_40_N().copyElement(ch.getExtensionByUrl(EXT_MAX_COUNT).getValue(), tgt.getMaxCountElement());
    }
  }
  return tgt;
}

function convertSubscription$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Subscription');
  $J.context('40_N').getVersionConvertor_40_N().copyDomainResource(src, tgt, CRITERIA_URL, ERROR_URL, HEADER_URL);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", V5);
  if (src.hasStatus()) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getStatusElement(), tgt.getStatusElement());
    if ($J.m("entered-in-error", "equals", src.getStatusElement().getValueAsString())) {
      tgt.getStatusElement().setValue("off");
      tgt.getStatusElement().addExtension(STATUS_URL, $J.prim('r4', 'code', "entered-in-error"));
    } else {
      tgt.getStatusElement().setValueAsString(src.getStatusElement().getValueAsString());
    }
  }
  for (let t of $J.iter(src.getContactList())) {
    tgt.addContact(ContactPoint40_N.convertContactPoint$2(t));
  }
  if (src.hasEnd()) {
    tgt.setEndElement(Instant40_N.convertInstant$2(src.getEndElement()));
  }
  if (src.hasReason()) {
    tgt.setReasonElement(String40_N.convertString$2(src.getReasonElement()));
  }
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, SUB, "error");
  if (src.hasExtension(CRITERIA_URL)) {
    tgt.setCriteriaElement(String40_N.convertString$2($J.cast(src.getExtensionByUrl(CRITERIA_URL).getValue(), 'r6', 'StringType')));
    if (src.hasTopic() && !$J.m(EVERYTHING_TOPIC, "equals", src.getTopic())) {
      CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "topic");
    }
    if (!sameFilters(decompose(tgt.getCriteria()), src.getFilterByList())) {
      CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "filterBy");
    }
  } else if (src.hasTopic()) {
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getTopicElement(), tgt.getCriteriaElement(), EXT_FILTER_CRITERIA);
    tgt.setCriteria(src.getTopic());
    let kept = new $J.JList();
    for (let e of $J.iter(src.getTopicElement().getExtensionsByUrl(EXT_FILTER_CRITERIA))) {
      $J.m(kept, "add", e.getValue().primitiveValue());
    }
    let criteria = $J.m(kept, "isEmpty") ? composeAll(src.getFilterByList()) : kept;
    let regenerated = new $J.JList();
    for (let c of $J.iter(criteria)) {
      $J.m(regenerated, "addAll", decompose(c));
    }
    if (sameFilters(regenerated, src.getFilterByList())) {
      for (let c of $J.iter(criteria)) {
        tgt.getCriteriaElement().addExtension(EXT_FILTER_CRITERIA, $J.prim('r4', 'string', c));
      }
    } else {
      CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "filterBy");
    }
  } else if (src.hasFilterBy()) {
    CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "filterBy");
  }
  let ch = tgt.getChannel();
  if (src.hasChannelType()) {
    let ct = src.getChannelType();
    let r4Code = (!ct.hasSystem() || $J.m(CHANNEL_TYPE_SYSTEM, "equals", ct.getSystem())) && $J.Utilities.existsInList(ct.getCode(), "rest-hook", "websocket", "email", "sms", "message");
    if (r4Code) {
      ch.getTypeElement().setValueAsString(ct.getCode());
      $J.context('40_N').getVersionConvertor_40_N().copyElement(ct.getCodeElement(), ch.getTypeElement());
    }
    if (!r4Code || Coding40_N.hasMoreThanCode(ct, CHANNEL_TYPE_SYSTEM)) {
      ch.getTypeElement().addExtension(EXT_CHANNEL_TYPE, Coding40_N.convertCoding$2(ct));
    }
  }
  if (src.hasEndpoint()) {
    ch.setEndpoint(src.getEndpoint());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getEndpointElement(), ch.getEndpointElement());
  }
  for (let p of $J.iter(src.getParameterList())) {
    ch.addHeader(parameterToHeader(p));
    if (parameterHasMore(p)) {
      $J.m(ch.getHeader(), "get", $J.m(ch.getHeader(), "size") - 1).addExtension(CrossVersionDatatype40_N.convertToExtension(PARAMETER_URL, p));
    }
  }
  for (let e of $J.iter(src.getExtensionsByUrl(HEADER_URL))) {
    $J.m(ch.getHeader(), "add", String40_N.convertString$2($J.cast(e.getValue(), 'r6', 'StringType')));
  }
  if (src.hasContentType()) {
    ch.setPayload(src.getContentType());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getContentTypeElement(), ch.getPayloadElement());
  }
  if (src.hasContent()) {
    let content = $J.prim('r4', 'code', src.getContentElement().getValueAsString());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getContentElement(), content);
    ch.getPayloadElement().addExtension(EXT_PAYLOAD_CONTENT, content);
  }
  if (src.hasHeartbeatPeriod()) {
    let v = $J.prim('r4', 'unsignedInt', src.getHeartbeatPeriod());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getHeartbeatPeriodElement(), v);
    ch.addExtension(EXT_HEARTBEAT_PERIOD, v);
  }
  if (src.hasTimeout()) {
    let v = $J.prim('r4', 'unsignedInt', src.getTimeout());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getTimeoutElement(), v);
    ch.addExtension(EXT_TIMEOUT, v);
  }
  if (src.hasMaxCount()) {
    let v = $J.prim('r4', 'positiveInt', src.getMaxCount());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getMaxCountElement(), v);
    ch.addExtension(EXT_MAX_COUNT, v);
  }
  return tgt;
}

function convertSubscription(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Subscription'))) {
    return convertSubscription$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Subscription'))) {
    return convertSubscription$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSubscription for ' + $J.describeArgs(a));
}
function isTopic(criteria) {
  return !$J.m(criteria, "contains", "?") && ((criteria.startsWith("http:") || criteria.startsWith("https:")) || criteria.startsWith("urn:"));
}

function decompose(criteria) {
  let res = new $J.JList();
  if (criteria == null) {
    return res;
  }
  let q = $J.m(criteria, "indexOf", "?");
  let type = (q < 0) ? null : criteria.substring(0, q);
  let query = (q < 0) ? criteria : criteria.substring(q + 1);
  for (let part of $J.iter($J.Utilities.simpleSplit(query, "&"))) {
    if ($J.m(part, "isEmpty")) {
      continue;
    }
    let f = $J.create('r6', 'Subscription.filterBy');
    if ((type != null) && !$J.m(type, "isEmpty")) {
      f.setResource(SD_PREFIX + type);
    }
    let eq = $J.m(part, "indexOf", "=");
    let name = (eq < 0) ? part : part.substring(0, eq);
    let value = (eq < 0) ? null : part.substring(eq + 1);
    let colon = $J.m(name, "indexOf", ":");
    if ((colon >= 0) && Utilities40_N.canHoldR6(f.getModifierElement(), name.substring(colon + 1))) {
      f.getModifierElement().setValueAsString(name.substring(colon + 1));
      name = name.substring(0, colon);
    }
    f.setFilterParameter(name);
    if (value != null) {
      for (let c of $J.iter(COMPARATORS)) {
        if ((($J.m(value, "length") > 2) && value.startsWith(c)) && $J.Character.isDigit(value.charAt(2))) {
          f.getComparatorElement().setValueAsString(c);
          value = value.substring(2);
          break;
        }
      }
      f.setValue(value);
    }
    $J.m(res, "add", f);
  }
  return res;
}

function compose(filters) {
  let b = new $J.StringBuilder();
  let resource = ($J.m(filters, "isEmpty") || !$J.m(filters, "get", 0).hasResource()) ? "" : $J.m(filters, "get", 0).getResource();
  b.append(resource.startsWith(SD_PREFIX) ? resource.substring($J.m(SD_PREFIX, "length")) : resource);
  b.append("?");
  let first = true;
  for (let f of $J.iter(filters)) {
    if (!first) {
      b.append("&");
    }
    first = false;
    b.append(f.getFilterParameter());
    if (f.hasModifier()) {
      b.append(":").append(f.getModifierElement().getValueAsString());
    }
    if (f.hasValue() || f.hasComparator()) {
      b.append("=");
      if (f.hasComparator()) {
        b.append(f.getComparatorElement().getValueAsString());
      }
      if (f.hasValue()) {
        b.append(f.getValue());
      }
    }
  }
  return $J.m(b, "toString");
}

function composeAll(filters) {
  let res = new $J.JList();
  let group = new $J.JList();
  let current = null;
  for (let f of $J.iter(filters)) {
    let r = f.hasResource() ? f.getResource() : "";
    if (!$J.m(group, "isEmpty") && !$J.m(r, "equals", current)) {
      $J.m(res, "add", compose(group));
      group = new $J.JList();
    }
    current = r;
    $J.m(group, "add", f);
  }
  if (!$J.m(group, "isEmpty")) {
    $J.m(res, "add", compose(group));
  }
  return res;
}

function sameFilters(a, b) {
  if (!$J.same($J.m(a, "size"), $J.m(b, "size"))) {
    return false;
  }
  for (let i = 0; i < $J.m(a, "size"); i++) {
    if (!$J.m(a, "get", i).equalsDeep($J.m(b, "get", i))) {
      return false;
    }
  }
  return true;
}

function headerToParameter(header) {
  let i = (header == null) ? -1 : $J.m(header, "indexOf", ":");
  if (i <= 0) {
    return null;
  }
  let p = $J.create('r6', 'Subscription.parameter');
  p.setName(header.substring(0, i).trim());
  p.setValue(header.substring(i + 1).trim());
  return p;
}

function parameterHasMore(p) {
  return (((((p.hasId() || p.hasExtension()) || p.hasModifierExtension()) || (p.hasNameElement() && (p.getNameElement().hasId() || p.getNameElement().hasExtension()))) || (p.hasValueElement() && (p.getValueElement().hasId() || p.getValueElement().hasExtension()))) || (headerToParameter(parameterToHeader(p)) == null)) || !headerToParameter(parameterToHeader(p)).equalsDeep(p);
}

function parameterToHeader(p) {
  return (p.getName() + ": ") + p.getValue();
}

Object.assign(module.exports, {
  EVERYTHING_TOPIC,
  BACKPORT,
  EXT_FILTER_CRITERIA,
  EXT_CHANNEL_TYPE,
  EXT_PAYLOAD_CONTENT,
  EXT_HEARTBEAT_PERIOD,
  EXT_TIMEOUT,
  EXT_MAX_COUNT,
  CHANNEL_TYPE_SYSTEM,
  SD_PREFIX,
  COMPARATORS,
  SUB,
  CRITERIA_URL,
  ERROR_URL,
  HEADER_URL,
  STATUS_URL,
  TOPIC_URL,
  V5,
  PARAMETER_URL,
  convertSubscription,
  convertSubscription$1,
  convertSubscription$2,
  isTopic,
  decompose,
  compose,
  composeAll,
  sameFilters,
  headerToParameter,
  parameterHasMore,
  parameterToHeader
});
