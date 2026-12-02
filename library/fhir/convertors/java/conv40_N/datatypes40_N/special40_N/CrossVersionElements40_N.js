//
// Generated from conv40_N/datatypes40_N/special40_N/CrossVersionElements40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const CrossVersionDatatype40_N = require('./CrossVersionDatatype40_N');
const Utilities40_N = require('../Utilities40_N');
const VersionConvertorConstants = require('../../../VersionConvertorConstants');

const R5_METADATA = ["approvalDate", "lastReviewDate", "effectivePeriod", "topic", "author", "editor", "reviewer", "endorser", "relatedArtifact", "copyrightLabel"];
const R4_CORE_EXTENSIONS = $J.MapStatic.of("approvalDate", "http://hl7.org/fhir/StructureDefinition/resource-approvalDate", "lastReviewDate", "http://hl7.org/fhir/StructureDefinition/resource-lastReviewDate", "effectivePeriod", "http://hl7.org/fhir/StructureDefinition/resource-effectivePeriod");
const HANDLED = new Map();
const R5_ELEMENTS = new Map();
(() => {
  handled("ActivityDefinition", "dosageInstruction");
  handled("ConceptMap", "sourceScope", "targetScope", "additionalAttribute");
  handled("ConceptMap.group.unmapped", "otherMap");
  handled("DeviceDefinition", "classification", "conformsTo", "deviceVersion", "contact");
  handled("DeviceDefinition.property", "value");
  handled("DeviceDefinition.conformsTo", "specification");
  handled("ExampleScenario.actor", "key", "title");
  handled("ExampleScenario.instance", "key", "title", "structureType");
  handled("ExampleScenario.instance.version", "key");
  handled("ExampleScenario.instance.containedInstance", "instanceReference", "versionReference");
  handled("ExampleScenario.process.step", "number");
  handled("ExampleScenario.process.step.operation", "title");
  handled("ImplementationGuide.definition.page", "source");
  handled("ImplementationGuide.definition.resource", "isExample", "profile");
  handled("ImplementationGuide.manifest.resource", "isExample", "profile");
  handled("Measure", "term");
  handled("PlanDefinition.action.relatedAction", "targetId");
  handled("Questionnaire.item", "answerConstraint");
  handled("TestScript", "testSystem");
})();

function url(type, version, name) {
  let core = ($J.m("5.0", "equals", version) && !$J.m(type, "contains", ".")) ? $J.m(R4_CORE_EXTENSIONS, "get", name) : null;
  return (core != null) ? core : ((((("http://hl7.org/fhir/" + version) + "/StructureDefinition/extension-") + type) + ".") + name);
}

function urls(type, version, names, ...others) {
  others = $J.varargs(others);
  let res = new $J.JList();
  for (let n of $J.iter(names)) {
    $J.m(res, "add", url(type, version, n));
  }
  for (let o of $J.iter(others)) {
    $J.m(res, "add", o);
  }
  return $J.m(res, "toArray", new Array(0).fill(null));
}

function elementsToExtensions(src, extensions, version, ...names) {
  names = $J.varargs(names);
  elementsToExtensionsForPath(src, src.fhirType(), extensions, version, names);
}

function elementsToExtensionsForPath(src, path, extensions, version, ...names) {
  names = $J.varargs(names);
  for (let name of $J.iter(names)) {
    let p = src.getChildByName(name);
    if (p == null) {
      throw new $J.FHIRException((("Unknown element " + src.fhirType()) + ".") + name);
    }
    let url$ = url(path, version, name);
    for (let v of $J.iter(p.getValues())) {
      addR4Extension(extensions, url$, v);
    }
  }
}

