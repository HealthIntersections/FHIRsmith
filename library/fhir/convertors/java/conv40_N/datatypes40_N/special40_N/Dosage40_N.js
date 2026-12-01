//
// Generated from conv40_N/datatypes40_N/special40_N/Dosage40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const BackboneElement40_N = require('../BackboneElement40_N');
const Boolean40_N = require('../primitive40_N/Boolean40_N');
const CodeableConcept40_N = require('../general40_N/CodeableConcept40_N');
const CrossVersionElements40_N = require('./CrossVersionElements40_N');
const Quantity40_N = require('../general40_N/Quantity40_N');
const SimpleQuantity40_N = require('../general40_N/SimpleQuantity40_N');
const String40_N = require('../primitive40_N/String40_N');
const Timing40_N = require('../general40_N/Timing40_N');


function convertDosage$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Dosage');
  BackboneElement40_N.copyBackboneElement$4(src, tgt, CrossVersionElements40_N.urls("Dosage", "5.0", ["asNeededFor", "asNeeded"], CrossVersionElements40_N.urls("Dosage", "6.0", ["condition", "safety"])));
  CrossVersionElements40_N.r4ElementsToExtensions(src, "Dosage", tgt.getExtension(), "sequence");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "condition");
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$1(src.getTextElement()));
  }
  for (let t of $J.iter(src.getAdditionalInstruction())) {
    tgt.addAdditionalInstruction(CodeableConcept40_N.convertCodeableConcept$1(t));
  }
  if (src.hasPatientInstruction()) {
    tgt.setPatientInstructionElement(String40_N.convertString$1(src.getPatientInstructionElement()));
  }
  if (src.hasTiming()) {
    tgt.setTiming(Timing40_N.convertTiming$2(src.getTiming()));
  }
  if (src.hasAsNeededBooleanType()) {
    tgt.setAsNeededElement(Boolean40_N.convertBoolean$1(src.getAsNeededBooleanType()));
  }
  if (src.hasAsNeededCodeableConcept()) {
    tgt.addAsNeededFor(CodeableConcept40_N.convertCodeableConcept$1(src.getAsNeededCodeableConcept()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "asNeededFor");
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "5.0", "asNeeded");
  if (src.hasSite()) {
    tgt.setSite(CodeableConcept40_N.convertCodeableConceptToCodeableReference(src.getSite()));
  }
  if (src.hasRoute()) {
    tgt.setRoute(CodeableConcept40_N.convertCodeableConcept$1(src.getRoute()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$1(src.getMethod()));
  }
  for (let t of $J.iter(src.getDoseAndRate())) {
    tgt.addDoseAndRate(convertDosageDoseAndRateComponent$1(t));
  }
  if (src.hasMaxDosePerPeriod()) {
    let l = tgt.getSafety().addDoseLimit();
    l.setScope("period");
    $J.context('40_N').getVersionConvertor_40_N().copyElement(src.getMaxDosePerPeriod(), l);
    if (src.getMaxDosePerPeriod().hasNumerator()) {
      l.setValue(Quantity40_N.convertQuantity$1(src.getMaxDosePerPeriod().getNumerator()));
    }
    if (src.getMaxDosePerPeriod().hasDenominator()) {
      let d = $J.create('r6', 'Duration');
      Quantity40_N.copyQuantity$1(src.getMaxDosePerPeriod().getDenominator(), d);
      l.setPeriod(d);
    }
  }
  if (src.hasMaxDosePerAdministration()) {
    tgt.getSafety().addDoseLimit().setScope("administration").setValue(SimpleQuantity40_N.convertSimpleQuantity$1(src.getMaxDosePerAdministration()));
  }
  if (src.hasMaxDosePerLifetime()) {
    tgt.getSafety().addDoseLimit().setScope("lifetime").setValue(SimpleQuantity40_N.convertSimpleQuantity$1(src.getMaxDosePerLifetime()));
  }
  CrossVersionElements40_N.extensionsToElements(src.getExtension(), tgt, "6.0", "safety");
  return tgt;
}

function convertDosage$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Dosage');
  BackboneElement40_N.copyBackboneElement$3(src, tgt, CrossVersionElements40_N.url("Dosage", "4.0", "sequence"));
  CrossVersionElements40_N.extensionsToR4Elements(src.getExtension(), tgt, "Dosage", "sequence");
  CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "condition");
  if (src.hasText()) {
    tgt.setTextElement(String40_N.convertString$2(src.getTextElement()));
  }
  for (let t of $J.iter(src.getAdditionalInstructionList())) {
    tgt.addAdditionalInstruction(CodeableConcept40_N.convertCodeableConcept$2(t));
  }
  if (src.hasPatientInstruction()) {
    tgt.setPatientInstructionElement(String40_N.convertString$2(src.getPatientInstructionElement()));
  }
  if (src.hasTiming()) {
    tgt.setTiming(Timing40_N.convertTiming$1(src.getTiming()));
  }
  if (src.hasAsNeededFor()) {
    tgt.setAsNeeded(CodeableConcept40_N.convertCodeableConcept$2(src.getAsNeededForFirstRep()));
    for (let t of $J.iter($J.m(src.getAsNeededForList(), "subList", 1, $J.m(src.getAsNeededForList(), "size")))) {
      tgt.addExtension(CrossVersionElements40_N.url("Dosage", "5.0", "asNeededFor"), CodeableConcept40_N.convertCodeableConcept$2(t));
    }
    if (src.hasAsNeeded()) {
      tgt.addExtension(CrossVersionElements40_N.url("Dosage", "5.0", "asNeeded"), Boolean40_N.convertBoolean$2(src.getAsNeededElement()));
    }
  } else if (src.hasAsNeeded()) {
    tgt.setAsNeeded(Boolean40_N.convertBoolean$2(src.getAsNeededElement()));
  }
  if (src.hasSite()) {
    tgt.setSite(CodeableConcept40_N.convertCodeableReferenceToCodeableConcept(src.getSite()));
  }
  if (src.hasRoute()) {
    tgt.setRoute(CodeableConcept40_N.convertCodeableConcept$2(src.getRoute()));
  }
  if (src.hasMethod()) {
    tgt.setMethod(CodeableConcept40_N.convertCodeableConcept$2(src.getMethod()));
  }
  for (let t of $J.iter(src.getDoseAndRateList())) {
    tgt.addDoseAndRate(convertDosageDoseAndRateComponent$2(t));
  }
  if (src.hasSafety()) {
    if (isR4MaxDoses(src.getSafety())) {
      for (let l of $J.iter(src.getSafety().getDoseLimitList())) {
        switch (l.getScope()) {
          case "period":
            {
              let r = $J.create('r4', 'Ratio');
              $J.context('40_N').getVersionConvertor_40_N().copyElement(l, r);
              if (l.hasValue()) {
                r.setNumerator(Quantity40_N.convertQuantity$2(l.getValueQuantity()));
              }
              if (l.hasPeriod()) {
                let q = $J.create('r4', 'Quantity');
                Quantity40_N.copyQuantity$2(l.getPeriod(), q);
                r.setDenominator(q);
              }
              tgt.setMaxDosePerPeriod(r);
              break;
            }
          case "administration":
            tgt.setMaxDosePerAdministration(SimpleQuantity40_N.convertSimpleQuantity$2(l.getValueQuantity()));
            break;
          case "lifetime":
            tgt.setMaxDosePerLifetime(SimpleQuantity40_N.convertSimpleQuantity$2(l.getValueQuantity()));
            break;
          default:
            break;
        }
      }
    } else {
      CrossVersionElements40_N.elementsToExtensions(src, tgt.getExtension(), "6.0", "safety");
    }
  }
  return tgt;
}

