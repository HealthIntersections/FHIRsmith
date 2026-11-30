//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The Java convertors' reflective access to the object models (Base.getChildren(),
 * getChildByName(), setProperty(), addChild(), fhirType()), over FHIR JSON and a type model
 * (library/fhir/fhir-model.js). An object is always given with its key in the model: its type,
 * or for a backbone element, the path the model has it at (see conversion-models typeKey).
 *
 * Values are typed values, { type, v } (see conversion-support): type is the FHIR type, or for a
 * backbone element, its key (as Java's fhirType() is its path).
 *
 * @module library/fhir/convertors/model-access
 */

const {
  FHIRException, getPrimitive, getPrimitives, setPrimitive, addPrimitive, getList, isPrimitiveType, capitalize, isEmpty, hasPrimitive
} = require('./conversion-support');

/** An element of a type, by name (value or value[x] for a choice), or null: Java getChildByName */
function childByName(model, key, name) {
  if (!key) {
    return null;
  }
  return model.element(key, name.endsWith('[x]') ? name.substring(0, name.length - 3) : name);
}

/** The element's name as Java's Property.getName() has it (value[x] for a choice) */
function propertyName(el) {
  return el.choice ? el.name + '[x]' : el.name;
}

/** Whether a type is a primitive type in a model */
function primitiveIn(model, type) {
  return model.isPrimitive(type) || type === 'xhtml';
}

/** The type a value of an element is (as fhirType()): the type, or a backbone element's key */
function valueType(model, el, type, v) {
  if (primitiveIn(model, type)) {
    return type;
  }
  const k = model.kindOf(el, type);
  if (k.kind === 'resource') {
    return v && v.resourceType ? v.resourceType : type;
  }
  if (k.kind === 'complex') {
    return k.key;
  }
  return type;
}

/** The values of an element of obj, as typed values (Java Property.getValues()) */
function valuesOf(model, key, obj, el) {
  const res = [];
  if (!obj || !el) {
    return res;
  }
  for (const f of el.forms) {
    const type = f.type;
    if (type && primitiveIn(model, type)) {
      const hs = el.array ? getPrimitives(obj, f.json) : [getPrimitive(obj, f.json)].filter(h => h);
      for (const h of hs) {
        res.push({ type, v: h });
      }
    } else {
      for (const v of getList(obj, f.json)) {
        res.push({ type: valueType(model, el, type, v), v });
      }
    }
  }
  return res;
}

/** The elements of obj with their values (Java getChildren()), in the model's order */
function children(model, key, obj) {
  const t = model.type(key);
  if (!t) {
    throw new FHIRException(`Unknown type ${key}`);
  }
  return t.list.map(el => ({ el, name: propertyName(el), values: valuesOf(model, key, obj, el) }));
}

/** Whether a typed value has content */
function hasContent(tv) {
  return isPrimitiveType(tv.type) ? hasPrimitive(tv.v) : !isEmpty(tv.v);
}

/**
 * Java setProperty(name, value): set (or add to, if it repeats) an element of obj. For a choice,
 * the value's type says which; any other value the choice had goes
 */
function setProperty(model, key, obj, name, tv) {
  const el = childByName(model, key, name);
  if (!el) {
    throw new FHIRException(`Attempt to set unknown property ${name} on ${key}`);
  }
  if (!tv) {
    return;
  }
  let json = el.name;
  if (el.choice) {
    if (!el.array) {
      for (const f of el.forms) {
        delete obj[f.json];
        delete obj[f.ext];
      }
    }
    json = el.name + capitalize(tv.type);
  }
  if (isPrimitiveType(tv.type)) {
    if (el.array) {
      addPrimitive(obj, json, tv.v);
    } else {
      setPrimitive(obj, json, tv.v);
    }
  } else if (tv.v !== null && tv.v !== undefined && Object.keys(tv.v).length > 0) {
    if (el.array) {
      (obj[json] || (obj[json] = [])).push(tv.v);
    } else {
      obj[json] = tv.v;
    }
  }
}

/**
 * Java addChild(name) / makeProperty(name): a new (empty) value of a complex element, attached
 * to obj. Returns { obj, key }: the new object and its key in the model. As it's empty, it's
 * only kept if something is put in it (see prune)
 */
function addChild(model, key, obj, name) {
  const el = childByName(model, key, name);
  if (!el) {
    throw new FHIRException(`Attempt to add unknown property ${name} to ${key}`);
  }
  if (el.choice) {
    throw new FHIRException(`Cannot call addChild on a choice element (${key}.${name})`);
  }
  const type = el.types[0];
  if (type && primitiveIn(model, type)) {
    throw new FHIRException(`Cannot call addChild on a primitive element (${key}.${name})`);
  }
  const k = model.kindOf(el, type);
  const child = {};
  if (el.array) {
    (obj[el.name] || (obj[el.name] = [])).push(child);
  } else {
    obj[el.name] = child;
  }
  return { obj: child, key: k.key || type, parent: obj, name: el.name };
}

/** Remove a child made by addChild if nothing was put in it */
function prune(made) {
  if (Object.keys(made.obj).length > 0) {
    return;
  }
  const v = made.parent[made.name];
  if (Array.isArray(v)) {
    const i = v.indexOf(made.obj);
    if (i >= 0) {
      v.splice(i, 1);
    }
    if (v.length === 0) {
      delete made.parent[made.name];
    }
  } else if (v === made.obj) {
    delete made.parent[made.name];
  }
}

/** The type codes of an element, as Java's Property.getTypeCode() lists them */
function typeCodes(el) {
  return el ? el.types : [];
}

module.exports = { childByName, propertyName, valuesOf, children, setProperty, addChild, prune, typeCodes, hasContent, primitiveIn };