function addR4Extension(extensions, url$, v) {
  if ($J.m(v, "isEmpty")) {
    return;
  }
  if ($J.isInstance(v, 'r6', 'Enumeration')) {
    let code = $J.prim('r4', 'code', v.primitiveValue());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(v, code);
    $J.m(extensions, "add", $J.construct('r4', 'Extension', null, url$, code));
  } else if ($J.isInstance(v, 'r6', 'Resource')) {
    throw new $J.FHIRException((("Unable to carry a resource (" + v.fhirType()) + ") in the R4 extension ") + url$);
  } else if (CrossVersionDatatype40_N.isR4Type(v)) {
    $J.m(extensions, "add", $J.construct('r4', 'Extension', null, url$, $J.context('40_N').getVersionConvertor_40_N().convertType(v)));
  } else if (v.isPrimitive()) {
    let str = $J.prim('r4', 'string', v.primitiveValue());
    $J.context('40_N').getVersionConvertor_40_N().copyElement(v, str);
    str.addExtension(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, $J.prim('r4', 'code', v.fhirType()));
    $J.m(extensions, "add", $J.construct('r4', 'Extension', null, url$, str));
  } else {
    let ext = CrossVersionDatatype40_N.convertToExtension(url$, v);
    if (!$J.m(v.fhirType(), "contains", ".")) {
      ext.addExtension(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, $J.prim('r4', 'code', v.fhirType()));
    }
    $J.m(extensions, "add", ext);
  }
}

function extraValuesToR4(src, name, tgtExtensions) {
  valuesToR4(src, name, 1, tgtExtensions);
}

function valuesToR4(src, name, from, tgtExtensions) {
  let p = src.getChildByName(name);
  if ((p == null) || ($J.m(p.getValues(), "size") <= from)) {
    return;
  }
  let path = src.fhirType();
  let url$ = url(path, inR5(path, name) ? "5.0" : "6.0", name);
  for (let v of $J.iter($J.m(p.getValues(), "subList", from, $J.m(p.getValues(), "size")))) {
    addR4Extension(tgtExtensions, url$, v);
  }
}

function extraValuesToR6(srcExtensions, tgt, name, tgtExtensions) {
  let path = tgt.fhirType();
  let version = inR5(path, name) ? "5.0" : "6.0";
  let url$ = url(path, version, name);
  extensionsToElementsForPath(srcExtensions, tgt, path, version, name);
  $J.m(tgtExtensions, "removeIf", (e) => $J.m(url$, "equals", e.getUrl()));
}

function extensionsToElements(extensions, tgt, version, ...names) {
  names = $J.varargs(names);
  extensionsToElementsForPath(extensions, tgt, tgt.fhirType(), version, names);
}

function extensionsToElementsForPath(extensions, tgt, path, version, ...names) {
  names = $J.varargs(names);
  for (let name of $J.iter(names)) {
    let p = tgt.getChildByName(name);
    if (p == null) {
      throw new $J.FHIRException((("Unknown element " + tgt.fhirType()) + ".") + name);
    }
    let url$ = url(path, version, name);
    for (let ext of $J.iter(extensions)) {
      if ($J.m(url$, "equals", ext.getUrl())) {
        let type = ext.hasValue() ? ext.getValue().getExtensionString(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE) : ext.getExtensionString(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE);
        if (ext.hasValue() && (type != null)) {
          let v = $J.createType('r6', type);
          $J.context('40_N').getVersionConvertor_40_N().copyElement(ext.getValue(), v, VersionConvertorConstants.EXT_ORIGINAL_DATATYPE);
          ($J.cast(v, 'r6', 'PrimitiveType')).setValueAsString(ext.getValue().primitiveValue());
          tgt.setProperty(p.getName(), v);
        } else if (ext.hasValue()) {
          tgt.setProperty(p.getName(), $J.context('40_N').getVersionConvertor_40_N().convertType(ext.getValue()));
        } else if (type != null) {
          let v = $J.createType('r6', type);
          CrossVersionDatatype40_N.populateDatatype(ext, v, VersionConvertorConstants.EXT_ORIGINAL_DATATYPE);
          tgt.setProperty(p.getName(), v);
        } else {
          CrossVersionDatatype40_N.populateDatatype(ext, CrossVersionDatatype40_N.addChild(tgt, name));
        }
      }
    }
  }
}

