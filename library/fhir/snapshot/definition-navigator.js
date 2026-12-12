//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A port of org.hl7.fhir.services.utilities.DefinitionNavigator (core 4f65eba80a): walks the
 * element tree of a StructureDefinition's snapshot or differential. See README.md for how the Java
 * is carried across.
 *
 * @module library/fhir/snapshot/definition-navigator
 */

const M = require('./model-utils');
const { I18nConstants } = require('./i18n-constants');

const LEVEL_LIMIT = 20; // this is arbitrary, but we get 20 levels deep, we decide that we've run into a infinite loop somehow, and go bang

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

class DefinitionNavigator {
  /**
   * new DefinitionNavigator(context, structure, diff, followTypes), or
   * new DefinitionNavigator(other, followTypes): special case - changing the value of followTypes,
   * for special use case
   *
   * @param {import('./worker-context').SnapshotWorkerContext|DefinitionNavigator} context
   * @param {Object|boolean} structure - the StructureDefinition (or followTypes for the copy)
   * @param {boolean} [diff]
   * @param {boolean} [followTypes]
   */
  constructor(context, structure, diff, followTypes) {
    this.initFields();
    if (context instanceof DefinitionNavigator) {
      const other = context;
      this.context = other.context;
      this.structure = other.structure;
      this.index = other.index;
      this.diff = other.diff;
      this.followTypes = structure;
      this.globalPath_ = other.globalPath_;
      this.localPath_ = other.localPath_;
      this.indexMatches = other.indexMatches;
      this.typeOfChildren = other.typeOfChildren;
      this.inlineChildren = other.inlineChildren;
      this.manualSlice = other.manualSlice;
      this.manualType = other.manualType;
      return;
    }
    if (!diff && !M.has(structure, 'snapshot')) {
      throw new M.DefinitionException('Snapshot required');
    }
    this.context = context;
    this.structure = structure;
    this.index = 0;
    this.diff = diff;
    this.followTypes = followTypes;
    if (diff) {
      this.globalPath_ = structure.type; // fragile?
      const first = this.list()[0];
      this.indexMatches = !!first && this.globalPath_ === first.path;
    } else {
      this.indexMatches = true;
      this.globalPath_ = this.current().path; // first element
    }
    this.localPath_ = this.globalPath_;
    this.names.push(this.nameTail());
  }

  initFields() {
    this.context = null;
    this.structure = null;
    this.index = 0;
    this.indexMatches = false;
    this.children_ = null;
    this.typeChildren = null;
    this.slices_ = null;
    this.names = [];
    this.typeOfChildren = null;
    this.globalPath_ = null;
    this.localPath_ = null;
    this.diff = false;
    this.followTypes = false;
    this.inlineChildren = false;
    this.childrenFromReference = false;
    this.manualSlice = null;
    this.manualType = null;
    this.level = 0;
  }

  /** Java's private constructor */
  static make(context, structure, diff, followTypes, index, globalPath, localPath, names, type) {
    const dn = Object.create(DefinitionNavigator.prototype);
    dn.initFields();
    dn.globalPath_ = globalPath;
    dn.localPath_ = localPath;
    dn.context = context;
    dn.structure = structure;
    dn.diff = diff;
    dn.followTypes = followTypes;
    dn.index = index;
    dn.indexMatches = true;
    if (type === null || type === undefined) {
      for (const name of names) {
        dn.names.push(name + '.' + dn.nameTail());
      }
    } else {
      dn.names.push(...names);
      dn.names.push(type);
    }
    return dn;
  }

  /**
   * When you walk a tree, and you walk into a typed structure, an element can simultaineously
   * be covered by multiple types at once. Take, for example, the string label for an identifer value.
   * It has the following paths:
   *   Patient.identifier.value.value
   *   Identifier.value.value
   *   String.value
   *   value
   * If you started in a bundle, the list might be even longer and deeper
   *
   * Any of these names might be relevant. This function returns the names in an ordered list
   * in the order above
   * @return {string[]}
   */
  getNames() {
    return this.names;
  }

  list() {
    const c = this.diff ? this.structure.differential : this.structure.snapshot;
    return c && Array.isArray(c.element) ? c.element : [];
  }

  current() {
    return this.indexMatches ? (this.list()[this.index] ?? null) : null;
  }

  slices() {
    if (this.children_ === null) {
      this.loadChildren();
    }
    // never return null: if no slices were found, give back an empty list
    return this.slices_ !== null ? this.slices_ : [];
  }

  children() {
    if (this.children_ === null) {
      this.loadChildren();
    }
    return this.children_;
  }

