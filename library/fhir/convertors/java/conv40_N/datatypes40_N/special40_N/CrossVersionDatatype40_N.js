//
// Generated from conv40_N/datatypes40_N/special40_N/CrossVersionDatatype40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const Extension40_N = require('./Extension40_N');
const Utilities40_N = require('../Utilities40_N');

const MODIFIER = "modifierExtension";

function isR4Type(value) {
  if (!($J.isInstance(value, 'r6', 'DataType'))) {
    return false;
  }
  let t = value.fhirType();
  if ((t == null) || $J.m(t, "contains", ".")) {
    return false;
  }
  return Utilities40_N.canHoldR4($J.enumeration('r4', 'org.hl7.fhir.r4.model.Enumerations.FHIRDefinedType'), t);
}

function addModifierExtension$1(tgt, ext) {
  if ($J.isInstance(tgt, 'r6', 'BackboneElement')) {
    ($J.cast(tgt, 'r6', 'BackboneElement')).addModifierExtension(ext);
  } else if ($J.isInstance(tgt, 'r6', 'BackboneType')) {
    ($J.cast(tgt, 'r6', 'BackboneType')).addModifierExtension(ext);
  } else if ($J.isInstance(tgt, 'r6', 'DomainResource')) {
    ($J.cast(tgt, 'r6', 'DomainResource')).addModifierExtension(ext);
  } else {
    throw new $J.FHIRException(("A modifier extension on " + tgt.fhirType()) + ", which can't have one");
  }
}

function addModifierExtension$2(tgt, ext) {
  if ($J.isInstance(tgt, 'r4', 'BackboneElement')) {
    ($J.cast(tgt, 'r4', 'BackboneElement')).addModifierExtension(ext);
  } else if ($J.isInstance(tgt, 'r4', 'BackboneType')) {
    ($J.cast(tgt, 'r4', 'BackboneType')).addModifierExtension(ext);
  } else if ($J.isInstance(tgt, 'r4', 'DomainResource')) {
    ($J.cast(tgt, 'r4', 'DomainResource')).addModifierExtension(ext);
  } else {
    throw new $J.FHIRException(("A modifier extension on " + tgt.fhirType()) + ", which can't have one");
  }
}

function addModifierExtension(...a) {
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Base')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Extension'))) {
    return addModifierExtension$1(...a);
  }
  if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Base')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Extension'))) {
    return addModifierExtension$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of addModifierExtension for ' + $J.describeArgs(a));
}
function convertToExtension(url, src) {
  let tgt = $J.construct('r4', 'Extension', null, url);
  populateExtension(src, tgt);
  return tgt;
}

function populateExtension(src, tgt) {
  if ((($J.isInstance(src, 'r6', 'Element')) && (src).hasId()) && !tgt.hasId()) {
    tgt.setId((src).getId());
  }
  for (let p of $J.iter(src.getChildren())) {
    let name = p.getName();
    if ($J.m("id", "equals", name)) {
      continue;
    }
    let choice = name.endsWith("[x]");
    if (choice) {
      name = name.substring(0, $J.m(name, "length") - 3);
    }
    for (let v of $J.iter(p.getValues())) {
      if ($J.m("modifierExtension", "equals", name)) {
        tgt.addExtension().setUrl(MODIFIER).addExtension(Extension40_N.convertExtension$2($J.cast(v, 'r6', 'Extension')));
      } else if ($J.m("extension", "equals", name)) {
        tgt.addExtension(Extension40_N.convertExtension$2($J.cast(v, 'r6', 'Extension')));
      } else if ($J.isInstance(v, 'r6', 'Enumeration')) {
        let code = $J.prim('r4', 'code', v.primitiveValue());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(v, code);
        tgt.addExtension(name, code);
      } else if ($J.isInstance(v, 'r6', 'Resource')) {
        throw new $J.FHIRException(((("Unable to carry the resource in " + src.fhirType()) + ".") + name) + " in an R4 extension");
      } else if (isR4Type(v)) {
        tgt.addExtension(name, $J.context('40_N').getVersionConvertor_40_N().convertType(v));
      } else if (v.isPrimitive()) {
        let str = $J.prim('r4', 'string', v.primitiveValue());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(v, str);
        tgt.addExtension(choice ? (name + $J.Utilities.capitalize(v.fhirType())) : name, str);
      } else {
        let sub = tgt.addExtension().setUrl(choice ? (name + $J.Utilities.capitalize(v.fhirType())) : name);
        populateExtension(v, sub);
      }
    }
  }
}

function convertFromExtension(src, type, ...urlsToIgnore) {
  urlsToIgnore = $J.varargs(urlsToIgnore);
  let tgt = $J.support('r6', 'Factory').create(type);
  populateDatatype(src, tgt, urlsToIgnore);
  return tgt;
}

function addChild(tgt, name) {
  try {
    return tgt.addChild(name);
  } catch ($e) {
    if ($J.isException($e, ["FHIRException"])) {
      return tgt.makeProperty(name);
    } else {
      throw $e;
    }
  }
}

function choiceProperty(tgt, url) {
  for (let p of $J.iter(tgt.getChildren())) {
    let n = p.getName();
    if (((n.endsWith("[x]") && url.startsWith(n.substring(0, $J.m(n, "length") - 3))) && ($J.m(url, "length") > ($J.m(n, "length") - 3))) && $J.Character.isUpperCase(url.charAt($J.m(n, "length") - 3))) {
      return p;
    }
  }
  return null;
}