function newElementsToR4(src, tgt, tgtExtensions, ...handled$) {
  handled$ = $J.varargs(handled$);
  if ($J.isInstance(src, 'r6', 'Extension')) {
    return;
  }
  let path = src.fhirType();
  for (let p of $J.iter(src.getChildren())) {
    let name = $J.m(p.getName(), "replace", "[x]", "");
    if ((((!p.hasValues() || $J.Utilities.existsInList(name, handled$)) || isBaseElement(name)) || isHandled(path, name)) || (r4Child(tgt, name) != null)) {
      continue;
    }
    if ($J.m("versionAlgorithm", "equals", name)) {
      if ($J.m(tgtExtensions, "stream").noneMatch((e) => $J.m(VersionConvertorConstants.EXT_VERSION_ALGORITHM, "equals", e.getUrl()))) {
        $J.m(tgtExtensions, "add", $J.construct('r4', 'Extension', null, VersionConvertorConstants.EXT_VERSION_ALGORITHM, $J.context('40_N').getVersionConvertor_40_N().convertType($J.m(p.getValues(), "get", 0))));
      }
      continue;
    }
    let version = inR5(path, name) ? "5.0" : "6.0";
    let u = url(path, version, name);
    if ($J.m(tgtExtensions, "stream").noneMatch((e) => $J.m(u, "equals", e.getUrl()))) {
      elementsToExtensionsForPath(src, path, tgtExtensions, version, name);
    }
  }
}

function newElementsToR6(srcExtensions, tgt, tgtExtensions) {
  let path = tgt.fhirType();
  let va = tgt.getChildByName("versionAlgorithm");
  if (va != null) {
    for (let ext of $J.iter(srcExtensions)) {
      if (($J.m(VersionConvertorConstants.EXT_VERSION_ALGORITHM, "equals", ext.getUrl()) && ext.hasValue()) && !va.hasValues()) {
        tgt.setProperty("versionAlgorithm[x]", $J.context('40_N').getVersionConvertor_40_N().convertType(ext.getValue()));
      }
    }
    $J.m(tgtExtensions, "removeIf", (e) => $J.m(VersionConvertorConstants.EXT_VERSION_ALGORITHM, "equals", e.getUrl()));
  }
  for (let version of $J.iter(["5.0", "6.0"])) {
    let prefix = ((("http://hl7.org/fhir/" + version) + "/StructureDefinition/extension-") + path) + ".";
    let names = new $J.JSet();
    for (let ext of $J.iter(srcExtensions)) {
      if (((ext.getUrl() != null) && ext.getUrl().startsWith(prefix)) && !$J.m(ext.getUrl().substring($J.m(prefix, "length")), "contains", ".")) {
        $J.m(names, "add", ext.getUrl().substring($J.m(prefix, "length")));
      }
    }
    if ($J.m("5.0", "equals", version) && !$J.m(path, "contains", ".")) {
      for (let e of $J.iter($J.m(R4_CORE_EXTENSIONS, "entrySet"))) {
        if ($J.m(srcExtensions, "stream").anyMatch((x) => $J.m(e.getValue(), "equals", x.getUrl()))) {
          $J.m(names, "add", e.getKey());
        }
      }
    }
    for (let name of $J.iter(names)) {
      let p = tgt.getChildByName(name);
      if ((p == null) || isHandled(path, name)) {
        continue;
      }
      if (!p.hasValues()) {
        extensionsToElementsForPath(srcExtensions, tgt, path, version, name);
      }
      let u = url(path, version, name);
      $J.m(tgtExtensions, "removeIf", (e) => $J.m(u, "equals", e.getUrl()));
    }
  }
}

function handled(path, ...names) {
  names = $J.varargs(names);
  $J.m(HANDLED, "put", path, new $J.JSet($J.iter($J.Arrays.asList(names))));
}

function isHandled(path, name) {
  return $J.m(HANDLED, "containsKey", path) && $J.m($J.m(HANDLED, "get", path), "contains", name);
}

function isBaseElement(name) {
  return $J.Utilities.existsInList(name, "id", "meta", "implicitRules", "language", "text", "contained", "extension", "modifierExtension");
}

function inR5(path, name) {
  return $J.m(R5_ELEMENTS, "computeIfAbsent", (path + ".") + name, (k) => { try {   let parts = $J.Utilities.simpleSplit(path, ".");   let b = $J.createResourceOrType('r5', parts[0]);   for (let i = 1; i < parts.length; i++) {     if (b.getChildByName(parts[i]) == null) {       return false;     }     b = b.makeProperty($J.m(parts[i], "hashCode"), parts[i]);   }   return b.getChildByName(name) != null; } catch ($e) {   if ($J.isException($e, ["Exception"])) {     return false;   } else {     throw $e;   } } });
}

