//
// Generated from conv40_N/datatypes40_N/metadata40_N/DataRequirement40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Canonical40_N = require('../primitive40_N/Canonical40_N');
const Coding40_N = require('../general40_N/Coding40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const PositiveInt40_N = require('../primitive40_N/PositiveInt40_N');
const String40_N = require('../primitive40_N/String40_N');
const Utilities40_N = require('../Utilities40_N');
const VersionConvertorConstants = require('../../../VersionConvertorConstants');


function convertDataRequirement$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DataRequirement');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CrossVersionElements40_N.urls("DataRequirement", "5.0", ["valueFilter"], CrossVersionElements40_N.urls("DataRequirement", "6.0", [])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "valueFilter");
  if (src.hasType()) {
    Utilities40_N.convertType$1(src.getTypeElement(), tgt.getTypeElement());
  }
  for (let t of $J.iter(src.getProfile())) {
    $J.m(tgt.getProfileList(), "add", Canonical40_N.convertCanonical$1(t));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getMustSupport())) {
    $J.m(tgt.getMustSupportList(), "add", String40_N.convertString$1(t));
  }
  for (let t of $J.iter(src.getCodeFilter())) {
    tgt.addCodeFilter(convertDataRequirementCodeFilterComponent$1(t));
  }
  for (let t of $J.iter(src.getDateFilter())) {
    tgt.addDateFilter(convertDataRequirementDateFilterComponent$1(t));
  }
  if (src.hasLimit()) {
    tgt.setLimitElement(PositiveInt40_N.convertPositiveInt$1(src.getLimitElement()));
  }
  for (let t of $J.iter(src.getSort())) {
    tgt.addSort(convertDataRequirementSortComponent$1(t));
  }
  return tgt;
}

function convertDataRequirement$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DataRequirement');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "5.0", "valueFilter");
  if (src.hasType()) {
    Utilities40_N.convertType$2(src.getTypeElement(), tgt.getTypeElement(), VersionConvertorConstants.EXT_DATAREQ_TYPE_R5);
  }
  for (let t of $J.iter(src.getProfileList())) {
    $J.m(tgt.getProfile(), "add", Canonical40_N.convertCanonical$2(t));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "subject", tgt, tgt.getExtension());
  for (let t of $J.iter(src.getMustSupportList())) {
    $J.m(tgt.getMustSupport(), "add", String40_N.convertString$2(t));
  }
  for (let t of $J.iter(src.getCodeFilterList())) {
    tgt.addCodeFilter(convertDataRequirementCodeFilterComponent$2(t));
  }
  for (let t of $J.iter(src.getDateFilterList())) {
    tgt.addDateFilter(convertDataRequirementDateFilterComponent$2(t));
  }
  if (src.hasLimit()) {
    tgt.setLimitElement(PositiveInt40_N.convertPositiveInt$2(src.getLimitElement()));
  }
  for (let t of $J.iter(src.getSortList())) {
    tgt.addSort(convertDataRequirementSortComponent$2(t));
  }
  return tgt;
}

function convertDataRequirement(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DataRequirement'))) {
    return convertDataRequirement$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DataRequirement'))) {
    return convertDataRequirement$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDataRequirement for ' + $J.describeArgs(a));
}
function convertDataRequirementCodeFilterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DataRequirement.codeFilter');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$1(src.getPathElement()));
  }
  if (src.hasSearchParam()) {
    tgt.setSearchParamElement(String40_N.convertString$1(src.getSearchParamElement()));
  }
  if (src.hasValueSet()) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$1(src.getValueSetElement()));
  }
  for (let t of $J.iter(src.getCode())) {
    tgt.addCode(Coding40_N.convertCoding$1(t));
  }
  return tgt;
}

function convertDataRequirementCodeFilterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DataRequirement.codeFilter');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$2(src.getPathElement()));
  }
  if (src.hasSearchParam()) {
    tgt.setSearchParamElement(String40_N.convertString$2(src.getSearchParamElement()));
  }
  if (src.hasValueSet()) {
    tgt.setValueSetElement(Canonical40_N.convertCanonical$2(src.getValueSetElement()));
  }
  for (let t of $J.iter(src.getCodeList())) {
    tgt.addCode(Coding40_N.convertCoding$2(t));
  }
  return tgt;
}

function convertDataRequirementCodeFilterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DataRequirement.codeFilter'))) {
    return convertDataRequirementCodeFilterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DataRequirement.codeFilter'))) {
    return convertDataRequirementCodeFilterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDataRequirementCodeFilterComponent for ' + $J.describeArgs(a));
}
function convertDataRequirementDateFilterComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DataRequirement.dateFilter');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$1(src.getPathElement()));
  }
  if (src.hasSearchParam()) {
    tgt.setSearchParamElement(String40_N.convertString$1(src.getSearchParamElement()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertDataRequirementDateFilterComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DataRequirement.dateFilter');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$2(src.getPathElement()));
  }
  if (src.hasSearchParam()) {
    tgt.setSearchParamElement(String40_N.convertString$2(src.getSearchParamElement()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "value", tgt, tgt.getExtension());
  return tgt;
}

function convertDataRequirementDateFilterComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DataRequirement.dateFilter'))) {
    return convertDataRequirementDateFilterComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DataRequirement.dateFilter'))) {
    return convertDataRequirementDateFilterComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDataRequirementDateFilterComponent for ' + $J.describeArgs(a));
}
function convertDataRequirementSortComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'DataRequirement.sort');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$1(src.getPathElement()));
  }
  if (src.hasDirection()) {
    tgt.setDirectionElement(CrossVersionElements40_N.toR6Code(src.getDirectionElement(), convertSortDirection$1(src.getDirectionElement()), src.fhirType(), "direction"));
  }
  return tgt;
}

function convertDataRequirementSortComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'DataRequirement.sort');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasPath()) {
    tgt.setPathElement(String40_N.convertString$2(src.getPathElement()));
  }
  if (src.hasDirection()) {
    tgt.setDirectionElement(CrossVersionElements40_N.toR4Code(src.getDirectionElement(), convertSortDirection$2(src.getDirectionElement()), src.fhirType(), "direction"));
  }
  return tgt;
}

function convertDataRequirementSortComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DataRequirement.sort'))) {
    return convertDataRequirementSortComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DataRequirement.sort'))) {
    return convertDataRequirementSortComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDataRequirementSortComponent for ' + $J.describeArgs(a));
}
function convertSortDirection$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.DataRequirement.SortDirection');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "ascending":
        tgt.setValue("ascending");
        break;
      case "descending":
        tgt.setValue("descending");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSortDirection$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.DataRequirement.SortDirection');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "ascending":
        tgt.setValue("ascending");
        break;
      case "descending":
        tgt.setValue("descending");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertSortDirection(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertSortDirection$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertSortDirection$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertSortDirection for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertDataRequirement,
  convertDataRequirement$1,
  convertDataRequirement$2,
  convertDataRequirementCodeFilterComponent,
  convertDataRequirementCodeFilterComponent$1,
  convertDataRequirementCodeFilterComponent$2,
  convertDataRequirementDateFilterComponent,
  convertDataRequirementDateFilterComponent$1,
  convertDataRequirementDateFilterComponent$2,
  convertDataRequirementSortComponent,
  convertDataRequirementSortComponent$1,
  convertDataRequirementSortComponent$2,
  convertSortDirection,
  convertSortDirection$1,
  convertSortDirection$2
});
