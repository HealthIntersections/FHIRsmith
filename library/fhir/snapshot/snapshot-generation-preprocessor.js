//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A port of org.hl7.fhir.services.conformance.profile.SnapshotGenerationPreProcessor (core
 * 225518545f). See README.md for how the Java is carried across.
 *
 * Not ported (snapshot generation doesn't use them): supplementMissingDiffElements, trimSnapshot.
 *
 * @module library/fhir/snapshot/snapshot-generation-preprocessor
 */

const M = require('./model-utils');
const { I18nConstants } = require('./i18n-constants');
const { DefinitionNavigator } = require('./definition-navigator');
const { isDecimal, parseDateTime, bigDecimalOf } = require('./type-profile-root-merger');
const PU = require('./profile-utilities');

const QUANTITY_TYPES = ['Quantity', 'Age', 'Count', 'Distance', 'Duration', 'MoneyQuantity', 'SimpleQuantity'];
const DATE_TIME_TYPES = ['date', 'dateTime', 'instant'];

// the kinds of value checkPatternValues walks into below the typed value: JSON doesn't say what
// type a child is, but both sides of a property are the same type, so its kind is enough
const PRIMITIVE_KIND = 'primitive';
const COMPLEX_KIND = 'Complex';

/** Java's toString() of a value, for messages */
function describeValue(v) {
  if (v === null || v === undefined) {
    return 'null';
  }
  if (typeof v !== 'object') {
    return String(v);
  }
  if (v.value !== undefined && Object.keys(v).every(k => ['value', 'text', 'id', 'extension'].includes(k))) {
    return v.text !== undefined ? v.text : String(v.value);
  }
  return JSON.stringify(v);
}

/** a typed value's string, for messages (Java DataType.toString()) */
function describeTyped(tv) {
  if (!tv) {
    return 'null';
  }
  return M.isPrimitiveTypeName(tv.type) ? String(M.typedPrimitiveValue(tv)) : JSON.stringify(tv.v);
}

/**
 * The properties of a value for checkPatternValues (Java Base.getChildren()): name ->
 * { repeating, primitive, values }. Values are objects (complex) or holders (primitive).
 */
function childProperties(o, isPrimitive) {
  const res = new Map();
  if (!o || typeof o !== 'object') {
    return res;
  }
  for (const k of Object.keys(o)) {
    const name = k.startsWith('_') ? k.substring(1) : k;
    if (res.has(name) || name === 'resourceType' || (isPrimitive && (name === 'value' || name === 'text'))) {
      continue;
    }
    res.set(name, childProperty(o, name));
  }
  return res;
}

function childProperty(o, name) {
  const v = o ? o[name] : undefined;
  const e = o ? o['_' + name] : undefined;
  const repeating = Array.isArray(v) || Array.isArray(e);
  let primitive;
  if (Array.isArray(v)) {
    primitive = !v.some(x => x !== null && typeof x === 'object');
  } else {
    primitive = !(v !== null && typeof v === 'object');
  }
  let values;
  if (primitive) {
    if (repeating) {
      values = M.primitives(o, name);
    } else {
      const h = o ? M.holderOf(o, name) : null;
      values = h ? [h] : [];
    }
  } else {
    values = M.items(o, name).filter(x => !M.isEmpty(x));
  }
  return { repeating, primitive, values };
}

/**
 * when a slice is encountered, it may have additional details defined after the slice that must be merged into
 * each of the slices. That's kind of multiple inheritance, and fiendishly complicated to add to the snapshot generator
 *
 * This class pre-processes the differential, finding the slices that have these trailing properties, and
 * filling them out in the slices that follow
 *
 * There's potential problems here, mostly around slicing extensions (other kind of slicing isn't allowed)
 * and also the merging logic might need to be sophisticated.
 */
class SnapshotGenerationPreProcessor {
  /**
   * @param {Object} utils - the ProfileUtilities
   */
  constructor(utils) {
    this.utils = utils;
    this.context = utils.getContext();
  }

  /**
   * With a base, also adds the elements for inherited slices that the differential has rules inside of, but no
   * element for (see insertImpliedSliceElements)
   *
   * @param {Object} diff - the differential (StructureDefinition.differential) to process
   * @param {Object} srcOriginal - the StructureDefinition it belongs to
   * @param {Object} [base] - the profile that the snapshot is generated from, with its snapshot
   */
  process(diff, srcOriginal, base = null) {
    if (base) {
      this.insertImpliedSliceElements(M.list(diff, 'element'), base);
    }
    this.processInside(diff, srcOriginal, []);
  }

  // Java's private process(diff, srcOriginal, inside)
  // inside: the profiles whose additional bases are being processed, that this one is an additional base of. A profile
  // that is its own additional base (directly, or by way of another) would never end
  processInside(diff, srcOriginal, inside) {
    const srcWrapper = this.shallowClone(srcOriginal, diff);
    this.markExtensions(diff, srcWrapper);
    if (M.hasExtension(srcWrapper, M.ExtensionDefinitions.EXT_ADDITIONAL_BASE)) {
      this.insertMissingSparseElements(M.list(diff, 'element'), M.sdTypeName(srcWrapper));
      for (const ext of M.getExtensionsByUrl(srcWrapper, M.ExtensionDefinitions.EXT_ADDITIONAL_BASE)) {
        const ab = this.context.fetchResource('StructureDefinition', M.extensionString(ext), M.getVersionResolutionRules());
        if (!ab) {
          throw new M.FHIRException("Unable to find additional base '" + M.extensionString(ext) + "'");
        }
        if (srcWrapper.type !== ab.type) {
          throw new M.FHIRException('Type mismatch');
        }
        const nested = [...inside, M.versionedUrl(srcOriginal)];
        if (ab === srcOriginal || nested.includes(M.versionedUrl(ab))) {
          throw new M.FHIRException("The additional base '" + M.extensionString(ext) + "' is circular: the profile " + M.versionedUrl(ab) + ' is an additional base of itself');
        }
        const abpp = new SnapshotGenerationPreProcessor(this.utils);
        abpp.processInside(M.obj(ab, 'differential'), ab, nested);
        abpp.insertMissingSparseElements(M.list(M.obj(ab, 'differential'), 'element'), M.sdTypeName(srcWrapper));
        this.mergeElementsFromAdditionalBase(srcWrapper, ab);
      }
    }
  }

  /**
   * The differential can be sparse: a rule for something in a slice (Patient.identifier:a.value) doesn't have to come after
   * an element for the slice itself (Patient.identifier:a). The rest of the snapshot generation works out what an element
   * belongs to from its path and from the slice elements before it, so without the slice element, the rule was applied to
   * the unsliced element (Patient.identifier.value) - to all the repetitions, and not to the slice.
   *
   * So the element for the slice is added here, to the working copy of the differential, with nothing but its id, path and
   * slice name. That is only done for a slice that the snapshot of the base has, by its id: an element like that has nothing
   * to define a new slice with. Anything else is left as it was - profiles in use have rules for content in slices that are
   * not defined anywhere, or that are defined in the profile of a type, and they are not changed by this. The element is
   * marked, and it's an error if it is taken for a new slice all the same (see ProfilePathProcessor, SLICE_IMPLIED_NOT_FOUND).
   *
   * This goes by the ids, and only where the id and the path of the element agree, name by name
   */
  insertImpliedSliceElements(list, base) {
    const baseIds = new Map();
    for (const ed of M.items(base.snapshot, 'element')) {
      if (M.has(ed, 'id')) {
        baseIds.set(ed.id, ed);
      }
    }
    if (baseIds.size === 0) {
      return; // a snapshot with no ids (they are not required): there's nothing to go by, and nothing to say
    }
    const reported = new Set();
    const added = new Set();
    let i = 0;
    let index = 0; // of the element in the differential of the profile, which doesn't have the elements added here
    while (i < list.length) {
      let implied = this.impliedSliceElement(list, list[i]);
      if (implied !== null && !baseIds.has(implied.id)) {
        // nothing is changed for this one, but its id says something that isn't so, and the profile is told
        if (!reported.has(implied.id)) {
          reported.add(implied.id);
          this.utils.addMessage(this.utils.makeMessage('ProfileValidator', 'business-rule', 'StructureDefinition.differential.element[' + index + ']',
            this.context.formatMessage(I18nConstants.SLICE_IMPLIED_NOT_KNOWN, list[i].id, implied.id, M.versionedUrl(base)), 'warning'));
        }
        implied = null;
      }
      if (implied === null) {
        if (!added.has(list[i])) {
          index++;
        }
        i++;
      } else {
        if (M.hasExtension(baseIds.get(implied.id), M.ExtensionDefinitions.EXT_IMPLIED_TYPE_SLICE)) {
          // the base has this slice because the snapshot generator added it, for a type that the slices didn't cover. Those
          // aren't inherited as such: this profile makes the type slice itself, from this element, as it would if it had it
          M.clearUserData(implied, M.UserDataNames.SNAPSHOT_IMPLIED_SLICE);
        }
        added.add(implied);
        list.splice(i, 0, implied); // and then this one is looked at, for a slice inside a slice
      }
    }
  }

  /**
   * the element for the first slice that the id of the element is inside, that has no element in the list, if there is one
   */
  impliedSliceElement(list, ed) {
    if (!M.has(ed, 'id') || !M.has(ed, 'path') || !ed.id.includes(':')) {
      return null;
    }
    const id = ed.id;
    const path = ed.path;
    let idPos = 0;
    let pathPos = 0;
    for (;;) {
      const idEnd = id.indexOf('.', idPos);
      const pathEnd = path.indexOf('.', pathPos);
      if (idEnd < 0 || pathEnd < 0) {
        return null; // the last name: the element itself, or the id and the path don't have the same number of names
      }
      const idName = id.substring(idPos, idEnd);
      const pathName = path.substring(pathPos, pathEnd);
      const colon = idName.indexOf(':');
      if ((colon < 0 ? idName : idName.substring(0, colon)) !== pathName) {
        return null; // the id doesn't follow the path
      }
      if (colon >= 0) {
        const sliceId = id.substring(0, idEnd);
        const slicePath = path.substring(0, pathEnd);
        const sliceName = idName.substring(colon + 1);
        if (sliceName.length === 0) {
          return null;
        }
        if (!this.hasSliceElement(list, sliceId, slicePath, sliceName)) {
          const slice = {};
          slice.id = sliceId;
          slice.path = slicePath;
          slice.sliceName = sliceName;
          M.setUserData(slice, M.UserDataNames.SNAPSHOT_IMPLIED_SLICE, true);
          return slice;
        }
      }
      idPos = idEnd + 1;
      pathPos = pathEnd + 1;
    }
  }

  hasSliceElement(list, id, path, sliceName) {
    for (const t of list) {
      if (id === t.id || (!M.has(t, 'id') && path === t.path && sliceName === t.sliceName)) {
        return true;
      }
    }
    return false;
  }

  shallowClone(src, diff) {
    const sd = { resourceType: 'StructureDefinition' };
    for (const n of ['url', 'version', 'type', 'derivation', 'baseDefinition']) {
      if (src[n] !== undefined && src[n] !== null) {
        sd[n] = src[n];
      }
    }
    if (src.extension !== undefined) {
      sd.extension = src.extension; // the same list, as Java's setExtensionList
    }
    sd.differential = diff;
    return sd;
  }

  mergeElementsFromAdditionalBase(sourceSD, baseSD) {
    const output = [];
    output.push(this.mergeElementDefinitions(M.firstRep(M.obj(baseSD, 'differential'), 'element'), M.firstRep(M.obj(sourceSD, 'differential'), 'element'), baseSD));
    const base = new DefinitionNavigator(this.context, baseSD, true, false);
    const source = new DefinitionNavigator(this.context, sourceSD, true, false);
    const sdt = this.context.fetchTypeDefinition(sourceSD.type);
    const children = this.utils.getChildMap(sdt, M.items(sdt.snapshot, 'element')[0] || {}, false);
    this.mergeElements(output, base, source, children, baseSD);
    M.obj(sourceSD, 'differential').element = output;
  }

  mergeElements(output, base, source, children, baseSD) {
    for (const child of children.getList()) {
      const baseChild = base === null ? null : base.childByName(M.edName(child));
      const sourceChild = source === null ? null : source.childByName(M.edName(child));
      if (baseChild !== null && sourceChild !== null) {
        if (!baseChild.hasSlices() && !sourceChild.hasSlices()) {
          output.push(this.mergeElementDefinitions(baseChild.current(), sourceChild.current(), baseSD));
          if (sourceChild.hasChildren() || baseChild.hasChildren()) {
            this.mergeElements(output, baseChild, sourceChild, this.getChildren(children, child, sourceChild, baseChild, baseSD), baseSD);
          }
        } else if (baseChild.hasSlices() && sourceChild.hasSlices()) {
          if (!this.slicingIsConsistent(baseChild.getSlicing(), sourceChild.getSlicing())) {
            throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, M.versionedUrl(baseSD), child.path + '.slicing',
              this.describeDiscriminators(baseChild.getSlicing()), this.describeDiscriminators(sourceChild.getSlicing())));
          }
          output.push(this.mergeElementDefinitions(baseChild.current(), sourceChild.current(), baseSD));
          this.mergeElements(output, baseChild, sourceChild, this.getChildren(children, child, sourceChild, baseChild, baseSD), baseSD);
          const handled = [];
          for (const slice of sourceChild.slices()) {
            const match = this.getMatchingSlice(baseChild, slice, sourceChild.getSlicing());
            if (match !== null) {
              handled.push(match);
              output.push(this.mergeElementDefinitions(match.current(), slice.current(), baseSD));
              this.mergeElements(output, match, slice, this.getChildren(children, child, match, slice, baseSD), baseSD);
            } else {
              // this slice isn't in the base
              output.push(M.copy(slice.current()));
              this.mergeElements(output, null, slice, this.getChildren(children, child, slice, null, baseSD), baseSD);
            }
          }
          for (const slice of baseChild.slices()) {
            if (!handled.includes(slice)) {
              output.push(M.copy(slice.current()));
              this.mergeElements(output, slice, null, this.getChildren(children, child, null, slice, baseSD), baseSD);
            }
          }
        } else if (baseChild.hasSlices()) {
          throw new M.FHIRException('Not done yet');
        } else { // sourceChild.hasSlices()
          throw new M.FHIRException('Not done yet');
        }
      } else if (baseChild !== null) {
        output.push(M.copy(baseChild.current()));
        if (baseChild.hasChildren()) {
          this.mergeElements(output, baseChild, sourceChild, this.getChildren(children, child, null, baseChild, baseSD), baseSD);
        }
        if (baseChild.hasSlices()) {
          for (const slice of baseChild.slices()) {
            this.mergeElements(output, slice, null, this.getChildren(children, child, null, slice, baseSD), baseSD);
          }
        }
      } else if (sourceChild !== null) {
        output.push(M.copy(sourceChild.current()));
        if (sourceChild.hasSlices()) {
          for (const slice of sourceChild.slices()) {
            this.mergeElements(output, null, slice, this.getChildren(children, child, slice, null, baseSD), baseSD);
          }
        }
        if (sourceChild.hasChildren()) {
          this.mergeElements(output, baseChild, sourceChild, this.getChildren(children, child, sourceChild, null, baseSD), baseSD);
        }
        // slices
      } else {
        // do nothing - no match on either side
      }
    }
  }

  getMatchingSlice(base, slice, slicing) {
    const values = [];
    for (const d of M.items(slicing, 'discriminator')) {
      values.push(this.getDiscriminatorValue(slice, d));
    }
    let match = null;
    for (const t of base.slices()) {
      const values2 = [];
      for (const d of M.items(slicing, 'discriminator')) {
        values2.push(this.getDiscriminatorValue(t, d));
      }
      if (this.valuesMatch(values, values2)) {
        if (match === null) {
          match = t;
        } else {
          throw new M.DefinitionException('Duplicate slice');
        }
      }
    }
    return match;
  }

  /** @return {{type: string, v: *}|null} a typed value */
  getDiscriminatorValue(slice, d) {
    // we're not following types, because we want to stop where the differential stops. but right here and now,
    // we have to follow the types. So we're going to clone the navigator
    const dn = new DefinitionNavigator(slice, true);
    switch (d.type) {
      case 'exists':
        throw new M.DefinitionException('Not supported yet');
      case 'null':
        throw new M.DefinitionException('Not supported yet');
      case 'pattern':
        throw new M.DefinitionException('Not supported yet');
      case 'position':
        throw new M.DefinitionException('Not supported yet');
      case 'profile':
        throw new M.DefinitionException('Not supported yet');
      case 'type':
        if (d.path === '$this') {
          return { type: 'code', v: M.holder(dn.getManualType() !== null ? dn.getManualType().code : M.typeSummary(dn.current())) };
        } else {
          throw new M.DefinitionException('Not supported yet');
        }
      case 'value': {
        const child = dn.childByName(d.path);
        if (child !== null) {
          const ed = child.current();
          if (M.hasTyped(ed, 'fixed')) {
            return M.getTyped(ed, 'fixed');
          } else if (M.hasTyped(ed, 'pattern')) {
            return M.getTyped(ed, 'pattern');
          }
        } else {
          return null;
        }
      }
      // falls through (as the Java does, when the child has neither fixed nor pattern)
      default:
        throw new M.DefinitionException('Not supported yet');
    }
  }

  /** Java valuesMatch(List, List) and valuesMatch(DataType, DataType) */
  valuesMatch(values1, values2) {
    if (Array.isArray(values1)) {
      for (let i = 0; i < values1.length; i++) {
        const v1 = values1[i];
        const v2 = values2[i];
        if (!this.valuesMatch(v1, v2)) {
          return false;
        }
      }
      return true;
    }
    const v1 = values1 ?? null;
    const v2 = values2 ?? null;
    if (v1 === null && v2 === null) {
      return true;
    } else if (v1 !== null && v2 !== null) {
      return v1.type === v2.type && M.equalsDeep(v1.v, v2.v);
    } else {
      return false;
    }
  }

  slicingIsConsistent(src, base) {
    if ((src.rules ?? null) !== (base.rules ?? null)) {
      return false;
    }
    const srcDiscriminators = M.items(src, 'discriminator');
    const baseDiscriminators = M.items(base, 'discriminator');
    if (srcDiscriminators.length !== baseDiscriminators.length) {
      return false;
    }
    for (const d1 of srcDiscriminators) {
      let found = false;
      for (const d2 of baseDiscriminators) {
        found = found || ((d1.type ?? null) === (d2.type ?? null) && d1.path === d2.path);
      }
      if (!found) {
        return false;
      }
    }
    return true;
  }

  describeDiscriminators(slicing) {
    const b = [];
    for (const t of M.items(slicing, 'discriminator')) {
      b.push(t.type + ':' + t.path);
    }
    return (M.has(slicing, 'rules') ? slicing.rules + ':' : '') + b.join(', ') + (M.has(slicing, 'ordered') ? ' (ordered)' : '');
  }

  getChildren(children, child, source, base, baseSD) {
    if (M.items(child, 'type').length > 1) {
      let type = null;
      if (source !== null && base !== null) {
        const typeSource = this.statedOrImpliedType(source);
        const typeBase = this.statedOrImpliedType(base);
        if (typeSource !== null && typeBase !== null) {
          if (typeSource === typeBase) {
            type = typeSource;
          } else {
            throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, M.versionedUrl(baseSD), child.path + '.type', typeSource, typeBase));
          }
        } else if (typeSource !== null) {
          type = typeSource;
        } else if (typeBase !== null) {
          type = typeBase;
        }
      } else if (source !== null) {
        type = this.statedOrImpliedType(source);
      } else if (base !== null) {
        type = this.statedOrImpliedType(base);
      } else {
        // type = "DataType";
      }
      if (type === null) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INDETERMINATE_TYPE, M.versionedUrl(baseSD), child.path + '.type'));

      } else {
        return this.utils.getChildMap(children.getSource(), child, true, type);
      }
    } else {
      return this.utils.getChildMap(children.getSource(), child, true);
    }
  }

  statedOrImpliedType(source) {
    if (source.getManualType() !== null) {
      return source.getManualType().code ?? null;
    } else if (M.items(source.current(), 'type').length === 1) {
      return M.items(source.current(), 'type')[0].code ?? null;
    } else {
      return null;
    }
  }

  mergeElementDefinitions(base, source, baseSD) {
    const merged = {};
    if (source.path !== undefined && source.path !== null) {
      merged.path = source.path;
    }
    if (M.has(source, 'slicing')) {
      merged.slicing = source.slicing;
    }

    this.chooseProp(merged, 'label', source, base);
    this.chooseProp(merged, 'short', source, base);
    this.chooseProp(merged, 'definition', source, base);
    this.chooseProp(merged, 'comment', source, base);
    this.chooseProp(merged, 'requirements', source, base);
    this.chooseProp(merged, 'meaningWhenMissing', source, base);
    this.chooseProp(merged, 'orderMeaning', source, base);
    this.chooseProp(merged, 'maxLength', source, base);
    this.chooseProp(merged, 'mustHaveValue', source, base);
    this.chooseProp(merged, 'mustSupport', source, base);
    this.chooseProp(merged, 'isModifier', source, base);
    this.chooseProp(merged, 'isModifierReason', source, base);
    this.chooseProp(merged, 'isSummary', source, base);

    if (M.has(source, 'min') && M.has(base, 'min')) {
      M.copyEl((source.min ?? 0) > (base.min ?? 0) ? source : base, 'min', merged);
    } else {
      this.chooseProp(merged, 'min', source, base);
    }
    if (M.has(source, 'max') && M.has(base, 'max')) {
      M.copyEl(M.maxAsInt(source) < M.maxAsInt(base) ? source : base, 'max', merged);
    } else {
      this.chooseProp(merged, 'max', source, base);
    }

    if (M.hasTyped(source, 'fixed') || M.hasTyped(base, 'fixed')) {
      if (M.hasTyped(source, 'fixed')) {
        if (M.hasTyped(base, 'fixed')) {
          if (!this.valuesMatch(M.getTyped(source, 'fixed'), M.getTyped(base, 'fixed'))) {
            throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, M.versionedUrl(baseSD), source.path + '.fixed', describeTyped(M.getTyped(source, 'fixed')), describeTyped(M.getTyped(base, 'fixed'))));
          } else {
            M.setTyped(merged, 'fixed', M.copyTyped(M.getTyped(source, 'fixed')));
          }
        } else if (M.hasTyped(base, 'pattern')) {
          M.setTyped(merged, 'fixed', this.checkPatternValues(M.versionedUrl(baseSD), source.path + '.fixed', M.getTyped(source, 'fixed'), M.getTyped(base, 'pattern'), false));
        } else {
          M.setTyped(merged, 'fixed', M.copyTyped(M.getTyped(source, 'fixed')));
        }
      } else if (M.hasTyped(source, 'pattern')) { // base.hasFixed() == true
        M.setTyped(merged, 'fixed', this.checkPatternValues(M.versionedUrl(baseSD), source.path + '.pattern', M.getTyped(base, 'fixed'), M.getTyped(source, 'pattern'), false));
      } else {
        M.setTyped(merged, 'fixed', M.copyTyped(M.getTyped(base, 'fixed')));
      }
    } else if (M.hasTyped(source, 'pattern') && M.hasTyped(base, 'pattern')) {
      M.setTyped(merged, 'pattern', this.checkPatternValues(M.versionedUrl(baseSD), source.path + '.pattern', M.getTyped(source, 'pattern'), M.getTyped(base, 'pattern'), true));
    } else {
      this.chooseTyped(merged, 'pattern', source, base);
    }

    if (M.hasTyped(source, 'minValue') && M.hasTyped(base, 'minValue')) {
      M.setTyped(merged, 'minValue', M.copyTyped(this.isLower(M.versionedUrl(baseSD), source.path, 'minValue', M.getTyped(source, 'minValue'), M.getTyped(base, 'minValue')) ? M.getTyped(base, 'minValue') : M.getTyped(source, 'minValue')));
    } else {
      this.chooseTyped(merged, 'minValue', source, base);
    }
    if (M.hasTyped(source, 'maxValue') && M.hasTyped(base, 'maxValue')) {
      M.setTyped(merged, 'maxValue', M.copyTyped(this.isLower(M.versionedUrl(baseSD), source.path, 'maxValue', M.getTyped(source, 'maxValue'), M.getTyped(base, 'maxValue')) ? M.getTyped(source, 'maxValue') : M.getTyped(base, 'maxValue')));
    } else {
      this.chooseTyped(merged, 'maxValue', source, base);
    }
    if (M.has(source, 'maxLength') && M.has(base, 'maxLength')) {
      M.copyEl(source.maxLength < base.maxLength ? source : base, 'maxLength', merged);
    } else {
      this.chooseProp(merged, 'maxLength', source, base);
    }
    // union
    this.unionPrimitives(merged, 'alias', source, base);
    this.union(merged, 'code', source, base);
    this.union(merged, 'example', source, base);
    this.union(merged, 'constraint', source, base);
    this.union(merged, 'mapping', source, base);

    // intersection
    if (M.has(source, 'valueAlternatives') && M.has(base, 'valueAlternatives')) {
      const list = [];
      for (const st of M.primitives(source, 'valueAlternatives')) {
        let exists = false;
        for (const st2 of M.primitives(base, 'valueAlternatives')) {
          exists = exists || M.compareDeep(st, st2, false);
        }
        if (exists) {
          list.push(st);
        }
      }
      M.setPrimitives(merged, 'valueAlternatives', list);
    } else if (M.has(source, 'valueAlternatives')) {
      M.setPrimitives(merged, 'valueAlternatives', M.primitives(source, 'valueAlternatives'));
    } else if (M.has(base, 'valueAlternatives')) {
      M.setPrimitives(merged, 'valueAlternatives', M.primitives(base, 'valueAlternatives'));
    }

    if (M.has(source, 'type') && M.has(base, 'type')) {
      for (const t1 of M.items(source, 'type')) {
        for (const t2 of M.items(base, 'type')) {
          if ((M.workingCode(t1) ?? null) === (M.workingCode(t2) ?? null)) {
            M.list(merged, 'type').push(this.mergeTypes(M.versionedUrl(baseSD), source.path, t1, t2));
          }
        }
      }
      if (M.items(merged, 'type').length === 0) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, M.versionedUrl(baseSD), source.path + '.type', M.typeSummary(source), M.typeSummary(base)));

      }
    } else if (M.has(source, 'type')) {
      for (const st of M.items(source, 'type')) {
        M.list(merged, 'type').push(M.copy(st));
      }
    } else if (M.has(base, 'type')) {
      for (const st of M.items(base, 'type')) {
        M.list(merged, 'type').push(M.copy(st));
      }
    }

    // binding
    if (M.has(source, 'binding') && M.has(base, 'binding')) {
      throw new M.DefinitionException('not done yet');
    } else if (M.has(source, 'binding')) {
      merged.binding = M.copy(source.binding);
    } else if (M.has(base, 'binding')) {
      merged.binding = M.copy(base.binding);
    }


    return merged;
  }

  /** Java merged.setXElement(chooseProp(source.getXElement(), base.getXElement())) for a primitive */
  chooseProp(merged, name, source, base) {
    if (!M.el(source, name).isEmpty()) {
      M.copyEl(source, name, merged);
    } else if (!M.el(base, name).isEmpty()) {
      M.copyEl(base, name, merged);
    } else {
      M.setEl(merged, name, null);
    }
  }

  /** Java merged.setX(chooseProp(source.getX(), base.getX())) for a choice value */
  chooseTyped(merged, name, source, base) {
    if (M.hasTyped(source, name)) {
      M.setTyped(merged, name, M.copyTyped(M.getTyped(source, name)));
    } else if (M.hasTyped(base, name)) {
      M.setTyped(merged, name, M.copyTyped(M.getTyped(base, name)));
    } else {
      M.setTyped(merged, name, null);
    }
  }

  mergeTypes(vurl, path, t1, t2) {
    const tr = M.copy(t1);
    if (M.has(t1, 'profile') && M.has(t2, 'profile')) {
      // here, this is tricky, because we need to know what the merged additional bases of the pairings will be
      const p1 = M.primitives(t1, 'profile');
      const p2 = M.primitives(t2, 'profile');
      if (p1.length > 1 || p2.length > 1) {
        throw new M.FHIRException('Not handled yet: multiple profiles');
      }
      const sd1 = this.context.fetchResource('StructureDefinition', p1[0].value, M.getVersionResolutionRules());
      if (!sd1) {
        throw new M.FHIRException("Unknown type profile at '" + path + "': " + p1[0].value);
      }
      const sd2 = this.context.fetchResource('StructureDefinition', p2[0].value, M.getVersionResolutionRules());
      if (!sd2) {
        throw new M.FHIRException("Unknown type profile at '" + path + "': " + p2[0].value);
      }
      if (this.specialises(sd1, sd2)) {
        // both sd1 and sd2 apply, but sd1 applies everything in sd2, so it's just sd1
        M.setPrimitives(tr, 'profile', [p1[0]]);
      } else if (this.specialises(sd2, sd1)) {
        // both sd1 and sd2 apply, but sd2 applies everything in sd1, so it's just sd2
        M.setPrimitives(tr, 'profile', [p2[0]]);
      } else {
        // oh dear. We have to find a type that is both of them
        const sd3 = this.findJointProfile(sd1, sd2);
        if (sd3 === null) {
          throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_NO_TYPE, vurl, path, M.versionedUrl(sd1), M.versionedUrl(sd2)));
        } else {
          M.setPrimitives(tr, 'profile', [{ value: sd3.url }]);
        }
      }
    } else if (M.has(t2, 'profile')) {
      const list = M.primitives(tr, 'profile');
      for (const ct of M.primitives(t2, 'profile')) {
        list.push(ct);
      }
      M.setPrimitives(tr, 'profile', list);
    }
    if (M.has(t1, 'targetProfile') && M.has(t2, 'targetProfile')) {
      // here, this is tricky, because we need to know what the merged additional bases of the pairings will be
    } else if (M.has(t2, 'targetProfile')) {
      const list = M.primitives(tr, 'targetProfile');
      for (const ct of M.primitives(t2, 'targetProfile')) {
        list.push(ct);
      }
      M.setPrimitives(tr, 'targetProfile', list);
    }
    if (M.has(t1, 'aggregation') && M.has(t2, 'aggregation') && !M.compareDeep(M.primitives(t1, 'aggregation'), M.primitives(t2, 'aggregation'), false)) {
      throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, vurl, path + '.type[' + M.workingCode(tr) + '].aggregation',
        '[' + M.primitiveValues(t1, 'aggregation').join(', ') + ']', '[' + M.primitiveValues(t2, 'aggregation').join(', ') + ']'));
    }
    if (M.has(t1, 'versioning') && M.has(t2, 'versioning') && t1.versioning !== t2.versioning) {
      throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, vurl, path + '.type[' + M.workingCode(tr) + '].versioning', t1.versioning, t2.versioning));
    }
    return tr;
  }

  /** Java StructureDefinition.getBaseDefinitions(): baseDefinition, and the additional bases */
  baseDefinitions(sd) {
    const res = [];
    if (sd.baseDefinition) {
      res.push(sd.baseDefinition);
    }
    for (const ext of M.getExtensionsByUrl(sd, M.ExtensionDefinitions.EXT_ADDITIONAL_BASE)) {
      const v = M.extensionString(ext);
      if (v !== null) {
        res.push(v);
      }
    }
    return res;
  }

  findJointProfile(sd1, sd2) {
    for (const sd of this.context.fetchResourcesByType('StructureDefinition')) {
      const bases = this.baseDefinitions(sd);
      const b1 = bases.includes(sd1.url) || bases.includes(M.versionedUrl(sd1));
      const b2 = bases.includes(sd2.url) || bases.includes(M.versionedUrl(sd2));
      if (b1 && b2) {
        return sd;
      }
    }
    return null;
  }

  specialises(focus, other) {
    // we ignore impose and compliesWith - for now?
    for (const url of this.baseDefinitions(focus)) {
      const base = this.context.fetchResource('StructureDefinition', url, null);
      if (base) {
        if (base === other || this.specialises(base, other)) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Java union(merged.getXList(), source.getXList(), base.getXList()): what's in source, then
   * what's in base and not (by content) already there
   */
  union(merged, name, source, base) {
    const list = M.list(merged, name);
    for (const st of M.items(source, name)) {
      list.push(M.copy(st));
    }
    for (const st of M.items(base, name)) {
      let exists = false;
      for (const st2 of list) {
        exists = exists || M.compareDeep(st, st2, false);
      }
      if (!exists) {
        list.push(M.copy(st));
      }
    }
    if (list.length === 0) {
      delete merged[name];
    }
  }

  /** union for a repeating primitive (alias) */
  unionPrimitives(merged, name, source, base) {
    const list = M.primitives(merged, name);
    for (const st of M.primitives(source, name)) {
      list.push(st);
    }
    for (const st of M.primitives(base, name)) {
      let exists = false;
      for (const st2 of list) {
        exists = exists || M.compareDeep(st, st2, false);
      }
      if (!exists) {
        list.push(st);
      }
    }
    M.setPrimitives(merged, name, list);
  }

  isLower(vurl, path, property, v1, v2) {
    if (v1 && v2 && QUANTITY_TYPES.includes(v1.type) && QUANTITY_TYPES.includes(v2.type)) {
      const q1 = v1.v;
      const q2 = v2.v;
      if (M.has(q1, 'unit') || M.has(q2, 'unit')) {
        if ((q1.unit ?? null) !== (q2.unit ?? null)) {
          throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, vurl, path + '.' + property + '.unit', q1.unit ?? null, q2.unit ?? null));
        }
      }
      return this.isLower(vurl, path, property + '.value', { type: 'decimal', v: M.holderOf(q1, 'value') || {} }, { type: 'decimal', v: M.holderOf(q2, 'value') || {} });
    } else if (v1 && v2 && DATE_TIME_TYPES.includes(v1.type) && DATE_TIME_TYPES.includes(v2.type)) {
      // a date, a dateTime or an instant
      const d1 = parseDateTime(M.typedPrimitiveValue(v1));
      const d2 = parseDateTime(M.typedPrimitiveValue(v2));
      if (d1 === null || d2 === null) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, vurl, path + '.' + property, M.typedPrimitiveValue(v1), M.typedPrimitiveValue(v2)));
      }
      return d1 < d2;
    } else if (isDecimal(M.typedPrimitiveValue(v1), true) && isDecimal(M.typedPrimitiveValue(v2), true)) {
      const d1 = bigDecimalOf(M.typedPrimitiveValue(v1));
      const d2 = bigDecimalOf(M.typedPrimitiveValue(v2));
      return d1.compareTo(d2) < 0;
    } else {
      throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, vurl, path + '.' + property, v1.type, v2.type));
    }
  }

  /**
   * @param {{type: string, v: *}} v1 - a typed value
   * @param {{type: string, v: *}} v2 - a typed value
   * @return {{type: string, v: *}} the merged value
   */
  checkPatternValues(vurl, path, v1, v2, extras) {
    if (v1.type !== v2.type) {
      throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, vurl, path, v1.type, v2.type));
    }
    const merged = M.copyTyped(v1);
    const isPrimitive = M.isPrimitiveTypeName(v1.type);
    if (isPrimitive) {
      if ((M.typedPrimitiveValue(v1) ?? null) !== (M.typedPrimitiveValue(v2) ?? null)) {
        throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, vurl, path + '.value', M.typedPrimitiveValue(v1), M.typedPrimitiveValue(v2)));
      }
    }
    // Java v1.getChildren(): every property of the type. In JSON, the properties either side has
    // (one that neither has makes no difference)
    const props1 = childProperties(v1.v, isPrimitive);
    const props2 = childProperties(v2.v, isPrimitive);
    const names = [...props1.keys()];
    for (const n of props2.keys()) {
      if (!props1.has(n)) {
        names.push(n);
      }
    }
    for (const name of names) {
      const p1 = props1.get(name) || childProperty(v1.v, name);
      const p2 = props2.get(name) || childProperty(v2.v, name);
      const repeating = p1.repeating || p2.repeating;
      const primitive = p1.values.length > 0 ? p1.primitive : p2.primitive;
      if (p1.values.length > 0 && p2.values.length > 0) {
        // A repeating child merges as a union: every value in a pattern has to be present
        // in the instance, so satisfying both bases means satisfying both lists. Only a
        // single-valued child has to be reconciled value by value.
        if (!repeating) {
          const kind = primitive ? PRIMITIVE_KIND : COMPLEX_KIND;
          const m = this.checkPatternValues(vurl, path + '.' + name, { type: kind, v: p1.values[0] }, { type: kind, v: p2.values[0] }, extras);
          this.replaceChild(merged.v, name, [m.v], primitive, repeating);
        } else {
          const union = [];
          for (const b of p1.values) {
            union.push(M.copy(b)); // copies: the values belong to the profile they came from
          }
          for (const b of p2.values) {
            if (!this.containsDeep(union, b)) {
              if (!extras) {
                // v1 is a fixed value: it's exact, so it can't take on values it doesn't already have
                throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, vurl, path + '.' + name, '(not present)', describeValue(b)));
              }
              union.push(M.copy(b));
            }
          }
          this.replaceChild(merged.v, name, union, primitive, repeating);
        }
      } else if (p2.values.length > 0) {
        if (!extras) {
          throw new M.FHIRException(this.context.formatMessage(I18nConstants.SD_ADDITIONAL_BASE_INCOMPATIBLE_VALUES, vurl, path + '.' + name, 'null', M.typedPrimitiveValue(v2)));
        }
        const copies = [];
        for (const b of p2.values) {
          copies.push(M.copy(b));
        }
        this.replaceChild(merged.v, name, copies, primitive, repeating);
      }
    }
    return merged;
  }

  containsDeep(list, value) {
    for (const b of list) {
      if (M.equalsDeep(b, value)) {
        return true;
      }
    }
    return false;
  }

  /**
   * setProperty appends for a repeating child, and merged starts life as a copy of v1, so
   * setting a merged child straight onto it would leave the copy's own value in place
   * beside it. Clear what the copy brought over first.
   */
  replaceChild(merged, name, values, primitive, repeating) {
    delete merged[name];
    delete merged['_' + name];
    if (primitive) {
      if (repeating) {
        M.setPrimitives(merged, name, values);
      } else if (values.length > 0) {
        M.setEl(merged, name, values[values.length - 1]);
      }
    } else if (repeating) {
      merged[name] = values;
    } else if (values.length > 0) {
      merged[name] = values[values.length - 1];
    }
  }

  markExtensions(diff, src) {
    // note: the rules on a slicer apply to all its slices, but they are not copied into the slices
    for (const ed of M.items(diff, 'element')) {
      PU.ProfileUtilities.markExtensions(ed, false, src);
    }
  }

  insertMissingSparseElements(list, typeName) {
    if (list.length === 0 || (list[0].path || '').includes('.')) {
      const ed = {};
      ed.path = typeName;
      list.splice(0, 0, ed);
    }
    let i = 1;
    while (i < list.length) {
      const pathCurrent = (list[i].path || '').split('.');
      const pathLast = (list[i - 1].path || '').split('.');
      let firstDiff = 0; // the first entry must be a match
      while (firstDiff < pathCurrent.length && firstDiff < pathLast.length && pathCurrent[firstDiff] === pathLast[firstDiff]) {
        firstDiff++;
      }
      if (!(this.isSibling(pathCurrent, pathLast, firstDiff) || this.isChild(pathCurrent, pathLast, firstDiff))) {
        // now work backwards down to lastMatch inserting missing path nodes
        const parent = this.findParent(list, i, list[i].path || '');
        const parentDepth = charCount(parent.path, '.') + 1;
        const childDepth = charCount(list[i].path, '.') + 1;
        if (childDepth > parentDepth + 1) {
          if (!(list[i].path || '').startsWith(parent.path + '.')) {
            // nothing before this element is a parent of it (findParent() ends at the first element, e.g. one for another type).
            // What's inserted below wouldn't be a parent of it either, so it would be worked on again, without end
            throw new M.DefinitionException("The path '" + list[i].path + "' in the differential is not under the first element of the differential ('" + parent.path + "')");
          }
          const basePath = parent.path;
          const baseId = parent.id ?? null;
          for (let index = parentDepth; index >= firstDiff; index--) {
            const mtail = this.makeTail(pathCurrent, parentDepth, index);
            const root = { path: basePath + '.' + mtail };
            root.id = baseId + '.' + mtail;
            list.splice(i, 0, root);
          }
        }
      }
      i++;
    }
  }

  findParent(list, i, path) {
    while (i > 0 && !path.startsWith(list[i].path + '.')) {
      i--;
    }
    return list[i];
  }

  isSibling(pathCurrent, pathLast, firstDiff) {
    return pathCurrent.length === pathLast.length && firstDiff === pathCurrent.length - 1;
  }

  isChild(pathCurrent, pathLast, firstDiff) {
    return pathCurrent.length === pathLast.length + 1 && firstDiff === pathLast.length;
  }

  makeTail(pathCurrent, start, index) {
    const b = [];
    for (let i = start; i <= index; i++) {
      b.push(pathCurrent[i]);
    }
    return b.join('.');
  }
}

/** Java Utilities.charCount */
function charCount(s, c) {
  let res = 0;
  for (const ch of s || '') {
    if (ch === c) {
      res++;
    }
  }
  return res;
}

module.exports = { SnapshotGenerationPreProcessor };
