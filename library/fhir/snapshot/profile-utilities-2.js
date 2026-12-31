//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The second half of Java's ProfileUtilities (org.hl7.fhir.services conformance/profile, from line
 * 2409, core commit 225518545f): more methods on the ProfileUtilities class of
 * profile-utilities.js, added by install(ProfileUtilities). See README.md for how the Java is
 * carried across.
 *
 * Also here: checkBindings(terminology), which does the one thing updateFromDefinition did with
 * terminology - checking that a binding that narrows a required binding is a subset of it - after
 * generation, asynchronously (README.md, design decision 1).
 *
 * Not ported (rendering, tables, schematrons, examples, CSV, R2 discriminators): closeDifferential,
 * getProfile, findElementForPath, describeExtensionContext, generateSchematrons, generateCsv,
 * generateExamples, interpretR2Discriminator, buildR2Discriminator, makeExtensionForVersionedURL,
 * getRowColor, isSimpleExtension, isComplexExtension, isModifierExtension, hasObligations,
 * ElementNameCompare, the example value accessors, the property caches.
 *
 * @module library/fhir/snapshot/profile-utilities-2
 */

const M = require('./model-utils');
const { I18nConstants } = require('./i18n-constants');
const { parse: parseFhirPath } = require('../fhirpath/parser');
const { Kind, Operation } = require('../fhirpath/expression-node');

const UDN = M.UserDataNames;
const EXT = M.ExtensionDefinitions;

// The ProfileUtilities class, set by install(). The other files are required when they are
// used (they require this one)
let PUC = null;
const TPRM = () => require('./type-profile-root-merger');

/** Java ProfileUtilities.COPY_BINDING_EXTENSIONS */
const COPY_BINDING_EXTENSIONS = false;

/** Java ProfileUtilities.MAX_RECURSION_LIMIT (a private static in the first half) */
function maxRecursionLimit() {
  return PUC && PUC.MAX_RECURSION_LIMIT ? PUC.MAX_RECURSION_LIMIT : 10;
}

// ---- small things Java has elsewhere ----------------------------------------------------------

/** a ValidationMessage (README: Messages) */
function vm(source, type, path, message, level) {
  return { source, type, path, message, level };
}

/** Java Utilities.stringsEqual */
function stringsEqual(s1, s2) {
  if (s1 === null || s1 === undefined) {
    return s2 === null || s2 === undefined;
  }
  return s1 === s2;
}

/** Java Base.compareDeep(String, String, allowNull) */
function compareStrings(s1, s2, allowNull) {
  if (allowNull) {
    if (M.noString(s1) && M.noString(s2)) {
      return true;
    }
  }
  if (s1 === null || s1 === undefined || s2 === null || s2 === undefined) {
    return false;
  }
  return s1 === s2;
}

/** Java Character.isWhitespace */
function isWhitespace(ch) {
  if (!ch) {
    return false;
  }
  const c = ch.charCodeAt(0);
  return c === 0x20 || (c >= 0x09 && c <= 0x0D) || (c >= 0x1C && c <= 0x1F) || c === 0x1680 ||
    (c >= 0x2000 && c <= 0x2006) || (c >= 0x2008 && c <= 0x200A) || c === 0x2028 || c === 0x2029 ||
    c === 0x205F || c === 0x3000;
}

/** Java Utilities.rightTrim */
function rightTrim(s) {
  // i is the last character that is not white space, or -1 if there is none
  let i = s.length - 1;
  while (i >= 0 && isWhitespace(s.charAt(i))) {
    i--;
  }
  return i < 0 ? '' : s.substring(0, i + 1);
}

function isAlphabetic(c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
}

/** Java Utilities.isToken */
function isToken(tail) {
  if (!tail) {
    return false;
  }
  let result = isAlphabetic(tail.charAt(0));
  for (let i = 1; i < tail.length; i++) {
    const c = tail.charAt(i);
    result = result && (isAlphabetic(c) || (c >= '0' && c <= '9') || c === '_' || c === '[' || c === ']');
  }
  return result;
}

/** Java Utilities.isAbsoluteUrl */
function isAbsoluteUrl(ref) {
  if (ref && ref.includes(':')) {
    const scheme = ref.substring(0, ref.indexOf(':'));
    const details = ref.substring(ref.indexOf(':') + 1);
    return (M.existsInList(scheme, 'http', 'https', 'urn', 'file:') || (isToken(scheme) && scheme === scheme.toLowerCase()) ||
      ['urn:iso:', 'urn:iso-iec:', 'urn:iso-cie:', 'urn:iso-astm:', 'urn:iso-ieee:', 'urn:iec:'].some(p => ref.startsWith(p))) &&
      details.length > 0 && !details.includes(' ');
  }
  return false;
}

/** Java Utilities.appendDerivedTextToBase */
function appendDerivedTextToBase(baseText, derivedText) {
  if (baseText === null || baseText === undefined) {
    return derivedText.substring(3);
  }
  return baseText + '\r\n' + derivedText.substring(3);
}

/** Java Utilities.pathTail */
function pathTail(path) {
  return path.substring(path.lastIndexOf('.') + 1);
}

/** Java Utilities.pluralize (for the one word used here) */
function pluralize(word, count) {
  return count === 1 ? word : word + 's';
}

/** Java Utilities.pathURL(a, b) */
function pathURL(a, b) {
  if (a.endsWith('/')) {
    return b.startsWith('/') ? a + b.substring(1) : a + b;
  }
  return b.startsWith('/') ? a + b : a + '/' + b;
}

/** a UriType / CanonicalType argument (a string, a PrimitiveElement, or a holder) as its value */
function uriValue(ref) {
  if (ref === null || ref === undefined) {
    return null;
  }
  if (typeof ref === 'string') {
    return ref;
  }
  const v = ref.value;
  return v === undefined ? null : v;
}

/** Java's toString() of a List<CanonicalType> (as a message argument): [CanonicalType[url], ...] */
function canonicalListToString(values) {
  return '[' + values.map(v => 'CanonicalType[' + v + ']').join(', ') + ']';
}

/** Java TypeRefComponent.toString() */
function typeRefToString(tr) {
  let res = String(tr.code ?? null);
  const profiles = M.primitiveValues(tr, 'profile');
  if (profiles.length) {
    res = res + '{' + profiles.join('|') + '}';
  }
  const targets = M.primitiveValues(tr, 'targetProfile');
  if (targets.length) {
    res = res + '(' + targets.join('|') + ')';
  }
  return res;
}

/** Java ElementDefinition.toString() */
function edToString(ed) {
  if (ed.id) {
    return ed.id;
  }
  return M.has(ed, 'sliceName') ? ed.path + ':' + ed.sliceName : ed.path;
}

/** Java CanonicalResource.present() */
function present(sd) {
  if (sd.title) {
    return sd.title;
  }
  if (sd.name) {
    return sd.name;
  }
  return 'StructureDefinition/' + sd.id;
}

/** Java TypeRefComponent.hasTargetProfile(String) */
function hasTargetProfile(tr, url) {
  return M.primitiveValues(tr, 'targetProfile').some(v => v === url || String(v).startsWith(url + '|'));
}

/** Java Element.hasExtension(Extension): by deep comparison */
function hasExtensionDeep(o, ext) {
  return M.extensions(o).some(t => M.compareDeep(t, ext, false));
}

/** add (copies of) extensions to an element or a PrimitiveElement */
function addExtensions(tgt, exts) {
  if (exts.length) {
    const target = tgt instanceof M.PrimitiveElement ? tgt.elementForWrite() : tgt;
    M.list(target, 'extension').push(...exts);
  }
}

/** Java x.getExtensionList().removeIf(ext -> urls.includes(ext.getUrl())) */
function removeExtensionsIf(o, test) {
  if (o && Array.isArray(o.extension)) {
    o.extension = o.extension.filter(x => !x || !test(x));
  }
}

/** Java x.copy(Base.COPY_DATA) of a primitive element, as a PrimitiveElement no one else has */
function primitiveCopy(pe) {
  const tmp = {};
  M.setEl(tmp, 'v', pe);
  return M.el(tmp, 'v');
}

/** the user data target of a choice value: its PrimitiveElement, or the object */
function typedTarget(owner, base) {
  const n = M.typedName(owner, base);
  if (!n) {
    return null;
  }
  return M.isPrimitiveTypeName(n.type) ? M.el(owner, n.name) : owner[n.name];
}

/** Java dst.setX(src.getX().copy(Base.COPY_DATA)) of a choice value: value, extensions and user data */
function copyTypedEl(src, dst, base) {
  M.removeTyped(dst, base);
  const n = M.typedName(src, base);
  if (!n) {
    return;
  }
  if (M.isPrimitiveTypeName(n.type)) {
    M.copyEl(src, n.name, dst);
  } else {
    dst[n.name] = M.copy(src[n.name]);
  }
}

// ---- fixed values and patterns as Java's Base (describeValue, meetsPattern) -------------------

/**
 * A value as Java's Base: { prim: true, type, value, text, part } (part: the id and extensions of
 * a primitive) or { prim: false, type, obj }. type is the FHIR type where it's known (the choice
 * type of a fixed value or pattern, or a resource's resourceType); otherwise null.
 */
function typedNode(tv) {
  if (!tv) {
    return null;
  }
  if (M.isPrimitiveTypeName(tv.type)) {
    return primNode(tv.type, tv.v);
  }
  return { prim: false, type: tv.type, obj: tv.v };
}

function primNode(type, h) {
  return {
    prim: true, type, value: h && h.value !== undefined ? h.value : null, text: h ? h.text : undefined,
    part: { id: h ? h.id : undefined, extension: h ? h.extension : undefined }
  };
}

function complexNode(o) {
  return { prim: false, type: (o && o.resourceType) || null, obj: o };
}

function nodeHasPrimitiveValue(n) {
  return n.prim && n.value !== null && n.value !== '';
}

function nodePrimitiveValue(n) {
  if (!n.prim || n.value === null) {
    return null;
  }
  return n.text !== undefined ? n.text : String(n.value);
}

function nodeIsEmpty(n) {
  return n.prim ? !nodeHasPrimitiveValue(n) && M.isEmpty(n.part) : M.isEmpty(n.obj);
}

/** the values of a property of a JSON object (a primitive's parts included) */
function propertyNodes(obj, name) {
  const v = obj[name];
  const e = obj['_' + name];
  if (Array.isArray(v) || Array.isArray(e)) {
    const first = (Array.isArray(v) ? v : []).find(x => x !== null && x !== undefined);
    if (first !== undefined && typeof first === 'object') {
      return v.filter(x => x).map(complexNode);
    }
    return M.primitives(obj, name).map(h => primNode(null, h));
  }
  if (v !== null && v !== undefined && typeof v === 'object') {
    return [complexNode(v)];
  }
  const h = M.holderOf(obj, name);
  return h ? [primNode(null, h)] : [];
}

/**
 * Java Base.getChildren(): [{ name, values }]. Element's id and extension (and modifierExtension)
 * come first, then the rest as they are in the JSON (which is the definition's order when a FHIR
 * serializer wrote it)
 */
function nodeChildren(n) {
  const res = [];
  if (n.prim) {
    if (n.part.id) {
      res.push({ name: 'id', values: [primNode('string', { value: n.part.id })] });
    }
    res.push({ name: 'extension', values: (n.part.extension || []).filter(x => x).map(complexNode) });
    return res;
  }
  const obj = n.obj;
  if (!obj || typeof obj !== 'object') {
    return res;
  }
  const names = [];
  for (const k of Object.keys(obj)) {
    const name = k.startsWith('_') ? k.substring(1) : k;
    if (name !== 'resourceType' && !names.includes(name)) {
      names.push(name);
    }
  }
  const first = ['id', 'extension', 'modifierExtension'].filter(x => names.includes(x));
  for (const name of [...first, ...names.filter(x => !first.includes(x))]) {
    res.push({ name, values: propertyNodes(obj, name) });
  }
  return res;
}

/** Java Property.hasValues() */
function hasValues(p) {
  return p.values.some(v => v && !nodeIsEmpty(v));
}

// ---- the methods (installed on ProfileUtilities.prototype) ------------------------------------

class ProfileUtilitiesPart2 {

  /** Java isDataType(List<TypeRefComponent>) and isDataType(String) */
  isDataType(typesOrName) {
    if (Array.isArray(typesOrName)) {
      const types = typesOrName;
      if (types.length === 0) {
        return false;
      }
      for (const type of types) {
        const t = M.workingCode(type);
        if (!this.isDataType(t) && !this.isPrimitive(t)) {
          return false;
        }
      }
      return true;
    }
    const value = typesOrName;
    const sd = this.context.fetchTypeDefinitionRaw(value);
    if (sd === null || sd === undefined) { // might be running before all SDs are available
      return M.existsInList(value, 'Address', 'Age', 'Annotation', 'Attachment', 'CodeableConcept', 'Coding', 'ContactPoint', 'Count', 'Distance', 'Duration', 'HumanName', 'Identifier', 'Money', 'Period', 'Quantity', 'Range', 'Ratio', 'Reference', 'SampledData', 'Signature', 'Timing',
        'ContactDetail', 'Contributor', 'DataRequirement', 'Expression', 'ParameterDefinition', 'RelatedArtifact', 'TriggerDefinition', 'UsageContext');
    } else {
      return sd.kind === 'complex-type' && sd.derivation === 'specialization';
    }
  }

  /**
   * when relative links in the markdown of a base element are made absolute, keep the original text, so that a
   * differential that restates the original text is still recognised as the same (see sameMarkdown)
   * @param {M.PrimitiveElement} md
   */
  keepOriginalMarkdown(md, original) {
    if (md && original !== null && original !== undefined && original !== md.value && !M.hasUserData(md, UDN.SNAPSHOT_ORIGINAL_MARKDOWN)) {
      M.setUserData(md, UDN.SNAPSHOT_ORIGINAL_MARKDOWN, original);
    }
  }

  /**
   * whether the markdown in a differential element is the same as the base: either as it is in the base snapshot,
   * or as it was before relative links in it were made absolute (#616)
   * @param {M.PrimitiveElement} derived
   * @param {M.PrimitiveElement} base
   */
  sameMarkdown(derived, base) {
    if (M.compareDeep(derived, base, false)) {
      return true;
    }
    return !!derived && !!base && derived.hasValue() && M.hasUserData(base, UDN.SNAPSHOT_ORIGINAL_MARKDOWN) &&
      derived.value === M.getUserString(base, UDN.SNAPSHOT_ORIGINAL_MARKDOWN);
  }

