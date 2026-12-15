const {getValuePrimitive} = require("../../library/utils/utilities");
const {Issue} = require("./operation-outcome");
const { STORED_CONCEPTS } = require("./stored-concepts");

// the resources checkNoModifiersAnywhere has found none in
const checkedAnywhere = new WeakSet();

// the only implicit rules the server understands: a resource converted from another FHIR version
// that left out a code the other version requires
const IMPLICIT_RULES_UNDERSTOOD = 'https://hl7.org/fhir/implicit-rules/omitted-mandatory-interversion-code';

const Extensions = {

  list(object, url) {
    if (object.extension) {
      let res = [];
      for (let extension of object.extension) {
        if (extension.url === url) {
          res.push(extension);
        }
      }
      return res;
    } else {
      return [];
    }
  },

  /**
   * A resource with implicit rules: the rules may change what everything in it means, and the
   * server understands only one set of them (IMPLICIT_RULES_UNDERSTOOD), so a resource with any
   * other can't be used: refused (422), like a resource with a modifier extension the server
   * doesn't understand. Contained resources aren't checked here: each is checked when it's used.
   * @param {Object} resource - the resource (or its wrapper, with jsonObj)
   * @param {string} msgId - the message id (e.g. VALUESET_IMPLICIT_RULES_UNKNOWN)
   * @param {string} kind - for the message: e.g. 'value set'
   * @param {string} id - for the message: the resource's url|version
   */
  checkNoImplicitRules(resource, msgId, kind, id) {
    if (!resource) {
      return;
    }
    const obj = resource.jsonObj || resource;
    if (obj.implicitRules && obj.implicitRules !== IMPLICIT_RULES_UNDERSTOOD) {
      const type = obj.resourceType || 'Resource';
      throw new Issue('error', 'business-rule', type + '.implicitRules', msgId,
        `The ${kind} ${id || ''} can't be processed: it has implicit rules that aren't understood (${obj.implicitRules})`,
        'vs-invalid', 422).handleAsOO(422);
    }
  },

  /**
   * The request's Parameters resource, checked for implicit rules: the server understands only
   * IMPLICIT_RULES_UNDERSTOOD, and implicit rules may change what the parameters mean, so the
   * request can't be done as asked (400)
   * @param {Object} params - the Parameters resource
   */
  checkNoParameterImplicitRules(params) {
    if (!params || params.resourceType !== 'Parameters') {
      return;
    }
    if (params.implicitRules && params.implicitRules !== IMPLICIT_RULES_UNDERSTOOD) {
      throw new Issue('error', 'business-rule', 'Parameters.implicitRules', 'PARAMETERS_IMPLICIT_RULES_UNKNOWN',
        `The request can't be processed: the Parameters resource has implicit rules that aren't understood (${params.implicitRules})`,
        null, 400).handleAsOO(400);
    }
  },

  /**
   * @param {Object} element - what may carry modifier extensions
   * @param {string} place - the code doing the check (unused, for reading)
   * @param {string} name - the element's path (FHIRPath, e.g. ValueSet.compose.include[0].filter[1]),
   *   reported as the issue's expression
   * @param {string} resource - the value set's url|version
   */
  checkNoModifiers(element, place, name, resource) {
    if (!element) {
      return;
    }
    if (element.jsonObj) {
      element = element.jsonObj
    }
    if (element.modifierExtension) {
      let urls = new Set();
      for (const extension of element.modifierExtension) {
        urls.add(extension.url);
      }
      // a modifier extension changes the meaning of what it's on, so an unknown one means the value
      // set can't be processed: a problem with the request's content, not the server (422)
      const resId = resource ? resource : "";
      throw new Issue("error", "business-rule", name, 'VALUESET_MODIFIER_EXTENSION_UNKNOWN',
        "The value set " + resId + " can't be processed: " + name + " has a modifier extension that isn't understood (" + [...urls].join(', ') + ")",
        'vs-invalid', 422).handleAsOO(422);
    }
    return true;
  },

  /**
   * A whole resource checked for modifier extensions, at every level. There's nowhere in a
   * terminology resource where a modifier extension doesn't matter, so a resource with one the
   * server doesn't understand can't be used: the first one found is refused (422), with the
   * element's path. A resource that passes is remembered, so a large stored one is walked once,
   * not on every request. Contained resources aren't walked here: each is checked when it's used.
   * @param {Object} resource - the resource (or its wrapper, with jsonObj)
   * @param {string} msgId - the message id (e.g. CONCEPTMAP_MODIFIER_EXTENSION_UNKNOWN)
   * @param {string} kind - for the message: e.g. 'concept map'
   * @param {string} id - for the message: the resource's url|version
   * @param {Array<Array<string>>} [known] - the modifier extensions the server understands, and
   *   where: [element path without indexes (e.g. ConceptMap.group.element.target), url]. One is
   *   understood only on the element it's listed for
   */
  checkNoModifiersAnywhere(resource, msgId, kind, id, known = []) {
    if (!resource) {
      return;
    }
    const obj = resource.jsonObj || resource;
    if (checkedAnywhere.has(obj)) {
      return;
    }
    const type = obj.resourceType || 'Resource';
    // where the walk is: the property names and array indexes from the resource down. The path
    // is only made when something is found (a string for every element of a value set listing
    // 100,000 codes was most of what the walk cost)
    const at = [];
    const pathHere = (indexes) => {
      let path = type;
      for (const step of at) {
        if (typeof step !== 'number') {
          path += '.' + step;
        } else if (indexes) {
          path += '[' + step + ']';
        }
      }
      return path;
    };
    const walk = (o) => {
      if (Array.isArray(o)) {
        for (let i = 0; i < o.length; i++) {
          at.push(i);
          walk(o[i]);
          at.pop();
        }
        return;
      }
      if (!o || typeof o !== 'object') {
        return;
      }
      if (Array.isArray(o.modifierExtension)) {
        const element = pathHere(false);
        const unknown = o.modifierExtension.filter(e => !known.some(([where, url]) => where === element && url === e.url));
        if (unknown.length > 0) {
          const path = pathHere(true);
          const urls = [...new Set(unknown.map(e => e.url))];
          throw new Issue('error', 'business-rule', path, msgId,
            `The ${kind} ${id || ''} can't be processed: ${path} has a modifier extension that isn't understood (${urls.join(', ')})`,
            'vs-invalid', 422).handleAsOO(422);
        }
      }
      // the concepts of an include held in a database (stored-concepts.js) aren't read: the
      // provider only stores the list when none of them has a modifier extension
      const stored = o[STORED_CONCEPTS] !== undefined;
      for (const k of Object.keys(o)) {
        // extensions and contained resources are not the resource's own elements
        if (k === 'extension' || k === 'modifierExtension' || k === 'contained' || k.startsWith('_') || (stored && k === 'concept')) {
          continue;
        }
        const v = o[k];
        if (v && typeof v === 'object') {
          at.push(k);
          walk(v);
          at.pop();
        }
      }
    };
    walk(obj);
    checkedAnywhere.add(obj);
  },

  /**
   * Whether a resource has been through checkNoModifiersAnywhere, and passed: no element of it
   * has a modifier extension (but for any the caller said it understands), so there is nothing
   * for a check of one of its elements to find
   * @param {Object} resource - the resource (or its wrapper, with jsonObj)
   * @returns {boolean}
   */
  knownNoModifiersAnywhere(resource) {
    return !!resource && checkedAnywhere.has(resource.jsonObj || resource);
  },

  /**
   * The parameters of a request (a Parameters resource), checked for modifier extensions: on a
   * parameter, or a part of one, at any depth. The server understands none, and a modifier
   * extension changes what a parameter means, so the request can't be done as asked (400). The
   * resources in parameters aren't walked here: each is checked when it's used.
   * @param {Object} params - the Parameters resource
   */
  checkNoParameterModifiers(params) {
    if (!params || params.resourceType !== 'Parameters') {
      return;
    }
    const walk = (list, path) => {
      if (!Array.isArray(list)) {
        return;
      }
      list.forEach((p, i) => {
        if (!p || typeof p !== 'object') {
          return;
        }
        const at = `${path}[${i}]`;
        if (Array.isArray(p.modifierExtension) && p.modifierExtension.length > 0) {
          const urls = [...new Set(p.modifierExtension.map(e => e.url))];
          throw new Issue('error', 'business-rule', at, 'PARAMETERS_MODIFIER_EXTENSION_UNKNOWN',
            `The request can't be processed: the parameter ${p.name ? "'" + p.name + "' " : ''}at ${at} has a modifier extension that isn't understood (${urls.join(', ')})`,
            null, 400).handleAsOO(400);
        }
        walk(p.part, `${at}.part`);
      });
    };
    walk(params.parameter, 'Parameters.parameter');
  },

  readString(resource, url) {
    if (!resource) {
      return undefined;
    }
    let extensions = Array.isArray(resource) ? resource : (resource.extension || []);
    for (let ext of extensions || []) {
      if (ext.url === url) {
        return getValuePrimitive(ext);
      }
    }
    extensions = Array.isArray(resource) ? resource : (resource.modifierExtension || []);
    for (let ext of extensions || []) {
      if (ext.url === url) {
        return getValuePrimitive(ext);
      }
    }
    return null;
  },

  readNumber(resource, url, defaultValue) {
    if (!resource) {
      return defaultValue;
    }
    const extensions = Array.isArray(resource) ? resource : (resource.extension || []);
    for (let ext of extensions) {
      if (ext.url === url) {
        const value = getValuePrimitive(ext);
        if (typeof value === 'number') {
          return value;
        }
        if (typeof value === 'string') {
          const num = parseFloat(value);
          return isNaN(num) ? defaultValue : num;
        }
        return defaultValue;
      }
    }
    return defaultValue;
  },

  readValue(resource, url) {
    if (!resource) {
      return undefined;
    }
    const extensions = Array.isArray(resource) ? resource : (resource.extension || []);
    for (let ext of extensions || []) {
      if (ext.url === url) {
        return ext;
      }
    }
    return null;
  },

  has(object, url) {
    if (!object) {
      return undefined;
    }
    const extensions = Array.isArray(object) ? object : (object.extension || []);
    return extensions.find(ex => ex.url === url);
  },

  addBoolean(exp, url, b) {
    if (!exp.extension) {
      exp.extension = [];
    }
    let ext = { url : url, valueBoolean : b };
    exp.extension.push(ext);
    return ext;
  },

  addString(exp, url, s) {
    if (!exp.extension) {
      exp.extension = [];
    }
    let ext = { url : url, valueString : s };
    exp.extension.push(ext);
    return ext;
  }
}

module.exports = { Extensions };