function r4ElementsToExtensions(src, path, extensions, ...names) {
  names = $J.varargs(names);
  for (let name of $J.iter(names)) {
    let p = r4Child(src, name);
    if (p == null) {
      throw new $J.FHIRException((("Unknown element " + src.fhirType()) + ".") + name);
    }
    let url$ = url(path, "4.0", name);
    for (let v of $J.iter(p.getValues())) {
      if ($J.m(v, "isEmpty")) {
        continue;
      }
      if ($J.isInstance(v, 'r4', 'Enumeration')) {
        let code = $J.prim('r6', 'code', v.primitiveValue());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(v, code);
        $J.m(extensions, "add", $J.construct('r6', 'Extension', null, url$, code));
      } else if (($J.isInstance(v, 'r4', 'Type')) && hasR6Type(v.fhirType())) {
        $J.m(extensions, "add", $J.construct('r6', 'Extension', null, url$, $J.context('40_N').getVersionConvertor_40_N().convertType(v)));
      } else {
        let ext = CrossVersionDatatype40_N.convertR4ElementToExtension(url$, v);
        if (!$J.m(v.fhirType(), "contains", ".")) {
          ext.addExtension(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, $J.prim('r6', 'code', v.fhirType()));
        }
        $J.m(extensions, "add", ext);
      }
    }
  }
}

function extensionsToR4Elements(extensions, tgt, path, ...names) {
  names = $J.varargs(names);
  for (let name of $J.iter(names)) {
    let url$ = url(path, "4.0", name);
    for (let ext of $J.iter(extensions)) {
      if ($J.m(url$, "equals", ext.getUrl())) {
        let p = r4Child(tgt, name);
        let type = ext.getExtensionString(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE);
        if (ext.hasValue()) {
          tgt.setProperty((p == null) ? name : p.getName(), $J.context('40_N').getVersionConvertor_40_N().convertType(ext.getValue()));
        } else if (type != null) {
          let v = $J.createType('r4', type);
          let copy = $J.create('r6', 'Extension');
          copy.setId(ext.getId());
          for (let sub of $J.iter(ext.getExtensionList())) {
            if (!$J.m(VersionConvertorConstants.EXT_ORIGINAL_DATATYPE, "equals", sub.getUrl())) {
              copy.addExtension(sub);
            }
          }
          CrossVersionDatatype40_N.populateR4Element(copy, v);
          tgt.setProperty((p == null) ? name : p.getName(), v);
        } else {
          CrossVersionDatatype40_N.populateR4Element(ext, tgt.addChild(name));
        }
      }
    }
  }
}

function copySameElements$1(src, tgt, ...names) {
  names = $J.varargs(names);
  for (let name of $J.iter(names)) {
    let p = r4Child(src, name);
    if (p == null) {
      throw new $J.FHIRException((("Unknown element " + src.fhirType()) + ".") + name);
    }
    for (let v of $J.iter(p.getValues())) {
      if ($J.isInstance(v, 'r4', 'Enumeration')) {
        let code = $J.prim('r6', 'code', v.primitiveValue());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(v, code);
        tgt.setProperty(p.getName(), code);
      } else {
        tgt.setProperty(p.getName(), $J.context('40_N').getVersionConvertor_40_N().convertType(v));
      }
    }
  }
}

function copySameElements$2(src, tgt, ...names) {
  names = $J.varargs(names);
  for (let name of $J.iter(names)) {
    let p = src.getChildByName(name);
    if (p == null) {
      throw new $J.FHIRException((("Unknown element " + src.fhirType()) + ".") + name);
    }
    for (let v of $J.iter(p.getValues())) {
      if ($J.isInstance(v, 'r6', 'Enumeration')) {
        let code = $J.prim('r4', 'code', v.primitiveValue());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(v, code);
        tgt.setProperty(name, code);
      } else {
        tgt.setProperty(name, $J.context('40_N').getVersionConvertor_40_N().convertType(v));
      }
    }
  }
}