  /**
   * Finds internal references in an Element's Binding and StructureDefinition references (in TypeRef) and bases them on the given url
   * @param url - the base url to use to turn internal references into absolute references
   * @param element - the Element to update
   * @return - the updated Element
   */
  updateURLs(url, webUrl, element, sd, processRelatives) {
    if (element) {
      const defn = element;
      if (M.has(defn, 'binding') && M.has(defn.binding, 'valueSet') && defn.binding.valueSet.startsWith('#')) {
        defn.binding.valueSet = url + defn.binding.valueSet;
      }
      for (const t of M.items(defn, 'type')) {
        // (as Java: the list, not the value, is appended)
        const profiles = M.primitives(t, 'profile');
        const pl = canonicalListToString(profiles.map(h => h.value));
        let changed = false;
        for (const u of profiles) {
          if (u.value !== undefined && String(u.value).startsWith('#')) {
            u.value = url + pl;
            changed = true;
          }
        }
        if (changed) {
          M.setPrimitives(t, 'profile', profiles);
        }
        const targets = M.primitives(t, 'targetProfile');
        const tl = canonicalListToString(targets.map(h => h.value));
        changed = false;
        for (const u of targets) {
          if (u.value !== undefined && String(u.value).startsWith('#')) {
            u.value = url + tl;
            changed = true;
          }
        }
        if (changed) {
          M.setPrimitives(t, 'targetProfile', targets);
        }
      }
      if (webUrl !== null && webUrl !== undefined) {
        const sourceDefinitionUrl = sd ? sd.url : null;
        // also, must touch up the markdown
        if (M.has(element, 'definition')) {
          const original = element.definition;
          element.definition = this.processRelativeUrls(element.definition, webUrl, this.context.getSpecUrl(), this.context.getResourceNames(), this.localFileNames, sourceDefinitionUrl, processRelatives);
          this.keepOriginalMarkdown(M.el(element, 'definition'), original);
        }
        if (M.has(element, 'comment')) {
          const original = element.comment;
          element.comment = this.processRelativeUrls(element.comment, webUrl, this.context.getSpecUrl(), this.context.getResourceNames(), this.localFileNames, sourceDefinitionUrl, processRelatives);
          this.keepOriginalMarkdown(M.el(element, 'comment'), original);
        }
        if (M.has(element, 'requirements')) {
          const original = element.requirements;
          element.requirements = this.processRelativeUrls(element.requirements, webUrl, this.context.getSpecUrl(), this.context.getResourceNames(), this.localFileNames, sourceDefinitionUrl, processRelatives);
          this.keepOriginalMarkdown(M.el(element, 'requirements'), original);
        }
        if (M.has(element, 'meaningWhenMissing')) {
          element.meaningWhenMissing = this.processRelativeUrls(element.meaningWhenMissing, webUrl, this.context.getSpecUrl(), this.context.getResourceNames(), this.localFileNames, sourceDefinitionUrl, processRelatives);
        }
        if (M.has(element, 'binding') && M.has(element.binding, 'description')) {
          element.binding.description = this.processRelativeUrls(element.binding.description, webUrl, this.context.getSpecUrl(), this.context.getResourceNames(), this.localFileNames, sourceDefinitionUrl, processRelatives);
        }
        for (const ext of M.items(element, 'extension')) {
          if (ext.valueMarkdown !== undefined || ext._valueMarkdown !== undefined) {
            ext.valueMarkdown = this.processRelativeUrls(ext.valueMarkdown ?? null, webUrl, this.context.getSpecUrl(), this.context.getResourceNames(), this.localFileNames, sourceDefinitionUrl, processRelatives);
          }
        }
      }
    }
    return element;
  }

  getSiblings(list, current) {
    const result = [];
    const path = current.path;
    let cursor = list.indexOf(current) + 1;
    while (cursor < list.length && list[cursor].path.length >= path.length) {
      if (this.pathMatchesPaths(list[cursor].path, path)) {
        result.push(list[cursor]);
      }
      cursor++;
    }
    return result;
  }

  updateFromSlicing(dst, src) {
    if (M.has(src, 'ordered')) {
      M.copyEl(src, 'ordered', dst);
    }
    if (M.has(src, 'discriminator')) {
      //    dst.getDiscriminatorList().addAll(src.getDiscriminatorList());  Can't use addAll because it uses object equality, not string equality
      for (const s of M.items(src, 'discriminator')) {
        let found = false;
        for (const d of M.items(dst, 'discriminator')) {
          if (this.matches(d, s)) {
            found = true;
            break;
          }
        }
        if (!found) {
          M.list(dst, 'discriminator').push(s);
        }
      }
    }
    if (M.has(src, 'rules')) {
      M.copyEl(src, 'rules', dst);
    }
  }

  /**
   * @param {M.PrimitiveElement|null} diff - slicing.ordered (Java getOrderedElement())
   * @param {M.PrimitiveElement|null} base
   */
  orderMatches(diff, base) {
    return (diff === null || diff === undefined) || (base === null || base === undefined) || (diff.value === base.value);
  }

  discriminatorMatches(diff, base) {
    if (diff.length === 0 || base.length === 0) {
      return true;
    }
    if (diff.length < base.length) {
      return false;
    }
    for (let i = 0; i < base.length; i++) {
      if (!this.matches(diff[i], base[i])) {
        return false;
      }
    }
    return true;
  }

  matches(c1, c2) {
    return c1.type === c2.type && c1.path === c2.path;
  }

  isWeakerBinding(derived, base) {
    return this.bindingRank(derived) < this.bindingRank(base);
  }

  bindingRank(strength) {
    switch (strength) {
    case 'required': return 4;
    case 'extensible': return 3;
    case 'preferred': return 2;
    case 'example': return 1;
    default: return 0;
    }
  }

  /** the slicing rules codes (or null) */
  ruleMatches(diff, base) {
    return (diff === null || diff === undefined) || (base === null || base === undefined) || (diff === base) || (base === 'open') ||
      ((diff === 'closed' && base === 'openAtEnd')); // (can be closed, but not opened)
  }

  isSlicedToOneOnly(e) {
    return (M.has(e, 'slicing') && M.has(e, 'max') && e.max === '1');
  }

  isTypeSlicing(e) {
    return (M.has(e, 'slicing') && M.items(e.slicing, 'discriminator').length === 1 &&
      M.items(e.slicing, 'discriminator')[0].type === 'type' &&
      M.items(e.slicing, 'discriminator')[0].path === '$this');
  }

  makeExtensionSlicing() {
    return { discriminator: [{ type: 'value', path: 'url' }], ordered: false, rules: 'open' };
  }

  isExtension(currentBase) {
    return currentBase.path.endsWith('.extension') || currentBase.path.endsWith('.modifierExtension');
  }

  /** @param {Object} context - the differential */
  hasInnerDiffMatches(context, path, start, end, base, allowSlices) {
    const list = M.items(context, 'element');
    end = Math.min(list.length, end);
    start = Math.max(0, start);

    for (let i = start; i <= end; i++) {
      const ed = list[i];
      const statedPath = ed.path;
      if (!allowSlices && statedPath === path && M.has(ed, 'sliceName')) {
        return false;
      } else if (statedPath.startsWith(path + '.')) {
        return true;
      } else if (path.endsWith('[x]') && statedPath.startsWith(path.substring(0, path.length - 3))) {
        return true;
      } else if (i !== start && !allowSlices && !statedPath.startsWith(path + '.')) {
        return false;
      } else if (i !== start && allowSlices && !statedPath.startsWith(path)) {
        return false;
      } else {
        // not sure why we get here, but returning false at this point makes a bunch of tests fail
      }
    }
    return false;
  }

  /** @param {Object} context - the differential */
  getDiffMatches(context, path, start, end, profileName) { // eslint-disable-line no-unused-vars
    const result = [];
    const list = M.items(context, 'element');
    const p = path.split('.');
    for (let i = start; i <= end; i++) {
      const statedPath = list[i].path;
      const sp = statedPath.split('.');
      let ok = sp.length === p.length;
      for (let j = 0; j < p.length; j++) {
        ok = ok && sp.length > j && (p[j] === sp[j] || this.isSameBase(p[j], sp[j]));
      }
      // don't need this debug check - everything is ok
      if (ok) {
        /*
         * Commenting this out because it raises warnings when profiling inherited elements.  For example,
         * Error: unknown element 'Bundle.meta.profile' (or it is out of order) in profile ... (looking for 'Bundle.entry')
         * Not sure we have enough information here to do the check properly.  Might be better done when we're sorting the profile?
         */
        result.push(list[i]);
      }
    }
    // (debug: not ported)
    return result;
  }

  isSameBase(p, sp) {
    return (p.endsWith('[x]') && sp.startsWith(p.substring(0, p.length - 3))) || (sp.endsWith('[x]') && p.startsWith(sp.substring(0, sp.length - 3)));
  }

  /**
   * Java findEndOfElement(StructureDefinitionDifferentialComponent, int) and
   * findEndOfElement(StructureDefinitionSnapshotComponent, int): the differential's (a cursor
   * past the end is the result; for a snapshot, Java fails)
   * @param {Object} context - the differential or snapshot
   */
  findEndOfElement(context, cursor) {
    const list = M.items(context, 'element');
    let result = cursor;
    if (cursor >= list.length) {
      return result;
    }
    const path = list[cursor].path + '.';
    while (result < list.length - 1 && list[result + 1].path.startsWith(path)) {
      result++;
    }
    return result;
  }

  /** @param {Object} context - the snapshot */
  findEndOfElementNoSlices(context, cursor) {
    const list = M.items(context, 'element');
    let result = cursor;
    const path = list[cursor].path + '.';
    while (result < list.length - 1 && list[result + 1].path.startsWith(path) && !M.has(list[result + 1], 'sliceName')) {
      result++;
    }
    return result;
  }

  unbounded(definition) {
    const max = definition.max;
    if (max === null || max === undefined) {
      // Java: getMaxElement() is made, and its value is null, so getValue().equals fails
      throw new TypeError('Cannot read the max of ' + definition.path + ': it has no value');
    }
    if (max === '1') {
      return false;
    }
    if (max === '0') {
      return false;
    }
    return true;
  }

  /**
   * @param obligationProfiles the obligation profiles that the profile whose snapshot is being generated inherits
   *   from (see generateSnapshot)
   */
  updateFromObligationProfiles(base, obligationProfiles) {
    const obligationProfileElements = [];
    for (const sd of obligationProfiles) {
      const ed = M.elementById(sd, base.id);
      if (ed) {
        obligationProfileElements.push(ed);
      }
    }
    for (const ed of obligationProfileElements) {
      for (const ext of M.items(ed, 'extension')) {
        if (M.existsInList(ext.url, EXT.EXT_OBLIGATION_CORE, EXT.EXT_OBLIGATION_TOOLS)) {
          M.list(base, 'extension').push(M.copy(ext));
        }
      }
    }
    let hasMustSupport = false;
    for (const ed of obligationProfileElements) {
      hasMustSupport = hasMustSupport || M.has(ed, 'mustSupport');
    }
    if (hasMustSupport) {
      for (const ed of obligationProfileElements) {
        this.mergeExtensions(M.el(base, 'mustSupport'), M.el(ed, 'mustSupport'));
        if (ed.mustSupport === true) {
          base.mustSupport = true;
        }
      }
    }
    let hasBinding = false;
    for (const ed of obligationProfileElements) {
      hasBinding = hasBinding || M.has(ed, 'binding');
    }
    if (hasBinding) {
      const binding = M.obj(base, 'binding');
      for (const ed of obligationProfileElements) {
        for (const ext of M.items(ed.binding, 'extension')) {
          if (EXT.EXT_BINDING_ADDITIONAL === ext.url) {
            const p = M.readStringExtension(ext, 'purpose');
            if (!M.existsInList(p, 'maximum', 'required', 'extensible')) {
              if (!hasExtensionDeep(binding, ext)) {
                M.list(binding, 'extension').push(M.copy(ext));
              }
            }
          }
        }
        for (const ab of M.items(ed.binding, 'additional')) {
          if (!M.existsInList(ab.purpose, 'maximum', 'required', 'extensible')) {
            if (!M.items(binding, 'additional').some(t => M.compareDeep(t, ab, false))) {
              M.list(binding, 'additional').push(M.copy(ab));
            }
          }
        }
      }
    }
  }