function convertDosage(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Dosage'))) {
    return convertDosage$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Dosage'))) {
    return convertDosage$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDosage for ' + $J.describeArgs(a));
}
function isR4MaxDoses(safety) {
  if ((safety.hasIfExceeded() || safety.hasId()) || safety.hasExtension()) {
    return false;
  }
  let seen = new $J.JSet();
  for (let l of $J.iter(safety.getDoseLimitList())) {
    if (((!l.hasScope() || !$J.m(seen, "add", l.getScope())) || l.hasText()) || ((l.getScope() !== "period") && (l.hasId() || l.hasExtension()))) {
      return false;
    }
    if (l.hasValue() && !l.hasValueQuantity()) {
      return false;
    }
    switch (l.getScope()) {
      case "period":
        if (((!l.hasValue() && !l.hasPeriod()) && !l.hasId()) && !l.hasExtension()) {
          return false;
        }
        break;
      case "administration":
      case "lifetime":
        if (l.hasPeriod() || !l.hasValue()) {
          return false;
        }
        break;
      default:
        return false;
    }
  }
  return true;
}

function convertDosageDoseAndRateComponent$1(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r6', 'Dosage.doseAndRate');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$1(src.getType()));
  }
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "dose", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR6(src, src.getExtension(), src.fhirType(), "rate", tgt, tgt.getExtension());
  return tgt;
}

function convertDosageDoseAndRateComponent$2(src) {
  if (src == null) {
    return null;
  }
  let tgt = $J.create('r4', 'Dosage.doseAndRate');
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  if (src.hasType()) {
    tgt.setType(CodeableConcept40_N.convertCodeableConcept$2(src.getType()));
  }
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "dose", tgt, tgt.getExtension());
  CrossVersionElements40_N.choiceToR4(src, src.getExtension(), src.fhirType(), "rate", tgt, tgt.getExtension());
  return tgt;
}

function convertDosageDoseAndRateComponent(...a) {
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Dosage.doseAndRate'))) {
    return convertDosageDoseAndRateComponent$1(...a);
  }
  if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Dosage.doseAndRate'))) {
    return convertDosageDoseAndRateComponent$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertDosageDoseAndRateComponent for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  convertDosage,
  convertDosage$1,
  convertDosage$2,
  isR4MaxDoses,
  convertDosageDoseAndRateComponent,
  convertDosageDoseAndRateComponent$1,
  convertDosageDoseAndRateComponent$2
});