function choiceValue(type, v) {
  type = $J.Character.toLowerCase(type.charAt(0)) + type.substring(1);
  if (($J.isInstance(v, 'r6', 'StringType')) && !$J.m(type, "equals", "string")) {
    try {
      let t = $J.createType('r6', type);
      if ($J.isInstance(t, 'r6', 'PrimitiveType')) {
        ($J.cast(t, 'r6', 'PrimitiveType')).setValueAsString(v.primitiveValue());
        if (v.hasId()) {
          t.setId(v.getId());
        }
        $J.m(t.getExtension(), "addAll", v.getExtension());
        return t;
      }
    } catch ($e) {
      if ($J.isException($e, ["Exception"])) {
        // (nothing - as in the Java)
      } else {
        throw $e;
      }
    }
  }
  return v;
}

function populateDatatype(src, tgt, ...urlsToIgnore) {
  urlsToIgnore = $J.varargs(urlsToIgnore);
  let ignore = $J.Arrays.asList(urlsToIgnore);
  if (src.hasId() && ($J.isInstance(tgt, 'r6', 'Element'))) {
    (tgt).setId(src.getId());
  }
  for (let sub of $J.iter(src.getExtension())) {
    let url = sub.getUrl();
    if ((url == null) || $J.m(ignore, "contains", url)) {
      continue;
    }
    if ($J.Utilities.isAbsoluteUrl(url)) {
      (tgt).addExtension(Extension40_N.convertExtension$1(sub));
    } else if ($J.m(MODIFIER, "equals", url)) {
      for (let m of $J.iter(sub.getExtension())) {
        addModifierExtension$1(tgt, Extension40_N.convertExtension$1(m));
      }
    } else if (sub.hasValue()) {
      let v = $J.context('40_N').getVersionConvertor_40_N().convertType(sub.getValue());
      let p = tgt.getChildByName(url);
      let cp = (p == null) ? choiceProperty(tgt, url) : null;
      if (cp != null) {
        tgt.setProperty(cp.getName(), choiceValue(url.substring($J.m(cp.getName(), "length") - 3), v));
      } else {
        tgt.setProperty((p == null) ? url : p.getName(), v);
      }
    } else {
      populateDatatype(sub, addChild(tgt, url));
    }
  }
}

function convertR4ElementToExtension(url, src) {
  let tgt = $J.create('r6', 'Extension').setUrl(url);
  populateR6Extension(src, tgt);
  return tgt;
}

function populateR6Extension(src, tgt) {
  if (($J.isInstance(src, 'r4', 'Element')) && (src).hasId()) {
    tgt.setId((src).getId());
  }
  for (let p of $J.iter(src.children())) {
    let name = p.getName();
    if ($J.m("id", "equals", name)) {
      continue;
    }
    let choice = name.endsWith("[x]");
    if (choice) {
      name = name.substring(0, $J.m(name, "length") - 3);
    }
    for (let v of $J.iter(p.getValues())) {
      if ($J.m("modifierExtension", "equals", name)) {
        let m = $J.create('r6', 'Extension').setUrl(MODIFIER);
        m.addExtension(Extension40_N.convertExtension$1($J.cast(v, 'r4', 'Extension')));
        tgt.addExtension(m);
      } else if ($J.m("extension", "equals", name)) {
        tgt.addExtension(Extension40_N.convertExtension$1($J.cast(v, 'r4', 'Extension')));
      } else if ($J.isInstance(v, 'r4', 'Enumeration')) {
        let code = $J.prim('r6', 'code', v.primitiveValue());
        $J.context('40_N').getVersionConvertor_40_N().copyElement(v, code);
        tgt.addExtension(name, code);
      } else if (($J.isInstance(v, 'r4', 'Type')) && !$J.m(v.fhirType(), "contains", ".")) {
        tgt.addExtension(name, $J.context('40_N').getVersionConvertor_40_N().convertType(v));
      } else {
        let sub = $J.create('r6', 'Extension').setUrl(choice ? (name + $J.Utilities.capitalize(v.fhirType())) : name);
        populateR6Extension(v, sub);
        tgt.addExtension(sub);
      }
    }
  }
}

function populateR4Element(src, tgt) {
  if (src.hasId() && ($J.isInstance(tgt, 'r4', 'Element'))) {
    (tgt).setId(src.getId());
  }
  for (let sub of $J.iter(src.getExtensionList())) {
    let url = sub.getUrl();
    if (url == null) {
      continue;
    }
    if ($J.Utilities.isAbsoluteUrl(url)) {
      (tgt).addExtension(Extension40_N.convertExtension$2(sub));
    } else if ($J.m(MODIFIER, "equals", url)) {
      for (let m of $J.iter(sub.getExtensionList())) {
        addModifierExtension$2(tgt, Extension40_N.convertExtension$2(m));
      }
    } else if (sub.hasValue()) {
      tgt.setProperty(r4PropertyName(tgt, url), $J.context('40_N').getVersionConvertor_40_N().convertType(sub.getValue()));
    } else {
      populateR4Element(sub, tgt.addChild(url));
    }
  }
}

function r4PropertyName(tgt, name) {
  for (let p of $J.iter(tgt.children())) {
    if ($J.m(p.getName(), "equals", name) || $J.m(p.getName(), "equals", name + "[x]")) {
      return p.getName();
    }
  }
  return name;
}

Object.assign(module.exports, {
  MODIFIER,
  isR4Type,
  addModifierExtension,
  addModifierExtension$1,
  addModifierExtension$2,
  convertToExtension,
  populateExtension,
  convertFromExtension,
  addChild,
  choiceProperty,
  choiceValue,
  populateDatatype,
  convertR4ElementToExtension,
  populateR6Extension,
  populateR4Element,
  r4PropertyName
});
