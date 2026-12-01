//
// Generated from conv40_N/datatypes40_N/special40_N/DosageDetails40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionElements40_N = require('./CrossVersionElements40_N');
const Dosage40_N = require('./Dosage40_N');
const VersionConvertorConstants = require('../../../VersionConvertorConstants');

const DATA_ABSENT_REASON = "http://hl7.org/fhir/StructureDefinition/data-absent-reason";
const DETAILS = ["renderedInstruction", "safety"];
const STEP = ["start", "end", "count", "safety"];

function convertDosages(src, srcExtensions, tgtExtensions, path, tgt) {
  CrossVersionElements40_N.extensionsToElementsForPath(srcExtensions, tgt, path, "6.0", DETAILS);
  removeExtensions(tgtExtensions, path, DETAILS);
  let sorted = $J.JList.from(src);
  $J.m(sorted, "sort", (a, b) => $J.Integer.compare(a.hasSequence() ? a.getSequence() : $J.Integer.MAX_VALUE, b.hasSequence() ? b.getSequence() : $J.Integer.MAX_VALUE));
  let groups = new Map();
  for (let d of $J.iter(sorted)) {
    $J.m($J.m(groups, "computeIfAbsent", d.hasSequence() ? d.getSequence() : ({}), (k) => new $J.JList()), "add", d);
  }
  let grouped = new $J.JList();
  for (let group of $J.iter($J.m(groups, "values"))) {
    $J.m(grouped, "addAll", group);
  }
  let reordered = !$J.m(grouped, "equals", src);
  let i = 0;
  let sequenceUrl = CrossVersionElements40_N.url("Dosage", "4.0", "sequence");
  for (let group of $J.iter($J.m(groups, "values"))) {
    i++;
    let step = tgt.addStep();
    for (let d of $J.iter(group)) {
      let c = Dosage40_N.convertDosage$1(d);
      if (reordered) {
        c.addExtension(VersionConvertorConstants.EXT_GROUP_INDEX, $J.prim('r6', 'integer', $J.m(src, "indexOf", d)));
      }
      if ((((($J.m(src, "size") > 1) && d.hasSequence()) && ($J.same(d.getSequence(), i))) && !d.getSequenceElement().hasExtension()) && !d.getSequenceElement().hasId()) {
        $J.m(c.getExtension(), "removeIf", (ext) => $J.m(sequenceUrl, "equals", ext.getUrl()));
      }
      if (($J.m(src, "size") > 1) && !d.hasSequence()) {
        let none = $J.prim('r6', 'integer');
        none.addExtension(DATA_ABSENT_REASON, $J.prim('r6', 'code', "not-applicable"));
        c.addExtension(sequenceUrl, none);
      }
      if ($J.m(step.getComponentList(), "isEmpty")) {
        CrossVersionElements40_N.extensionsToElementsForPath(d.getExtension(), step, path + ".step", "6.0", STEP);
        removeExtensions(c.getExtension(), path + ".step", STEP);
      }
      step.addComponent(c);
    }
  }
}

function convertDosageDetails(src, path, tgt, tgtExtensions) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return;
  }
  CrossVersionElements40_N.elementsToExtensionsForPath(src, path, tgtExtensions, "6.0", DETAILS);
  let i = 0;
  let count = 0;
  for (let step of $J.iter(src.getStepList())) {
    count += $J.m(step.getComponentList(), "size");
  }
  let several = count > 1;
  let dosages = new $J.JList();
  let index = new $J.IdentityMap();
  for (let step of $J.iter(src.getStepList())) {
    i++;
    let first = true;
    for (let c of $J.iter(step.getComponentList())) {
      let d = Dosage40_N.convertDosage$2(c);
      if ((d.hasSequenceElement() && !d.getSequenceElement().hasValue()) && d.getSequenceElement().hasExtension(DATA_ABSENT_REASON)) {
        d.setSequenceElement(null);
      } else if (!d.hasSequence() && several) {
        d.setSequence(i);
      }
      if (first) {
        CrossVersionElements40_N.elementsToExtensionsForPath(step, path + ".step", d.getExtension(), "6.0", STEP);
      }
      first = false;
      let gx = d.getExtensionByUrl(VersionConvertorConstants.EXT_GROUP_INDEX);
      if (((gx != null) && ($J.isInstance(gx.getValue(), 'r4', 'IntegerType'))) && ($J.cast(gx.getValue(), 'r4', 'IntegerType')).hasValue()) {
        $J.m(index, "put", d, ($J.cast(gx.getValue(), 'r4', 'IntegerType')).getValue());
      }
      $J.m(d.getExtension(), "removeIf", (ext) => $J.m(VersionConvertorConstants.EXT_GROUP_INDEX, "equals", ext.getUrl()));
      $J.m(dosages, "add", d);
    }
  }
  if (!$J.m(index, "isEmpty")) {
    $J.m(dosages, "sort", (a, b) => $J.Integer.compare($J.m(index, "getOrDefault", a, $J.Integer.MAX_VALUE), $J.m(index, "getOrDefault", b, $J.Integer.MAX_VALUE)));
  }
  $J.m(tgt, "addAll", dosages);
}

function urls(path) {
  return CrossVersionElements40_N.urls(path, "6.0", DETAILS);
}

function removeExtensions(extensions, path, names) {
  for (let name of $J.iter(names)) {
    let url = CrossVersionElements40_N.url(path, "6.0", name);
    $J.m(extensions, "removeIf", (ext) => $J.m(url, "equals", ext.getUrl()));
  }
}

Object.assign(module.exports, {
  DATA_ABSENT_REASON,
  DETAILS,
  STEP,
  convertDosages,
  convertDosageDetails,
  urls,
  removeExtensions
});
