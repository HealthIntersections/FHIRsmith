//
// Generated from conv40_N/datatypes40_N/general40_N/Timing40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const BackboneElement40_N = require('../BackboneElement40_N');
const CodeableConcept40_N = require('./CodeableConcept40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');
const DateTime40_N = require('../primitive40_N/DateTime40_N');
const Decimal40_N = require('../primitive40_N/Decimal40_N');
const PositiveInt40_N = require('../primitive40_N/PositiveInt40_N');
const Time40_N = require('../primitive40_N/Time40_N');
const UnsignedInt40_N = require('../primitive40_N/UnsignedInt40_N');


function convertTiming$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Timing');
  BackboneElement40_N.copyBackboneElement$3(src, tgt);
  for (let t of $J.iter(src.getEventList())) {
    $J.m(tgt.getEvent(), "add", DateTime40_N.convertDateTime$2(t));
  }
  if (src.hasRepeat()) {
    tgt.setRepeat(convertTimingRepeatComponent$2(src.getRepeat()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$2(src.getCode()));
  }
  return tgt;
}

function convertTiming$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Timing');
  BackboneElement40_N.copyBackboneElement$4(src, tgt);
  for (let t of $J.iter(src.getEvent())) {
    $J.m(tgt.getEventList(), "add", DateTime40_N.convertDateTime$1(t));
  }
  if (src.hasRepeat()) {
    tgt.setRepeat(convertTimingRepeatComponent$1(src.getRepeat()));
  }
  if (src.hasCode()) {
    tgt.setCode(CodeableConcept40_N.convertCodeableConcept$1(src.getCode()));
  }
  return tgt;
}

function convertTiming(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Timing'))) {
    return convertTiming$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Timing'))) {
    return convertTiming$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTiming for ' + $J.describeArgs(a));
}
function convertTimingRepeatComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Timing.repeat');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt, CrossVersionElements40_N.urls("Timing.repeat", "5.0", [], CrossVersionElements40_N.urls("Timing.repeat", "6.0", ["startOffset", "endOffset"])));
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "startOffset", "endOffset");
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "bounds", tgt, tgt.getExtension());
  if (src.hasCount()) {
    tgt.setCountElement(PositiveInt40_N.convertPositiveInt$1(src.getCountElement()));
  }
  if (src.hasCountMax()) {
    tgt.setCountMaxElement(PositiveInt40_N.convertPositiveInt$1(src.getCountMaxElement()));
  }
  if (src.hasDuration()) {
    tgt.setDurationElement(Decimal40_N.convertDecimal$1(src.getDurationElement()));
  }
  if (src.hasDurationMax()) {
    tgt.setDurationMaxElement(Decimal40_N.convertDecimal$1(src.getDurationMaxElement()));
  }
  if (src.hasDurationUnit()) {
    tgt.setDurationUnitElement(CrossVersionElements40_N.toR6Code(src.getDurationUnitElement(), convertUnitsOfTime$1(src.getDurationUnitElement()), src.fhirType(), "durationUnit"));
  }
  if (src.hasFrequency()) {
    tgt.setFrequencyElement(PositiveInt40_N.convertPositiveInt$1(src.getFrequencyElement()));
  }
  if (src.hasFrequencyMax()) {
    tgt.setFrequencyMaxElement(PositiveInt40_N.convertPositiveInt$1(src.getFrequencyMaxElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriodElement(Decimal40_N.convertDecimal$1(src.getPeriodElement()));
  }
  if (src.hasPeriodMax()) {
    tgt.setPeriodMaxElement(Decimal40_N.convertDecimal$1(src.getPeriodMaxElement()));
  }
  if (src.hasPeriodUnit()) {
    tgt.setPeriodUnitElement(CrossVersionElements40_N.toR6Code(src.getPeriodUnitElement(), convertUnitsOfTime$1(src.getPeriodUnitElement()), src.fhirType(), "periodUnit"));
  }
  tgt.setDayOfWeekList($J.m(src.getDayOfWeek(), "stream").map((...a) => convertDayOfWeek(...a)).collect($J.Collectors.toList()));
  if (src.hasWhen()) {
    tgt.setWhenList($J.m(src.getWhen(), "stream").map((...a) => convertEventTiming(...a)).collect($J.Collectors.toList()));
  }
  for (let t of $J.iter(src.getTimeOfDay())) {
    $J.m(tgt.getTimeOfDayList(), "add", Time40_N.convertTime$1(t));
  }
  if (src.hasOffset()) {
    tgt.setOffsetElement(UnsignedInt40_N.convertUnsignedInt$1(src.getOffsetElement()));
  }
  return tgt;
}

function convertTimingRepeatComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Timing.repeat');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "startOffset", "endOffset");
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "bounds", tgt, tgt.getExtension());
  if (src.hasCount()) {
    tgt.setCountElement(PositiveInt40_N.convertPositiveInt$2(src.getCountElement()));
  }
  if (src.hasCountMax()) {
    tgt.setCountMaxElement(PositiveInt40_N.convertPositiveInt$2(src.getCountMaxElement()));
  }
  if (src.hasDuration()) {
    tgt.setDurationElement(Decimal40_N.convertDecimal$2(src.getDurationElement()));
  }
  if (src.hasDurationMax()) {
    tgt.setDurationMaxElement(Decimal40_N.convertDecimal$2(src.getDurationMaxElement()));
  }
  if (src.hasDurationUnit()) {
    tgt.setDurationUnitElement(CrossVersionElements40_N.toR4Code(src.getDurationUnitElement(), convertUnitsOfTime$2(src.getDurationUnitElement()), src.fhirType(), "durationUnit"));
  }
  if (src.hasFrequency()) {
    tgt.setFrequencyElement(PositiveInt40_N.convertPositiveInt$2(src.getFrequencyElement()));
  }
  if (src.hasFrequencyMax()) {
    tgt.setFrequencyMaxElement(PositiveInt40_N.convertPositiveInt$2(src.getFrequencyMaxElement()));
  }
  if (src.hasPeriod()) {
    tgt.setPeriodElement(Decimal40_N.convertDecimal$2(src.getPeriodElement()));
  }
  if (src.hasPeriodMax()) {
    tgt.setPeriodMaxElement(Decimal40_N.convertDecimal$2(src.getPeriodMaxElement()));
  }
  if (src.hasPeriodUnit()) {
    tgt.setPeriodUnitElement(CrossVersionElements40_N.toR4Code(src.getPeriodUnitElement(), convertUnitsOfTime$2(src.getPeriodUnitElement()), src.fhirType(), "periodUnit"));
  }
  tgt.setDayOfWeek($J.m(src.getDayOfWeekList(), "stream").map((...a) => convertDayOfWeek(...a)).collect($J.Collectors.toList()));
  if (src.hasWhen()) {
    tgt.setWhen($J.m(src.getWhenList(), "stream").map((...a) => convertEventTiming(...a)).collect($J.Collectors.toList()));
  }
  for (let t of $J.iter(src.getTimeOfDayList())) {
    $J.m(tgt.getTimeOfDay(), "add", Time40_N.convertTime$2(t));
  }
  if (src.hasOffset()) {
    tgt.setOffsetElement(UnsignedInt40_N.convertUnsignedInt$2(src.getOffsetElement()));
  }
  return tgt;
}

function convertTimingRepeatComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Timing.repeat'))) {
    return convertTimingRepeatComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Timing.repeat'))) {
    return convertTimingRepeatComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertTimingRepeatComponent for ' + $J.describeArgs(a));
}
function convertUnitsOfTime$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Timing.UnitsOfTime');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "s":
        tgt.setValue("s");
        break;
      case "min":
        tgt.setValue("min");
        break;
      case "h":
        tgt.setValue("h");
        break;
      case "d":
        tgt.setValue("d");
        break;
      case "wk":
        tgt.setValue("wk");
        break;
      case "mo":
        tgt.setValue("mo");
        break;
      case "a":
        tgt.setValue("a");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertUnitsOfTime$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Timing.UnitsOfTime');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "s":
        tgt.setValue("s");
        break;
      case "min":
        tgt.setValue("min");
        break;
      case "h":
        tgt.setValue("h");
        break;
      case "d":
        tgt.setValue("d");
        break;
      case "wk":
        tgt.setValue("wk");
        break;
      case "mo":
        tgt.setValue("mo");
        break;
      case "a":
        tgt.setValue("a");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertUnitsOfTime(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertUnitsOfTime$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertUnitsOfTime$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertUnitsOfTime for ' + $J.describeArgs(a));
}
function convertDayOfWeek$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Enumerations.DaysOfWeek');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "mon":
        tgt.setValue("mon");
        break;
      case "tue":
        tgt.setValue("tue");
        break;
      case "wed":
        tgt.setValue("wed");
        break;
      case "thu":
        tgt.setValue("thu");
        break;
      case "fri":
        tgt.setValue("fri");
        break;
      case "sat":
        tgt.setValue("sat");
        break;
      case "sun":
        tgt.setValue("sun");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDayOfWeek$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Timing.DayOfWeek');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "mon":
        tgt.setValue("mon");
        break;
      case "tue":
        tgt.setValue("tue");
        break;
      case "wed":
        tgt.setValue("wed");
        break;
      case "thu":
        tgt.setValue("thu");
        break;
      case "fri":
        tgt.setValue("fri");
        break;
      case "sat":
        tgt.setValue("sat");
        break;
      case "sun":
        tgt.setValue("sun");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertDayOfWeek(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertDayOfWeek$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertDayOfWeek$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDayOfWeek for ' + $J.describeArgs(a));
}
function convertEventTiming$1(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r6', 'org.hl7.fhir.model.core.Timing.EventTiming');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "MORN":
        tgt.setValue("MORN");
        break;
      case "MORN.early":
        tgt.setValue("MORN.early");
        break;
      case "MORN.late":
        tgt.setValue("MORN.late");
        break;
      case "NOON":
        tgt.setValue("NOON");
        break;
      case "AFT":
        tgt.setValue("AFT");
        break;
      case "AFT.early":
        tgt.setValue("AFT.early");
        break;
      case "AFT.late":
        tgt.setValue("AFT.late");
        break;
      case "EVE":
        tgt.setValue("EVE");
        break;
      case "EVE.early":
        tgt.setValue("EVE.early");
        break;
      case "EVE.late":
        tgt.setValue("EVE.late");
        break;
      case "NIGHT":
        tgt.setValue("NIGHT");
        break;
      case "PHS":
        tgt.setValue("PHS");
        break;
      case "HS":
        tgt.setValue("HS");
        break;
      case "WAKE":
        tgt.setValue("WAKE");
        break;
      case "C":
        tgt.setValue("C");
        break;
      case "CM":
        tgt.setValue("CM");
        break;
      case "CD":
        tgt.setValue("CD");
        break;
      case "CV":
        tgt.setValue("CV");
        break;
      case "AC":
        tgt.setValue("AC");
        break;
      case "ACM":
        tgt.setValue("ACM");
        break;
      case "ACD":
        tgt.setValue("ACD");
        break;
      case "ACV":
        tgt.setValue("ACV");
        break;
      case "PC":
        tgt.setValue("PC");
        break;
      case "PCM":
        tgt.setValue("PCM");
        break;
      case "PCD":
        tgt.setValue("PCD");
        break;
      case "PCV":
        tgt.setValue("PCV");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEventTiming$2(src) {
  if ((src == null) || $J.m(src, "isEmpty")) {
    return null;
  }
  let tgt = $J.enumeration('r4', 'org.hl7.fhir.r4.model.Timing.EventTiming');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.getValue() == null) {
    tgt.setValue(null);
  } else {
    switch (src.getValue()) {
      case "MORN":
        tgt.setValue("MORN");
        break;
      case "MORN.early":
        tgt.setValue("MORN.early");
        break;
      case "MORN.late":
        tgt.setValue("MORN.late");
        break;
      case "NOON":
        tgt.setValue("NOON");
        break;
      case "AFT":
        tgt.setValue("AFT");
        break;
      case "AFT.early":
        tgt.setValue("AFT.early");
        break;
      case "AFT.late":
        tgt.setValue("AFT.late");
        break;
      case "EVE":
        tgt.setValue("EVE");
        break;
      case "EVE.early":
        tgt.setValue("EVE.early");
        break;
      case "EVE.late":
        tgt.setValue("EVE.late");
        break;
      case "NIGHT":
        tgt.setValue("NIGHT");
        break;
      case "PHS":
        tgt.setValue("PHS");
        break;
      case "HS":
        tgt.setValue("HS");
        break;
      case "WAKE":
        tgt.setValue("WAKE");
        break;
      case "C":
        tgt.setValue("C");
        break;
      case "CM":
        tgt.setValue("CM");
        break;
      case "CD":
        tgt.setValue("CD");
        break;
      case "CV":
        tgt.setValue("CV");
        break;
      case "AC":
        tgt.setValue("AC");
        break;
      case "ACM":
        tgt.setValue("ACM");
        break;
      case "ACD":
        tgt.setValue("ACD");
        break;
      case "ACV":
        tgt.setValue("ACV");
        break;
      case "PC":
        tgt.setValue("PC");
        break;
      case "PCM":
        tgt.setValue("PCM");
        break;
      case "PCD":
        tgt.setValue("PCD");
        break;
      case "PCV":
        tgt.setValue("PCV");
        break;
      default:
        tgt.setValue(null);
        break;
    }
  }
  return tgt;
}

function convertEventTiming(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'PrimitiveType'))) {
    return convertEventTiming$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'PrimitiveType'))) {
    return convertEventTiming$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertEventTiming for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertTiming,
  convertTiming$1,
  convertTiming$2,
  convertTimingRepeatComponent,
  convertTimingRepeatComponent$1,
  convertTimingRepeatComponent$2,
  convertUnitsOfTime,
  convertUnitsOfTime$1,
  convertUnitsOfTime$2,
  convertDayOfWeek,
  convertDayOfWeek$1,
  convertDayOfWeek$2,
  convertEventTiming,
  convertEventTiming$1,
  convertEventTiming$2
});