  /**
   * A fixed value or pattern in the differential has to be consistent with the fixed value or pattern the element
   * inherits, since an instance that meets this profile has to meet the base profile too. So a fixed value has to be
   * the same as an inherited fixed value, a pattern has to be met by an inherited fixed value, and either has to meet
   * an inherited pattern (a pattern can add content to the pattern it inherits, but not change it)
   */
  checkFixedOrPatternAgainstBase(derived, base, pn) {
    const value = typedNode(M.hasTyped(derived, 'fixed') ? M.getTyped(derived, 'fixed') : M.getTyped(derived, 'pattern'));
    const kind = M.hasTyped(derived, 'fixed') ? 'fixed' : 'pattern';
    if (M.hasTyped(base, 'fixed')) {
      const bf = typedNode(M.getTyped(base, 'fixed'));
      if (M.hasTyped(derived, 'fixed') ? !this.sameValue(bf, value) : !this.meetsPattern(bf, value)) {
        this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + derived.path, this.context.formatMessage(I18nConstants.SNAPSHOT_DIFF_FIXED_CONFLICT, kind, this.describeElement(derived), this.describeValue(value), this.describeValue(bf)), 'error'));
      }
    } else if (M.hasTyped(base, 'pattern')) {
      const bp = typedNode(M.getTyped(base, 'pattern'));
      if (!this.meetsPattern(value, bp)) {
        this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + derived.path, this.context.formatMessage(I18nConstants.SNAPSHOT_DIFF_PATTERN_CONFLICT, kind, this.describeElement(derived), this.describeValue(value), this.describeValue(bp)), 'error'));
      }
    }
  }

  /**
   * a compact rendering of a fixed value or pattern for messages: the primitive value, or the properties that have values
   * @param value - a node (see typedNode)
   */
  describeValue(value) {
    if (value === null || value === undefined) {
      return '(none)';
    }
    if (value.prim && nodeHasPrimitiveValue(value)) {
      return nodePrimitiveValue(value);
    }
    let b = '';
    for (const p of nodeChildren(value)) {
      if (hasValues(p)) {
        b += (b.length === 0 ? '' : ', ') + p.name + ': ';
        if (p.values.length === 1) {
          b += this.describeValue(p.values[0]);
        } else {
          b += '[';
          for (let i = 0; i < p.values.length; i++) {
            b += (i === 0 ? '' : ', ') + this.describeValue(p.values[i]);
          }
          b += ']';
        }
      }
    }
    return '{' + b + '}';
  }

  describeElement(ed) {
    return M.has(ed, 'id') ? ed.id : ed.path;
  }

  /** @param v1, v2 - nodes (see typedNode) */
  sameValue(v1, v2) {
    if (v1.prim && v2.prim) {
      // e.g. a uri and a canonical with the same value
      return stringsEqual(nodePrimitiveValue(v1), nodePrimitiveValue(v2));
    }
    // Java's sameValueDeep: the same type, the same primitive values as they are written (which is what the JSON
    // has), and the same children
    if (v1.prim !== v2.prim || v1.type !== v2.type) {
      return false;
    }
    return M.equalsDeep(v1.obj, v2.obj);
  }

  /**
   * true if value meets pattern: every value in the pattern is in the value (for a repeating property, each of the
   * pattern's values matches one of the value's values)
   * @param value, pattern - nodes (see typedNode)
   */
  meetsPattern(value, pattern) {
    if (value === null || value === undefined) {
      return false;
    }
    if (pattern.prim) {
      if (nodeHasPrimitiveValue(pattern) && (!value.prim || !stringsEqual(nodePrimitiveValue(pattern), nodePrimitiveValue(value)))) {
        return false;
      }
    } else if (value.prim || pattern.type !== value.type) {
      return false;
    }
    const vchildren = nodeChildren(value);
    for (const pp of nodeChildren(pattern)) {
      if (hasValues(pp)) {
        const vp = vchildren.find(x => x.name === pp.name);
        if (!vp || !hasValues(vp)) {
          return false;
        }
        for (const pv of pp.values) {
          let found = false;
          for (const vv of vp.values) {
            if (this.meetsPattern(vv, pv)) {
              found = true;
              break;
            }
          }
          if (!found) {
            return false;
          }
        }
      }
    }
    return true;
  }

  updateFromDefinition(dest, source, pn, trimDifferential, purl, srcSD, derivedSrc, path, mappings, fromSlicer, obligationProfiles) {
    M.setUserData(source, UDN.SNAPSHOT_GENERATED_IN_SNAPSHOT, dest);
    // we start with a clone of the base profile ('dest') and we copy from the profile ('source')
    // over the top for anything the source has
    const base = dest;
    const derived = source;
    const baseTypeCount = M.items(base, 'type').length; // see removeInapplicableTypeConstraints below
    M.setUserData(derived, UDN.SNAPSHOT_DERIVATION_POINTER, base);
    const isExtension = this.checkExtensionDoco(base);
    const obligationProfileElements = [];
    for (const sd of obligationProfiles) {
      const ed = M.elementById(sd, base.id);
      if (ed) {
        obligationProfileElements.push(ed);
      }
    }

    // hack workaround for problem in R5 snapshots
    const elist = M.getExtensionsByUrl(dest, EXT.EXT_TRANSLATABLE);
    if (elist.length === 2) {
      dest.extension.splice(dest.extension.indexOf(elist[1]), 1);
    }
    this.mergeTypeSpecifiers(dest, source, path, derivedSrc, srcSD);
    this.updateExtensionsFromDefinition(dest, source, derivedSrc, srcSD);

    for (const ed of obligationProfileElements) {
      for (const ext of M.items(ed, 'extension')) {
        if (M.existsInList(ext.url, EXT.EXT_OBLIGATION_CORE, EXT.EXT_OBLIGATION_TOOLS)) {
          const obligation = M.copy(ext);
          obligation.url = EXT.EXT_OBLIGATION_CORE;
          M.list(dest, 'extension').push(obligation);
        }
      }
    }

    // Before applying changes, apply them to what's in the profile
    // but only if it's an extension or a resource

    let profile = null;
    let msg = true;
    if (M.has(base, 'sliceName')) {
      profile = M.items(base, 'type').length === 1 && M.has(M.firstRep(base, 'type'), 'profile') ? this.findProfile(M.primitives(M.firstRep(base, 'type'), 'profile')[0], srcSD) : null;
    }
    if (profile === null && M.has(M.firstRep(source, 'type'), 'profile')) {
      const pu = M.primitives(M.firstRep(source, 'type'), 'profile')[0].value;
      profile = this.findProfile(M.primitives(M.firstRep(source, 'type'), 'profile')[0], derivedSrc);
      if (profile === null) {
        if (this.getXver().matchingUrl(pu)) {
          switch (xverStatusName(this.xver.status(pu))) {
            case 'BadVersion':
              throw new M.FHIRException('Reference to invalid version in extension url ' + pu);
            case 'Invalid':
              throw new M.FHIRException('Reference to invalid extension ' + pu);
            case 'Unknown':
              throw new M.FHIRException('Reference to unknown extension ' + pu);
            case 'Valid':
              profile = this.xver.getDefinition(pu);
              this.generateSnapshot(this.context.fetchTypeDefinition('Extension'), profile, profile.url, this.context.getSpecUrl(), profile.name);
          }
        }

      }
      if (profile !== null && profile.type !== 'Extension' && profile.kind !== 'resource' && profile.kind !== 'logical') {
        // this is a problem - we're kind of hacking things here. The problem is that we sometimes want the details from the profile to override the
        // inherited attributes, and sometimes not
        profile = null;
        msg = false;
      }
    }
    if (profile !== null && (profile.kind === 'resource' || profile.type === 'Extension')) {
      if (M.items(profile.snapshot, 'element').length === 0) {
        throw new M.DefinitionException(this.context.formatMessage(I18nConstants.SNAPSHOT_IS_EMPTY, M.versionedUrl(profile)));
      }
      const e = M.items(profile.snapshot, 'element')[0];
      const webroot = M.getUserString(profile, UDN.render_webroot);

      if (M.has(e, 'definition')) {
        base.definition = this.processRelativeUrls(e.definition, webroot, this.context.getSpecUrl(), this.context.getResourceNames(), this.localFileNames, null, true);
      }
      if (M.has(e.binding, 'description')) {
        M.obj(base, 'binding').description = this.processRelativeUrls(e.binding.description, webroot, this.context.getSpecUrl(), this.context.getResourceNames(), this.localFileNames, null, true);
      }
      if (e.short === undefined || e.short === null) {
        delete base.short;
      } else {
        base.short = e.short;
      }
      if (M.has(e, 'comment')) {
        M.setEl(base, 'comment', M.el(e, 'comment'));
      }
      if (M.has(e, 'requirements')) {
        M.setEl(base, 'requirements', M.el(e, 'requirements'));
      }
      M.setPrimitives(base, 'alias', M.primitives(e, 'alias'));
      // copies: the mappings are merged with others later (MappingAssistant), and these belong to the other profile
      base.mapping = M.items(e, 'mapping').map(mm => M.copy(mm));
    } else if (M.items(source, 'type').length === 1 && M.has(M.firstRep(source, 'type'), 'profile') && !M.primitives(M.firstRep(source, 'type'), 'profile')[0].extension?.some(x => x && x.url === EXT.EXT_PROFILE_ELEMENT)) {
      // todo: should we change down the profile_element if there's one?
      const type = M.workingCode(M.firstRep(source, 'type'));
      if (msg) {
        const pv = M.primitives(M.firstRep(source, 'type'), 'profile')[0].value;
        if ('Extension' === type) {
          // (Java logs a warning: "Can't find Extension definition for ... but trying to go on")
          if (this.allowUnknownProfile !== allowUnknownProfile('ALL_TYPES')) {
            throw new M.DefinitionException('Unable to find Extension definition for ' + pv);
          }
        } else {
          // (Java logs a warning: "Can't find <type> profile ... but trying to go on")
          if (this.allowUnknownProfile === allowUnknownProfile('NONE')) {
            throw new M.DefinitionException('Unable to find ' + type + ' profile ' + pv);
          }
        }
      }
    }
    if (derived) {
      if (M.has(derived, 'sliceName')) {
        base.sliceName = derived.sliceName;
      }

      if (M.has(derived, 'short')) {
        if (!M.compareDeep(M.el(derived, 'short'), M.el(base, 'short'), false)) {
          M.copyEl(derived, 'short', base);
        } else if (trimDifferential) {
          M.setEl(derived, 'short', null);
        } else if (M.has(derived, 'short')) {
          M.setUserData(M.el(derived, 'short'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.has(derived, 'definition')) {
        if (!this.sameMarkdown(M.el(derived, 'definition'), M.el(base, 'definition'))) {
          M.setEl(base, 'definition', this.mergeMarkdown(M.el(derived, 'definition'), M.el(base, 'definition')));
        } else if (trimDifferential) {
          M.setEl(derived, 'definition', null);
        } else if (M.has(derived, 'definition')) {
          M.setUserData(M.el(derived, 'definition'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.has(derived, 'comment')) {
        if (!this.sameMarkdown(M.el(derived, 'comment'), M.el(base, 'comment'))) {
          M.setEl(base, 'comment', this.mergeMarkdown(M.el(derived, 'comment'), M.el(base, 'comment')));
        } else if (trimDifferential) {
          M.copyEl(derived, 'comment', base);
        } else if (M.has(derived, 'comment')) {
          M.setUserData(M.el(derived, 'comment'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.has(derived, 'label')) {
        if (!M.has(base, 'label') || !M.compareDeep(M.el(derived, 'label'), M.el(base, 'label'), false)) {
          M.setEl(base, 'label', this.mergeStrings(M.el(derived, 'label'), M.el(base, 'label')));
        } else if (trimDifferential) {
          M.copyEl(derived, 'label', base);
        } else if (M.has(derived, 'label')) {
          M.setUserData(M.el(derived, 'label'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.has(derived, 'requirements')) {
        if (!M.has(base, 'requirements') || !this.sameMarkdown(M.el(derived, 'requirements'), M.el(base, 'requirements'))) {
          M.setEl(base, 'requirements', this.mergeMarkdown(M.el(derived, 'requirements'), M.el(base, 'requirements')));
        } else if (trimDifferential) {
          M.copyEl(derived, 'requirements', base);
        } else if (M.has(derived, 'requirements')) {
          M.setUserData(M.el(derived, 'requirements'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }
      // sdf-9
      if (M.has(derived, 'requirements') && !base.path.includes('.')) {
        M.setEl(derived, 'requirements', null);
      }
      if (M.has(base, 'requirements') && !base.path.includes('.')) {
        M.setEl(base, 'requirements', null);
      }

      if (M.has(derived, 'alias')) {
        if (!M.compareDeep(M.primitives(derived, 'alias'), M.primitives(base, 'alias'), false)) {
          for (const s of M.primitives(derived, 'alias')) {
            if (!M.listHasValue(M.primitiveValues(base, 'alias'), s.value)) {
              M.addPrimitive(base, 'alias', s);
            }
          }
        } else if (trimDifferential) {
          M.setPrimitives(derived, 'alias', []);
        } else {
          // the items of a repeating primitive have no object of their own: the list is marked
          M.setUserData(M.el(derived, 'alias'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.has(derived, 'min')) {
        if (!M.compareDeep(M.el(derived, 'min'), M.el(base, 'min'), false)) {
          // (a new slice can have a lower minimum than the element it is a slice of. A slice that the base defines can't go below its own minimum)
          if ((derived.min ?? 0) < (base.min ?? 0) && (!M.has(derived, 'sliceName') || M.hasUserData(base, M.UserDataNames.SNAPSHOT_INHERITED_INLINE_EXTENSION))) { // (the flag is set while a slice that the base defines is being constrained)
            this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + source.path, 'Element ' + base.path + ': derived min (' + String(derived.min ?? 0) + ') cannot be less than the base min (' + String(base.min ?? 0) + ') in ' + M.versionedUrl(srcSD), 'error'));
          }
          M.copyEl(derived, 'min', base);
        } else if (trimDifferential) {
          M.setEl(derived, 'min', null);
        } else {
          M.setUserData(M.el(derived, 'min'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.has(derived, 'max')) {
        if (!M.compareDeep(M.el(derived, 'max'), M.el(base, 'max'), false)) {
          if (this.isLargerMax(derived.max, base.max)) {
            this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + source.path, 'Element ' + base.path + ': derived max (' + derived.max + ') cannot be greater than the base max (' + base.max + ')', 'error'));
          }
          M.copyEl(derived, 'max', base);
        } else if (trimDifferential) {
          M.setEl(derived, 'max', null);
        } else {
          M.setUserData(M.el(derived, 'max'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.hasTyped(derived, 'fixed') || M.hasTyped(derived, 'pattern')) {
        this.checkFixedOrPatternAgainstBase(derived, base, pn);
      }

      if (M.hasTyped(derived, 'fixed')) {
        if (!M.compareDeep(M.getTyped(derived, 'fixed')?.v, M.getTyped(base, 'fixed')?.v, true)) {
          copyTypedEl(derived, base, 'fixed');
        } else if (trimDifferential) {
          M.setTyped(derived, 'fixed', null);
        } else {
          M.setUserData(typedTarget(derived, 'fixed'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.hasTyped(derived, 'pattern')) {
        if (!M.compareDeep(M.getTyped(derived, 'pattern')?.v, M.getTyped(base, 'pattern')?.v, false)) {
          copyTypedEl(derived, base, 'pattern');
        } else if (trimDifferential) {
          M.setTyped(derived, 'pattern', null);
        } else {
          M.setUserData(typedTarget(derived, 'pattern'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      const toDelB = [];
      const toDelD = [];
      for (const ex of [...M.items(derived, 'example')]) {
        const del = M.hasExtension(ex, EXT.EXT_ED_SUPPRESS);
        if (del && '$all' === ex.label) {
          toDelB.push(...M.items(base, 'example'));
        } else {
          let found = false;
          for (const exS of M.items(base, 'example')) {
            if (compareStrings(ex.label, exS.label, false) && M.compareDeep(M.getTyped(ex, 'value')?.v, M.getTyped(exS, 'value')?.v, false)) {
              if (del) {
                toDelB.push(exS);
              } else {
                found = true;
              }
            }
          }
          if (del) {
            toDelD.push(ex);
          } else if (!found) {
            M.list(base, 'example').push(M.copy(ex));
          } else if (trimDifferential) {
            derived.example.splice(derived.example.indexOf(ex), 1);
          } else {
            M.setUserData(ex, UDN.SNAPSHOT_DERIVATION_EQUALS, true);
          }
        }
      }
      if (Array.isArray(base.example)) {
        base.example = base.example.filter(x => !toDelB.includes(x));
      }
      if (Array.isArray(derived.example)) {
        derived.example = derived.example.filter(x => !toDelD.includes(x));
      }

      if (M.has(derived, 'maxLength')) {
        if (M.hasValue(base, 'maxLength') && (derived.maxLength ?? 0) > base.maxLength) {
          // the tightest bound wins: a profile can't loosen what it inherits
          this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + derived.path, this.context.formatMessage(I18nConstants.SNAPSHOT_DIFF_LOOSENS, derived.path, 'maxLength', M.el(derived, 'maxLength').primitiveValue(), M.el(base, 'maxLength').primitiveValue()), 'warning'));
        } else if (!M.compareDeep(M.el(derived, 'maxLength'), M.el(base, 'maxLength'), false)) {
          M.copyEl(derived, 'maxLength', base);
        } else if (trimDifferential) {
          M.setEl(derived, 'maxLength', null);
        } else {
          M.setUserData(M.el(derived, 'maxLength'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.hasTyped(derived, 'maxValue')) {
        const cmax = M.hasTyped(base, 'maxValue') ? TPRM().TypeProfileRootMerger.compareValues(M.getTyped(derived, 'maxValue'), M.getTyped(base, 'maxValue')) : null;
        if (cmax !== null && cmax !== undefined && cmax > 0) {
          // the tightest bound wins: a profile can't loosen what it inherits
          this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + derived.path, this.context.formatMessage(I18nConstants.SNAPSHOT_DIFF_LOOSENS, derived.path, 'maxValue', M.typedPrimitiveValue(M.getTyped(derived, 'maxValue')), M.typedPrimitiveValue(M.getTyped(base, 'maxValue'))), 'warning'));
        } else if (!M.compareDeep(M.getTyped(derived, 'maxValue')?.v, M.getTyped(base, 'maxValue')?.v, false)) {
          copyTypedEl(derived, base, 'maxValue');
        } else if (trimDifferential) {
          M.setTyped(derived, 'maxValue', null);
        } else {
          M.setUserData(typedTarget(derived, 'maxValue'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.hasTyped(derived, 'minValue')) {
        const cmin = M.hasTyped(base, 'minValue') ? TPRM().TypeProfileRootMerger.compareValues(M.getTyped(derived, 'minValue'), M.getTyped(base, 'minValue')) : null;
        if (cmin !== null && cmin !== undefined && cmin < 0) {
          // the tightest bound wins: a profile can't loosen what it inherits
          this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + derived.path, this.context.formatMessage(I18nConstants.SNAPSHOT_DIFF_LOOSENS, derived.path, 'minValue', M.typedPrimitiveValue(M.getTyped(derived, 'minValue')), M.typedPrimitiveValue(M.getTyped(base, 'minValue'))), 'warning'));
        } else if (!M.compareDeep(M.getTyped(derived, 'minValue')?.v, M.getTyped(base, 'minValue')?.v, false)) {
          copyTypedEl(derived, base, 'minValue');
        } else if (trimDifferential) {
          M.setTyped(derived, 'minValue', null);
        } else {
          M.setUserData(typedTarget(derived, 'minValue'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      // todo: what to do about conditions?
      // condition : id 0..*

      let hasMustSupport = M.has(derived, 'mustSupport');
      for (const ed of obligationProfileElements) {
        hasMustSupport = hasMustSupport || M.has(ed, 'mustSupport');
      }
      if (hasMustSupport) {
        const mse = primitiveCopy(M.el(derived, 'mustSupport'));
        for (const ed of obligationProfileElements) {
          this.mergeExtensions(mse, M.el(ed, 'mustSupport'));
          if (ed.mustSupport === true) {
            mse.value = true;
          }
        }
        if (!(M.has(base, 'mustSupport') && M.compareDeep(M.el(base, 'mustSupport'), mse, false))) {
          if (M.hasValue(base, 'mustSupport') && base.mustSupport === true && derived.mustSupport !== true && !fromSlicer) {
            this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + derived.path, 'Illegal constraint [must-support = false] when [must-support = true] in the base profile', 'error'));
          }
          M.setEl(base, 'mustSupport', mse);
        } else if (trimDifferential) {
          M.setEl(derived, 'mustSupport', null);
        } else {
          M.setUserData(M.el(derived, 'mustSupport'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      if (M.has(derived, 'mustHaveValue')) {
        if (!(M.has(base, 'mustHaveValue') && M.compareDeep(M.el(derived, 'mustHaveValue'), M.el(base, 'mustHaveValue'), false))) {
          if (M.hasValue(base, 'mustHaveValue') && base.mustHaveValue === true && derived.mustHaveValue !== true && !fromSlicer) {
            this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + derived.path, 'Illegal constraint [must-have-value = false] when [must-have-value = true] in the base profile', 'error'));
          }
          M.copyEl(derived, 'mustHaveValue', base);
        } else if (trimDifferential) {
          M.setEl(derived, 'mustHaveValue', null);
        } else {
          M.setUserData(M.el(derived, 'mustHaveValue'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }
      if (M.has(derived, 'valueAlternatives')) {
        if (!M.compareDeep(M.primitives(derived, 'valueAlternatives'), M.primitives(base, 'valueAlternatives'), false)) {
          for (const s of M.primitives(derived, 'valueAlternatives')) {
            if (!M.listHasValue(M.primitiveValues(base, 'valueAlternatives'), s.value)) {
              M.addPrimitive(base, 'valueAlternatives', s);
            }
          }
        } else if (trimDifferential) {
          M.setPrimitives(derived, 'valueAlternatives', []);
        } else {
          // the items of a repeating primitive have no object of their own: the list is marked
          M.setUserData(M.el(derived, 'valueAlternatives'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      // profiles cannot change : isModifier, defaultValue, meaningWhenMissing
      // but extensions can change isModifier
      if (isExtension) {
        if (M.has(derived, 'isModifier') && !(M.has(base, 'isModifier') && M.compareDeep(M.el(derived, 'isModifier'), M.el(base, 'isModifier'), false))) {
          M.copyEl(derived, 'isModifier', base);
        } else if (trimDifferential) {
          M.setEl(derived, 'isModifier', null);
        } else if (M.has(derived, 'isModifier')) {
          M.setUserData(M.el(derived, 'isModifier'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
        if (M.has(derived, 'isModifierReason') && !(M.has(base, 'isModifierReason') && M.compareDeep(M.el(derived, 'isModifierReason'), M.el(base, 'isModifierReason'), false))) {
          M.copyEl(derived, 'isModifierReason', base);
        } else if (trimDifferential) {
          M.setEl(derived, 'isModifierReason', null);
        } else if (M.has(derived, 'isModifierReason')) {
          M.setUserData(M.el(derived, 'isModifierReason'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
        if (base.isModifier === true && !M.has(base, 'isModifierReason')) {
          // we get here because modifier extensions don't get a modifier reason from the type
          base.isModifierReason = 'Modifier extensions are labelled as such because they modify the meaning or interpretation of the resource or element that contains them';
        }
      }

      let hasBinding = M.has(derived, 'binding');
      for (const ed of obligationProfileElements) {
        hasBinding = hasBinding || M.has(ed, 'binding');
      }
      if (hasBinding) {
        this.updateExtensionsFromDefinition(M.obj(dest, 'binding'), M.obj(source, 'binding'), derivedSrc, srcSD);
        const binding = M.obj(derived, 'binding');
        for (const ed of obligationProfileElements) {
          for (const ext of M.items(ed.binding, 'extension')) {
            if (EXT.EXT_BINDING_ADDITIONAL === ext.url) {
              const p = M.readStringExtension(ext, 'purpose');
              if (!M.existsInList(p, 'maximum', 'required', 'extensible')) {
                if (!hasExtensionDeep(binding, ext)) {
                  M.list(binding, 'extension').push(M.copy(ext));
                }
              }
            }
          }
          for (const ab of M.items(ed.binding, 'additional')) {
            if (!M.existsInList(ab.purpose, 'maximum', 'required', 'extensible')) {
              if (!M.items(binding, 'additional').some(t => M.compareDeep(t, ab, false))) {
                M.list(binding, 'additional').push(M.copy(ab));
              }
            }
          }
        }

        if (!M.has(base, 'binding') || !M.compareDeep(derived.binding, base.binding, false)) {
          // a binding can be made stronger, not weaker (required > extensible > preferred > example). A binding that
          // states no strength changes nothing about it: the element gets the strength of the base (which is all there
          // is, if the binding is only here because an obligation profile has one for the element)
          // (an obligation profile states a binding only to add additional bindings, and the strength it has to give is
          // not a statement about the element: for one of those, only a change from required is refused, as before)
          if (M.has(base, 'binding') && M.has(base.binding, 'strength') && M.has(derived.binding, 'strength') && this.isWeakerBinding(derived.binding.strength, base.binding.strength)
              && (base.binding.strength === 'required' || !this.constructor.isObligationProfile(derivedSrc))) {
            this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + derived.path, 'illegal attempt to change the binding on ' + derived.path + ' from ' + this.describeStrength(base.binding) + ' to ' + this.describeStrength(derived.binding), 'error'));
            //            throw new DefinitionException("StructureDefinition "+pn+" at "+derived.getPath()+": illegal attempt to change a binding from "+base.getBinding().getStrength().toCode()+" to "+derived.getBinding().getStrength().toCode());
          } else if (M.has(base, 'binding') && M.has(derived, 'binding') && base.binding.strength === 'required' && M.has(base.binding, 'valueSet') && M.has(derived.binding, 'valueSet')) {
            // the subset check needs terminology, which is asynchronous: it is done afterwards, by checkBindings()
            this.bindingChecks.push({
              pn,
              basePath: base.path,
              derivedPath: derived.path,
              baseValueSet: base.binding.valueSet,
              derivedValueSet: derived.binding.valueSet,
              srcSD,
              derivedSrc
            });
          }
          const d = derived.binding;
          const nb = M.copy(M.obj(base, 'binding'));
          if (!COPY_BINDING_EXTENSIONS) {
            delete nb.extension;
          }
          M.setEl(nb, 'description', null);
          for (const dex of M.items(d, 'extension')) {
            M.list(nb, 'extension').push(PUC.markExtensionSource(M.copy(dex), false, srcSD));
          }
          if (M.has(d, 'strength')) {
            nb.strength = d.strength;
          }
          if (M.has(d, 'description')) {
            nb.description = d.description;
          }
          if (M.has(d, 'valueSet')) {
            M.setEl(nb, 'valueSet', M.el(d, 'valueSet'));
          }
          for (const ab of M.items(d, 'additional')) {
            const eab = this.getMatchingAdditionalBinding(nb, ab);
            if (eab !== null) {
              this.mergeAdditionalBinding(eab, ab);
            } else {
              M.list(nb, 'additional').push(ab);
            }
          }
          base.binding = nb;
        } else if (trimDifferential) {
          delete derived.binding;
        } else {
          M.setUserData(derived.binding, UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      } else if (M.has(base, 'binding')) {
        removeExtensionsIf(base.binding, ext => PUC.NON_INHERITED_ED_URLS.includes(ext.url));
        for (const ex of M.items(base.binding, 'extension')) {
          PUC.markExtensionSource(ex, false, srcSD);
        }
      }

      if (M.has(derived, 'isSummary')) {
        if (!M.compareDeep(M.el(derived, 'isSummary'), M.el(base, 'isSummary'), false)) {
          if (M.has(base, 'isSummary') && this.context.getFHIRVersion() !== '1.4.0') { // work around a known issue with some 1.4.0 cosntraints
            throw new M.DefinitionException(this.context.formatMessage(I18nConstants.ERROR_IN_PROFILE__AT__BASE_ISSUMMARY___DERIVED_ISSUMMARY__, purl, derived.path, String(base.isSummary), String(derived.isSummary)));
          }
          M.copyEl(derived, 'isSummary', base);
        } else if (trimDifferential) {
          M.setEl(derived, 'isSummary', null);
        } else {
          M.setUserData(M.el(derived, 'isSummary'), UDN.SNAPSHOT_DERIVATION_EQUALS, true);
        }
      }

      // this would make sense but blows up the process later, so we let it happen anyway, and sort out the business rule elsewhere
      //if (!derived.hasContentReference() && !base.hasContentReference()) {

      if (M.has(derived, 'type')) {
        if (!M.compareDeep(M.items(derived, 'type'), M.items(base, 'type'), false)) {
          if (M.has(base, 'type')) {
            for (const ts of M.items(derived, 'type')) {
              this.checkTypeDerivation(purl, srcSD, base, derived, ts, path, derivedSrc.derivation === 'specialization');
            }
          }
          const inheritedTypes = [...M.items(base, 'type')];
          base.type = [];
          for (const t of M.items(derived, 'type')) {
            const tt = M.copy(t);
            //            tt.setUserData(DERIVATION_EQUALS, true);
            if (derivedSrc.derivation !== 'specialization') {
              this.inheritTypeRules(tt, inheritedTypes);
            }
            base.type.push(tt);
            for (const ex of M.items(tt, 'extension')) {
              PUC.markExtensionSource(ex, false, srcSD);
            }
          }
        } else if (trimDifferential) {
          derived.type = [];
        } else {
          for (const t of M.items(derived, 'type')) {
            M.setUserData(t, UDN.SNAPSHOT_DERIVATION_EQUALS, true);
            for (const ex of M.items(t, 'extension')) {
              PUC.markExtensionSource(ex, true, derivedSrc);
            }
          }
        }
      }

      mappings.merge(derived, base); // note reversal of names to be correct in .merge()

      // todo: constraints are cumulative. there is no replacing
      for (const s of M.items(base, 'constraint')) {
        M.setUserData(s, UDN.SNAPSHOT_IS_DERIVED, true);
        if (!M.has(s, 'source')) {
          s.source = srcSD.url;
        }
      }
      if (M.has(derived, 'constraint')) {
        for (const s of M.items(derived, 'constraint')) {
          if (!M.hasConstraintKey(base, s.key)) {
            const inv = M.copy(s);
            M.list(base, 'constraint').push(inv);
          } else {
            // same key: it has to be the same constraint
            for (const bc of M.items(base, 'constraint')) {
              if (s.key === bc.key && M.has(s, 'expression') && M.has(bc, 'expression') && s.expression.trim() !== bc.expression.trim()) {
                this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + derived.path, this.context.formatMessage(I18nConstants.SNAPSHOT_CONSTRAINT_KEY_CONFLICT, s.key, derived.path, s.expression, bc.expression), 'error'));
              }
            }
          }
        }
      }
      for (const id of M.primitives(derived, 'condition')) {
        if (!M.listHasValue(M.primitiveValues(base, 'condition'), id.value)) {
          M.addPrimitive(base, 'condition', id);
        }
      }

      // now, check that the constraints that depend on the type (a binding, maxLength etc) still make sense for the
      // types that are left; if not, delete them - see task 8477 and removeInapplicableTypeConstraints
      this.removeInapplicableTypeConstraints(dest, M.has(derived, 'type') && M.items(dest, 'type').length < baseTypeCount);

      //      // finally, we copy any extensions from source to dest
      //no, we already did.
    }
    if (M.hasTyped(dest, 'fixed')) {
      this.checkTypeOk(dest, M.getTyped(dest, 'fixed').type, srcSD, 'fixed');
    }
    if (M.hasTyped(dest, 'pattern')) {
      this.checkTypeOk(dest, M.getTyped(dest, 'pattern').type, srcSD, 'pattern');
    }
    //updateURLs(url, webUrl, dest);
  }

  getVersionResolutionRules(element) { // eslint-disable-line no-unused-vars
    return M.getVersionResolutionRules();
  }

  /**
   * @param {M.PrimitiveElement} dest
   * @param {M.PrimitiveElement} source
   * @returns {M.PrimitiveElement} a new one (to set with M.setEl)
   */
  mergeMarkdown(dest, source) {
    const mergedMarkdown = primitiveCopy(dest);
    if (!mergedMarkdown.hasValue() && source.hasValue()) {
      mergedMarkdown.value = source.value;
    } else if (mergedMarkdown.hasValue() && source.hasValue() && String(mergedMarkdown.value).startsWith('...')) {
      mergedMarkdown.value = appendDerivedTextToBase(source.value, mergedMarkdown.value);
    }
    for (const sourceExtension of source.extension) {
      const matchingExtension = this.findMatchingExtension(mergedMarkdown, sourceExtension);
      if (matchingExtension === null) {
        addExtensions(mergedMarkdown, [M.copy(sourceExtension)]);
      } else {
        M.setTyped(matchingExtension, 'value', M.getTyped(sourceExtension, 'value'));
      }
    }
    return mergedMarkdown;
  }

  /**
   * @param {M.PrimitiveElement} dest
   * @param {M.PrimitiveElement} source
   * @returns {M.PrimitiveElement} a new one (to set with M.setEl)
   */
  mergeStrings(dest, source) {
    const res = primitiveCopy(dest);
    if (!res.hasValue() && source.hasValue()) {
      res.value = source.value;
    } else if (res.hasValue() && source.hasValue() && String(res.value).startsWith('...')) {
      // labels are short display strings, so the derived text is appended with a space, not the
      // line break appendDerivedTextToBase uses for markdown
      res.value = source.value + ' ' + String(res.value).substring(3).trim();
    }
    for (const sourceExtension of source.extension) {
      const matchingExtension = this.findMatchingExtension(res, sourceExtension);
      if (matchingExtension === null) {
        addExtensions(res, [M.copy(sourceExtension)]);
      } else {
        M.setTyped(matchingExtension, 'value', M.getTyped(sourceExtension, 'value'));
      }
    }
    return res;
  }

  findMatchingExtension(res, extensionToMatch) {
    for (const elementExtension of M.getExtensionsByUrl(res, extensionToMatch.url)) {
      if (EXT.EXT_TRANSLATION === elementExtension.url) {
        const slang = M.readStringExtension(extensionToMatch, 'lang');
        const dlang = M.readStringExtension(elementExtension, 'lang');
        if (stringsEqual(slang, dlang)) {
          return elementExtension;
        }
      } else {
        return elementExtension;
      }

    }
    return null;
  }

  /**
   * A type-specifier decides how an instance is read, and a profile can't change that, so a type-specifier in a
   * differential doesn't override the base's (NON_OVERRIDING_ED_URLS). But a profile can narrow the type the base
   * reads: for a condition the base has, the differential's type-specifier can name a type derived from the base's
   * type - a profile of it, or a specialization of it (anything whose baseDefinition chain reaches it) - which is then
   * the type for that condition. Da Vinci CRD's CRDHooksRequest does this for CDSHooksRequest.context: for the
   * order-sign hook, CRDOrderSignContext, a profile of CDSHookOrderSignContext that profiles draftOrders.
   *
   * Where the base has type-specifiers, anything else in the differential - a condition the base doesn't have, a type
   * that can't be found or isn't derived from the base's, or no type at all - is ignored, with a warning.
   *
   * Where the base has none, a profile can't have any either: that's how type-specifiers work (they belong to the
   * definition of the type, since they decide how an instance is read). Nothing is merged here in that case; the
   * validator reports it as an error (SD_TYPE_SPEC_NOT_IN_BASE)
   */
  mergeTypeSpecifiers(dest, source, path, destSD, srcSD) {
    if (!M.hasExtension(source, EXT.EXT_TYPE_SPEC) || !M.hasExtension(dest, EXT.EXT_TYPE_SPEC)) {
      return; // where the base has none, the differential can't have any: the validator reports that
    }
    const replaced = new Set();
    for (const sext of M.getExtensionsByUrl(source, EXT.EXT_TYPE_SPEC)) {
      const condition = M.readStringExtension(sext, 'condition');
      const type = M.readStringExtension(sext, 'type');
      let dext = null;
      for (const t of M.getExtensionsByUrl(dest, EXT.EXT_TYPE_SPEC)) {
        const c = M.readStringExtension(t, 'condition');
        if (condition !== null && c !== null && condition.trim() === c.trim()) {
          dext = t;
        }
      }
      if (dext === null) {
        this.addMessage(vm('ProfileValidator', 'business-rule', path,
          this.context.formatMessage(I18nConstants.SD_TYPE_SPEC_NO_BASE_CONDITION, condition, dest.path), 'warning'));
        continue;
      }
      const baseType = M.readStringExtension(dext, 'type');
      if (type === null) {
        this.addMessage(vm('ProfileValidator', 'business-rule', path,
          this.context.formatMessage(I18nConstants.SD_TYPE_SPEC_NO_TYPE, condition, dest.path, baseType), 'warning'));
        continue;
      }
      if (type === baseType) {
        continue;
      }
      const sd = this.context.fetchResource('StructureDefinition', type);
      if (!sd) {
        this.addMessage(vm('ProfileValidator', 'business-rule', path,
          this.context.formatMessage(I18nConstants.SD_TYPE_SPEC_UNKNOWN_TYPE, condition, dest.path, type, baseType), 'warning'));
      } else if (!this.derivesFromType(sd, baseType)) {
        this.addMessage(vm('ProfileValidator', 'business-rule', path,
          this.context.formatMessage(I18nConstants.SD_TYPE_SPEC_NOT_DERIVED, condition, dest.path, type, baseType), 'warning'));
      } else {
        M.setTyped(M.getExtensionByUrl(dext, 'type'), 'value', M.getTyped(M.getExtensionByUrl(sext, 'type'), 'value'));
        PUC.markExtensionSource(dext, true, srcSD);
        replaced.add(dext);
      }
    }
    // the base's type-specifiers that stand are marked as any other extension the differential can't override is
    // (updateExtensionsFromDefinition, NON_OVERRIDING_ED_URLS)
    for (const t of M.getExtensionsByUrl(dest, EXT.EXT_TYPE_SPEC)) {
      if (!replaced.has(t)) {
        PUC.markExtensionSource(t, true, destSD);
      }
    }
  }

  /** whether sd is the type url, or derives from it (by its baseDefinition chain: as a profile or as a specialization) */
  derivesFromType(sd, url) {
    if (url === null || url === undefined) {
      return false;
    }
    const u = url.includes('|') ? url.substring(0, url.indexOf('|')) : url;
    const seen = new Set();
    while (sd && !seen.has(M.versionedUrl(sd))) {
      seen.add(M.versionedUrl(sd));
      if (u === sd.url || url === M.versionedUrl(sd)) {
        return true;
      }
      sd = M.has(sd, 'baseDefinition') ? this.context.fetchResource('StructureDefinition', sd.baseDefinition) : null;
    }
    return false;
  }

  updateExtensionsFromDefinition(dest, source, destSD, srcSD) {
    removeExtensionsIf(dest, ext => PUC.NON_INHERITED_ED_URLS.includes(ext.url) || (PUC.DEFAULT_INHERITED_ED_URLS.includes(ext.url) && M.hasExtension(source, ext.url)));

    for (const ext of M.items(source, 'extension')) {
      if (!M.hasExtension(dest, ext.url)) {
        M.list(dest, 'extension').push(PUC.markExtensionSource(M.copy(ext), false, srcSD));
      } else if (EXT.EXT_TYPE_SPEC === ext.url) {
        // merged by mergeTypeSpecifiers
      } else if (PUC.NON_OVERRIDING_ED_URLS.includes(ext.url)) {
        // do nothing
        for (const ex2 of M.getExtensionsByUrl(dest, ext.url)) {
          PUC.markExtensionSource(ex2, true, destSD);
        }
      } else if (PUC.OVERRIDING_ED_URLS.includes(ext.url)) {
        M.setTyped(M.getExtensionByUrl(dest, ext.url), 'value', M.getTyped(ext, 'value'));
        PUC.markExtensionSource(M.getExtensionByUrl(dest, ext.url), false, srcSD);
      } else {
        M.list(dest, 'extension').push(PUC.markExtensionSource(M.copy(ext), false, srcSD));
      }
    }
  }

  mergeAdditionalBinding(dest, source) {
    for (const t of M.items(source, 'usage')) {
      if (!this.hasUsage(dest, t)) {
        M.list(dest, 'usage').push(t);
      }
    }
    if (M.has(source, 'any')) {
      dest.any = source.any;
    }
    if (M.has(source, 'shortDoco')) {
      dest.shortDoco = source.shortDoco;
    }
    if (M.has(source, 'documentation')) {
      dest.documentation = source.documentation;
    }

  }

  hasUsage(dest, tgt) {
    for (const t of M.items(dest, 'usage')) {
      // Java Coding.matches: code and system
      const codeMatches = !!t.code && !!tgt.code && M.has(t.code, 'code') && M.has(tgt.code, 'code') && M.has(t.code, 'system') && M.has(tgt.code, 'system') &&
        t.code.code === tgt.code.code && t.code.system === tgt.code.system;
      // Java: the value's equals(), which is identity (UsageContext.value is always a complex type)
      const tv = M.getTyped(t, 'value');
      const gv = M.getTyped(tgt, 'value');
      if (codeMatches && tv && gv && tv.v === gv.v) {
        return true;
      }
    }
    return false;
  }

  getMatchingAdditionalBinding(nb, ab) {
    for (const t of M.items(nb, 'additional')) {
      if (t.valueSet !== null && t.valueSet !== undefined && t.valueSet === ab.valueSet && (t.purpose ?? null) === (ab.purpose ?? null) && !M.has(ab, 'usage')) {
        return t;
      }
    }
    return null;
  }

  /** Java tgt.getExtensionList().addAll(src.getExtensionList()) (an element or a PrimitiveElement) */
  mergeExtensions(tgt, src) {
    addExtensions(tgt, M.extensions(src));
  }

  /**
   * Aggregation and versioning on a type in the base still apply when the differential restates the type without them -
   * e.g. to narrow its target profiles, which is what a slice on a Reference usually does. Leaving them out doesn't
   * remove them (#733)
   */
  inheritTypeRules(tt, inheritedTypes) {
    for (const bt of inheritedTypes) {
      if (M.has(bt, 'code') && M.has(tt, 'code') && M.workingCode(bt) === M.workingCode(tt)) {
        if (!M.has(tt, 'aggregation') && M.has(bt, 'aggregation')) {
          for (const a of M.primitives(bt, 'aggregation')) {
            M.addPrimitive(tt, 'aggregation', a);
          }
        }
        if (!M.has(tt, 'versioning') && M.has(bt, 'versioning')) {
          M.copyEl(bt, 'versioning', tt);
        }
        return;
      }
    }
  }

  checkTypeDerivation(purl, srcSD, base, derived, ts, path, specialising) {
    let ok = false;
    const b = [];
    const t = M.workingCode(ts);
    const tDesc = typeRefToString(ts);
    for (const td of M.items(base, 'type')) {
      let matchType = false;
      const tt = M.workingCode(td);
      b.push(typeRefToString(td));
      if (M.has(td, 'code') && (tt === t)) {
        matchType = true;
      }
      if (!matchType) {
        const sdt = this.context.fetchTypeDefinitionRaw(tt);
        if (sdt && (sdt.abstract === true || sdt.kind === 'logical')) {
          let sdb = this.context.fetchTypeDefinitionRaw(t);
          while (sdb && !matchType) {
            matchType = sdb.type === sdt.type;
            sdb = this.findProfile(M.el(sdb, 'baseDefinition'), sdb);
          }
        }
      }
      // work around for old badly generated SDs (DONT_DO_THIS: not ported)
      if (matchType) {
        copyNewExtensions(ts, td, 'http://hl7.org/fhir/StructureDefinition/elementdefinition-type-must-support');
        copyExtensions(ts, td, 'http://hl7.org/fhir/StructureDefinition/elementdefinition-pattern', 'http://hl7.org/fhir/StructureDefinition/obligation', 'http://hl7.org/fhir/tools/StructureDefinition/obligation');
        if (M.has(ts, 'targetProfile')) {
          // check that any derived target has a reference chain back to one of the base target profiles
          for (const u of M.primitives(ts, 'targetProfile')) {
            const url = u.value;
            const tgtOk = !M.has(td, 'targetProfile') || this.sdConformsToTargets(path, derived.path, url, M.getVersionResolutionRules(), td);
            if (tgtOk) {
              ok = true;
            } else if (specialising) {
              ok = true;
            } else {
              this.addMessage(vm('InstanceValidator', 'business-rule', derived.path, this.context.formatMessage(I18nConstants.ERROR_AT__THE_TARGET_PROFILE__IS_NOT__VALID_CONSTRAINT_ON_THE_BASE_, purl, derived.path, url, canonicalListToString(M.primitiveValues(td, 'targetProfile'))), 'error'));
            }
          }
        } else {
          ok = true;
        }
      }
    }
    if (!ok && !PUC.isSuppressIgnorableExceptions()) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.STRUCTUREDEFINITION__AT__ILLEGAL_CONSTRAINED_TYPE__FROM__IN_, purl, derived.path, tDesc, b.join(', '), srcSD.url));
    }
  }

  // visited: the profiles looked at already. A profile that is its own base, or imposes itself (directly, or by way of
  // others), would be followed without end
  sdConformsToTargets(path, dPath, url, rules, td, visited = new Set()) {
    if (visited.has(url)) {
      return false;
    }
    visited.add(url);
    if (hasTargetProfile(td, url)) {
      return true;
    }
    if (url !== null && url !== undefined && url.includes('|') && hasTargetProfile(td, url.substring(0, url.indexOf('|')))) {
      return true;
    }
    const sd = this.context.fetchResourceRaw('StructureDefinition', url, rules);
    if (!sd) {
      this.addMessage(vm('InstanceValidator', 'business-rule', path, 'Cannot check whether the target profile ' + url + ' on ' + dPath + ' is valid constraint on the base because it is not known', 'warning'));
      return true;
    } else {
      if (M.has(sd, 'baseDefinition') && this.sdConformsToTargets(path, dPath, sd.baseDefinition, M.getVersionResolutionRules(), td, visited)) {
        return true;
      }
      for (const ext of M.getExtensionsByUrl(sd, EXT.EXT_SD_IMPOSE_PROFILE)) {
        if (this.sdConformsToTargets(path, dPath, M.extensionString(ext), M.getVersionResolutionRules(), td, visited)) {
          return true;
        }
      }
    }
    return false;
  }

  checkTypeOk(dest, ft, sd, fieldName) {
    let ok = false;
    const types = [];
    if (dest.path.includes('.')) {
      for (const t of M.items(dest, 'type')) {
        if (M.has(t, 'code') && !types.includes(M.workingCode(t))) {
          types.push(M.workingCode(t));
        }
        ok = ok || ft === M.workingCode(t);
      }
    } else {
      types.push(sd.type);
      ok = ok || ft === sd.type;

    }
    if (!ok) {
      this.addMessage(vm('InstanceValidator', 'conflict', dest.id, 'The ' + fieldName + ' value has type \'' + ft + '\' which is not valid (valid ' + pluralize('type', M.items(dest, 'type').length) + ': [' + types.join(', ') + '])', 'error'));
    }
  }

  hasBindableType(ed) {
    const codes = [];
    for (const tr of M.items(ed, 'type')) {
      codes.push(M.workingCode(tr));
    }
    if (codes.length === 0 && M.has(ed, 'path') && !ed.path.includes('.')) {
      // the root element has no type: it is the type (e.g. the root of a CodeableConcept profile)
      codes.push(ed.path);
    }
    for (const code of codes) {
      if (M.existsInList(code, 'Coding', 'CodeableConcept', 'Quantity', 'uri', 'string', 'code', 'CodeableReference')) {
        return true;
      }
      // as getTypeCharacteristics, only the type definition's own extensions are read: no snapshot (core #2895)
      const sd = this.context.fetchTypeDefinitionRaw(code);
      if (sd && M.hasExtension(sd, EXT.EXT_BINDING_STYLE)) {
        return true;
      }
      const tc = PUC.getTypeCharacteristics(this.context, code);
      if (tc && tc.has('can-bind')) {
        return true;
      }
    }
    return false;
  }

  isLargerMax(derived, base) {
    if ('*' === base) {
      return false;
    }
    if ('*' === derived) {
      return true;
    }
    return parseInt(derived, 10) > parseInt(base, 10);
  }

  /** @param expBase, expDerived - expanded ValueSets */
  checkSubset(expBase, expDerived) {
    const codes = new Set();
    this.checkCodesInExpansion(codes, M.items(expDerived.expansion, 'contains'), expBase.expansion);
    if (codes.size === 0) {
      return null;
    } else {
      return 'The codes \'' + [...codes].filter(c => c !== null && c !== undefined).join(',') + '\' are not in the base valueset';
    }
  }

  checkCodesInExpansion(codes, contains, expansion) {
    for (const cc of contains) {
      if (!this.inExpansion(cc, M.items(expansion, 'contains'))) {
        codes.add(cc.code);
      }
      this.checkCodesInExpansion(codes, M.items(cc, 'contains'), expansion);
    }
  }

  inExpansion(cc, contains) {
    for (const cc1 of contains) {
      if (cc.system === cc1.system && cc.code === cc1.code) {
        return true;
      }
      if (this.inExpansion(cc, M.items(cc1, 'contains'))) {
        return true;
      }
    }
    return false;
  }

  /**
   * The check updateFromDefinition makes in Java when a derived binding narrows a required binding: that the
   * derived value set is a subset of the base one. Here it is done after generation (terminology is asynchronous),
   * for the checks generation collected (bindingChecks), with the same messages.
   * @param {Object|null} terminology - the FHIRPath terminology service interface (resolveValueSet, expand,
   *   validateCode: library/fhir/fhirpath/tx-server-terminology.js); null: nothing is checked
   */
  async checkBindings(terminology) {
    if (!terminology) {
      return;
    }
    const checks = this.bindingChecks.splice(0, this.bindingChecks.length);
    for (const bc of checks) {
      await this.checkBinding(terminology, bc);
    }
  }

  /** one of checkBindings' checks: the lines of Java's updateFromDefinition */
  async checkBinding(terminology, bc) {
    const pn = bc.pn;
    const baseVs = terminology.resolveValueSet(null, null, bc.baseValueSet);
    const contextVs = terminology.resolveValueSet(null, null, bc.derivedValueSet);
    if (!baseVs) {
      this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + bc.basePath, 'Binding ' + bc.baseValueSet + ' could not be located', 'warning'));
    } else if (!contextVs) {
      this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + bc.derivedPath, 'Binding ' + bc.derivedValueSet + ' could not be located', 'warning'));
    } else {
      const expBase = await terminology.expand(null, null, baseVs);
      const expDerived = await terminology.expand(null, null, contextVs);
      const vsBase = expBase && expBase.ok ? expBase.valueSet : null;
      const vsDerived = expDerived && expDerived.ok ? expDerived.valueSet : null;
      if (!vsBase) {
        this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + bc.basePath, 'Binding ' + bc.baseValueSet + ' could not be expanded', 'warning'));
      } else if (!vsDerived) {
        this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + bc.derivedPath, 'Binding ' + bc.derivedValueSet + ' could not be expanded', 'warning'));
      } else if (M.hasExtension(vsBase.expansion, EXT.EXT_EXP_TOOCOSTLY)) {
        if (M.hasExtension(vsDerived.expansion, EXT.EXT_EXP_TOOCOSTLY) || M.items(vsDerived.expansion, 'contains').length > 100) {
          this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + bc.derivedPath, 'Unable to check if ' + bc.derivedValueSet + ' is a proper subset of ' + bc.baseValueSet + ' - base value set is too large to check', 'warning'));
        } else {
          let ok = true;
          for (const cc of M.items(vsDerived.expansion, 'contains')) {
            const vr = await terminology.validateCode(null, null, codingElement(cc), baseVs, {});
            if (!vr || !vr.ok) {
              ok = false;
              break;
            }
          }
          if (!ok) {
            this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + bc.derivedPath, 'Binding ' + bc.derivedValueSet + ' is not a subset of binding ' + bc.baseValueSet, 'error'));
          }
        }
      } else if (M.items(vsBase.expansion, 'contains').length === 1000 ||
        M.items(vsDerived.expansion, 'contains').length === 1000) {
        this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + bc.derivedPath, 'Unable to check if ' + bc.derivedValueSet + ' is a proper subset of ' + bc.baseValueSet + ' - value set is too large to check', 'warning'));
      } else {
        const msgs = this.checkSubset(vsBase, vsDerived);
        if (msgs !== null) {
          this.addMessage(vm('ProfileValidator', 'business-rule', pn + '.' + bc.derivedPath, 'Binding ' + bc.derivedValueSet + ' is not a subset of binding ' + bc.baseValueSet + ' because ' + msgs, 'error'));
        }
      }
    }
  }

  /**
   * Java getElementById(source, elements, contentRefElement): the element a content reference points to
   * @param contentRefElement - the contentReference (a string, a PrimitiveElement or a holder)
   */
  getElementById(source, elements, contentRefElement) {
    let contentReference = uriValue(contentRefElement);
    if (!contentReference.startsWith('#') && contentReference.includes('#')) {
      const url = contentReference.substring(0, contentReference.indexOf('#'));
      contentReference = contentReference.substring(contentReference.indexOf('#'));
      if (url !== source.url) {
        source = this.findProfile(contentRefElement, source);
        if (source === null) {
          return null;
        }
        elements = M.items(source.snapshot, 'element');
      }
    }
    for (const ed of elements) {
      if (M.has(ed, 'id') && ('#' + ed.id) === contentReference) {
        return new (require('./profile-utilities').ElementDefinitionResolution)(source, ed);
      }
    }
    return null;
  }

  tail(path) {
    if (path === null || path === undefined) {
      return '';
    } else if (path.includes('.')) {
      return path.substring(path.lastIndexOf('.') + 1);
    } else {
      return path;
    }
  }

  isConstrainedDataType(value) {
    const sd = this.context.fetchTypeDefinitionRaw(value);
    if (!sd) { // might be running before all SDs are available
      return M.existsInList(value, 'SimpleQuantity', 'MoneyQuantity');
    } else {
      return sd.kind === 'complex-type' && sd.derivation === 'constraint';
    }
  }

  baseType(value) {
    const sd = this.context.fetchTypeDefinitionRaw(value);
    if (sd) { // might be running before all SDs are available
      return M.sdTypeName(sd);
    }
    if (M.existsInList(value, 'SimpleQuantity', 'MoneyQuantity')) {
      return 'Quantity';
    }
    throw new M.DefinitionException(this.context.formatMessage(I18nConstants.INTERNAL_ERROR___TYPE_NOT_KNOWN_, value));
  }

  isPrimitive(value) {
    const sd = this.context.fetchTypeDefinitionRaw(value);
    if (!sd) { // might be running before all SDs are available
      return M.existsInList(value, 'base64Binary', 'boolean', 'canonical', 'code', 'date', 'dateTime', 'decimal', 'id', 'instant', 'integer', 'integer64', 'markdown', 'oid', 'positiveInt', 'string', 'time', 'unsignedInt', 'uri', 'url', 'uuid');
    } else {
      return sd.kind === 'primitive-type';
    }
  }

  sortDifferential(base, diff, name, errors, errorIfChanges) {
    let index = 0;
    const differential = M.obj(diff, 'differential');
    for (const ed of M.items(differential, 'element')) {
      M.setUserData(ed, UDN.SNAPSHOT_SORT_ed_index, String(index));
      index++;
    }
    const original = [];
    original.push(...M.items(differential, 'element'));
    const diffList = M.list(differential, 'element');
    const lastCount = diffList.length;
    // first, we move the differential elements into a tree
    if (diffList.length === 0) {
      return;
    }

    let edh = null;
    let i = 0;
    if (diffList[0].path.includes('.')) {
      const newPath = diffList[0].path.split('.')[0];
      const e = { path: newPath };
      edh = new ElementDefinitionHolder(e, true);
    } else {
      edh = new ElementDefinitionHolder(diffList[0]);
      i = 1;
    }

    // (Java works out hasSlicing here - in a differential, slicing may not be stated explicitly - and doesn't use it)

    this.processElementsIntoTree(edh, i, diffList);

    // now, we sort the siblings throughout the tree
    const cmp = new ElementDefinitionComparer(true, base, M.items(base.snapshot, 'element'), '', 0, name, base.type);
    this.sortElements(edh, cmp, errors);

    // now, we serialise them back to a list
    const newDiff = [];
    this.writeElements(edh, newDiff);
    if (errorIfChanges) {
      this.compareDiffs(original, newDiff, errors);
    }
    diffList.length = 0;
    diffList.push(...newDiff);

    if (lastCount !== diffList.length) {
      errors.push('Sort failed: counts differ; at least one of the paths in the differential is illegal');
    }
  }

  compareDiffs(diffList, newDiff, errors) {
    if (diffList.length !== newDiff.length) {
      errors.push('The diff list size changed when sorting - was ' + diffList.length + ' is now ' + newDiff.length +
        ' [' + diffList.map(edToString).join(', ') + ']/[' + newDiff.map(edToString).join(', ') + ']');
    } else {
      for (let i = 0; i < Math.min(diffList.length, newDiff.length); i++) {
        const e = diffList[i];
        const n = newDiff[i];
        if (n.path !== e.path) {
          errors.push('The element ' + (M.has(e, 'id') ? e.id : e.path) + ' @diff[' + M.getUserString(e, UDN.SNAPSHOT_SORT_ed_index) + '] is out of order (and maybe others after it)');
          return;
        }
      }
    }
  }

  processElementsIntoTree(edh, i, list) {
    const path = edh.getSelf().path;
    const prefix = path + '.';
    while (i < list.length && list[i].path.startsWith(prefix)) {
      if (list[i].path.substring(prefix.length + 1).includes('.')) {
        const newPath = prefix + list[i].path.substring(prefix.length).split('.')[0];
        const e = { path: newPath };
        const child = new ElementDefinitionHolder(e, true);
        edh.getChildren().push(child);
        i = this.processElementsIntoTree(child, i, list);

      } else {
        const child = new ElementDefinitionHolder(list[i]);
        edh.getChildren().push(child);
        i = this.processElementsIntoTree(child, i + 1, list);
      }
    }
    return i;
  }

  sortElements(edh, cmp, errors) {
    if (edh.getChildren().length === 1) {
      // special case - sort needsto allocate base numbers, but there'll be no sort if there's only 1 child. So in that case, we just go ahead and allocated base number directly
      edh.getChildren()[0].baseIndex = cmp.find(edh.getChildren()[0].getSelf().path, false);
    } else {
      edh.getChildren().sort((a, b) => cmp.compare(a, b));
    }
    if (this.debug) {
      cmp.checkForErrors(errors);
    }

    for (const child of edh.getChildren()) {
      if (child.getChildren().length > 0) {
        const ccmp = this.getComparer(cmp, child);
        if (ccmp !== null) {
          this.sortElements(child, ccmp, errors);
        }
      }
    }
  }

  getComparer(cmp, child) {
    // what we have to check for here is running off the base profile into a data type profile
    const ed = cmp.snapshot[child.getBaseIndex()];
    const edTypes = M.items(ed, 'type');
    const childTypes = M.items(child.getSelf(), 'type');
    let ccmp;
    if (edTypes.length === 0 || this.isAbstract(M.workingCode(edTypes[0])) || M.workingCode(edTypes[0]) === ed.path) {
      if (M.has(ed, 'type') && 'Resource' === M.workingCode(edTypes[0]) && (M.has(child.getSelf(), 'type') && M.has(childTypes[0], 'profile'))) {
        if (M.primitives(childTypes[0], 'profile').length > 1) {
          throw new M.FHIRException(this.context.formatMessage(I18nConstants.UNHANDLED_SITUATION_RESOURCE_IS_PROFILED_TO_MORE_THAN_ONE_OPTION__CANNOT_SORT_PROFILE));
        }
        let profile = this.findProfile(M.primitives(childTypes[0], 'profile')[0], cmp.src);
        while (profile !== null && profile.derivation === 'constraint') {
          profile = this.findProfile(M.el(profile, 'baseDefinition'), profile);
        }
        if (profile === null) {
          ccmp = null; // this might happen before everything is loaded. And we don't so much care about sot order in this case
        } else {
          ccmp = new ElementDefinitionComparer(true, profile, M.items(profile.snapshot, 'element'), profile.type, child.getSelf().path.length, cmp.name, present(profile));
        }
      } else {
        ccmp = new ElementDefinitionComparer(true, cmp.src, cmp.snapshot, cmp.base, cmp.prefixLength, cmp.name, cmp.name);
      }
    } else if (M.workingCode(edTypes[0]) === 'Extension' && childTypes.length === 1 && M.has(childTypes[0], 'profile')) {
      const profile = this.findProfile(M.primitives(childTypes[0], 'profile')[0], cmp.src);
      if (profile === null) {
        ccmp = null; // this might happen before everything is loaded. And we don't so much care about sot order in this case
      } else {
        ccmp = new ElementDefinitionComparer(true, profile, M.items(profile.snapshot, 'element'), this.resolveType(M.workingCode(edTypes[0]), cmp.src), child.getSelf().path.length, cmp.name, present(profile));
      }
    } else if (edTypes.length === 1 && M.workingCode(edTypes[0]) !== '*') {
      const profile = this.findProfile(PUC.sdNs(M.workingCode(edTypes[0])), cmp.src);
      if (profile === null) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.UNABLE_TO_RESOLVE_PROFILE__IN_ELEMENT_, PUC.sdNs(M.workingCode(edTypes[0])), ed.path));
      }
      ccmp = new ElementDefinitionComparer(false, profile, M.items(profile.snapshot, 'element'), this.resolveType(M.workingCode(edTypes[0]), cmp.src), child.getSelf().path.length, cmp.name, present(profile));
    } else if (childTypes.length === 1) {
      const profile = this.findProfile(PUC.sdNs(M.workingCode(childTypes[0])), cmp.src);
      if (profile === null) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.UNABLE_TO_RESOLVE_PROFILE__IN_ELEMENT_, PUC.sdNs(M.workingCode(edTypes[0])), ed.path));
      }
      ccmp = new ElementDefinitionComparer(false, profile, M.items(profile.snapshot, 'element'), M.workingCode(childTypes[0]), child.getSelf().path.length, cmp.name, present(profile));
    } else if (ed.path.endsWith('[x]') && !child.getSelf().path.endsWith('[x]')) {
      const edLastNode = pathTail(ed.path);
      const childLastNode = pathTail(child.getSelf().path);
      let p = childLastNode.substring(edLastNode.length - 3);
      if (this.isPrimitive(M.uncapitalize(p))) {
        p = M.uncapitalize(p);
      }
      const sd = this.findProfile(PUC.sdNs(p), cmp.src);
      if (sd === null) {
        throw new M.DefinitionException(this.context.formatMessage(I18nConstants.UNABLE_TO_FIND_PROFILE__AT_, p, ed.id));
      }
      ccmp = new ElementDefinitionComparer(false, sd, M.items(sd.snapshot, 'element'), p, child.getSelf().path.length, cmp.name, present(sd));
    } else if (M.has(child.getSelf(), 'type') && M.workingCode(childTypes[0]) === 'Reference') {
      for (const t of childTypes) {
        if (M.workingCode(t) !== 'Reference') {
          throw new M.DefinitionException(this.context.formatMessage(I18nConstants.CANT_HAVE_CHILDREN_ON_AN_ELEMENT_WITH_A_POLYMORPHIC_TYPE__YOU_MUST_SLICE_AND_CONSTRAIN_THE_TYPES_FIRST_SORTELEMENTS_, ed.path, PUC.typeCode(edTypes)));
        }
      }
      const profile = this.findProfile(PUC.sdNs(M.workingCode(edTypes[0])), cmp.src);
      ccmp = new ElementDefinitionComparer(false, profile, M.items(profile.snapshot, 'element'), M.workingCode(edTypes[0]), child.getSelf().path.length, cmp.name, present(profile));
    } else if (!M.has(child.getSelf(), 'type') && M.workingCode(edTypes[0]) === 'Reference') {
      for (const t of edTypes) {
        if (M.workingCode(t) !== 'Reference') {
          throw new M.DefinitionException(this.context.formatMessage(I18nConstants.NOT_HANDLED_YET_SORTELEMENTS_, ed.path, PUC.typeCode(edTypes)));
        }
      }
      const profile = this.findProfile(PUC.sdNs(M.workingCode(edTypes[0])), cmp.src);
      ccmp = new ElementDefinitionComparer(false, profile, M.items(profile.snapshot, 'element'), M.workingCode(edTypes[0]), child.getSelf().path.length, cmp.name, present(profile));
    } else {
      // this is allowed if we only profile the extensions
      const profile = this.findProfile(PUC.sdNs('Element'), cmp.src);
      if (profile === null) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.UNABLE_TO_RESOLVE_PROFILE__IN_ELEMENT_, PUC.sdNs(M.workingCode(edTypes[0])), ed.path));
      }
      ccmp = new ElementDefinitionComparer(false, profile, M.items(profile.snapshot, 'element'), 'Element', child.getSelf().path.length, cmp.name, present(profile));
      //      throw new Error("Not handled yet (sortElements: "+ed.getPath()+":"+typeCode(ed.getTypeList())+")");
    }
    return ccmp;
  }

  resolveType(code, src) {
    if (isAbsoluteUrl(code)) {
      const sd = this.findProfile(code, src);
      if (sd !== null) {
        return sd.type;
      }
    }
    return code;
  }

  isAbstract(code) {
    return code === 'Element' || code === 'BackboneElement' || code === 'Resource' || code === 'DomainResource';
  }

  writeElements(edh, list) {
    if (!edh.isPlaceHolder()) {
      list.push(edh.getSelf());
    }
    for (const child of edh.getChildren()) {
      this.writeElements(child, list);
    }
  }

  findProfileStr(ref, source) {
    return this.findProfile(ref, source);
  }

  /**
   * @param ref - the reference: a string, a PrimitiveElement (M.el) or a holder (M.primitives)
   * @param source - the resource the reference is in (Java: whose package, if it is the core one, is switched for the
   *   extension pack; the context here doesn't use it)
   */
  findProfile(ref, source) {
    let url = uriValue(ref);
    if (url === null) {
      return null;
    }
    if (url.includes('#')) {
      url = url.substring(0, url.indexOf('#'));
    }
    let u = url;
    let v = null;
    if (url.includes('|')) {
      v = url.substring(u.indexOf('|') + 1);
      u = u.substring(0, u.indexOf('|'));
    }
    if (this.parameters) {
      const params = M.items(this.parameters, 'parameter');
      const pv = (p) => M.typedPrimitiveValue(M.getTyped(p, 'value'));
      if (v === null) {
        for (const p of params) {
          if ('default-profile-version' === p.name) {
            const s = pv(p);
            if (s.startsWith(u + '|')) {
              v = s.substring(s.indexOf('|') + 1);
            }
          }
        }
      }
      for (const p of params) {
        if ('force-profile-version' === p.name) {
          const s = pv(p);
          if (s.startsWith(u + '|')) {
            v = s.substring(s.indexOf('|') + 1);
          }
        }
      }
      for (const p of params) {
        if ('check-profile-version' === p.name) {
          const s = pv(p);
          if (s.startsWith(u + '|')) {
            const vc = s.substring(s.indexOf('|') + 1);
            if (vc !== v) {
              throw new M.FHIRException('Profile resolves to ' + v + ' which does not match required profile version v' + vc);
            }
          }
        }
      }
    }
    // switch the extension pack in (Java: if the source is from the core package, it isn't passed on - the context
    // here doesn't use the source)
    let sd = this.context.fetchResource('StructureDefinition', u, M.getVersionResolutionRules(), v, source) || null;
    if (sd === null) {
      const xver = this.getXver();
      if (xver && xverStatusName(xver.status(u)) === 'Valid') {
        sd = xver.getDefinition(u) || null;
        if (sd !== null && !M.has(sd, 'snapshot')) {
          this.contextGenerateSnapshot(sd);
        }
      }
    }
    return sd;
  }

  /**
   * Java new ContextUtilities(getContext()).generateSnapshot(sd): a snapshot for a StructureDefinition the context
   * doesn't have (a cross-version extension), with a ProfileUtilities of its own
   */
  contextGenerateSnapshot(p) {
    if (!M.has(p, 'baseDefinition')) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.PROFILE___HAS_NO_BASE_AND_NO_SNAPSHOT, p.name, p.url));
    }
    let sd = this.context.fetchResource('StructureDefinition', p.baseDefinition, M.getVersionResolutionRules(), null, p);
    if (!sd && 'http://hl7.org/fhir/StructureDefinition/Base' === M.baseDefinitionNoVersion(p)) {
      sd = PUC.makeBaseDefinition(p.fhirVersion);
    }
    if (!sd) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.PROFILE___BASE__COULD_NOT_BE_RESOLVED, p.name, p.url, p.baseDefinition));
    }
    const msgs = [];
    const errors = [];
    const pu = new PUC(this.context, msgs, this.pkp);
    pu.autoFixSliceNames = true;
    pu.wantThrowExceptions = false;
    pu.forPublication = this.forPublication;
    pu.suppressedMappings = this.suppressedMappings;
    pu.localFileNames = this.localFileNames;
    pu.targetPageSets.push(...this.targetPageSets);
    pu.xver = this.getXver();
    if (sd.derivation === 'constraint') {
      pu.sortDifferential(sd, p, p.url, errors, true);
    }
    pu.debug = false;
    for (const err of errors) {
      msgs.push(vm('ProfileValidator', 'exception', M.getUserString(p, 'path'), 'Error sorting Differential: ' + err, 'error'));
    }
    pu.generateSnapshot(sd, p, p.url, M.getUserString(sd, UDN.render_webroot), p.name);
    for (const msg of msgs) {
      if ((!PUC.isSuppressIgnorableExceptions() && msg.level === 'error') || msg.level === 'fatal') {
        if (!msg.ignorableError) {
          throw new M.DefinitionException(this.context.formatMessage(I18nConstants.PROFILE___ELEMENT__ERROR_GENERATING_SNAPSHOT_, p.name, p.url, msg.path, msg.message));
        }
        // (Java logs ignorable ones)
      }
    }
  }

  setIds(sd, checkFirst) {
    if (!checkFirst || !M.has(sd, 'differential') || this.hasMissingIds(M.items(sd.differential, 'element'))) {
      if (!sd.differential) {
        sd.differential = {};
      }
      this.generateIds(M.list(sd.differential, 'element'), sd.url, sd.type, sd);
    }
    // (Java's getSnapshot() makes an empty snapshot, which doesn't count as one - hasSnapshot() is false, and it's not
    // serialised. An empty object here would count: the context would take the profile to have a snapshot already,
    // and never generate one. So a profile with no snapshot is left without one - there are no ids to set in it)
    if (M.has(sd, 'snapshot') && (!checkFirst || this.hasMissingIds(M.items(sd.snapshot, 'element')))) {
      this.generateIds(M.list(sd.snapshot, 'element'), sd.url, sd.type, sd);
    }
  }

  hasMissingIds(list) {
    for (const ed of list) {
      if (!M.has(ed, 'id')) {
        return true;
      }
    }
    return false;
  }

  generateIds(list, name, type, srcSD) {
    if (list.length === 0) {
      return;
    }

    const idList = new Map();
    const replacedIds = new Map();

    const sliceInfo = new SliceList();
    // first pass, update the element ids
    for (const ed of list) {
      this.generateIdForElement(list, name, type, srcSD, ed, sliceInfo, replacedIds, idList);
    }
    // second path - fix up any broken path based id references

  }

  generateIdForElement(list, name, type, srcSD, ed, sliceInfo, replacedIds, idList) {
    const paths = [];
    if (!M.has(ed, 'path')) {
      throw new M.DefinitionException(this.context.formatMessage(I18nConstants.NO_PATH_ON_ELEMENT_DEFINITION__IN_, String(list.indexOf(ed)), name));
    }
    sliceInfo.seeElement(ed);
    const pl = ed.path.split('.');
    for (let i = paths.length; i < pl.length; i++) { // -1 because the last path is in focus
      paths.push(pl[i]);
    }
    const slices = sliceInfo.analyse(paths);

    let b = paths[0];
    for (let i = 1; i < paths.length; i++) {
      b += '.';
      const s = paths[i];
      const p = slices[i];
      b += this.fixChars(s);
      if (p !== null) {
        b += ':';
        b += p;
      }
    }
    const bs = b;
    if (M.has(ed, 'id')) {
      replacedIds.set(ed.id, ed.path);
    }
    ed.id = bs;
    if (idList.has(bs)) {
      this.addMessage(vm('ProfileValidator', 'business-rule', name + '.' + bs, this.context.formatMessage(I18nConstants.SAME_ID_ON_MULTIPLE_ELEMENTS__IN_, bs, idList.get(bs), ed.path, name), 'error'));
    }
    idList.set(bs, ed.path);
    if (M.has(ed, 'contentReference') && ed.contentReference.startsWith('#')) {
      const s = ed.contentReference;
      const typeURL = this.getUrlForSource(type, srcSD);
      ed.contentReference = typeURL + s;
    }
  }

  getUrlForSource(type, srcSD) {
    if (srcSD.kind === 'logical') {
      return srcSD.url;
    } else {
      return 'http://hl7.org/fhir/StructureDefinition/' + type;
    }
  }

  fixChars(s) {
    return s.replaceAll('_', '-');
  }






  readChoices(ed, children) {
    const result = [];
    for (const c of M.items(ed, 'constraint')) {
      const grp = this.processConstraint(children, c);
      if (grp !== null) {
        result.push(grp);
      }
    }
    return result;
  }

  /** (Java parses with its FHIRPathEngine, allowing unknown functions) */
  processConstraint(children, c) {
    if (!M.has(c, 'expression')) {
      return null;
    }
    let expr = null;
    try {
      expr = parseFhirPath(c.expression, { allowUnknownFunctions: true });
    } catch {
      return null;
    }
    if (expr.kind !== Kind.Group || expr.opNext === null || !(expr.operation === Operation.Equals || expr.operation === Operation.LessOrEqual)) {
      return null;
    }
    let n1 = expr.group;
    const n2 = expr.opNext;
    if (n2.kind !== Kind.Constant || n2.inner !== null || n2.opNext !== null || !n2.constant || '1' !== String(n2.constant.value)) {
      return null;
    }
    const grp = new (require('./profile-utilities').ElementChoiceGroup)(c.key, expr.operation === Operation.Equals);
    while (n1 !== null) {
      if (n1.kind !== Kind.Name || n1.inner !== null) {
        return null;
      }
      grp.elements.push(n1.name);
      if (n1.operation === null || n1.operation === Operation.Union) {
        n1 = n1.opNext;
      } else {
        return null;
      }
    }
    let total = 0;
    for (const n of grp.elements) {
      let found = false;
      for (const child of children) {
        const name = this.tail(child.path);
        if (n === name) {
          found = true;
          if ('0' !== child.max) {
            total++;
          }
        }
      }
      if (!found) {
        return null;
      }
    }
    if (total <= 1) {
      return null;
    }
    return grp;
  }












  checkExtensions(outcome) {
    removeExtensionsIf(outcome, ext => PUC.NON_INHERITED_ED_URLS.includes(ext.url));
    if (M.has(outcome, 'binding')) {
      removeExtensionsIf(outcome.binding, ext => PUC.NON_INHERITED_ED_URLS.includes(ext.url));
    }

  }



  /**
   * Java processRelativeUrls(markdown, webUrl, basePath, resourceNames, localFilenames, [sourceDefinitionUrl,] processRelatives)
   * (the Java overload without sourceDefinitionUrl is this with null)
   *
   * @param sourceDefinitionUrl the url of the StructureDefinition the markdown comes from, if known: relative links are
   *   resolved against the pages of the package it comes from first (see TargetPageSet)
   */
  processRelativeUrls(markdown, webUrl, basePath, resourceNames, localFilenames, sourceDefinitionUrl, processRelatives) {
    if (markdown === null || markdown === undefined) {
      return '';
    }
    const anchorRefs = new Set();
    markdown = markdown + ' ';

    let b = '';
    let i = 0;
    let left = -1;
    let processingLink = false;
    let linkLeft = -1;
    while (i < markdown.length) {
      if (markdown.charAt(i) === '[') {
        if (left === -1) {
          left = i;
        } else {
          left = Number.MAX_SAFE_INTEGER;
        }
      }
      if (markdown.charAt(i) === ']') {
        if (left !== -1 && left !== Number.MAX_SAFE_INTEGER && markdown.length > i && markdown.charAt(i + 1) !== '(') {
          const n = markdown.substring(left + 1, i);
          if (anchorRefs.has(n) && markdown.length > i && markdown.charAt(i + 1) === ':') {
            processingLink = true;
          } else {
            anchorRefs.add(n);
          }
        }
        left = -1;
      }
      if (processingLink) {
        const ch = markdown.charAt(i);
        if (linkLeft === -1) {
          if (ch !== ']' && ch !== ':' && !isWhitespace(ch)) {
            linkLeft = i;
          } else {
            b += ch;
          }
        } else {
          if (isWhitespace(ch)) {
            // found the end of the processible link:
            const url = markdown.substring(linkLeft, i);
            const baseUrl = this.likelyPathForSourceURLReference(url, resourceNames, localFilenames, sourceDefinitionUrl);
            if (baseUrl !== null) {
              b += baseUrl;
              if (!M.noString(baseUrl) && !baseUrl.endsWith('/')) {
                b += '/';
              }
            }
            b += url;
            b += ch;
            linkLeft = -1;
          }
        }
      } else {
        if (i < markdown.length - 3 && markdown.substring(i, i + 2) === '](') {

          let j = i + 2;
          while (j < markdown.length && markdown.charAt(j) !== ')') {
            j++;
          }
          if (j < markdown.length) {
            const url = markdown.substring(i + 2, j);
            if (!isAbsoluteUrl(url) && !url.startsWith('..')) {
              //
              // In principle, relative URLs are supposed to be converted to absolute URLs in snapshots.
              // that's what this code is doing.
              //
              // But that hasn't always happened and there's packages out there where the snapshots
              // contain relative references that actually are references to the main specification
              //
              // This code is trying to guess which relative references are actually to the
              // base specification.
              //
              const baseUrl = this.likelyPathForSourceURLReference(url, resourceNames, localFilenames, sourceDefinitionUrl);
              if (baseUrl !== null) {
                b += '](';
                b += baseUrl;
                if (!M.noString(baseUrl) && !baseUrl.endsWith('/')) {
                  b += '/';
                }
                i = i + 1;
              } else {
                b += '](';
                // disabled 7-Dec 2021 GDG - we don't want to fool with relative URLs at all?
                // re-enabled 11-Feb 2022 GDG - we do want to do this. At least, $assemble in davinci-dtr, where the markdown comes from the SDC IG, and an SDC local reference must be changed to point to SDC. in this case, it's called when generating snapshots
                // added processRelatives parameter to deal with this (well, to try)
                if (processRelatives && webUrl !== null && webUrl !== undefined && !PUC.issLocalFileName(url, localFilenames)) {

                  b += webUrl;
                  if (!M.noString(webUrl) && !webUrl.endsWith('/')) {
                    b += '/';
                  }
                } else {
                  //DO NOTHING
                }
                i = i + 1;
              }
            } else {
              b += markdown.charAt(i);
            }
          } else {
            b += markdown.charAt(i);
          }
        } else {
          b += markdown.charAt(i);
        }
      }
      i++;
    }
    return rightTrim(b);
  }

  /**
   * Java likelyPathForSourceURLReference: where a plain relative url in markdown probably points, as the base to put in
   * front of it: '' for a local page, the web base of a package's pages (TargetPageSet), the spec url, or null to
   * leave it alone
   */
  likelyPathForSourceURLReference(url, resourceNames, localFilenames, baseUrl) {
    if (url === null || url === undefined) {
      return null;
    }
    // we never make URLs relative when doing the core build.
    if (this.isCoreBuild()) {
      return null;
    }
    if (url.includes('?')) {
      url = url.substring(0, url.indexOf('?'));
    }
    if (url.includes('#')) {
      url = url.substring(0, url.indexOf('#'));
    }
    // what's going on here is complicated. We have a plain relative url. but relative to what?
    // we're guessing here. If we know the source - we don't always, and sometimes it's because editors copy and paste and expect magic to happen
    // then we try to go by the source URL
    for (const pageSet of this.targetPageSets) {
      // see if it's the page set for the context where this URL comes from
      if (baseUrl !== null && baseUrl !== undefined && pageSet.getUrls().has(baseUrl)) {
        if (pageSet.getTargets().has(url)) {
          return pageSet.getWebBase();
        }
      }
    }
    // still here? then, if we can point to a local page, we do.
    if (localFilenames) {
      for (const n of localFilenames) {
        if (n !== null && n !== undefined && url.startsWith(n.toLowerCase())) {
          return '';
        }
      }
    }
    // no? Well, we'll try to find any page in the packages in order of loading. Fingers crossed!
    for (const pageSet of this.targetPageSets) {
      if (pageSet.getTargets().has(url)) {
        return pageSet.getWebBase();
      }
    }
    // still here? it's probably a mistake, but we'll have one last go
    if (resourceNames) {
      for (const n of resourceNames) {
        if (n !== null && n !== undefined && url.startsWith(n.toLowerCase() + '.html')) {
          return this.context.getSpecUrl();
        }
        if (n !== null && n !== undefined && url.startsWith(n.toLowerCase() + '-definitions.html')) {
          return this.context.getSpecUrl();
        }
      }
    }
    // still? well, we can still try something
    if (url.includes('.html')) {
      const base = url.substring(0, url.indexOf('.html'));
      if (baseFilenamesContains(base) || url.startsWith('extension-')) {
        return this.context.getSpecUrl();
      } else {
        return null;
      }
    } else {
      return null;
    }
  }
}

// ---- the static methods (installed on ProfileUtilities) ---------------------------------------

class ProfileUtilitiesStatics {

  /**
   * whether the documentation of a differential element (definition, comment, requirements, label, meaningWhenMissing,
   * orderMeaning, isModifierReason, alias) says anything that the base doesn't. When the snapshot is generated, values in
   * the (processed copy of the) differential that are the same as the base are marked SNAPSHOT_DERIVATION_EQUALS, and
   * don't count; otherwise, anything stated counts (#616)
   */
  static hasDocumentationChanges(ed) {
    const vc = (n) => M.has(ed, n) && PUC.valueChanged(M.el(ed, n));
    return vc('definition') || vc('comment') || vc('requirements') || vc('label') || vc('meaningWhenMissing') || vc('orderMeaning') ||
      vc('isModifierReason') || (M.has(ed, 'alias') && PUC.listChanged(M.el(ed, 'alias')));
  }

  /** true if the value is present, and not marked as the same as the base (SNAPSHOT_DERIVATION_EQUALS) */
  static valueChanged(value) {
    return !!value && value.hasValue() && !M.hasUserData(value, UDN.SNAPSHOT_DERIVATION_EQUALS);
  }

  /**
   * true if any of the values is not marked as the same as the base (SNAPSHOT_DERIVATION_EQUALS)
   * @param values - objects, or the PrimitiveElement of a repeating primitive (whose items have no object of their own,
   *   so updateFromDefinition marks the list)
   */
  static listChanged(values) {
    if (values instanceof M.PrimitiveElement) {
      return !M.hasUserData(values, UDN.SNAPSHOT_DERIVATION_EQUALS);
    }
    for (const v of values) {
      if (!M.hasUserData(v, UDN.SNAPSHOT_DERIVATION_EQUALS)) {
        return true;
      }
    }
    return false;
  }

  static issLocalFileName(url, localFilenames) {
    if (localFilenames) {
      for (const n of localFilenames) {
        if (url.startsWith(n.toLowerCase())) {
          return true;
        }
      }
    }
    return false;
  }

  static markExtensionSource(extension, overrideSource, srcSD) {
    if (overrideSource || M.getUserData(extension, UDN.SNAPSHOT_EXTENSION_SOURCE) === null) { // the value, not hasUserData: srcSD may be null
      M.setUserData(extension, UDN.SNAPSHOT_EXTENSION_SOURCE, srcSD);
    }
    if (M.existsInList(extension.url, EXT.EXT_OBLIGATION_CORE, EXT.EXT_OBLIGATION_TOOLS)) {
      const sub = M.extensions(extension).find(x => x.url === EXT.EXT_OBLIGATION_SOURCE || x.url === EXT.EXT_OBLIGATION_SOURCE_SHORT) || null;
      if (sub === null || overrideSource) {
        M.setExtension(extension, EXT.EXT_OBLIGATION_SOURCE, { type: 'canonical', v: { value: M.versionedUrl(srcSD) } });
      }
    }
    return extension;
  }

  static sdNs(type, overrideVersionNs = null) {
    if (isAbsoluteUrl(type)) {
      return type;
    } else if (overrideVersionNs !== null && overrideVersionNs !== undefined) {
      return pathURL(overrideVersionNs, type);
    } else {
      return 'http://hl7.org/fhir/StructureDefinition/' + type;
    }
  }

  static urlTail(profile) {
    return profile.includes('/') ? profile.substring(profile.lastIndexOf('/') + 1) : profile;
  }

  /** Java ContextUtilities uses this when a StructureDefinition's base is Base */
  static makeBaseDefinition(fhirVersion) {
    const now = new Date().toISOString();
    return {
      resourceType: 'StructureDefinition',
      id: 'Base',
      url: 'http://hl7.org/fhir/StructureDefinition/Base',
      version: fhirVersion,
      name: 'Base',
      status: 'active',
      date: now,
      fhirVersion,
      kind: 'complex-type',
      abstract: true,
      type: 'Base',
      snapshot: { element: [{ id: 'Base', path: 'Base', min: 0, max: '*', base: { path: 'Base', min: 0, max: '*' }, isModifier: false }] },
      differential: { element: [{ id: 'Base', path: 'Base', min: 0, max: '*' }] }
    };
    // (Java also sets the web path, http://build.fhir.org/types.html#Base, as user data)
  }

  static isExtensionDefinition(sd) {
    return sd.derivation === 'constraint' && sd.type === 'Extension';
  }



  static markExtensions(ed, overrideSource, src) {
    for (const ex of M.items(ed, 'extension')) {
      PUC.markExtensionSource(ex, overrideSource, src);
    }
    for (const ex of M.items(ed.binding, 'extension')) {
      PUC.markExtensionSource(ex, overrideSource, src);
    }
    for (const t of M.items(ed, 'type')) {
      for (const ex of M.items(t, 'extension')) {
        PUC.markExtensionSource(ex, overrideSource, src);
      }
    }
  }
}

/** Java BASE_FILENAMES (a private static in the first half) .contains */
function baseFilenamesContains(base) {
  const set = PUC ? PUC.BASE_FILENAMES : null;
  if (!set) {
    return false;
  }
  return set instanceof Set ? set.has(base) : set.includes(base);
}

/** Java Element.copyExtensions(src, urls...) */
function copyExtensions(tgt, src, ...urls) {
  for (const e of M.extensions(src)) {
    if (urls.includes(e.url)) {
      M.list(tgt, 'extension').push(M.copy(e));
    }
  }
}

/** Java Element.copyNewExtensions(src, urls...) */
function copyNewExtensions(tgt, src, ...urls) {
  for (const e of M.extensions(src)) {
    if (urls.includes(e.url)) {
      let exists = false;
      for (const next of M.extensions(tgt)) {
        if (e.url === next.url) {
          exists = true;
          break;
        }
      }
      if (!exists) {
        M.list(tgt, 'extension').push(M.copy(e));
      }
    }
  }
}

/** a Coding, as the terminology interface's validateCode takes it (an element-model Element) */
function codingElement(cc) {
  const json = {};
  if (cc.system !== undefined) {
    json.system = cc.system;
  }
  if (cc.version !== undefined) {
    json.version = cc.version;
  }
  if (cc.code !== undefined) {
    json.code = cc.code;
  }
  return { json, isPrimitive: () => false, fhirType: () => 'Coding', primitiveValue: () => null };
}

/** XVerExtensionManager.status() as the Java enum's name (BadVersion, Invalid, Unknown, Valid) */
function xverStatusName(status) {
  if (status === null || status === undefined) {
    return null;
  }
  if (typeof status === 'string') {
    const XS = require('./xver-extension-manager').XVerExtensionStatus;
    if (XS) {
      for (const k of Object.keys(XS)) {
        if (XS[k] === status) {
          return k;
        }
      }
    }
    return status;
  }
  return status.name || String(status);
}

/** ProfileUtilities.AllowUnknownProfile value by name */
function allowUnknownProfile(name) {
  const e = PUC && PUC.AllowUnknownProfile;
  return e && e[name] !== undefined ? e[name] : name;
}

// ---- inner classes ----------------------------------------------------------------------------

class ElementDefinitionHolder {
  constructor(self, isPlaceholder = false) {
    this.self = self;
    this.name = self.path;
    this.placeHolder = isPlaceholder;
    this.baseIndex = 0;
    this.children = [];
  }

  getSelf() {
    return this.self;
  }

  getChildren() {
    return this.children;
  }

  getBaseIndex() {
    return this.baseIndex;
  }

  setBaseIndex(baseIndex) {
    this.baseIndex = baseIndex;
  }

  isPlaceHolder() {
    return this.placeHolder;
  }

  toString() {
    if (M.has(this.self, 'sliceName')) {
      return this.self.path + '(' + this.self.sliceName + ')';
    } else {
      return this.self.path;
    }
  }
}

class ElementDefinitionComparer {
  constructor(inExtension, src, snapshot, base, prefixLength, name, baseName) {
    this.inExtension = inExtension;
    this.src = src;
    this.snapshot = snapshot;
    this.prefixLength = prefixLength;
    this.base = base;
    if (isAbsoluteUrl(base)) {
      this.base = ProfileUtilitiesStatics.urlTail(base);
    }
    this.name = name;
    this.baseName = baseName;
    this.errors = new Set();
  }

  compare(o1, o2) {
    if (o1.getBaseIndex() === 0) {
      o1.setBaseIndex(this.find(o1.getSelf().path, true));
    }
    if (o2.getBaseIndex() === 0) {
      o2.setBaseIndex(this.find(o2.getSelf().path, true));
    }
    return o1.getBaseIndex() - o2.getBaseIndex();
  }

  find(path, mandatory) {
    const op = path;
    let lc = 0;
    let actual = this.base + path.substring(this.prefixLength);
    for (let i = 0; i < this.snapshot.length; i++) {
      const p = this.snapshot[i].path;
      if (p === actual) {
        return i;
      }
      if (p.endsWith('[x]') && actual.startsWith(p.substring(0, p.length - 3)) && !(actual.endsWith('[x]')) && !actual.substring(p.length - 3).includes('.')) {
        return i;
      }
      if (actual.endsWith('[x]') && p.startsWith(actual.substring(0, actual.length - 3)) && !p.substring(actual.length - 3).includes('.')) {
        return i;
      }
      if (path.startsWith(p + '.') && M.has(this.snapshot[i], 'contentReference')) {
        const ref = this.snapshot[i].contentReference;
        if (ref.substring(1, 2).toUpperCase() === ref.substring(1, 2)) {
          actual = this.base + (ref.substring(1) + '.' + path.substring(p.length + 1)).substring(this.prefixLength);
          path = actual;
        } else if (ref.startsWith('http:')) {
          actual = this.base + (ref.substring(ref.indexOf('#') + 1) + '.' + path.substring(p.length + 1)).substring(this.prefixLength);
          path = actual;
        } else {
          // Older versions of FHIR (e.g. 2016May) had reference of the style #parameter instead of #Parameters.parameter, so we have to handle that
          actual = this.base + (path.substring(0, path.indexOf('.') + 1) + ref.substring(1) + '.' + path.substring(p.length + 1)).substring(this.prefixLength);
          path = actual;
        }

        i = 0;
        lc++;
        if (lc > maxRecursionLimit()) {
          throw new M.DefinitionException('Internal recursion detection: find() loop path recursion > ' + maxRecursionLimit() + ' - check paths are valid (for path ' + path + '/' + op + ')');
        }
      }
    }
    if (mandatory) {
      if (this.prefixLength === 0) {
        this.errors.add('Differential contains path ' + path + ' which is not found in the base ' + this.baseName);
      } else {
        this.errors.add('Differential contains path ' + path + ' which is actually ' + actual + ', which is not found in the in base ' + this.baseName);
      }
    }
    return 0;
  }

  checkForErrors(errorList) {
    if (this.errors.size > 0) {
      for (const s of this.errors) {
        if (s.startsWith('!')) {
          errorList.push('!StructureDefinition ' + this.name + ': ' + s.substring(1));
        } else {
          errorList.push('StructureDefinition ' + this.name + ': ' + s);
        }
      }
    }
  }
}

class SliceList {
  constructor() {
    this.slices = new Map();
  }

  seeElement(ed) {
    for (const key of [...this.slices.keys()]) {
      if (key.length > ed.path.length || key === ed.path) {
        this.slices.delete(key);
      }
    }

    if (M.has(ed, 'sliceName')) {
      this.slices.set(ed.path, ed.sliceName);
    }
  }

  analyse(paths) {
    let s = paths[0];
    const res = new Array(paths.length);
    res[0] = null;
    for (let i = 1; i < paths.length; i++) {
      s = s + '.' + paths[i];
      if (this.slices.has(s)) {
        res[i] = this.slices.get(s);
      } else {
        res[i] = null;
      }
    }
    return res;
  }
}

// ---- install ----------------------------------------------------------------------------------

/**
 * Add this half's methods to ProfileUtilities (profile-utilities.js): the instance methods to its
 * prototype, the static ones to the class (and, as Java lets an instance call a static method
 * unqualified, to the prototype too, where the name is free), and the inner classes as static
 * properties.
 * @param {Function} ProfileUtilities
 */
function install(ProfileUtilities) {
  PUC = ProfileUtilities;
  for (const name of Object.getOwnPropertyNames(ProfileUtilitiesPart2.prototype)) {
    // where profile-utilities.js has the method already (a getter or setter), it is kept
    if (name !== 'constructor' && !Object.prototype.hasOwnProperty.call(ProfileUtilities.prototype, name)) {
      Object.defineProperty(ProfileUtilities.prototype, name, Object.getOwnPropertyDescriptor(ProfileUtilitiesPart2.prototype, name));
    }
  }
  for (const name of Object.getOwnPropertyNames(ProfileUtilitiesStatics)) {
    if (!['length', 'name', 'prototype'].includes(name) && !Object.prototype.hasOwnProperty.call(ProfileUtilities, name)) {
      ProfileUtilities[name] = ProfileUtilitiesStatics[name];
      if (!(name in ProfileUtilities.prototype)) {
        Object.defineProperty(ProfileUtilities.prototype, name, {
          value: function (...args) {
            return ProfileUtilities[name](...args);
          },
          writable: true,
          configurable: true
        });
      }
    }
  }
  ProfileUtilities.ElementDefinitionHolder = ElementDefinitionHolder;
  ProfileUtilities.ElementDefinitionComparer = ElementDefinitionComparer;
  ProfileUtilities.SliceList = SliceList;
  if (ProfileUtilities.suppressIgnorableExceptions === undefined) {
    ProfileUtilities.suppressIgnorableExceptions = false;
  }
}

module.exports = {
  install,
  ElementDefinitionHolder,
  ElementDefinitionComparer,
  SliceList,
  ProfileUtilitiesPart2,
  ProfileUtilitiesStatics
};