  loadChildren() {
    if (this.level > LEVEL_LIMIT) {
      throw new Error('Level limit reached @ ' + this.level + ': ' + this.globalPath_);
    }
    this.children_ = [];
    let prefix = this.localPath_ + '.';
    const nameMap = new Map();

    let workingIndex = this.index;
    const curr = this.current();
    if (curr !== null && M.has(curr, 'contentReference')) {
      const list = this.list();
      if (!(workingIndex < list.length - 1 && (list[workingIndex + 1].path || '').startsWith(prefix))) {
        let ref = curr.contentReference;
        if (ref.includes('#')) {
          ref = ref.substring(ref.indexOf('#') + 1);
        }
        this.childrenFromReference = true;
        prefix = ref;
        workingIndex = this.getById(list, ref);
      }
    }

    let last = null;
    let polymorphicRoot = null;
    let polymorphicDN = null;
    for (let i = this.indexMatches ? workingIndex + 1 : workingIndex; i < this.list().length; i++) {
      const path = this.list()[i].path || '';
      if (path.startsWith(prefix)) {
        if (!path.substring(prefix.length).includes('.')) {
          // immediate child
          const dn = DefinitionNavigator.make(this.context, this.structure, this.diff, this.followTypes, i, this.globalPath_ + '.' + this.tail(path), path, this.names, null);
          last = dn;

          if (nameMap.has(path)) {
            const master = nameMap.get(path);
            const cm = master.current();
            // Skip missing slicing error for extensions: they are implicitly sliced by url
            if (!this.diff && !M.has(cm, 'slicing')) {
              const cmPath = cm.path || '';
              const isExtension = cmPath.endsWith('.extension') || cmPath.endsWith('.modifierExtension');
              if (!isExtension) {
                throw new M.DefinitionException('Found slices with no slicing details at ' + dn.current().path);
              }
            }
            if (master.slices_ === null) {
              master.slices_ = [];
            }
            master.slices_.push(dn);

          } else if (polymorphicRoot !== null && path.startsWith(polymorphicRoot) && !path.substring(polymorphicRoot.length).includes('.')) {
            if (polymorphicDN.slices_ === null) {
              polymorphicDN.slices_ = [];
              polymorphicDN.manualSlice = {};
              M.setUserData(polymorphicDN.manualSlice, M.UserDataNames.DN_TRANSIENT, 'true');
              polymorphicDN.manualSlice.rules = 'closed';
              polymorphicDN.manualSlice.ordered = false;
              M.list(polymorphicDN.manualSlice, 'discriminator').push({ type: 'type', path: '$this' });
            }
            polymorphicDN.slices_.push(dn);
            if (!M.has(dn.current(), 'type')) {
              const t = path.substring(polymorphicRoot.length);
              let sd = this.context.fetchTypeDefinition(t);
              if (!sd) {
                sd = this.context.fetchTypeDefinition(M.uncapitalize(t));
              }
              if (sd) {
                dn.manualType = { code: sd.type };
              }
            }
          } else if (M.has(dn.current(), 'sliceName')) {
            // this is an error unless we're dealing with extensions, which are auto-sliced (for legacy reasons)
            if (this.diff && M.edName(dn.current()) === 'extension') {
              const vsd = { differential: { element: [] } }; // fake wrapper for placeholder element
              vsd.differential.element.push(this.makeExtensionDefinitionElement(path));
              const master = DefinitionNavigator.make(this.context, vsd, this.diff, this.followTypes, 0, this.globalPath_ + '.' + this.tail(path), path, this.names, null);
              nameMap.set(path, master);
              this.children_.push(master);
              master.slices_ = [];
              master.slices_.push(dn);
            } else {
              throw new M.DefinitionException(this.context.formatMessage(I18nConstants.DN_SLICE_NO_DEFINITION, path));
            }
          } else {
            nameMap.set(path, dn);
            this.children_.push(dn);
            if (this.diff && path.endsWith('[x]')) {
              // we're going to infer slicing if we need to
              polymorphicRoot = path.substring(0, path.length - 3);
              polymorphicDN = dn;
            } else {
              polymorphicRoot = null;
              polymorphicDN = null;
            }
          }
        } else if (last === null || !path.startsWith(last.localPath_)) {
          // implied child
          const dn = DefinitionNavigator.make(this.context, this.structure, this.diff, this.followTypes, i, this.globalPath_ + '.' + this.tail(path), path, this.names, null);
          nameMap.set(path, dn);
          this.children_.push(dn);
        }
      } else if (path.length < prefix.length) {
        break;
      }
    }
    if (this.children_.length === 0 && M.has(this.current(), 'contentReference')) {
      throw new Error('What?');
    }
    this.inlineChildren = this.children_.length > 0;
    if (this.children_.length === 0 && this.followTypes) {
      const ed = this.current();
      if (!ed || M.items(ed, 'type').length !== 1) {
        // well, we can't walk into it
        return; // what to do?
      }
      const tr = M.items(ed, 'type')[0];
      let sdt = null;
      const profiles = M.primitiveValues(tr, 'profile');
      if (profiles.length > 1) {
        return;
      } else if (profiles.length === 1) {
        sdt = this.context.fetchResource('StructureDefinition', profiles[0], M.getVersionResolutionRules());
      } else {
        sdt = this.context.fetchTypeDefinition(M.workingCode(tr));
      }
      if (!sdt) {
        return;
      }
      const list = M.items(this.diff ? sdt.differential : sdt.snapshot, 'element');
      for (let i = 0; i < list.length; i++) {
        const edt = list[i];
        if (charCount(edt.path, '.') === 1) {
          const dn = DefinitionNavigator.make(this.context, sdt, this.diff, this.followTypes, i, this.globalPath_ + '.' + this.tail(edt.path), edt.path, this.names, null);
          this.children_.push(dn);
        }
      }
    }
    for (const dn of this.children_) {
      dn.level = this.level + 1;
    }
  }