function copySameElements(...a) {
  if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Base')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Base'))) {
    return copySameElements$1(...a);
  }
  if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Base')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Base'))) {
    return copySameElements$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of copySameElements for ' + $J.describeArgs(a));
}
function choiceToR6(src, srcExtensions, path, name, tgt, tgtExtensions) {
  let url5 = url(path, "5.0", name);
  $J.m(tgtExtensions, "removeIf", (e) => $J.m(url5, "equals", e.getUrl()));
  let p = r4Child(src, name);
  if ((p != null) && p.hasValues()) {
    let v = $J.m(p.getValues(), "get", 0);
    if (allows$1(tgt.getChildByName(name), v.fhirType()) && hasR6Type(v.fhirType())) {
      tgt.setProperty(name + "[x]", $J.context('40_N').getVersionConvertor_40_N().convertType(v));
    } else {
      r4ElementsToExtensions(src, path, tgtExtensions, name);
    }
  }
  extensionsToElementsForPath(srcExtensions, tgt, path, "5.0", name);
}

function choiceToR4(src, srcExtensions, path, name, tgt, tgtExtensions) {
  let url4 = url(path, "4.0", name);
  $J.m(tgtExtensions, "removeIf", (e) => $J.m(url4, "equals", e.getUrl()));
  let p = src.getChildByName(name);
  if ((p != null) && p.hasValues()) {
    let v = $J.m(p.getValues(), "get", 0);
    let tp = r4Child(tgt, name);
    if (((tp != null) && allows$2(tp.getTypeCode(), v.fhirType())) && CrossVersionDatatype40_N.isR4Type(v)) {
      tgt.setProperty(name + "[x]", $J.context('40_N').getVersionConvertor_40_N().convertType(v));
    } else {
      elementsToExtensionsForPath(src, path, tgtExtensions, "5.0", name);
    }
  }
  extensionsToR4Elements(srcExtensions, tgt, path, name);
}

function toR4Code(src, tgt, path, name) {
  if (tgt == null) {
    return null;
  }
  let url4 = url(path, "4.0", name);
  let url6 = url(path, "6.0", name);
  if (tgt.hasExtension(url4)) {
    tgt.setValueAsString(tgt.getExtensionByUrl(url4).getValue().primitiveValue());
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url4, "equals", e.getUrl()));
  } else if ((((src != null) && (src.getValue() != null)) && isNull(tgt.getValue())) && !tgt.hasExtension(url6)) {
    tgt.setValue(null);
    tgt.addExtension(url6, $J.prim('r4', 'code', src.getValueAsString()));
  }
  return tgt;
}

function toR6Code(src, tgt, path, name) {
  if (tgt == null) {
    return null;
  }
  let url4 = url(path, "4.0", name);
  let url6 = url(path, "6.0", name);
  if (tgt.hasExtension(url6)) {
    tgt.setValueAsString(tgt.getExtensionByUrl(url6).getValue().primitiveValue());
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url6, "equals", e.getUrl()));
  } else if (((((src != null) && (src.getValue() != null)) && !isNull(src.getValue())) && isNull(tgt.getValue())) && !tgt.hasExtension(url4)) {
    tgt.setValue(null);
    tgt.addExtension(url4, $J.prim('r6', 'code', src.getValueAsString()));
  }
  return tgt;
}

function copyCodeToR4(src, tgt, path, name) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  let url4 = url(path, "4.0", name);
  let url6 = url(path, "6.0", name);
  if (tgt.hasExtension(url4)) {
    tgt.setValueAsString(tgt.getExtensionByUrl(url4).getValue().primitiveValue());
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url4, "equals", e.getUrl()));
  } else if (src.getValue() != null) {
    if (Utilities40_N.canHoldR4(tgt, src.getValueAsString())) {
      tgt.setValueAsString(src.getValueAsString());
    } else {
      tgt.addExtension(url6, $J.prim('r4', 'code', src.getValueAsString()));
    }
  }
}