  getById(list, ref) {
    for (let i = 0; i < list.length; i++) {
      if (ref === list[i].path) {
        return i;
      }
    }
    return -1;
  }

  makeExtensionDefinitionElement(path) {
    const ed = { path };
    M.setUserData(ed, M.UserDataNames.DN_TRANSIENT, 'true');
    ed.slicing = { discriminator: [{ type: 'value', path: 'url' }], ordered: false, rules: 'open' };
    return ed;
  }

  globalPath() {
    return this.globalPath_;
  }

  localPath() {
    return this.localPath_;
  }

  tail(p) {
    if (p.includes('.')) {
      return p.substring(p.lastIndexOf('.') + 1);
    } else {
      return p;
    }
  }

  nameTail() {
    return this.tail(this.localPath_);
  }

  /**
   * if you have a typed element, the tree might end at that point.
   * And you may or may not want to walk into the tree of that type
   * It depends what you are doing. So this is a choice. You can
   * ask for the children, and then, if you get no children, you
   * can see if there are children defined for the type, and then
   * get them
   *
   * you have to provide a type if there's more than one type
   * for current() since this library doesn't know how to choose
   * @param {Object} type - a TypeRefComponent
   * @param {Object} res
   */
  hasTypeChildren(type, res) {
    if (this.typeChildren === null || this.typeOfChildren !== type) {
      this.loadTypedChildren(type, res);
    }
    return this.typeChildren.length > 0;
  }

  loadTypedChildren(type, src) {
    this.typeOfChildren = null;
    const sd = this.context.fetchResource('StructureDefinition', /* GF#13465 : this somehow needs to be revisited type.hasProfile() ? type.getProfile() : */ M.workingCode(type), null, null, src);
    if (sd) {
      const dn = DefinitionNavigator.make(this.context, sd, this.diff, this.followTypes, 0, this.globalPath_, this.localPath_, this.names, sd.type);
      this.typeChildren = dn.children();
    } else {
      throw new M.DefinitionException('Unable to find definition for ' + M.workingCode(type) + (M.has(type, 'profile') ? '(' + JSON.stringify(M.primitiveValues(type, 'profile')) + ')' : ''));
    }
    this.typeOfChildren = type;
  }

  childrenFromType(type, res) {
    if (this.typeChildren === null || this.typeOfChildren !== type) {
      this.loadTypedChildren(type, res);
    }
    return this.typeChildren;
  }

  getStructure() {
    return this.structure;
  }

  toString() {
    return this.getId();
  }

  getId() {
    const c = this.current();
    return c === null ? this.localPath_ : M.has(c, 'sliceName') ? c.path + ':' + c.sliceName : c.path;
  }

  parent() {
    // TODO Auto-generated method stub
    return null;
  }

  sliced() {
    if (this.manualSlice !== null) {
      return true;
    } else if (this.current() === null) {
      return false;
    } else {
      return M.has(this.current(), 'slicing');
    }
  }

  childByPath(path) {
    for (const child of this.children()) {
      if (child.globalPath() === path) {
        return child;
      }
    }
    return null;
  }

  hasChildren() {
    return this.children().length > 0;
  }

  hasSlices() {
    return this.sliced() && this.slices_ !== null && this.slices_.length > 0;
  }

  hasInlineChildren() {
    if (this.children_ === null) {
      this.loadChildren();
    }
    return this.inlineChildren;
  }

  childByName(name) {
    for (const child of this.children()) {
      const n = M.edName(child.current()) || '';
      if (n === name) {
        return child;
      }
      if (n.startsWith(name + '[x]')) {
        return child;
      }
    }
    return null;
  }

  isManualSliced() {
    return this.manualSlice !== null;
  }

  /** the slicing (for reading: Java's auto-create isn't attached to the element) */
  getSlicing() {
    return this.manualSlice !== null ? this.manualSlice : (this.current().slicing || {});
  }

  setManualSliced(manualSliced) {
    this.manualSlice = manualSliced;
  }

  getManualType() {
    return this.manualType;
  }

  isChildrenFromReference() {
    if (this.children_ === null) {
      this.loadChildren();
    }
    return this.childrenFromReference;
  }
}

module.exports = { DefinitionNavigator };