function copyCodeToR6(src, tgt, path, name) {
  $J.context('40_N').getVersionConvertor_40_N().copyElement(src, tgt);
  let url4 = url(path, "4.0", name);
  let url6 = url(path, "6.0", name);
  if (tgt.hasExtension(url6)) {
    tgt.setValueAsString(tgt.getExtensionByUrl(url6).getValue().primitiveValue());
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url6, "equals", e.getUrl()));
  } else if (src.getValue() != null) {
    if (Utilities40_N.canHoldR6(tgt, src.getValueAsString())) {
      tgt.setValueAsString(src.getValueAsString());
    } else {
      tgt.addExtension(url4, $J.prim('r6', 'code', src.getValueAsString()));
    }
  }
}

function isNull(e) {
  return (e == null) || $J.m("NULL", "equals", $J.m(e, "name"));
}

function keepR4Code(src, tgt, regenerated, url$) {
  if ((((src != null) && src.hasValue()) && (tgt != null)) && ((regenerated == null) || !$J.m(src.getValueAsString(), "equals", regenerated.getValueAsString()))) {
    tgt.addExtension(url$, $J.prim('r6', 'code', src.getValueAsString()));
  }
}

function restoreR4Code(tgt, url$) {
  if ((tgt != null) && tgt.hasExtension(url$)) {
    tgt.setValueAsString(tgt.getExtensionByUrl(url$).getValue().primitiveValue());
    $J.m(tgt.getExtension(), "removeIf", (e) => $J.m(url$, "equals", e.getUrl()));
  }
}

function allows$1(p, type) {
  return (p != null) && allows$2(p.getTypeCode(), type);
}

function allows$2(typeCode, type) {
  if (typeCode == null) {
    return false;
  }
  for (let t of $J.iter($J.Utilities.simpleSplit(typeCode, "|"))) {
    t = t.trim();
    if ($J.m(t, "contains", "(")) {
      t = t.substring(0, $J.m(t, "indexOf", "("));
    }
    if ((($J.m(t, "equals", type) || $J.m(t, "equals", "*")) || ($J.m(t, "equals", "Quantity") && isQuantity(type))) || (isQuantityProfile(t) && isQuantityProfile(type))) {
      return true;
    }
  }
  return false;
}

function allows(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], null, 'Property')) && (a[1] == null || typeof a[1] === 'string')) {
    return allows$1(...a);
  }
  if (a.length === 2 && (a[0] == null || typeof a[0] === 'string') && (a[1] == null || typeof a[1] === 'string')) {
    return allows$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of allows for ' + $J.describeArgs(a));
}
function isQuantityProfile(type) {
  return $J.Utilities.existsInList(type, "Quantity", "SimpleQuantity", "MoneyQuantity");
}

function isQuantity(type) {
  return $J.Utilities.existsInList(type, "SimpleQuantity", "MoneyQuantity", "Age", "Count", "Distance", "Duration");
}

function hasR6Type(type) {
  return !$J.Utilities.existsInList(type, "ProdCharacteristic", "SubstanceAmount", "MarketingStatus", "Population", "Contributor");
}

function r4Child(b, name) {
  let p = b.getChildByName(name);
  return (p != null) ? p : b.getChildByName(name + "[x]");
}

Object.assign(module.exports, {
  R5_METADATA,
  R4_CORE_EXTENSIONS,
  HANDLED,
  R5_ELEMENTS,
  url,
  urls,
  elementsToExtensions,
  elementsToExtensionsForPath,
  addR4Extension,
  extraValuesToR4,
  valuesToR4,
  extraValuesToR6,
  extensionsToElements,
  extensionsToElementsForPath,
  newElementsToR4,
  newElementsToR6,
  handled,
  isHandled,
  isBaseElement,
  inR5,
  r4ElementsToExtensions,
  extensionsToR4Elements,
  copySameElements,
  copySameElements$1,
  copySameElements$2,
  choiceToR6,
  choiceToR4,
  toR4Code,
  toR6Code,
  copyCodeToR4,
  copyCodeToR6,
  isNull,
  keepR4Code,
  restoreR4Code,
  allows,
  allows$1,
  allows$2,
  isQuantityProfile,
  isQuantity,
  hasR6Type,
  r4Child
});
