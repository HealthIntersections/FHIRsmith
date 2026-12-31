//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Port of org.hl7.fhir.services.conformance.profile ProfilePathProcessor, ProfilePathProcessorState,
 * PathSlicingParams, TypeSlice and BaseTypeSlice (core commit 225518545f). See README.md for how
 * the Java is carried across.
 *
 * @module library/fhir/snapshot/profile-path-processor
 */

const M = require('./model-utils');
const I18nConstants = require('./i18n-constants').I18nConstants;

// lazy: these modules require this one
function PUClass() {
  return require('./profile-utilities').ProfileUtilities;
}

function TypeProfileRootMergerClass() {
  return require('./type-profile-root-merger').TypeProfileRootMerger;
}

// ---- helpers (Java Utilities, VersionUtilities and model methods that model-utils doesn't have) ----

/** Java getElementList() on a snapshot or differential component (auto-create) */
function els(component) {
  return M.list(component, 'element');
}

/** Java sd.getSnapshot() (auto-create) */
function snap(sd) {
  return M.obj(sd, 'snapshot');
}

/** Java setX(v) for a primitive: null removes it */
function setOrDelete(o, name, v) {
  if (v === null || v === undefined) {
    delete o[name];
  } else {
    o[name] = v;
  }
}

/** Java Iterator.remove() over a list: removes the items that match, in place */
function removeWhere(arr, pred) {
  let j = 0;
  for (let i = 0; i < arr.length; i++) {
    if (!pred(arr[i])) {
      arr[j++] = arr[i];
    }
  }
  arr.length = j;
}

/** Java List.remove(Object): by identity */
function listRemove(arr, o) {
  const i = arr.indexOf(o);
  if (i > -1) {
    arr.splice(i, 1);
  }
}

/** a new TypeRefComponent with the code */
function typeRef(code) {
  const tr = {};
  if (code !== null && code !== undefined) {
    tr.code = code;
  }
  return tr;
}

/** a new type slicing: discriminator type = $this, closed, unordered */
function typeSlicing() {
  return { discriminator: [{ type: 'type', path: '$this' }], ordered: false, rules: 'closed' };
}

/** Java Utilities.capitalize */
function capitalize(s) {
  return s ? s[0].toUpperCase() + s.substring(1) : s;
}

/** Java Utilities.uncapitalize */
function uncapitalize(s) {
  return s ? s[0].toLowerCase() + s.substring(1) : s;
}

/** Java Utilities.charCount */
function charCount(s, c) {
  let res = 0;
  for (const ch of s) {
    if (ch === c) {
      res++;
    }
  }
  return res;
}

/** Java Utilities.extractBaseUrl */
function extractBaseUrl(url) {
  if (url === null || url === undefined) {
    return null;
  } else if (url.includes('/')) {
    return url.substring(0, url.lastIndexOf('/'));
  } else {
    return url;
  }
}

/** Java VersionUtilities.isR4Plus: R4 (including the 3.2+ pre-releases), R4B, R5 and later */
function isR4Plus(version) {
  if (!version) {
    return false;
  }
  let v = String(version).toLowerCase();
  if (v.startsWith('r')) {
    v = v.substring(1);
  }
  if (v.startsWith('3.2') || v.startsWith('3.3') || v.startsWith('3.5')) {
    return true;
  }
  const major = parseInt(v, 10);
  return !Number.isNaN(major) && major >= 4;
}

/** Java ElementDefinition.repeats() */
function repeats(ed) {
  return !M.existsInList(ed.max, '0', '1');
}

/** Java StructureDefinition.isGeneratingSnapshot(): ProfileUtilities.isGeneratingSnapshot(sd) */
function isGeneratingSnapshot(sd) {
  return PUClass().isGeneratingSnapshot(sd);
}

/** Java Resource.getWebPath(): a transient field in Java, so user data here ('webPath'), unless model-utils has a helper */
function webPath(sd) {
  return PUClass().getWebPath(sd);
}

function hasWebPath(sd) {
  return PUClass().hasWebPath(sd);
}

/** Java CanonicalResource.present() */
function present(sd) {
  if (sd.title) {
    return sd.title;
  }
  if (sd.name) {
    return sd.name;
  }
  return 'StructureDefinition[' + sd.url + (sd.version ? '|' + sd.version : '') + ']';
}

/** Java ElementDefinition.toString() */
function edToString(ed) {
  if (ed.id) {
    return ed.id;
  }
  if (ed.sliceName) {
    return ed.path + ':' + ed.sliceName;
  } else {
    return ed.path;
  }
}

/** Java TypeRefComponent.toString() */
function trToString(tr) {
  if (!tr) {
    return 'null';
  }
  let res = tr.code;
  if (M.has(tr, 'profile')) {
    res = res + '{' + M.primitiveValues(tr, 'profile').join('|') + '}';
  }
  if (M.has(tr, 'targetProfile')) {
    res = res + '(' + M.primitiveValues(tr, 'targetProfile').join('|') + ')';
  }
  return res;
}

/** Java ElementDefinitionSlicingComponent.toString() */
function slicingToString(s) {
  const ordered = s && s.ordered !== undefined && s.ordered !== null ? (s.ordered === true ? 'ordered' : 'unordered') : '??';
  const rules = s && s.rules ? s.rules : '??';
  const discriminators = M.items(s, 'discriminator').map(d => (d.type ? d.type : '??') + '=' + (d.path ? d.path : '??'));
  return ordered + '/' + rules + ' [' + discriminators.join(', ') + ']';
}

/** Java new ValidationMessage(source, type, path, message, level) */
function makeValidationMessage(source, type, path, message, level) {
  return { source, type, path, message, level };
}

/** a list for Base.compareDeep(List, List, allowNull): an empty list counts as none */
function listOrNull(l) {
  return l.length ? l : null;
}

// ---- ProfilePathProcessorState ---------------------------------------------------------------

class ProfilePathProcessorState {
  constructor(baseSource, base, baseCursor, diffCursor, contextName, resultPathBase) {
    this.baseSource = baseSource;
    this.base = base;
    this.baseCursor = baseCursor;
    this.diffCursor = diffCursor;
    this.contextName = contextName;
    this.resultPathBase = resultPathBase;
  }
}

// ---- PathSlicingParams -----------------------------------------------------------------------

class PathSlicingParams {
  constructor(done = false, elementDefinition = null, path = null) {
    this.done = done;
    this.elementDefinition = elementDefinition;
    this.path = path;
    this.slices = [];
  }

  isDone() {
    return this.done;
  }

  getElementDefinition() {
    return this.elementDefinition;
  }

  getPath() {
    return this.path;
  }

  withDiffs(diffMatches) {
    for (let i = 1; i < diffMatches.length; i++) {
      this.slices.push(diffMatches[i]);
    }
    return this;
  }
}

// ---- TypeSlice -------------------------------------------------------------------------------

class TypeSlice {
  constructor(defn, type) {
    this.defn = defn;
    this.type = type;
  }

  getDefn() {
    return this.defn;
  }

  getType() {
    return this.type;
  }
}

// ---- BaseTypeSlice ---------------------------------------------------------------------------

class BaseTypeSlice {
  constructor(defn, type, start, end) {
    this.defn = defn;
    this.type = type;
    this.start = start;
    this.end = end;
    this.handled = false;
  }

  getDefn() {
    return this.defn;
  }

  getType() {
    return this.type;
  }

  getStart() {
    return this.start;
  }

  getEnd() {
    return this.end;
  }

  isHandled() {
    return this.handled;
  }

  setHandled(handled) {
    this.handled = handled;
  }
}

// ---- SliceTemplate (private to ProfilePathProcessor in Java) -----------------------------------

class SliceTemplate {
  constructor(sd, ed) {
    this.sd = sd;
    this.ed = ed;
  }
}

// ---- ProfilePathProcessor --------------------------------------------------------------------

/**
 * The code contains a fix for an issue that was reported where slices that are being defined don't inherit
 * properties from the slice. This is a reference to this text in the profiling documentation:
 *
 * > That is, the first element in a slice group must contain a slicing property that defines the discriminator
 * > for all members of the group. It also contains the unconstrained definition of the element that is sliced,
 * > potentially including children of the unconstrained element, if there are any
 *
 * APPLY_PROPERTIES_FROM_SLICER = true will mean that this code works that way (though there is some interpretational questions
 * around the meaning of this text)
 *
 * But the community decided not to apply this fix in practice, and to change(/clarify) the text above, so the
 * fix is not enabled. See discussion at
 * https://chat.fhir.org/#narrow/channel/179252-IG-creation/topic/Slices.20not.20inheriting.20preferred.20bindings.20from.20root
 *
 */
const APPLY_PROPERTIES_FROM_SLICER = false;

class ProfilePathProcessor {

  constructor(profileUtilities) {
    this.profileUtilities = profileUtilities;
    this.debugIndent = '';
    this.result = null;
    this.differential = null;
    this.baseLimit = 0;
    this.diffLimit = 0;
    this.url = null;
    this.webUrl = null;
    this.profileName = null;
    this.contextPathSource = null;
    this.contextPathTarget = null;
    this.trimDifferential = false;
    this.redirector = null;
    this.sourceStructureDefinition = null;
    this.derived = null;
    this.slicing = null;
    /** the obligation profiles that the profile whose snapshot is being generated inherits from. Never changed */
    this.obligationProfiles = null;
  }

  static getInstance(profileUtilities) {
    return new ProfilePathProcessor(profileUtilities);
  }

  // ---- Lombok @With: a copy with the one field changed ----

  _with(name, value) {
    const res = Object.create(ProfilePathProcessor.prototype);
    Object.assign(res, this);
    res[name] = value;
    return res;
  }

  withDebugIndent(v) {
    return this._with('debugIndent', v);
  }

  withResult(v) {
    return this._with('result', v);
  }

  withDifferential(v) {
    return this._with('differential', v);
  }

  withBaseLimit(v) {
    return this._with('baseLimit', v);
  }

  withDiffLimit(v) {
    return this._with('diffLimit', v);
  }

  withUrl(v) {
    return this._with('url', v);
  }

  withWebUrl(v) {
    return this._with('webUrl', v);
  }

  withProfileName(v) {
    return this._with('profileName', v);
  }

  withContextPathSource(v) {
    return this._with('contextPathSource', v);
  }

  withContextPathTarget(v) {
    return this._with('contextPathTarget', v);
  }

  withTrimDifferential(v) {
    return this._with('trimDifferential', v);
  }

  withRedirector(v) {
    return this._with('redirector', v);
  }

  withSourceStructureDefinition(v) {
    return this._with('sourceStructureDefinition', v);
  }

  withDerived(v) {
    return this._with('derived', v);
  }

  withSlicing(v) {
    return this._with('slicing', v);
  }

  withObligationProfiles(v) {
    return this._with('obligationProfiles', v);
  }

  // ---- Lombok @Getter ----

  getProfileUtilities() {
    return this.profileUtilities;
  }

  getDebugIndent() {
    return this.debugIndent;
  }

  getResult() {
    return this.result;
  }

  getDifferential() {
    return this.differential;
  }

  getBaseLimit() {
    return this.baseLimit;
  }

  getDiffLimit() {
    return this.diffLimit;
  }

  getUrl() {
    return this.url;
  }

  getWebUrl() {
    return this.webUrl;
  }

  getProfileName() {
    return this.profileName;
  }

  getContextPathSource() {
    return this.contextPathSource;
  }

  getContextPathTarget() {
    return this.contextPathTarget;
  }

  isTrimDifferential() {
    return this.trimDifferential;
  }

  getRedirector() {
    return this.redirector;
  }

  getSourceStructureDefinition() {
    return this.sourceStructureDefinition;
  }

  getDerived() {
    return this.derived;
  }

  getObligationProfiles() {
    return this.obligationProfiles;
  }

  getSlicing() {
    return this.slicing;
  }

  incrementDebugIndent() {
    return this.withDebugIndent(this.debugIndent + ' '.repeat(2));
  }

  /** the differential's elements (Java getDifferential().getElementList()) */
  diffEls() {
    return els(this.getDifferential());
  }

  static processPaths(profileUtilities, base, derived, url, webUrl, differential, baseSnapshot, mapHelper, obligationProfiles) {

    const cursors = new ProfilePathProcessorState(
      base,
      baseSnapshot,
      0,
      0,
      base.url,
      null);


    ProfilePathProcessor.getInstance(profileUtilities)
      .withResult(snap(derived))
      .withDifferential(differential)
      .withBaseLimit(els(baseSnapshot).length - 1)
      .withDiffLimit(M.has(differential, 'element') ? els(differential).length - 1 : -1)
      .withUrl(url)
      .withWebUrl(webUrl)
      .withProfileName(present(derived))
      .withContextPathSource(null)
      .withContextPathTarget(null)
      .withTrimDifferential(false)
      .withRedirector([])
      .withSourceStructureDefinition(base)
      .withDerived(derived)
      .withSlicing(new PathSlicingParams())
      .withObligationProfiles(obligationProfiles)
      .processPathsInner(cursors, mapHelper, null);

  }

  /**
   * @param cursors
   * @param mapHelper
   * @throws DefinitionException, FHIRException
   */
  processPathsInner(cursors, mapHelper, slicerElement) {
    const pu = this.profileUtilities;
    // (debug output not ported)
    let res = null;
    const typeList = [];
    let first = true;

    // just repeat processing entries until we run out of our allowed scope (1st entry, the allowed scope is all the entries)
    while (cursors.baseCursor <= this.baseLimit && cursors.baseCursor < els(cursors.base).length) {
      // get the current focus of the base, and decide what to do
      const currentBase = els(cursors.base)[cursors.baseCursor];
      const currentBasePath = pu.fixedPathSource(this.getContextPathSource(), currentBase.path, this.getRedirector());
      this.checkDiffAssignedAndCursor(cursors);
      const diffMatches = pu.getDiffMatches(this.getDifferential(), currentBasePath, cursors.diffCursor, this.diffLimit, this.getProfileName()); // get a list of matching elements in scope

      const dc = cursors.diffCursor;
      // in the simple case, source is not sliced. A slice that has a slicing is resliced: that slicing is for its reslices, which
      // are its siblings, and they are dealt with by the slicer, so the slice itself is a simple case too
      if (!M.has(currentBase, 'slicing') || M.has(currentBase, 'sliceName') || currentBasePath === this.getSlicing().getPath()) {
        const currentRes = this.processSimplePath(currentBase, currentBasePath, diffMatches, typeList, cursors, mapHelper, first ? slicerElement : null, first);
        if (res === null) {
          res = currentRes;
        }
      } else {
        this.processPathWithSlicedBase(currentBase, currentBasePath, diffMatches, typeList, cursors, mapHelper);
      }
      // GDG 28-July 2025. this change is for the sd-nested-ext text case
      // In general, if there's a diffmatch, then once it's processed, the cursor should advance
      // to account for it being 'used'. But some of the code paths above don't. And the code paths are
      // complicated. I wrote this expecting it to blow up some existing test cases, but it didn't.
      // I think it only matters when there's inner content, and the content is missed because the diffCursor
      // hasn't increased. But actually, it worked just fine to not change any existing test case, and fix
      // sd-nested-ext. Now maybe we should chase down each of those code paths, and figure out where they
      // should increment the diffCursor, but that's pretty difficult. Since this *works*, I'm going with this
      // but it might be something that needs revisiting if other complex slicing with inner matches arises
      if (diffMatches.length > 0) {
        if (dc === cursors.diffCursor) {
          cursors.diffCursor = cursors.diffCursor + diffMatches.length;
        }
      }
      first = false;
    }

    this.checkAllElementsOK();
    return res;
  }

  checkAllElementsOK() {
    for (const e of els(this.getResult())) {
      if (M.has(e, 'min') && (e.min === null || e.min === undefined)) {
        throw new M.DefinitionException(this.profileUtilities.getContext().formatMessage(I18nConstants.NULL_MIN));
      }
    }
  }

  // eslint-disable-next-line no-unused-vars
  checkDiffAssignedAndCursor(cursors) {
//    int i = 0;
//    List<ElementDefinition> list = getDifferential().getElementList();
//    for (ElementDefinition ed : list) {
//      boolean assigned = ed.hasUserData(UserDataNames.UD_DERIVATION_POINTER);
//      if (i < cursors.diffCursor) {
//        if (!assigned) {
//          throw new Error("what?");
//        }
//      } else if (i > cursors.diffCursor) {
//        if (assigned) {
//          throw new Error("what!?");
//        }
//      }
//      i++;
//    }

  }

  // debugProcessPathsIteration, debugProcessPathsEntry: debug output, not ported

  processSimplePath(currentBase, currentBasePath, diffMatches, typeList, cursors, mapHelper, slicerElement, first = true) {
    let res = null;

    // the differential doesn't say anything about this item
    // so we just copy it in
    if (diffMatches.length === 0)
      this.processSimplePathWithEmptyDiffMatches(currentBase, currentBasePath, diffMatches, cursors, mapHelper);
      // one matching element in the differential
    else if (this.oneMatchingElementInDifferential(this.getSlicing().isDone() && first, currentBasePath, diffMatches)) // slicing done applies to the slice itself, not its children
      res = this.processSimplePathWithOneMatchingElementInDifferential(currentBase, currentBasePath, diffMatches, cursors, mapHelper, slicerElement);
    else if (this.profileUtilities.diffsConstrainTypes(diffMatches, currentBasePath, typeList))
      this.processSimplePathWhereDiffsConstrainTypes(currentBasePath, diffMatches, typeList, cursors, mapHelper);
    else
      this.processSimplePathDefault(currentBase, currentBasePath, diffMatches, cursors, mapHelper);


    return res;
  }

  processSimplePathDefault(currentBase, currentBasePath, diffMatches, cursors, mapHelper) {
    const pu = this.profileUtilities;
    const diffEls = this.diffEls();
    // ok, the differential slices the item. Let's check our pre-conditions to ensure that this is correct
    if (!pu.unbounded(currentBase) && !(pu.isSlicedToOneOnly(diffMatches[0]) || pu.isTypeSlicing(diffMatches[0])))
      // you can only slice an element that doesn't repeat if the sum total of your slices is limited to 1
      // (but you might do that in order to split up constraints by type)
      throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.ATTEMPT_TO_A_SLICE_AN_ELEMENT_THAT_DOES_NOT_REPEAT__FROM__IN_, currentBase.path, currentBase.path, cursors.contextName, diffMatches[0].id, pu.sliceNames(diffMatches)));
    if (!M.has(diffMatches[0], 'slicing') && !pu.isExtension(currentBase)) // well, the diff has set up a slice, but hasn't defined it. this is an error
      throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.DIFFERENTIAL_DOES_NOT_HAVE_A_SLICE__B_OF_____IN_PROFILE_, currentBase.path, cursors.baseCursor, this.getBaseLimit(), cursors.diffCursor, this.getDiffLimit(), this.getUrl(), currentBasePath));

    // well, if it passed those preconditions then we slice the dest.
    // The first of the elements in the differential is the slicer, unless it's a slice. A slice of an extension that has a slicing
    // is being resliced: its slicing used to be taken for the slicing of the slicer, which lost the slicing by url, and the
    // slice lost its own. The slicer is sliced by url, as always, and the slicing stays on the slice (see setSliceSlicing).
    // Anything other than an extension has no slicing but the one the slice has, and that is still taken for the slicer
    const slicerInDiff = M.has(diffMatches[0], 'slicing') && !(M.has(diffMatches[0], 'sliceName') && pu.isExtension(currentBase));
    let start = 0;
    const newBaseLimit = pu.findEndOfElement(cursors.base, cursors.baseCursor);
//          if (diffMatches.size() > 1 && diffMatches.get(0).hasSlicing() && differential.getElementList().indexOf(diffMatches.get(1)) > differential.getElementList().indexOf(diffMatches.get(0))+1) {
    let slicerElement;
    if (diffMatches.length > 1 && slicerInDiff && (newBaseLimit > cursors.baseCursor || (diffMatches.length > 1 ? diffEls.indexOf(diffMatches[1]) : -1) > (diffMatches.length > 0 ? diffEls.indexOf(diffMatches[0]) : -1) + 1)) { // there's a default set before the slices
      const newDiffCursor = diffEls.indexOf(diffMatches[0]);
      const newDiffLimit = pu.findEndOfElement(this.getDifferential(), newDiffCursor);
      const ncursors = new ProfilePathProcessorState(cursors.baseSource, cursors.base, cursors.baseCursor, newDiffCursor, cursors.contextName, cursors.resultPathBase);
      const e = this
        .incrementDebugIndent()
        .withBaseLimit(newBaseLimit)
        .withDiffLimit(newDiffLimit)
        .withProfileName(this.getProfileName() + pu.pathTail(diffMatches, 0)).withSlicing(new PathSlicingParams(true, null, null))
        .processPathsInner(ncursors, mapHelper, null);
      if (e === null)
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.DID_NOT_FIND_SINGLE_SLICE_, diffMatches[0].path));
      e.slicing = M.obj(diffMatches[0], 'slicing');
      slicerElement = this.setPath(e, currentBasePath);
      start++;
    } else {
      // we're just going to accept the differential slicing at face value
      let outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(currentBase), cursors.baseSource, true);
      setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));
      pu.updateFromBase(outcome, currentBase, this.getSourceStructureDefinition().url);

      if (!slicerInDiff) {
        outcome.slicing = pu.makeExtensionSlicing();
        M.setUserData(outcome, M.UserDataNames.SNAPSHOT_auto_added_slicing, true);
        // a slice with a slicing of its own is being resliced, and the differential has to show both slicings, as it does
        // when the base is sliced already (see processPathWithSlicedBase): an error, and the generation goes on (#2596)
        this.checkSliceSlicingsHaveSlicer(diffMatches, outcome.slicing);
      } else {
        outcome.slicing = M.copy(diffMatches[0].slicing);
        for (let i = 1; i < diffMatches.length; i++) {
          if (M.has(diffMatches[i], 'slicing')) {
            if (!this.slicingMatches(diffMatches[0].slicing, diffMatches[i].slicing)) {
              // a different slicing on a slice doesn't change the slicing that the slice is part of: it says how the slice is resliced
              // (FHIR-60572). That's kept in the snapshot (see setSliceSlicing), and it does nothing until the slice has reslices
              // (see ProfileUtilities.checkSliceSlicings)
              if (!M.has(diffMatches[i], 'sliceName')) {
                pu.getMessages().push(makeValidationMessage('InstanceValidator', 'business-rule', diffMatches[0].path,
                  pu.getContext().formatMessage(I18nConstants.ATTEMPT_TO_CHANGE_SLICING, diffMatches[0].id, this.slicingSummary(diffMatches[0].slicing), diffMatches[i].id, this.slicingSummary(diffMatches[i].slicing)),
                  'error'));
              }
            } else {
              pu.getMessages().push(makeValidationMessage('InstanceValidator', 'business-rule', diffMatches[0].path,
                pu.getContext().formatMessage(I18nConstants.SLICING_RESTATED_REDUNDANTLY, diffMatches[0].id, this.slicingSummary(diffMatches[0].slicing), diffMatches[i].id),
                'information'));

            }
          }
        }
      }
      if (cursors.resultPathBase !== null && cursors.resultPathBase !== undefined) {
        if (!outcome.path.startsWith(cursors.resultPathBase))
          throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.ADDING_WRONG_PATH));
      }
      this.addToResult(outcome);
      slicerElement = this.setPath(outcome, currentBasePath);

      // differential - if the first one in the list has a name, we'll process it. Else we'll treat it as the base definition of the slice.
      if (!M.has(diffMatches[0], 'sliceName')) {
        // a data type profile on the slicer: merge the constraints on its root (before the differential, which overrides both)
        const typeProfileStatus = new Map();
        const typeProfileForRoot = this.getTypeProfileForRootMerge(diffMatches[0], currentBase);
        if (typeProfileForRoot !== null) {
          this.mergeTypeProfileRoot(outcome, typeProfileForRoot, this.getProfileName() + '.' + outcome.path, typeProfileStatus);
        }
        pu.updateFromDefinition(outcome, diffMatches[0], this.getProfileName(), this.isTrimDifferential(), this.getUrl(), this.getSourceStructureDefinition(), this.getDerived(), this.diffPath(diffMatches[0]), mapHelper, false, this.getObligationProfiles());
        this.markTypeProfileConstraints(outcome, currentBase, typeProfileStatus);
        if (!M.has(outcome, 'contentReference') && !M.has(outcome, 'type') && outcome.path.includes('.')) {
          throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.NOT_DONE_YET));
        }
        if (pu.hasInnerDiffMatches(this.getDifferential(), currentBasePath, cursors.diffCursor, this.getDiffLimit(), els(cursors.base), false)) {
          if (this.baseHasChildren(cursors.base, currentBase)) { // not a new type here
            if (cursors.diffCursor === 0) {
              throw new M.DefinitionException("Error: The profile has slicing at the root ('" + currentBase.path + "'), which is illegal");
            } else {
              throw new M.DefinitionException('This situation is not yet handled (constrain slicing to 1..1 and fix base slice for inline structure - please report issue to grahame@fhir.org along with a test case that reproduces this error (@ ' + currentBasePath + ' | ' + currentBase.path + ')');
            }
          } else {
            const dt = pu.getTypeForElement(this.getDifferential(), cursors.diffCursor, this.getProfileName(), diffMatches, outcome, this.getWebUrl(), this.getDerived());
            cursors.contextName = dt.url;
            cursors.diffCursor++;
            start = cursors.diffCursor;
            while (diffEls.length > cursors.diffCursor && pu.pathStartsWith(diffEls[cursors.diffCursor].path, currentBasePath + '.'))
              cursors.diffCursor++;
            cursors.diffCursor--;

            this.incrementDebugIndent()
              .withBaseLimit(els(snap(dt)).length - 1)
              .withDiffLimit(cursors.diffCursor)
              .withWebUrl(pu.getWebUrl(dt, this.getWebUrl()))
              .withContextPathSource(currentBasePath)
              .withContextPathTarget(outcome.path).withSlicing(new PathSlicingParams())     /* starting again on the data type, but skip the root */
              .processPathsInner(new ProfilePathProcessorState(dt, snap(dt), 1 /* starting again on the data type, but skip the root */, start,
                cursors.contextName, cursors.resultPathBase), mapHelper, slicerElement);
          }
        } else {
          if (M.has(currentBase, 'contentReference') && !this.baseHasChildren(cursors.base, currentBase)) {
            // we have to dump the content of the redirect type inline here at this point.
            const bstart = this.resolveContentReference(cursors.base, currentBase);
            const bend = pu.findEndOfElementNoSlices(cursors.base, bstart);
            for (let i = bstart + 1; i <= bend; i++) {
              const src = els(cursors.base)[i];
              outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(src), cursors.baseSource, true);
              delete outcome.id;
              let path = outcome.path;
              path = this.fixForRedirect(path, currentBase.path, currentBase.contentReference.substring(currentBase.contentReference.indexOf('#') + 1));
              setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), path, this.getRedirector(), this.getContextPathSource()));
              pu.updateFromBase(outcome, src, this.getSourceStructureDefinition().url);
              PUClass().markExtensions(outcome, false, cursors.baseSource);
              this.addToResult(outcome);
            }
          }
        }
        start++;
        // result.getElementList().remove(result.getElementList().size()-1);
      } else
        pu.checkExtensionDoco(outcome);
    }
    // now, for each entry in the diff matches, we're going to process the base item
    // our processing scope for base is all the children of the current path
    let newDiffCursor = cursors.diffCursor;
    let newDiffLimit = cursors.diffCursor;
    for (let i = start; i < diffMatches.length; i++) {
      // our processing scope for the differential is the item in the list, and all the items before the next one in the list
      newDiffCursor = diffEls.indexOf(diffMatches[i]);
      newDiffLimit = pu.findEndOfElement(this.getDifferential(), newDiffCursor);

      // now we process the base scope repeatedly for each instance of the item in the differential list

      const ncursors = new ProfilePathProcessorState(cursors.baseSource, cursors.base, cursors.baseCursor, newDiffCursor, cursors.contextName, cursors.resultPathBase);
      this.incrementDebugIndent()
        .withBaseLimit(newBaseLimit)
        .withDiffLimit(newDiffLimit)
        .withProfileName(this.getProfileName() + pu.pathTail(diffMatches, i))
        .withSlicing(new PathSlicingParams(true, slicerElement, null).withDiffs(diffMatches))
        .processPathsInner(ncursors, mapHelper, slicerElement);
      if (pu.isExtension(currentBase)) {
        this.checkNewExtensionSlice(diffMatches[i], M.items(diffMatches[i], 'type'));
      }
    }
    // ok, done with that - next in the base list
    cursors.baseCursor = newBaseLimit + 1;
    cursors.diffCursor = newDiffLimit + 1;
  }

  // eslint-disable-next-line no-unused-vars
  setPath(ed, path) {
    delete ed.id;
    return ed;
  }

  fixForRedirect(path, rootPath, redirect) {
    return path.replaceAll(redirect, rootPath);
  }

  resolveContentReference(base, currentBase) {
    const path = currentBase.contentReference.substring(currentBase.contentReference.indexOf('#') + 1);

    // work backwards and find the nearest case
    // Important: we must find the base element, not a slice (slices have the same path as their base)
    const list = els(base);
    let res = list.indexOf(currentBase) - 1;
    while (res >= 0) {
      const ed = list[res];
      if (path === ed.path && !M.has(ed, 'sliceName')) {
        return res;
      }
      res--;
    }
    return -1;
  }

  /**
   * a new extension slice must identify the extension, either by a profile, or by fixing the url in the
   * differential. If it doesn't, it's usually because the author has named a slice that is defined on the
   * slicer, expecting it to be copied into the slice. The rules on a slicer apply to all its slices, but
   * the slices defined on the slicer are not slices of the slices, so this is an error
   */
  checkNewExtensionSlice(slice, types) {
    const pu = this.profileUtilities;
    if (!M.has(slice, 'sliceName') || slice.sliceName.includes('/')) {
      return; // a reslice is identified by the slice it reslices
    }
    for (const tr of types) {
      if (M.has(tr, 'profile')) {
        return;
      }
    }
    const diffEls = els(this.differential);
    const start = diffEls.indexOf(slice);
    const end = pu.findEndOfElement(this.differential, start);
    for (let i = start + 1; i <= end && i < diffEls.length; i++) {
      const ed = diffEls[i];
      if (ed.path === slice.path + '.url' && (M.hasTyped(ed, 'fixed') || M.hasTyped(ed, 'pattern'))) {
        return;
      }
    }
    const extProfile = this.profiledExtensionFor(slice);
    if (extProfile !== null) {
      // the sub-extensions are defined by the profile of the extension, and this isn't one of them. If the profile can't be found, that's reported elsewhere
      const esd = pu.getContext().fetchResource('StructureDefinition', extProfile.value, M.getVersionResolutionRules(extProfile));
      if (esd) {
        pu.getMessages().push(makeValidationMessage('ProfileValidator', 'business-rule', this.diffPath(slice),
          pu.getContext().formatMessage(I18nConstants.SNAPSHOT_EXTENSION_SLICE_NOT_IN_EXTENSION, slice.id, M.versionedUrl(esd)), 'error'));
      }
      return;
    }
    const slicerSlice = this.findSlicerSlice(slice.id);
    const msg = slicerSlice !== null ?
      pu.getContext().formatMessage(I18nConstants.SNAPSHOT_EXTENSION_SLICE_ON_SLICER, slice.id, slicerSlice) :
      pu.getContext().formatMessage(I18nConstants.SNAPSHOT_EXTENSION_SLICE_UNIDENTIFIED, M.has(slice, 'id') ? slice.id : slice.path + ':' + slice.sliceName);
    pu.getMessages().push(makeValidationMessage('ProfileValidator', 'business-rule', this.diffPath(slice), msg, 'error'));
  }

  /**
   * if the slice is a sub-extension of an extension that has a profile, the profile of that extension
   * (a holder: { value, extension })
   */
  profiledExtensionFor(slice) {
    if (!M.has(slice, 'id') || !slice.id.includes('.')) {
      return null;
    }
    const pid = slice.id.substring(0, slice.id.lastIndexOf('.'));
    for (const ed of els(this.differential)) {
      if (pid === ed.id) {
        for (const tr of M.items(ed, 'type')) {
          if ('Extension' === M.workingCode(tr) && M.has(tr, 'profile')) {
            return M.primitives(tr, 'profile')[0];
          }
        }
        return null;
      }
    }
    return null;
  }

  /**
   * given the id of an element inside a slice, look for the element with the same id on the slicer in the
   * differential (e.g. for Patient.identifier:MRN.extension:validDate, Patient.identifier.extension:validDate)
   */
  findSlicerSlice(id) {
    if (id === null || id === undefined) {
      return null;
    }
    //single literal character split
    const parts = id.split('.');
    for (let i = parts.length - 2; i >= 0; i--) {
      if (parts[i].includes(':')) {
        const np = [...parts];
        np[i] = np[i].substring(0, np[i].indexOf(':'));
        const nid = np.join('.');
        for (const ed of els(this.differential)) {
          if (nid === ed.id) {
            return nid;
          }
        }
      }
    }
    return null;
  }

  diffPath(ed) {
    // the index in the differential of the profile. This differential is a copy of that one, and elements may have been
    // added to it (see SnapshotGenerationPreProcessor): they are not counted, and one of them gets the index of what follows it
    let index = 0;
    let copy = false;
    for (const t of els(this.differential)) {
      if (M.hasUserData(t, M.UserDataNames.SNAPSHOT_diff_source)) {
        copy = true;
        break;
      }
    }
    if (!copy) {
      return 'StructureDefinition.differential.element[' + els(this.differential).indexOf(ed) + ']';
    }
    for (const t of els(this.differential)) {
      if (t === ed) {
        break;
      }
      if (M.hasUserData(t, M.UserDataNames.SNAPSHOT_diff_source)) {
        index++;
      }
    }
    return 'StructureDefinition.differential.element[' + index + ']';
  }

  slicingSummary(s) {
    return slicingToString(s);
  }

  /**
   * A slice can be sliced again (re-slicing): the slicing on the slice says how its reslices (phone/work, phone/home)
   * are told apart, so it is kept in the snapshot. The slicing comes from the inherited slice and/or from the slice in
   * the differential. A slicing on a slice that only restates the slicing of its slicer is not a re-slicing, and it is
   * dropped. Anything else on the element is not a slice, and has no slicing here.
   */
  setSliceSlicing(outcome, inheritedSlice, diffSlice) {
    const pu = this.profileUtilities;
    const PU = PUClass();
    delete outcome.slicing;
    const fromBase = !!inheritedSlice && M.has(inheritedSlice, 'slicing');
    const fromDiff = !!diffSlice && M.has(diffSlice, 'sliceName') && M.has(diffSlice, 'slicing');
    if (!fromBase && !fromDiff) {
      return;
    }
    let slicerSlicing = null;
    for (const ed of els(this.getResult())) {
      if (ed.path === outcome.path && !M.has(ed, 'sliceName') && M.has(ed, 'slicing')) {
        slicerSlicing = ed.slicing; // the last one is the slicer of this slice
      }
    }
    if (fromBase && !this.restatesSlicing(slicerSlicing, inheritedSlice.slicing)) {
      outcome.slicing = M.copy(inheritedSlice.slicing);
    }
    if (fromDiff && !this.restatesSlicing(slicerSlicing, diffSlice.slicing)) {
      if (!M.has(outcome, 'slicing')) {
        outcome.slicing = M.copy(diffSlice.slicing);
      } else {
        // the slice is resliced in the base, and the differential has a slicing for it too. It can only add to the one it
        // inherits, the same as for the slicing of a slicer. If it doesn't, that's an error, and the inherited one stands
        const dSlice = diffSlice.slicing;
        const bSlice = outcome.slicing;
        let problem = null;
        if (M.has(dSlice, 'ordered') && M.has(bSlice, 'ordered') && !pu.orderMatches(M.el(dSlice, 'ordered'), M.el(bSlice, 'ordered'))) {
          problem = I18nConstants.SLICING_RULES_ON_DIFFERENTIAL__DO_NOT_MATCH_THOSE_ON_BASE___ORDER___;
        } else if (!pu.discriminatorMatches(M.items(dSlice, 'discriminator'), M.items(bSlice, 'discriminator'))) {
          problem = I18nConstants.SLICING_RULES_ON_DIFFERENTIAL__DO_NOT_MATCH_THOSE_ON_BASE___DISCIMINATOR___;
        } else if (!pu.ruleMatches(dSlice.rules, bSlice.rules)) {
          problem = I18nConstants.SLICING_RULES_ON_DIFFERENTIAL__DO_NOT_MATCH_THOSE_ON_BASE___RULE___;
        }
        if (problem === null) {
          pu.updateFromSlicing(outcome.slicing, dSlice);
        } else {
          pu.addMessage(makeValidationMessage('ProfileValidator', 'business-rule', this.diffPath(diffSlice),
            pu.getContext().formatMessage(problem, PU.summarizeSlicing(dSlice), PU.summarizeSlicing(bSlice), diffSlice.id, this.getUrl()), 'error'));
        }
      }
    }
  }

  /**
   * a slice element that the differential doesn't have, added for the rules it has for what is in the slice (see
   * SnapshotGenerationPreProcessor.insertImpliedSliceElements): the slice has to exist already
   */
  checkNotImpliedSlice(diffItem) {
    const pu = this.profileUtilities;
    if (M.hasUserData(diffItem, M.UserDataNames.SNAPSHOT_IMPLIED_SLICE)) {
      // an error, and the generation goes on (#2596): the slice is made as a new slice, with nothing but its name
      pu.addMessage(makeValidationMessage('ProfileValidator', 'business-rule', 'StructureDefinition.differential',
        pu.getContext().formatMessage(I18nConstants.SLICE_IMPLIED_NOT_FOUND, diffItem.id, this.getUrl()), 'error'));
    }
  }

  /**
   * for a new reslice (phone/work): the slice that it reslices (phone), from the snapshot so far, which it is built from. If
   * there's no such slice, that's an error, and the generation goes on (#2596): the reslice is made as any other new slice is
   */
  findReslicedSlice(diffItem, id, lid) {
    const pu = this.profileUtilities;
    pu.generateIds(els(this.getResult()), this.getUrl(), this.getSourceStructureDefinition().type, this.getSourceStructureDefinition());
    const baseId = id.substring(0, id.length - lid.length) + lid.substring(0, lid.lastIndexOf('/')); // phone/work/day reslices phone/work
    const resliced = pu.getById(els(this.getResult()), baseId);
    if (resliced === null || resliced === undefined) {
      pu.addMessage(makeValidationMessage('ProfileValidator', 'business-rule', this.diffPath(diffItem),
        pu.getContext().formatMessage(I18nConstants.SLICE_RESLICE_NO_PARENT, id, baseId, this.getUrl()), 'error'));
      return null;
    }
    return resliced;
  }

  /**
   * The differential doesn't have the slicer, and a slice has a slicing that isn't the slicing of the slicer: it is being
   * resliced, and the differential has to show both slicings. That's an error, and the generation goes on (#2596), with the
   * slicing kept as the reslicing of the slice (see setSliceSlicing). The slicer is named by the id that it has to be
   * given: the id of the slice, without the name of the slice (the element in the base has no slice in its id)
   */
  checkSliceSlicingsHaveSlicer(diffMatches, slicerSlicing) {
    const pu = this.profileUtilities;
    const PU = PUClass();
    for (const slice of diffMatches) {
      if (M.has(slice, 'sliceName') && M.has(slice, 'slicing') && !this.slicingMatches(slicerSlicing, slice.slicing)) {
        let slicerId = slice.path;
        if (M.has(slice, 'id') && slice.id.lastIndexOf(':') > slice.id.lastIndexOf('.')) {
          slicerId = slice.id.substring(0, slice.id.lastIndexOf(':'));
        }
        pu.addMessage(makeValidationMessage('ProfileValidator', 'business-rule', this.diffPath(slice),
          pu.getContext().formatMessage(I18nConstants.SLICE_SLICING_WITHOUT_SLICER, slice.id, PU.summarizeSlicing(slice.slicing),
            slicerId, PU.summarizeSlicing(slicerSlicing), this.getUrl()), 'error'));
      }
    }
  }

  restatesSlicing(slicerSlicing, slicing) {
    return slicerSlicing !== null && slicerSlicing !== undefined && this.slicingMatches(slicerSlicing, slicing);
  }

  slicingMatches(s1, s2) {
    if ((!M.has(s1, 'ordered') && M.has(s2, 'ordered')) || (M.has(s1, 'ordered') && M.has(s2, 'ordered') && !M.compareDeep(M.el(s1, 'ordered'), M.el(s2, 'ordered'), false))) {
      return false;
    }
    if ((!M.has(s1, 'rules') && M.has(s2, 'rules')) || (M.has(s1, 'rules') && M.has(s2, 'rules') && !M.compareDeep(M.el(s1, 'rules'), M.el(s2, 'rules'), false))) {
      return false;
    }
    return M.compareDeep(listOrNull(M.items(s1, 'discriminator')), listOrNull(M.items(s2, 'discriminator')), false);
  }

  processSimplePathWhereDiffsConstrainTypes(currentBasePath, diffMatches, typeList, cursors, mapHelper) {
    const pu = this.profileUtilities;
    const diffEls = this.diffEls();
    const impliedSliceBase = els(cursors.base)[cursors.baseCursor]; // implied type slices are built from this, not from the slicer
    let start = 0;
    const newBaseLimit = pu.findEndOfElement(cursors.base, cursors.baseCursor);
    let newDiffCursor = diffEls.indexOf(diffMatches[0]);
    let elementToRemove = null;
    const shortCut = typeList.length > 0 && typeList[0].getType() !== null && typeList[0].getType() !== undefined;
    // we come here whether they are sliced in the diff, or whether the short cut is used.
    const path = diffMatches[0].path;
    if (shortCut) {
      // this is the short cut method, we've just dived in and specified a type slice.
      // in R3 (and unpatched R4, as a workaround right now...
      if (!isR4Plus(pu.getContext().getFHIRVersion()) || !pu.isNewSlicingProcessing()) { // newSlicingProcessing is a work around for editorial loop dependency
        // we insert a cloned element with the right types at the start of the diffMatches
        const ed = {};
        setOrDelete(ed, 'path', pu.determineTypeSlicePath(path, currentBasePath));
        for (const ts of typeList)
          M.list(ed, 'type').push(typeRef(ts.getType()));
        ed.slicing = typeSlicing();
        diffMatches.splice(0, 0, ed);
        diffEls.splice(newDiffCursor, 0, ed);
        elementToRemove = ed;
      } else {
        // as of R4, this changed; if there's no slice, there's no constraint on the slice types, only one the type.
        // so the element we insert specifies no types (= all types) allowed in the base, not just the listed type.
        // see also discussion here: https://chat.fhir.org/#narrow/stream/179177-conformance/topic/Slicing.20a.20non-repeating.20element
        const ed = {};
        setOrDelete(ed, 'path', pu.determineTypeSlicePath(path, currentBasePath));
        ed.slicing = typeSlicing();
        diffMatches.splice(0, 0, ed);
        diffEls.splice(newDiffCursor, 0, ed);
        elementToRemove = ed;
      }
    } else { // if it's not a short cut, then the path has to be correct
      const t1 = currentBasePath.substring(currentBasePath.lastIndexOf('.') + 1);
      const t2 = path.substring(path.lastIndexOf('.') + 1);
      if (t1 !== t2) {
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ED_PATH_WRONG_TYPE_MATCH, path.replaceAll(t2, t1), path));
      }

    }
    let newDiffLimit = pu.findEndOfElement(this.getDifferential(), newDiffCursor);
    // the first element is setting up the slicing

    const d0slicing = diffMatches[0].slicing;
    if (M.has(d0slicing, 'ordered')) {
      if (d0slicing.ordered === true) {
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__IN__TYPE_SLICING_WITH_SLICINGORDERED__TRUE, currentBasePath, this.getUrl()));
      }
    }
    if (M.has(d0slicing, 'discriminator')) {
      if (M.items(d0slicing, 'discriminator').length !== 1) {
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__IN__TYPE_SLICING_WITH_SLICINGDISCRIMINATORCOUNT__1, currentBasePath, this.getUrl()));
      }
      if (M.items(d0slicing, 'discriminator')[0].type !== 'type') {
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__IN__TYPE_SLICING_WITH_SLICINGDISCRIMINATORTYPE__TYPE, currentBasePath, this.getUrl()));
      }
      if ('$this' !== M.items(d0slicing, 'discriminator')[0].path) {
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__IN__TYPE_SLICING_WITH_SLICINGDISCRIMINATORPATH__THIS, currentBasePath, this.getUrl()));
      }
    }
    // check the slice names too while we're at it...
    for (const ts of typeList) {
      if (ts.getType() !== null && ts.getType() !== undefined) {
        const tn = pu.rootName(currentBasePath) + capitalize(ts.getType());
        if (!M.has(ts.defn, 'sliceName')) {
          ts.defn.sliceName = tn;
        } else if (ts.defn.sliceName !== tn) {
          if (pu.isAutoFixSliceNames()) {
            ts.defn.sliceName = tn;
          } else {
            throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__SLICE_NAME_MUST_BE__BUT_IS_, (!M.noString(this.getContextPathSource()) ? this.getContextPathSource() : currentBasePath), tn, ts.defn.sliceName));
          }
        }
        if (!M.has(ts.defn, 'type')) {
          M.list(ts.defn, 'type').push(typeRef(ts.type));
        } else if (M.items(ts.defn, 'type').length > 1) {
          throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__SLICE_FOR_TYPE__HAS_MORE_THAN_ONE_TYPE_, (!M.noString(this.getContextPathSource()) ? this.getContextPathSource() : currentBasePath), tn, M.typeSummary(ts.defn)));
        } else if (M.items(ts.defn, 'type')[0].code !== ts.type) {
          throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__SLICE_FOR_TYPE__HAS_WRONG_TYPE_, (!M.noString(this.getContextPathSource()) ? this.getContextPathSource() : currentBasePath), tn, M.typeSummary(ts.defn)));
        }
      }
    }

    // ok passed the checks.
    // copy the root diff, and then process any children it has
    const ncursors = new ProfilePathProcessorState(cursors.baseSource, cursors.base, cursors.baseCursor, newDiffCursor, cursors.contextName, cursors.resultPathBase);
    const elementDefinition =
      this
        .incrementDebugIndent()
        .withBaseLimit(newBaseLimit)
        .withDiffLimit(newDiffLimit)
        .withProfileName(this.getProfileName() + pu.pathTail(diffMatches, 0))
        .withSlicing(new PathSlicingParams(true, null, null))
        .processPathsInner(ncursors, mapHelper, null);
    if (elementDefinition === null)
      throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.DID_NOT_FIND_TYPE_ROOT_, path));
    // now set up slicing on the e (cause it was wiped by what we called.
    // (type slicing is always closed; the differential might call it open, but that just means it's not constraining the slices it doesn't mention)
    elementDefinition.slicing = typeSlicing();
    const slicerElement = M.copy(elementDefinition);
    if (M.items(elementDefinition, 'type').length > 1) {
      slicerElement.min = 0;
    }

    start++;

    let fixedType = null;
    // now process the siblings, which should each be type constrained - and may also have their own children
    // now we process the base scope repeatedly for each instance of the item in the differential list
    for (let i = start; i < diffMatches.length; i++) {
      // our processing scope for the differential is the item in the list, and all the items before the next one in the list
      if ((diffMatches[i].min ?? 0) > 0) {
        if (diffMatches.length > i + 1) {
          throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.INVALID_SLICING__THERE_IS_MORE_THAN_ONE_TYPE_SLICE_AT__BUT_ONE_OF_THEM__HAS_MIN__1_SO_THE_OTHER_SLICES_CANNOT_EXIST, diffMatches[i].path, diffMatches[i].sliceName));
        } else {
          elementDefinition.min = 1;
        }
        fixedType = pu.determineFixedType(diffMatches, fixedType, i);
      }
      newDiffCursor = diffEls.indexOf(diffMatches[i]);
      newDiffLimit = pu.findEndOfElement(this.getDifferential(), newDiffCursor);
      const ncursors2 = new ProfilePathProcessorState(cursors.baseSource, cursors.base, cursors.baseCursor, newDiffCursor, cursors.contextName, cursors.resultPathBase);
      this
        .incrementDebugIndent()
        .withBaseLimit(newBaseLimit)
        .withDiffLimit(newDiffLimit)
        .withProfileName(this.getProfileName() + pu.pathTail(diffMatches, i))
        .withSlicing(new PathSlicingParams(true, elementDefinition, null).withDiffs(diffMatches))
        .processPathsInner(ncursors2, mapHelper, slicerElement);
      // no min reset here: a type slice the differential doesn't give a min to already has min 0, from the slicer
      // (when there's more than one type), and resetting it lost a min the differential stated - but only when the
      // slicing entry was written out (#2586, see the tsmin tests)
    }
    if (elementToRemove !== null) {
      listRemove(diffEls, elementToRemove);
      newDiffLimit--;
    }
    if (fixedType !== null && fixedType !== undefined) {
      removeWhere(M.list(elementDefinition, 'type'), tr => tr.code !== fixedType);
    }
    if ('0' !== elementDefinition.max) {
      // check that there's a slice for each allowed types
      const allowedTypes = new Set(pu.getListOfTypes(elementDefinition));
      for (const t of typeList) {
        if (t.type !== null && t.type !== undefined) {
          allowedTypes.delete(t.type);
        } else if (M.has(t.getDefn(), 'sliceName') && M.items(t.getDefn(), 'type').length === 1) {
          allowedTypes.delete(M.items(t.getDefn(), 'type')[0].code);
        }
      }
      if (allowedTypes.size > 0) {
        if (currentBasePath.includes('xtension.value') && shortCut) {
          removeWhere(M.list(elementDefinition, 'type'), tr => allowedTypes.has(tr.code));
        } else {
          this.addImpliedTypeSlices(elementDefinition, impliedSliceBase, cursors.baseSource, currentBasePath, allowedTypes);
        }
      }
    }
    // ok, done with that - next in the base list
    cursors.baseCursor = newBaseLimit + 1;
    cursors.diffCursor = newDiffLimit + 1;
  }

  /**
   * The differential is walking into an element (path) without type slicing it - its rows from start to end
   * (exclusive) are the element's children. If the element has more than one type (other than just Reference),
   * the only children it can constrain are its extensions: extension and modifierExtension, and anything under them.
   * Anything else needs the element restricted to one type, or sliced by type, first.
   * <p>
   * If wantThrowExceptions, that's a DefinitionException, otherwise it's an error, and the snapshot is still generated
   * (the children it's about won't be in it). Either way, the generic 'No match found' error isn't also given for
   * those children (#2596)
   */
  checkWalkIntoMultipleTypes(outcome, path, start, end) {
    const pu = this.profileUtilities;
    const types = M.items(outcome, 'type');
    if (types.length < 2) {
      return;
    }
    let nonReference = false;
    for (const t of types) {
      if ('Reference' !== M.workingCode(t)) {
        nonReference = true;
      }
    }
    if (!nonReference) {
      return;
    }
    const diffEls = this.diffEls();
    let first = -1;
    for (let i = start; i < end && i < diffEls.length; i++) {
      const ed = diffEls[i];
      if (!this.isExtensionChild(ed.path, path)) {
        M.setUserData(ed, M.UserDataNames.SNAPSHOT_DIFF_ERROR_REPORTED, true);
        if (first === -1) {
          first = i;
        }
      }
    }
    if (first > -1) {
      const msg = pu.getContext().formatMessage(I18nConstants._HAS_CHILDREN__AND_MULTIPLE_TYPES__IN_PROFILE_, path, diffEls[first].path, PUClass().typeCode(types), this.getProfileName());
      pu.addMessage(makeValidationMessage('ProfileValidator', 'structure', 'StructureDefinition.differential.element[' + first + ']', msg, 'error'));
    }
  }

  /**
   * whether childPath is extension or modifierExtension of the element at path, or under one of them. For a choice
   * element, the children may use the type specific name (value[x] -> valueQuantity.extension)
   */
  isExtensionChild(childPath, path) {
    let rest = null;
    if (childPath.startsWith(path + '.')) {
      rest = childPath.substring(path.length + 1);
    } else if (path.endsWith('[x]')) {
      const stem = path.substring(0, path.length - 3);
      if (childPath.startsWith(stem) && childPath.indexOf('.', stem.length) > -1) {
        rest = childPath.substring(childPath.indexOf('.', stem.length) + 1);
      }
    }
    if (rest === null) {
      return false;
    }
    return M.existsInList(rest, 'extension', 'modifierExtension') || rest.startsWith('extension.') || rest.startsWith('modifierExtension.');
  }

  processSimplePathWithOneMatchingElementInDifferential(currentBase, currentBasePath, diffMatches, cursors, mapHelper, slicerElement) {
    const pu = this.profileUtilities;
    const diffEls = this.diffEls();
    const fromSlicer = slicerElement !== null && slicerElement !== undefined;
    let template = null;
    let templateSD = null;
    const typeProfileStatus = new Map(); // how much of each type profile's root has been merged into this element
    const d0 = diffMatches[0];
    const d0types = M.items(d0, 'type');
    if (M.has(d0, 'type') && 'Reference' === M.workingCode(d0types[0]) && !pu.isValidType(d0types[0], currentBase)) {
      if (!PUClass().isSuppressIgnorableExceptions()) {
        throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.VALIDATION_VAL_ILLEGAL_TYPE_CONSTRAINT, this.getUrl(), d0.path, trToString(d0types[0]), M.typeSummary(currentBase)));
      }
    }
    const id = d0.id;
    const lid = pu.tail(id);
    const baseType0 = M.items(currentBase, 'type')[0];
    const inheritedSlice = M.has(currentBase, 'sliceName') && currentBase.sliceName === d0.sliceName;
    if (!inheritedSlice) {
      this.checkNotImpliedSlice(d0);
    }
    if (lid.includes('/') && !inheritedSlice) {
      // a new reslice: the template is the slice it reslices, from the snapshot so far. An inherited reslice is built
      // from itself, like any other inherited slice - building it from its parent slice lost its own cardinality
      template = this.findReslicedSlice(d0, id, lid); // if there isn't one, it's made as any other new slice is
      templateSD = template === null ? null : this.getSourceStructureDefinition();
    } else if (M.has(d0, 'type')
      && d0types.length === 1
      && M.has(d0types[0], 'profile')
      && 'Reference' !== M.workingCode(d0types[0])
      && !(M.has(baseType0, 'profile') && M.primitives(baseType0, 'profile')[0].value === M.primitives(d0types[0], 'profile')[0].value)) {
      const firstTypeProfile = M.primitives(d0types[0], 'profile')[0];
      let firstTypeStructureDefinition = pu.getContext().fetchResource('StructureDefinition', firstTypeProfile.value,
        M.getVersionResolutionRules(firstTypeProfile));
      const xver = pu.getXver();
      if (!firstTypeStructureDefinition && xver.matchingUrl(firstTypeProfile.value)) {
        switch (xver.status(firstTypeProfile.value)) {
          case 'BadVersion':
            throw new M.FHIRException('Reference to invalid version in extension url ' + firstTypeProfile.value);
          case 'Invalid':
            throw new M.FHIRException('Reference to invalid extension ' + firstTypeProfile.value);
          case 'Unknown':
            throw new M.FHIRException('Reference to unknown extension ' + firstTypeProfile.value);
          case 'Valid':
            firstTypeStructureDefinition = xver.getDefinition(firstTypeProfile.value);
            pu.generateSnapshot(pu.getContext().fetchTypeDefinition('Extension'), firstTypeStructureDefinition, firstTypeStructureDefinition.url, this.getWebUrl(), firstTypeStructureDefinition.name);
            break;
          default:
            break;
        }
      }
      if (firstTypeStructureDefinition) {
        if (!isGeneratingSnapshot(firstTypeStructureDefinition)) { // can't do this check while generating
          if (!pu.isMatchingType(firstTypeStructureDefinition, d0types, M.readStringExtension(firstTypeProfile, M.ExtensionDefinitions.EXT_PROFILE_ELEMENT))) {
            throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.VALIDATION_VAL_PROFILE_WRONGTYPE2, firstTypeStructureDefinition.url, d0.path, firstTypeStructureDefinition.type, firstTypeProfile.value, M.workingCode(d0types[0])));
          }
        }
        if (isGeneratingSnapshot(firstTypeStructureDefinition)) {
          // this is a special case, because we're only going to access the first element, and we can rely on the fact that it's already populated.
          // but we check anyway
          if (M.isEmpty(M.items(firstTypeStructureDefinition.snapshot, 'element')[0])) {
            throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ATTEMPT_TO_USE_A_SNAPSHOT_ON_PROFILE__AS__BEFORE_IT_IS_GENERATED, firstTypeStructureDefinition.url, 'Source for first element'));
          }
        } else if (!M.has(firstTypeStructureDefinition, 'snapshot')) {
          const sdb = pu.getContext().fetchResource('StructureDefinition', firstTypeStructureDefinition.baseDefinition, M.getVersionResolutionRules(M.el(firstTypeStructureDefinition, 'baseDefinition')));
          if (!sdb)
            throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.UNABLE_TO_FIND_BASE__FOR_, firstTypeStructureDefinition.baseDefinition, firstTypeStructureDefinition.url));
          pu.checkNotGenerating(sdb, 'an extension base');
          pu.generateSnapshot(sdb, firstTypeStructureDefinition, firstTypeStructureDefinition.url, (hasWebPath(sdb)) ? extractBaseUrl(webPath(sdb)) : this.getWebUrl(), firstTypeStructureDefinition.name);
        }
        let src;
        let srcSD = null;
        if (M.hasExtension(firstTypeProfile, M.ExtensionDefinitions.EXT_PROFILE_ELEMENT)) {
          src = null;
          const eid = M.readStringExtension(firstTypeProfile, M.ExtensionDefinitions.EXT_PROFILE_ELEMENT);
          for (const t of els(snap(firstTypeStructureDefinition))) {
            if (eid === t.id) {
              src = t;
              srcSD = firstTypeStructureDefinition;
            }
          }
          if (src === null) {
            if (isGeneratingSnapshot(firstTypeStructureDefinition)) {
              // Java logs: At this time the reference to eid cannot be handled - consult Grahame Grieve
            } else if (M.existsInList(M.typeSummary(currentBase), 'Extension', 'Resource')) {
              throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.UNABLE_TO_FIND_ELEMENT__IN_, eid, firstTypeProfile.value));
            }
          }
        } else {
          if (els(snap(firstTypeStructureDefinition)).length === 0) {
            throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.SNAPSHOT_IS_EMPTY, M.versionedUrl(firstTypeStructureDefinition), 'Source for first element'));
          } else {
            src = M.copy(els(snap(firstTypeStructureDefinition))[0]);
            srcSD = firstTypeStructureDefinition;
            if (!src.path.includes('.') && firstTypeStructureDefinition.kind === 'resource') {
              // we can't migrate the constraints in this case, because the sense of %resource changes when the root resource
              // is treated as an element. The validator will enforce the constraint
              delete src.constraint; //
            }
          }
        }
        if (M.existsInList(M.typeSummary(currentBase), 'Extension', 'Resource')) {
          template = this.merge(src, slicerElement);
          setOrDelete(template, 'path', currentBase.path);
          templateSD = srcSD;
          if (firstTypeStructureDefinition.kind === 'resource') {
            // the root of a resource profile is used, but not its invariants (see above)
            typeProfileStatus.set(this.canonicalWithoutVersion(firstTypeProfile.value), 'partial');
          }
          delete template.sliceName;
          // temporary work around
          if ('Extension' !== d0types[0].code) {
            template.min = currentBase.min ?? 0;
            setOrDelete(template, 'max', currentBase.max);
          }
        }
      }
    }
    if (template === null || template === undefined) {
      if (!APPLY_PROPERTIES_FROM_SLICER || slicerElement === null || slicerElement === undefined || M.has(currentBase, 'contentReference')) {
        template = M.copy(currentBase);
        templateSD = cursors.baseSource;
      } else {
        template = M.copy(slicerElement);
        templateSD = cursors.baseSource;
        setOrDelete(template, 'path', currentBase.path);
      }
    } else {
      // some of what's in currentBase overrides template
      template = pu.fillOutFromBase(template, APPLY_PROPERTIES_FROM_SLICER && slicerElement ? slicerElement : currentBase);
    }

    const outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), template, templateSD, true);
    setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));

    const res = outcome;
    pu.updateFromBase(outcome, currentBase, this.getSourceStructureDefinition().url);
    if (M.has(d0, 'sliceName')) {
      template = this.merge(currentBase, slicerElement);
      template = pu.updateURLs(this.getUrl(), this.getWebUrl(), template, cursors.baseSource, true);
      setOrDelete(template, 'path', pu.fixedPathDest(this.getContextPathTarget(), template.path, this.getRedirector(), this.getContextPathSource()));

      this.checkToSeeIfSlicingExists(d0, template);
      outcome.sliceName = d0.sliceName;
      if (!M.has(d0, 'min')) {
        const sed = this.slicing.elementDefinition;
        if ((sed === null || sed === undefined || sed.slicing?.rules !== 'closed') && !M.has(currentBase, 'sliceName')) {
          if (!currentBasePath.endsWith('xtension.value[x]')) { // hack work around for problems with snapshots in official releases
            outcome.min = 0;
          }
        } else if (sed !== null && sed !== undefined && sed.slicing?.rules === 'closed' && this.slicing.slices.length > 1) {
          // we have multiple slices, they share the min cardinality between them
          outcome.min = 0;
        }
      }
    }
    PUClass().markExtensions(outcome, false, templateSD);
    const typeProfileForRoot = this.getTypeProfileForRootMerge(d0, currentBase);
    if (typeProfileForRoot !== null) {
      // the constraints on the root of the data type profile apply to this element too. This happens before the
      // differential is applied, since the differential overrides both the base and the type profile
      this.mergeTypeProfileRoot(outcome, typeProfileForRoot, this.getProfileName() + '.' + outcome.path, typeProfileStatus);
    }
    if (inheritedSlice) {
      M.setUserData(outcome, M.UserDataNames.SNAPSHOT_INHERITED_INLINE_EXTENSION, true); // constraining an existing slice - see checkExtensionDoco
    }
    pu.updateFromDefinition(outcome, d0, this.getProfileName(), this.isTrimDifferential(), this.getUrl(), this.getSourceStructureDefinition(), this.getDerived(), this.diffPath(d0), mapHelper, fromSlicer, this.getObligationProfiles());
    M.clearUserData(outcome, M.UserDataNames.SNAPSHOT_INHERITED_INLINE_EXTENSION);
    this.markTypeProfileConstraints(outcome, currentBase, typeProfileStatus);
//          if (outcome.getPath().endsWith("[x]") && outcome.getTypeList().size() == 1 && !outcome.getTypeList().get(0).getCode().equals("*") && !diffMatches.get(0).hasSlicing()) // if the base profile allows multiple types, but the profile only allows one, rename it
//            outcome.setPath(outcome.getPath().substring(0, outcome.getPath().length()-3)+Utilities.capitalize(outcome.getTypeList().get(0).getCode()));
    if (!APPLY_PROPERTIES_FROM_SLICER && slicerElement && M.maxAsInt(outcome) > M.maxAsInt(slicerElement)) {
      M.setEl(outcome, 'max', M.el(slicerElement, 'max'));
    }
    this.setSliceSlicing(outcome, M.has(currentBase, 'sliceName') ? currentBase : null, d0);
    if (cursors.resultPathBase === null || cursors.resultPathBase === undefined)
      cursors.resultPathBase = outcome.path;
    else if (!outcome.path.startsWith(cursors.resultPathBase))
      throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.ADDING_WRONG_PATH));
    this.addToResult(outcome);
    cursors.baseCursor++;
    cursors.diffCursor = diffEls.indexOf(d0) + 1;
    if (this.getDiffLimit() >= cursors.diffCursor && outcome.path.includes('.') && (pu.isDataType(M.items(outcome, 'type')) || pu.isBaseResource(M.items(outcome, 'type')) || M.has(outcome, 'contentReference'))) {  // don't want to do this for the root, since that's base, and we're already processing it
      if (pu.pathStartsWith(diffEls[cursors.diffCursor].path, d0.path + '.') && !pu.baseWalksInto(els(cursors.base), cursors.baseCursor)) {
        if (M.items(outcome, 'type').length > 1) {
          if (outcome.path.endsWith('[x]') && !d0.path.endsWith('[x]')) {
            const en = pu.tail(outcome.path);
            const tn = pu.tail(d0.path);
            let t = tn.substring(en.length - 3);
            if (pu.isPrimitive(uncapitalize(t)))
              t = uncapitalize(t);
            const ntr = [...pu.getByTypeName(M.items(outcome, 'type'), t)]; // keep any additional information
            if (ntr.length === 0)
              ntr.push(typeRef(t));
            const tl = M.list(outcome, 'type');
            tl.length = 0;
            tl.push(...ntr);
          }
        }
        const start = cursors.diffCursor;
        while (cursors.diffCursor <= this.getDiffLimit() && diffEls.length > cursors.diffCursor && pu.pathStartsWith(diffEls[cursors.diffCursor].path, d0.path + '.'))
          cursors.diffCursor++;
        this.checkWalkIntoMultipleTypes(outcome, d0.path, start, cursors.diffCursor);
        if (M.has(outcome, 'contentReference')) {
          const target = pu.getElementById(this.getSourceStructureDefinition(), els(cursors.base), M.el(outcome, 'contentReference'));
          if (!target)
            throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.UNABLE_TO_RESOLVE_REFERENCE_TO_, outcome.contentReference));
          pu.replaceFromContentReference(outcome, target.getElement());
          if (target.getSource() !== this.getSourceStructureDefinition()) {
            const base = snap(target.getSource());
            const baseEls = els(base);
            const newBaseCursor = baseEls.indexOf(target.getElement()) + 1;
            let newBaseLimit = newBaseCursor;
            while (newBaseLimit < baseEls.length && baseEls[newBaseLimit].path.startsWith(target.getElement().path + '.'))
              newBaseLimit++;

            const ncursors = new ProfilePathProcessorState(target.getSource(), base, newBaseCursor, start - 1, cursors.contextName, cursors.resultPathBase);
            this
              .incrementDebugIndent()
              .withBaseLimit(newBaseLimit - 1)
              .withDiffLimit(cursors.diffCursor - 1)
              .withContextPathSource(target.getElement().path)
              .withContextPathTarget(d0.path).withRedirector(pu.redirectorStack(this.getRedirector(), outcome, currentBasePath))
              .withSourceStructureDefinition(target.getSource())
              .withSlicing(new PathSlicingParams())
              .processPathsInner(ncursors, mapHelper, null);
          } else {
            const baseEls = els(cursors.base);
            const newBaseCursor = baseEls.indexOf(target.getElement()) + 1;
            let newBaseLimit = newBaseCursor;
            while (newBaseLimit < baseEls.length && baseEls[newBaseLimit].path.startsWith(target.getElement().path + '.'))
              newBaseLimit++;

            const ncursors = new ProfilePathProcessorState(cursors.baseSource, cursors.base, newBaseCursor, start - 1, cursors.contextName, cursors.resultPathBase);
            this
              .incrementDebugIndent()
              .withBaseLimit(newBaseLimit - 1)
              .withDiffLimit(cursors.diffCursor - 1)
              .withContextPathSource(target.getElement().path)
              .withContextPathTarget(d0.path)
              .withRedirector(pu.redirectorStack(this.getRedirector(), outcome, currentBasePath))
              .withSlicing(new PathSlicingParams())
              .processPathsInner(ncursors, mapHelper, null);
          }
        } else {
          let dt = null;
          let tr = null;
          if (M.items(outcome, 'type').length > 1) {
            const types = new Set();
            for (const t of M.items(outcome, 'type')) {
              types.add(t.code);
            }
            if (types.size === 1) {
              tr = M.firstRep(outcome, 'type');
            } else {
              dt = pu.getProfileForDataType('Element');
            }
          } else {
            tr = M.firstRep(outcome, 'type');
          }
          if (!dt) {
            if (M.primitives(tr, 'profile').length > 1) {
              dt = pu.getContext().fetchTypeDefinition(M.workingCode(tr));
            } else {
              dt = pu.getProfileForDataType(tr, this.getWebUrl(), this.getDerived());
            }
          }
          if (!dt)
            throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants._HAS_CHILDREN__FOR_TYPE__IN_PROFILE__BUT_CANT_FIND_TYPE, diffMatches.length === 0 ? '??' : d0.path, diffEls[cursors.diffCursor].path, PUClass().typeCode(M.items(outcome, 'type')), this.getProfileName()));
          cursors.contextName = dt.url;

          this
            .incrementDebugIndent()
            .withBaseLimit(els(snap(dt)).length - 1)
            .withDiffLimit(cursors.diffCursor - 1)
            .withWebUrl(pu.getWebUrl(dt, this.getWebUrl()))
            .withProfileName(this.getProfileName() + pu.pathTail(diffMatches, 0))
            .withContextPathSource(d0.path).withContextPathTarget(outcome.path).withRedirector([])
            .withSlicing(new PathSlicingParams()) /* starting again on the data type, but skip the root */
            .processPathsInner(new ProfilePathProcessorState(dt, snap(dt), 1 /* starting again on the data type, but skip the root */, start,
              cursors.contextName, cursors.resultPathBase), mapHelper, null);
        }
      }
    }
    return res;
  }

  /**
   * If the differential element gives the element a data type profile (and the base doesn't already have it),
   * return that profile, with a snapshot, so its root can be merged into the element. Otherwise null
   */
  getTypeProfileForRootMerge(diffItem, base) {
    const pu = this.profileUtilities;
    const types = M.items(diffItem, 'type');
    if (types.length !== 1 || M.primitives(types[0], 'profile').length !== 1) {
      return null;
    }
    const profile = M.primitives(types[0], 'profile')[0];
    if (M.hasExtension(profile, M.ExtensionDefinitions.EXT_PROFILE_ELEMENT)) {
      return null;
    }
    if (this.baseHasProfile(base, profile.value)) {
      return null; // already in the base, so already merged
    }
    const sd = pu.getContext().fetchResource('StructureDefinition', profile.value, M.getVersionResolutionRules(profile));
    if (!sd || !this.isDataTypeProfile(sd)) {
      return null;
    }
    if (!M.has(sd, 'snapshot') && !isGeneratingSnapshot(sd)) {
      const sdb = pu.getContext().fetchResource('StructureDefinition', sd.baseDefinition, M.getVersionResolutionRules(M.el(sd, 'baseDefinition')));
      if (!sdb) {
        throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.UNABLE_TO_FIND_BASE__FOR_, sd.baseDefinition, sd.url));
      }
      pu.checkNotGenerating(sdb, 'a data type profile base');
      pu.generateSnapshot(sdb, sd, sd.url, (hasWebPath(sdb)) ? extractBaseUrl(webPath(sdb)) : this.getWebUrl(), sd.name);
    }
    return M.items(sd.snapshot, 'element').length === 0 ? null : sd;
  }

  mergeTypeProfileRoot(outcome, typeProfile, path, typeProfileStatus) {
    const pu = this.profileUtilities;
    const before = M.copy(outcome);
    const TypeProfileRootMerger = TypeProfileRootMergerClass();
    const merger = new TypeProfileRootMerger(pu.getContext());
    const msgs = merger.merge(outcome, typeProfile, path) || [];
    for (const vm of msgs) {
      pu.addMessage(vm);
    }
    // anything reported means something wasn't merged (a conflict, or a value that couldn't be compared), and the
    // merger may also have left something out (e.g. a different required binding). If it left something out and
    // nothing at all was merged, then none of the type profile's root is represented in the element
    let status;
    if (msgs.length === 0 && merger.isComplete()) {
      status = 'full';
    } else if (msgs.length === 0 && M.compareDeep(before, outcome, false)) {
      status = 'none';
    } else {
      status = 'partial';
    }
    typeProfileStatus.set(this.canonicalWithoutVersion(typeProfile.url), status);
  }

  /**
   * Record, on each type profile of the element (other than extensions), how much of its root has been merged into
   * the element (see ExtensionDefinitions.EXT_TYPE_PROFILE_CONSTRAINTS): what was done here, or else what was done in
   * the base if the profile came from there, or else nothing ('none')
   */
  markTypeProfileConstraints(outcome, base, typeProfileStatus) {
    const EXT = M.ExtensionDefinitions.EXT_TYPE_PROFILE_CONSTRAINTS;
    for (const tr of M.items(outcome, 'type')) {
      if ('Extension' === M.workingCode(tr)) {
        continue;
      }
      // the profiles are holders (copies): written back if they're changed
      const profiles = M.primitives(tr, 'profile');
      let changed = false;
      for (const ct of profiles) {
        if (!M.hasExtension(ct, EXT)) {
          const url = this.canonicalWithoutVersion(ct.value);
          let status;
          if (typeProfileStatus.has(url)) {
            status = typeProfileStatus.get(url);
          } else {
            const bct = this.findProfile(base, url);
            // from the base: whatever was recorded there (possibly nothing, e.g. core definitions)
            status = bct !== null ? M.readStringExtension(bct, EXT) : 'none';
          }
          if (status !== null && status !== undefined) {
            M.addExtension(ct, EXT, { type: 'code', v: { value: status } });
            changed = true;
          }
        }
      }
      if (changed) {
        M.setPrimitives(tr, 'profile', profiles);
      }
    }
  }

  findProfile(base, url) {
    if (base) {
      for (const tr of M.items(base, 'type')) {
        for (const ct of M.primitives(tr, 'profile')) {
          if (url !== null && url !== undefined && url === this.canonicalWithoutVersion(ct.value)) {
            return ct;
          }
        }
      }
    }
    return null;
  }

  /**
   * true if the base element already has this type profile. The version is ignored: a base loaded from another
   * version of FHIR carries versioned canonicals (e.g. SimpleQuantity|4.0.1) where the differential usually doesn't
   */
  baseHasProfile(base, profile) {
    const p = this.canonicalWithoutVersion(profile);
    for (const tr of M.items(base, 'type')) {
      for (const ct of M.primitives(tr, 'profile')) {
        if (p !== null && p !== undefined && p === this.canonicalWithoutVersion(ct.value)) {
          return true;
        }
      }
    }
    return false;
  }

  canonicalWithoutVersion(url) {
    return url === null || url === undefined || !url.includes('|') ? url : url.substring(0, url.indexOf('|'));
  }

  /**
   * true if this is a profile on a data type (not an extension, a resource or a logical model), so the
   * constraints on its root get merged into the element that uses it
   */
  isDataTypeProfile(sd) {
    return (sd.kind === 'complex-type' || sd.kind === 'primitive-type')
        && sd.derivation === 'constraint'
        && 'Extension' !== sd.type;
  }

  merge(src, slicer) {
    if (slicer && APPLY_PROPERTIES_FROM_SLICER) {
      const res = M.copy(slicer);
      if ((src.min ?? 0) > (res.min ?? 0)) {
        M.copyEl(src, 'min', res);
      }
      if (M.maxAsInt(src) < M.maxAsInt(res)) {
        M.setEl(res, 'max', M.el(src, 'max'));
      }
      return res;
    } else {
      return M.copy(src);
    }
  }

  checkToSeeIfSlicingExists(ed, template) {
    const ss = els(this.result);
    let i = ss.length - 1;
    let m = null;

    while (i >= 0) {
      const t = ss[i];
      if (this.pathsMatch(t.path, ed.path)) {
        if (M.has(t, 'slicing') || M.has(t, 'sliceName') || t.path.endsWith('[x]')) {
          m = t;
          break;
        }
      }
      // stop once we've gone back above the level of ed. This has to compare depth, not length: the children of a
      // choice element (e.g. value[x].id) can have shorter paths than the renamed choice (valueQuantity), and stopping
      // there missed the slicer that was already added, so a second one was added
      if (this.pathDepth(t.path) < this.pathDepth(ed.path)) {
        break;
      }
      i--;
    }
    if (m === null) {
      if (template.path.endsWith('.extension')) {
        const s = M.obj(template, 'slicing');
        s.rules = 'open';
        s.ordered = false;
        M.list(s, 'discriminator').push({ type: 'value', path: 'url' });
        this.addToResult(template);
      } else if (this.isJumpingIntoTypeSlicing(ed, template)) {
        const s = M.obj(template, 'slicing');
        s.rules = 'closed';
        s.ordered = false;
        M.list(s, 'discriminator').push({ type: 'type', path: '$this' });
        this.addToResult(template);
//        log.error("checkToSeeIfSlicingExists: "+ed.getPath()+":"+ed.getSliceName()+" is not sliced");
      }
    }
  }

  pathDepth(path) {
    return charCount(path, '.');
  }

  isJumpingIntoTypeSlicing(ed, template) {
    return template.path.endsWith('[x]') && !M.has(template, 'sliceName') && !M.has(template, 'slicing') && M.has(ed, 'sliceName') && M.items(ed, 'type').length > 0;
  }

  pathsMatch(path1, path2) {
    //single literal character split
    const p1 = path1.split('.');
    //single literal character split
    const p2 = path2.split('.');
    if (p1.length !== p2.length) {
      return false;
    }
    for (let i = 0; i < p1.length; i++) {
      const pp1 = p1[i];
      const pp2 = p2[i];
      if (pp1 !== pp2) {
        if (pp1.endsWith('[x]')) {
          if (!pp2.startsWith(pp1.substring(0, pp1.length - 3))) {
            return false;
          }
        } else if (pp2.endsWith('[x]')) {
          if (!pp1.startsWith(pp2.substring(0, pp2.length - 3))) {
            return false;
          }

        } else {
          return false;
        }
      }
    }
    return true;
  }

  // eslint-disable-next-line no-unused-vars
  indexOfFirstNonChild(base, currentBase, i, baseLimit) {
    const list = els(base);
    let index = list.indexOf(currentBase);
    if (index === -1) {
      return baseLimit + 1; // though this is an error condition
    } else if (index === baseLimit - 1) {
      return baseLimit + 1; // should be baseLimit?
    } else {
      index++;
      while (index < baseLimit && index < list.length) {
        const path = list[index].path;
        if (!path.startsWith(currentBase.path + '.')) {
          return index + 1;
        }
        index++;
      }
      return baseLimit + 1; // hould be baseLimit?
    }
  }

  baseHasChildren(base, ed) {
    const list = els(base);
    const index = list.indexOf(ed);
    if (index === -1 || index >= list.length - 1)
      return false;
    const p = list[index + 1].path;
    return this.isChildOf(p, ed.path);
  }


  isChildOf(sub, focus) {
    if (focus.endsWith('[x]')) {
      focus = focus.substring(0, focus.length - 3);
      return sub.startsWith(focus);
    } else
      return sub.startsWith(focus + '.');
  }


  processSimplePathWithEmptyDiffMatches(currentBase, currentBasePath, diffMatches, cursors, mapHelper) {
    const pu = this.profileUtilities;
    const diffEls = this.diffEls();
    const outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(currentBase), cursors.baseSource, true);
    setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));
    pu.updateFromBase(outcome, currentBase, this.getSourceStructureDefinition().url);
    pu.updateConstraintSources(outcome, this.getSourceStructureDefinition().url);
    pu.checkExtensions(outcome);
    PUClass().markExtensions(outcome, false, cursors.baseSource);
    pu.updateFromObligationProfiles(outcome, this.getObligationProfiles());
    pu.updateURLs(this.url, this.webUrl, outcome, cursors.baseSource, true);
    pu.markDerived(outcome);
    if (cursors.resultPathBase === null || cursors.resultPathBase === undefined)
      cursors.resultPathBase = outcome.path;
    else if (!outcome.path.startsWith(cursors.resultPathBase))
      throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.ADDING_WRONG_PATH__OUTCOMEGETPATH___RESULTPATHBASE__, outcome.path, cursors.resultPathBase));
    this.addToResult(outcome);
    if (pu.hasInnerDiffMatches(this.getDifferential(), currentBasePath, cursors.diffCursor, this.diffLimit, els(cursors.base), true)) {
      // well, the profile walks into this, so we need to as well
      // did we implicitly step into a new type?
      if (this.baseHasChildren(cursors.base, currentBase)) { // not a new type here
        const baseEls = els(cursors.base);
        let newBaseLimit = cursors.baseCursor + 1;
        while (newBaseLimit < baseEls.length && baseEls[newBaseLimit].path.startsWith(baseEls[cursors.baseCursor].path + '.')) {
          newBaseLimit++;
        }

        const ncursors = new ProfilePathProcessorState(cursors.baseSource, cursors.base, cursors.baseCursor + 1, cursors.diffCursor, cursors.contextName, cursors.resultPathBase);
        this.incrementDebugIndent()
          .withSlicing(new PathSlicingParams())
          .withBaseLimit(newBaseLimit - 1)
          .processPathsInner(ncursors, mapHelper, null);//TODO - fix
        cursors.baseCursor = newBaseLimit - 1; // indexOfFirstNonChild(cursors.base, currentBase, cursors.baseCursor + 1, baseLimit) - 1; // will get +1 below
        cursors.diffCursor = ncursors.diffCursor;
      } else {
        if (M.items(outcome, 'type').length === 0 && !M.has(outcome, 'contentReference')) {
          throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants._HAS_NO_CHILDREN__AND_NO_TYPES_IN_PROFILE_, currentBasePath, diffEls[cursors.diffCursor].path, this.getProfileName()));
        }
        if (!pu.pathStartsWith(diffEls[cursors.diffCursor].path, currentBasePath + '.')) {
          cursors.diffCursor++;
        }
        const start = cursors.diffCursor;
        while (diffEls.length > cursors.diffCursor && pu.pathStartsWith(diffEls[cursors.diffCursor].path, currentBasePath + '.'))
          cursors.diffCursor++;
        this.checkWalkIntoMultipleTypes(outcome, currentBasePath, start, cursors.diffCursor);
        if (M.has(outcome, 'contentReference')) {
          const tgt = pu.getElementById(this.getSourceStructureDefinition(), els(cursors.base), M.el(outcome, 'contentReference'));
          if (!tgt)
            throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.UNABLE_TO_RESOLVE_REFERENCE_TO_, outcome.contentReference));
          pu.replaceFromContentReference(outcome, tgt.getElement());
          if (tgt.getSource() !== this.getSourceStructureDefinition()) {
            cursors.base = snap(tgt.getSource());
            const baseEls = els(cursors.base);
            const newBaseCursor = baseEls.indexOf(tgt.getElement()) + 1;
            let newBaseLimit = newBaseCursor;
            while (newBaseLimit < baseEls.length && baseEls[newBaseLimit].path.startsWith(tgt.getElement().path + '.'))
              newBaseLimit++;

            const ncursors = new ProfilePathProcessorState(cursors.baseSource, cursors.base, newBaseCursor, start - 1, cursors.contextName, cursors.resultPathBase);
            this
              .incrementDebugIndent()
              .withBaseLimit(newBaseLimit - 1)
              .withDiffLimit(cursors.diffCursor - 1)
              .withContextPathSource(tgt.getElement().path)
              .withContextPathTarget(diffMatches[0].path)
              .withRedirector(pu.redirectorStack(this.getRedirector(), outcome, currentBasePath))
              .withSourceStructureDefinition(tgt.getSource())
              .withSlicing(new PathSlicingParams())
              .processPathsInner(ncursors, mapHelper, null);
          } else {
            const baseEls = els(cursors.base);
            const newBaseCursor = baseEls.indexOf(tgt.getElement()) + 1;
            let newBaseLimit = newBaseCursor;
            while (newBaseLimit < baseEls.length && baseEls[newBaseLimit].path.startsWith(tgt.getElement().path + '.'))
              newBaseLimit++;

            const ncursors = new ProfilePathProcessorState(cursors.baseSource, cursors.base, newBaseCursor, start, cursors.contextName, cursors.resultPathBase);
            this
              .incrementDebugIndent()
              .withBaseLimit(newBaseLimit - 1)
              .withDiffLimit(cursors.diffCursor - 1)
              .withContextPathSource(tgt.getElement().path)
              .withContextPathTarget(outcome.path)
              .withRedirector(pu.redirectorStack(this.getRedirector(), outcome, currentBasePath)).withSlicing(new PathSlicingParams())
              .processPathsInner(ncursors, mapHelper, null);
          }
        } else {
          const dt = M.items(outcome, 'type').length > 1 ? pu.getContext().fetchTypeDefinition('Element') : pu.getProfileForDataType(M.items(outcome, 'type')[0], this.getWebUrl(), this.getDerived());
          if (!dt) {
            throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.UNKNOWN_TYPE__AT_, trToString(M.items(outcome, 'type')[0]), currentBasePath));
          }
          cursors.contextName = dt.url;
          if (this.getRedirector() === null || this.getRedirector() === undefined || this.getRedirector().length === 0) {
            /* starting again on the data type, but skip the root */
            const ncursors = new ProfilePathProcessorState(dt, snap(dt), 1 /* starting again on the data type, but skip the root */, start,
              cursors.contextName, cursors.resultPathBase);
            this
              .incrementDebugIndent()
              .withBaseLimit(els(snap(dt)).length - 1)
              .withDiffLimit(cursors.diffCursor - 1)
              .withWebUrl(pu.getWebUrl(dt, this.getWebUrl()))
              .withContextPathSource(currentBasePath)
              .withContextPathTarget(outcome.path)
              .withSlicing(new PathSlicingParams())
              .processPathsInner(ncursors, mapHelper, null);
          } else {
            const ncursors2 =    /* starting again on the data type, but skip the root */
                new ProfilePathProcessorState(dt, snap(dt), 1 /* starting again on the data type, but skip the root */, start,
                  cursors.contextName, cursors.resultPathBase);
            this
              .incrementDebugIndent()
              .withBaseLimit(els(snap(dt)).length - 1)
              .withDiffLimit(cursors.diffCursor - 1)
              .withWebUrl(pu.getWebUrl(dt, this.getWebUrl()))
              .withContextPathSource(currentBasePath)
              .withContextPathTarget(outcome.path)
              .withRedirector(pu.redirectorStack(this.getRedirector(), currentBase, currentBasePath)).withSlicing(new PathSlicingParams())
              .processPathsInner(ncursors2, mapHelper, null);
          }
        }
      }
    }
    cursors.baseCursor++;
  }

  processPathWithSlicedBase(
    currentBase,
    currentBasePath,
    diffMatches, typeList,
    cursors, mapHelper
  ) {
    // the item is already sliced in the base profile.
    // here's the rules
    //  1. irrespective of whether the slicing is ordered or not, the definition order must be maintained
    //  2. slice element names have to match.
    //  3. new slices must be introduced at the end
    // corallory: you can't re-slice existing slices. is that ok?

    // we're going to need this:
    const path = currentBase.path;

    if (diffMatches.length === 0) {
      this.processPathWithSlicedBaseAndEmptyDiffMatches(currentBase, currentBasePath, diffMatches, cursors, path, mapHelper);
    }
    else if (this.profileUtilities.diffsConstrainTypes(diffMatches, currentBasePath, typeList))
    {
      this.processPathWithSlicedBaseWhereDiffsConstrainTypes(currentBasePath, diffMatches, typeList, cursors, mapHelper);
    }
    else
    {
      this.processPathWithSlicedBaseDefault(currentBase, currentBasePath, diffMatches, cursors, path, mapHelper);
    }
  }

  processPathWithSlicedBaseDefault(currentBase, currentBasePath, diffMatches, cursors, path, mapHelper) {
    const pu = this.profileUtilities;
    const PU = PUClass();
    const diffEls = this.diffEls();
    // first - check that the slicing is ok
    const closed = currentBase.slicing?.rules === 'closed';
    let diffpos = 0;
    // the first of the elements in the differential is the slicer, unless it's a slice. A slice with a slicing used to be taken
    // for the slicer, and its slicing for the slicing of the slicer
    const slicerInDiff = !M.has(diffMatches[0], 'sliceName');
    if (!slicerInDiff) {
      // the differential doesn't restate the slicer. A slice that restates the slicing of the slicer says nothing, and nothing is
      // said about it. A slice with any other slicing is being resliced, wherever it comes in the slices. Reslicing is confusing
      // enough that the differential has to show both slicings: that's an error, and the generation goes on (#2596), with the
      // slicing kept as the reslicing of the slice (see setSliceSlicing)
      this.checkSliceSlicingsHaveSlicer(diffMatches, M.obj(currentBase, 'slicing'));
    }
    if (slicerInDiff && M.has(diffMatches[0], 'slicing')) { // it might be null if the differential doesn't want to say anything about slicing
//            if (!isExtension)
//              diffpos++; // if there's a slice on the first, we'll ignore any content it has
      const dSlice = M.obj(diffMatches[0], 'slicing');
      const bSlice = M.obj(currentBase, 'slicing');
      if (M.has(dSlice, 'ordered') && M.has(bSlice, 'ordered') && !pu.orderMatches(M.el(dSlice, 'ordered'), M.el(bSlice, 'ordered')))
        throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.SLICING_RULES_ON_DIFFERENTIAL__DO_NOT_MATCH_THOSE_ON_BASE___ORDER___, PU.summarizeSlicing(dSlice), PU.summarizeSlicing(bSlice), path, cursors.contextName));
      if (!pu.discriminatorMatches(M.items(dSlice, 'discriminator'), M.items(bSlice, 'discriminator')))
        throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.SLICING_RULES_ON_DIFFERENTIAL__DO_NOT_MATCH_THOSE_ON_BASE___DISCIMINATOR___, PU.summarizeSlicing(dSlice), PU.summarizeSlicing(bSlice), path, this.url));
      if (!M.isChoice(currentBase) && !pu.ruleMatches(dSlice.rules, bSlice.rules))
        throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.SLICING_RULES_ON_DIFFERENTIAL__DO_NOT_MATCH_THOSE_ON_BASE___RULE___, PU.summarizeSlicing(dSlice), PU.summarizeSlicing(bSlice), path, cursors.contextName));
    }
    let outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(currentBase), cursors.baseSource, true);
    setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));
    pu.updateFromBase(outcome, currentBase, this.getSourceStructureDefinition().url);
    if (slicerInDiff) {
      pu.updateFromSlicing(M.obj(outcome, 'slicing'), M.obj(diffMatches[0], 'slicing'));
      // a data type profile on the slicer (if it isn't already in the base): merge the constraints on its root (before the differential)
      const typeProfileStatus = new Map();
      const typeProfileForRoot = this.getTypeProfileForRootMerge(diffMatches[0], currentBase);
      if (typeProfileForRoot !== null) {
        this.mergeTypeProfileRoot(outcome, typeProfileForRoot, this.getProfileName() + '.' + outcome.path, typeProfileStatus);
      }
      pu.updateFromDefinition(outcome, diffMatches[0], this.getProfileName(), closed, this.getUrl(), this.getSourceStructureDefinition(), this.getDerived(), this.diffPath(diffMatches[0]), mapHelper, false, this.getObligationProfiles()); // if there's no slice, we don't want to update the unsliced description
      this.markTypeProfileConstraints(outcome, currentBase, typeProfileStatus);
    } else {
      M.setUserData(outcome, M.UserDataNames.SNAPSHOT_auto_added_slicing, true);
    }

    PU.markExtensions(outcome, false, cursors.baseSource);
    this.addToResult(outcome);

    if (!M.has(diffMatches[0], 'sliceName')) { // it's not real content, just the slice
      diffpos++;
    }
    if (pu.hasInnerDiffMatches(this.getDifferential(), currentBasePath, cursors.diffCursor, this.getDiffLimit(), els(cursors.base), false)) {
      const newBaseLimit = pu.findEndOfElement(cursors.base, cursors.baseCursor);
      const ndx = diffEls.indexOf(diffMatches[0]);
      const newDiffCursor = ndx + (slicerInDiff && M.has(diffMatches[0], 'slicing') ? 1 : 0);
      const newDiffLimit = pu.findEndOfElement(this.getDifferential(), ndx);
      if (newBaseLimit === cursors.baseCursor) {
        const cb = els(cursors.base)[cursors.baseCursor];
        if (M.items(cb, 'type').length !== 1) {
          throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.DIFFERENTIAL_WALKS_INTO____BUT_THE_BASE_DOES_NOT_AND_THERE_IS_NOT_A_SINGLE_FIXED_TYPE_THE_TYPE_IS__THIS_IS_NOT_HANDLED_YET, currentBasePath, edToString(diffMatches[0]), M.typeSummary(cb)));
        }
        const dt = pu.getProfileForDataType(M.items(cb, 'type')[0], this.getWebUrl(), this.getDerived());
        if (!dt) {
          throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.UNKNOWN_TYPE__AT_, trToString(M.items(outcome, 'type')[0]), diffMatches[0].path));
        }
        cursors.contextName = dt.url;
        while (diffEls.length > cursors.diffCursor && pu.pathStartsWith(diffEls[cursors.diffCursor].path, currentBasePath + '.'))
          cursors.diffCursor++;
        const nc = new ProfilePathProcessorState(dt, snap(dt), 1, newDiffCursor, cursors.contextName, cursors.resultPathBase);
        this
          .incrementDebugIndent()
          .withBaseLimit(els(snap(dt)).length - 1)
          .withDiffLimit(newDiffLimit)
          .withWebUrl(pu.getWebUrl(dt, this.getWebUrl()))
          .withContextPathSource(currentBasePath).withContextPathTarget(outcome.path)
          // a new structure (the data type), so a content reference we came through doesn't apply in it. Inheriting the
          // redirection mapped the data type's paths back onto the element we came from, and recursed forever (fhir-ig-publisher#1299)
          .withRedirector([])
          .withSlicing(new PathSlicingParams())
          .processPathsInner(nc, mapHelper, null);
      } else {
        const nc = new ProfilePathProcessorState(cursors.baseSource, cursors.base, cursors.baseCursor + 1, newDiffCursor,
          cursors.contextName, cursors.resultPathBase);
        this
          .incrementDebugIndent()
          .withBaseLimit(newBaseLimit)
          .withDiffLimit(newDiffLimit)
          .withProfileName(this.getProfileName() + pu.pathTail(diffMatches, 0))
          .withSlicing(new PathSlicingParams())
          .processPathsInner(nc, mapHelper, null);
      }
//            throw new Error("Not done yet");
//          } else if (currentBase.getTypeList().get(0).getCode().equals("BackboneElement") && diffMatches.size() > 0 && diffMatches.get(0).hasSliceName()) {
    } else if (M.items(currentBase, 'type').length > 0 && M.items(currentBase, 'type')[0].code === 'BackboneElement') {
      // We need to copy children of the backbone element before we start messing around with slices
      const newBaseLimit = pu.findEndOfElement(cursors.base, cursors.baseCursor);
      for (let i = cursors.baseCursor + 1; i <= newBaseLimit; i++) {
        outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(els(cursors.base)[i]), cursors.baseSource, true);
        setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));
        PU.markExtensions(outcome, false, this.sourceStructureDefinition);
        this.addToResult(outcome);
      }
    }

    // now, we have two lists, base and diff. we're going to work through base, looking for matches in diff.
    const baseMatches = pu.getSiblings(els(cursors.base), currentBase);
    for (let baseIndex = 0; baseIndex < baseMatches.length; baseIndex++) {
      const baseItem = baseMatches[baseIndex];
      cursors.baseCursor = els(cursors.base).indexOf(baseItem);
      outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(baseItem), cursors.baseSource, true);
      pu.updateFromBase(outcome, currentBase, this.getSourceStructureDefinition().url);
      setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));
      this.setSliceSlicing(outcome, M.has(baseItem, 'sliceName') ? baseItem : null, null);
      PU.markExtensions(outcome, false, this.sourceStructureDefinition);
      if (!outcome.path.startsWith(cursors.resultPathBase))
        throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.ADDING_WRONG_PATH));
      if (diffpos < diffMatches.length && M.has(diffMatches[diffpos], 'sliceName') && diffMatches[diffpos].sliceName === outcome.sliceName) {
        // if there's a diff, we update the outcome with diff
        // no? updateFromDefinition(outcome, diffMatches.get(diffpos), profileName, closed, url);
        //then process any children
        const newBaseLimit = pu.findEndOfElement(cursors.base, cursors.baseCursor);
        const newDiffCursor = diffEls.indexOf(diffMatches[diffpos]);
        const newDiffLimit = pu.findEndOfElement(this.getDifferential(), newDiffCursor);
        // now we process the base scope repeatedly for each instance of the item in the differential list
        const nc = new ProfilePathProcessorState(cursors.baseSource, cursors.base, cursors.baseCursor, newDiffCursor, cursors.contextName, cursors.resultPathBase);
        this
          .incrementDebugIndent()
          .withBaseLimit(newBaseLimit)
          .withDiffLimit(newDiffLimit)
          .withProfileName(this.getProfileName() + pu.pathTail(diffMatches, diffpos))
          .withTrimDifferential(closed)
          .withSlicing(new PathSlicingParams(true, null, null))
          .processPathsInner(nc, mapHelper, null);
        // ok, done with that - now set the cursors for if this is the end
        cursors.baseCursor = newBaseLimit;
        cursors.diffCursor = newDiffLimit + 1;
        diffpos++;
      } else {
        this.addToResult(outcome);
        cursors.baseCursor++;
        // just copy any children on the base
        const baseEls = els(cursors.base);
        while (cursors.baseCursor < baseEls.length && baseEls[cursors.baseCursor].path.startsWith(path) && baseEls[cursors.baseCursor].path !== path) {
          outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(baseEls[cursors.baseCursor]), cursors.baseSource, true);
          setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));
          if (!outcome.path.startsWith(cursors.resultPathBase))
            throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.ADDING_WRONG_PATH));
          M.setUserData(outcome, M.UserDataNames.SNAPSHOT_BASE_PATH, outcome.path);
          M.setUserData(outcome, M.UserDataNames.SNAPSHOT_BASE_MODEL, this.getSourceStructureDefinition().url);
          PU.markExtensions(outcome, false, this.sourceStructureDefinition);
          this.addToResult(outcome);
          cursors.baseCursor++;
        }
        //Lloyd - add this for test T15
        cursors.baseCursor--;
      }
      // new reslices of an inherited slice come straight after that slice and its inherited reslices, before the next
      // inherited sibling. Under a closed slicing they are left to the check below, which rejects them
      if (!closed && this.isLastOfSliceGroup(baseMatches, baseIndex)) {
        const group = this.sliceGroup(baseItem.sliceName);
        while (diffpos < diffMatches.length && this.isNewResliceOf(diffMatches[diffpos], group, baseMatches)) {
          this.processNewSlice(diffMatches[diffpos], currentBase, currentBasePath, cursors, mapHelper);
          diffpos++;
        }
      }
    }
    // finally, we process any remaining entries in diff, which are new (and which are only allowed if the base wasn't closed
    if (closed && diffpos < diffMatches.length) {
      // this is a problem, unless we're on a polymorhpic type and we're going to constrain a slice that actually implicitly exists
      if (!currentBase.path.endsWith('[x]')) {
        throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.THE_BASE_SNAPSHOT_MARKS_A_SLICING_AS_CLOSED_BUT_THE_DIFFERENTIAL_TRIES_TO_EXTEND_IT_IN__AT__, this.getProfileName(), path, currentBasePath));
      }
    }
    if (diffpos !== diffMatches.length) {
      while (diffpos < diffMatches.length) {
        const diffItem = diffMatches[diffpos];
        for (const baseItem of baseMatches)
          if (baseItem.sliceName === diffItem.sliceName)
            throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.NAMED_ITEMS_ARE_OUT_OF_ORDER_IN_THE_SLICE));

        this.processNewSlice(diffItem, currentBase, currentBasePath, cursors, mapHelper);
        diffpos++;
      }
    }
    cursors.baseCursor++;
  }

  /**
   * Builds a new slice from the differential and adds it, with its children, to the result. A reslice (phone/work) is
   * built from its parent slice (phone), which must already be in the result; any other new slice is built from what
   * the inherited slices were built from (see findSliceTemplate)
   */
  processNewSlice(diffItem, currentBase, currentBasePath, cursors, mapHelper) {
    const pu = this.profileUtilities;
    const diffEls = this.diffEls();
    this.checkNotImpliedSlice(diffItem);
    const id = diffItem.id;
    const lid = pu.tail(id);
    let template = currentBase;
    let templateSD = cursors.baseSource;
    let sliceTemplate = null;
    const resliced = lid.includes('/') ? this.findReslicedSlice(diffItem, id, lid) : null;
    if (resliced !== null) {
      template = resliced;
      templateSD = this.getSourceStructureDefinition();
    } else {
      // the new slice is built from what the other slices were built from, not from the slicer (see findSliceTemplate)
      sliceTemplate = this.findSliceTemplate(cursors.baseSource, currentBase);
      if (sliceTemplate !== null) {
        template = sliceTemplate.ed;
        templateSD = sliceTemplate.sd;
      }
    }
    const outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(template), templateSD, true);
    if (sliceTemplate !== null) {
      setOrDelete(outcome, 'path', currentBase.path);
      setOrDelete(outcome, 'id', currentBase.id);
      delete outcome.sliceName;
    }
    //            outcome = updateURLs(url, diffItem.copy());
    setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));
    pu.updateFromBase(outcome, currentBase, this.getSourceStructureDefinition().url);
    this.setSliceSlicing(outcome, null, diffItem); // not from the template: for a reslice, that's the slice it reslices
    outcome.min = 0; // we're in a slice, so it's only a mandatory if it's explicitly marked so
    if (!outcome.path.startsWith(cursors.resultPathBase))
      throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.ADDING_WRONG_PATH));
    PUClass().markExtensions(outcome, false, this.sourceStructureDefinition);
    this.addToResult(outcome);
    // a data type profile on the new slice: merge the constraints on its root (before the differential, which overrides both)
    const typeProfileStatus = new Map();
    const typeProfileForRoot = this.getTypeProfileForRootMerge(diffItem, template);
    if (typeProfileForRoot !== null) {
      this.mergeTypeProfileRoot(outcome, typeProfileForRoot, this.getProfileName() + '.' + outcome.path + ':' + diffItem.sliceName, typeProfileStatus);
    }
    pu.updateFromDefinition(outcome, diffItem, this.getProfileName(), this.isTrimDifferential(), this.getUrl(), this.getSourceStructureDefinition(), this.getDerived(), this.diffPath(diffItem), mapHelper, false, this.getObligationProfiles());
    if (pu.isExtension(currentBase)) {
      this.checkNewExtensionSlice(diffItem, M.items(outcome, 'type'));
    }

    // do we need to pick up constraints from the type? (for data type profiles, that was done above)
    const profiles = [];
    for (const tr of M.items(outcome, 'type')) {
      for (const ct of M.primitives(tr, 'profile')) {
        profiles.push(ct.value);
      }
    }
    if (profiles.length === 1) {
      const sdt = pu.getContext().fetchResource('StructureDefinition', profiles[0], M.getVersionResolutionRules());
      if (sdt && !this.isDataTypeProfile(sdt)) {
        if (sdt.kind === 'resource') {
          typeProfileStatus.set(this.canonicalWithoutVersion(profiles[0]), 'partial'); // only the cardinality
        }
        const edt = M.items(sdt.snapshot, 'element')[0] || {};
        if (M.isMandatory(edt) && !M.isMandatory(outcome)) {
          outcome.min = edt.min ?? 0;
        }
        if (!repeats(edt) && repeats(outcome)) {
          setOrDelete(outcome, 'max', edt.max);
        }
        // todo: should we consider other constraints?
        // throw new Error("Not handled yet: "+sdt.getVersionedUrl()+" / "+outcome.getPath()+":"+outcome.getSliceName());
      }
    }
    // more than one profile: any of them may apply, so nothing is merged (marked 'none' below)
    this.markTypeProfileConstraints(outcome, template, typeProfileStatus);
    cursors.diffCursor = diffEls.indexOf(diffItem) + 1;
    // a new slice of a content reference has no type unless the differential states one. The differential can walk into it
    // either way, as it can in the profile that introduced the slicing, if the element that it refers to is found
    const contentReferenceTarget = this.findContentReferenceTarget(sliceTemplate, currentBase);
    if ((M.items(outcome, 'type').length > 0 || contentReferenceTarget !== null) && (/*outcome.getTypeList().get(0).getCode().equals("Extension") || */diffEls.length > cursors.diffCursor) && outcome.path.includes('.')/* && isDataType(outcome.getTypeList())*/) {  // don't want to do this for the root, since that's base, and we're already processing it
      if (!pu.baseWalksInto(els(cursors.base), cursors.baseCursor)) {
        if (diffEls.length > cursors.diffCursor && pu.pathStartsWith(diffEls[cursors.diffCursor].path, diffItem.path + '.')) {
          if (M.items(outcome, 'type').length > 1)
            for (const t of M.items(outcome, 'type')) {
              if (t.code !== 'Reference')
                throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants._HAS_CHILDREN__AND_MULTIPLE_TYPES__IN_PROFILE_, diffItem.path, diffEls[cursors.diffCursor].path, PUClass().typeCode(M.items(outcome, 'type')), this.getProfileName()));
            }
          if (M.items(outcome, 'type').length === 0 || M.existsInList(M.items(outcome, 'type')[0].code, 'Base', 'Element', 'BackboneElement')) {
            // the children come from the same place as the slice itself (see findSliceTemplate), if that's the same structure.
            // If the template is a content reference, the children are those of the element it refers to
            let childSource = cursors.baseSource;
            let childBase = cursors.base;
            let childParent = currentBase;
            let contextPathSource = els(cursors.base)[0].path;
            let contextPathTarget = contextPathSource;
            let viaContentReference = false;
            if (sliceTemplate !== null && sliceTemplate.ed.path === currentBase.path) {
              if (!this.templateHasChildren(sliceTemplate) && M.has(sliceTemplate.ed, 'contentReference')) {
                if (contentReferenceTarget !== null) {
                  childSource = contentReferenceTarget.getSource();
                  childBase = snap(contentReferenceTarget.getSource());
                  childParent = contentReferenceTarget.getElement();
                  contextPathSource = contentReferenceTarget.getElement().path;
                  contextPathTarget = currentBase.path;
                  viaContentReference = true;
                  // the slice is expanded, so it takes the type and the invariants of the element it refers to in place of the
                  // content reference, like a slice in the profile that introduced the slicing
                  // (see processSimplePathWithOneMatchingElementInDifferential)
                  pu.replaceFromContentReference(outcome, contentReferenceTarget.getElement());
                }
              } else {
                childSource = sliceTemplate.sd;
                childBase = snap(sliceTemplate.sd);
                childParent = sliceTemplate.ed;
              }
            }
            const childEls = els(childBase);
            const baseStart = childEls.indexOf(childParent) + 1;
            let baseMax = baseStart + 1;
            while (baseMax < childEls.length && childEls[baseMax].path.startsWith(childParent.path + '.'))
              baseMax++;
            const start = cursors.diffCursor;
            while (diffEls.length > cursors.diffCursor && pu.pathStartsWith(diffEls[cursors.diffCursor].path, diffItem.path + '.'))
              cursors.diffCursor++;
            const nc = new ProfilePathProcessorState(childSource, childBase, baseStart, start,
              cursors.contextName, cursors.resultPathBase);
            let childProcessor = this.incrementDebugIndent().withBaseLimit(baseMax - 1)
              .withDiffLimit(cursors.diffCursor - 1)
              .withProfileName(this.getProfileName() + pu.pathTail([diffItem], 0))
              .withContextPathSource(contextPathSource)
              .withContextPathTarget(contextPathTarget)
              .withSlicing(new PathSlicingParams());
            if (viaContentReference) {
              childProcessor = childProcessor.withRedirector(pu.redirectorStack(this.getRedirector(), outcome, currentBasePath));
            }
            if (childSource !== this.getSourceStructureDefinition()) {
              childProcessor = childProcessor.withSourceStructureDefinition(childSource);
            }
            childProcessor.processPathsInner(nc, mapHelper, null);
          } else {
            const dt = pu.getProfileForDataType(M.items(outcome, 'type')[0], this.getWebUrl(), this.getDerived());
            //                if (t.getCode().equals("Extension") && t.hasProfile() && !t.getProfileList().contains(":")) {
            // lloydfix                  dt =
            //                }
            if (!dt)
              throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants._HAS_CHILDREN__FOR_TYPE__IN_PROFILE__BUT_CANT_FIND_TYPE, diffItem.path, diffEls[cursors.diffCursor].path, PUClass().typeCode(M.items(outcome, 'type')), this.getProfileName()));
            cursors.contextName = dt.url;
            const start = cursors.diffCursor;
            while (diffEls.length > cursors.diffCursor && pu.pathStartsWith(diffEls[cursors.diffCursor].path, diffItem.path + '.'))
              cursors.diffCursor++;
            /* starting again on the data type, but skip the root */
            const nc = new ProfilePathProcessorState(dt, snap(dt), 1 /* starting again on the data type, but skip the root */, start,
              cursors.contextName, cursors.resultPathBase);
            this
              .incrementDebugIndent()
              .withBaseLimit(els(snap(dt)).length - 1)
              .withDiffLimit(cursors.diffCursor - 1)
              .withWebUrl(pu.getWebUrl(dt, this.getWebUrl()))
              .withProfileName(this.getProfileName() + pu.pathTail([diffItem], 0))
              .withContextPathSource(diffItem.path).withContextPathTarget(outcome.path)
              // The content-reference redirection has already been applied to these paths.
              .withRedirector([]).withSlicing(new PathSlicingParams())
              .processPathsInner(nc, mapHelper, null);
          }
        }
      }
    }
    // if the slice is still a content reference, it can't have the type that the differential states for it (eld-5)
    if (M.has(outcome, 'contentReference') && M.has(outcome, 'type')) {
      M.list(outcome, 'type').length = 0;
    }
  }

  /**
   * The element that a new slice refers to, if the element that the slice is built from (see findSliceTemplate) is a
   * content reference with no children of its own. Returns null if it isn't, or if that element can't be found
   */
  findContentReferenceTarget(sliceTemplate, currentBase) {
    if (sliceTemplate === null || sliceTemplate === undefined || sliceTemplate.ed.path !== currentBase.path
      || !M.has(sliceTemplate.ed, 'contentReference') || this.templateHasChildren(sliceTemplate)) {
      return null;
    }
    const pu = this.profileUtilities;
    return pu.getElementById(sliceTemplate.sd, els(snap(sliceTemplate.sd)), M.el(sliceTemplate.ed, 'contentReference')) || null;
  }

  /**
   * True if the element has children in the snapshot that it comes from (Java hasChildren(SliceTemplate))
   */
  templateHasChildren(sliceTemplate) {
    const list = els(snap(sliceTemplate.sd));
    const index = list.indexOf(sliceTemplate.ed);
    return index + 1 < list.length && list[index + 1].path.startsWith(sliceTemplate.ed.path + '.');
  }

  /**
   * True if the inherited slice at index is the last of its slice group: the slice itself and its inherited reslices,
   * which follow it directly
   */
  isLastOfSliceGroup(baseMatches, index) {
    if (index + 1 >= baseMatches.length) {
      return true;
    }
    const group = this.sliceGroup(baseMatches[index].sliceName);
    return group === null || group !== this.sliceGroup(baseMatches[index + 1].sliceName);
  }

  /**
   * The slice a slice name belongs to: phone for phone, phone/work and phone/work/mobile
   */
  sliceGroup(sliceName) {
    if (sliceName === null || sliceName === undefined) {
      return null;
    }
    return sliceName.includes('/') ? sliceName.substring(0, sliceName.indexOf('/')) : sliceName;
  }

  /**
   * True if the differential element is a reslice of the given inherited slice group that the base doesn't have yet
   */
  isNewResliceOf(diffItem, group, baseMatches) {
    if (group === null || !M.has(diffItem, 'sliceName') || !diffItem.sliceName.startsWith(group + '/')) {
      return false;
    }
    for (const baseItem of baseMatches) {
      if (diffItem.sliceName === baseItem.sliceName) {
        return false;
      }
    }
    return true;
  }

  /**
   * The element that the slices of an inherited slicer are built from. The rules on a slicer apply to all its
   * slices, but they aren't copied into them, so the profile that introduced the slicing built its slices from the
   * element as it was before the slicing (see processSimplePathDefault). A slice added in a derived profile has to
   * be built from that same element, not from the slicer, or else it would pick up the slicer's rules when the
   * other slices don't. It's found by walking back through the base definitions until the element isn't sliced.
   * Returns null if it can't be found (e.g. a base has no snapshot), and then the slicer is used as it always was
   */
  findSliceTemplate(sd, slicer) {
    if (!sd || !M.has(sd, 'snapshot') || !els(snap(sd)).includes(slicer) || !M.has(slicer, 'id')) {
      return null;
    }
    let csd = sd;
    let ced = slicer;
    let depth = 0;
    while (M.has(ced, 'slicing')) {
      if (csd.derivation !== 'constraint') {
        return new SliceTemplate(csd, ced); // the slicing is part of the definition of the type itself
      }
      if (!M.has(csd, 'baseDefinition') || depth++ > 50) {
        return null;
      }
      const psd = this.profileUtilities.getContext().fetchResource('StructureDefinition', csd.baseDefinition, M.getVersionResolutionRules(M.el(csd, 'baseDefinition')));
      const st = this.findElementById(psd, ced.id, 0);
      if (st === null) {
        return null;
      }
      csd = st.sd;
      ced = st.ed;
    }
    return new SliceTemplate(csd, ced);
  }

  /**
   * Find the element with the given id in the snapshot of sd. If it's not there, the element is inside a slice or a
   * data type that was introduced by the derived profile, and it was built from the unsliced element, which might
   * itself be in the snapshot of the data type (or data type profile)
   */
  findElementById(sd, id, depth) {
    const pu = this.profileUtilities;
    if (!sd || !M.has(sd, 'snapshot') || depth > 10) {
      return null;
    }
    const list = els(snap(sd));
    let ed = pu.getById(list, id);
    if (ed) {
      return new SliceTemplate(sd, ed);
    }
    const uid = this.unslicedId(id);
    ed = pu.getById(list, uid);
    if (ed) {
      return new SliceTemplate(sd, ed);
    }
    const parts = uid.split('.'); //single literal character split
    for (let i = parts.length - 1; i > 0; i--) {
      const ped = pu.getById(list, parts.slice(0, i).join('.'));
      if (ped) {
        const pedTypes = M.items(ped, 'type');
        if (pedTypes.length !== 1 || M.primitives(pedTypes[0], 'profile').length > 1 || M.has(ped, 'contentReference')) {
          return null;
        }
        const tr = pedTypes[0];
        const tsd = M.has(tr, 'profile')
          ? pu.getContext().fetchResource('StructureDefinition', M.primitives(tr, 'profile')[0].value, M.getVersionResolutionRules(M.primitives(tr, 'profile')[0]))
          : pu.getContext().fetchTypeDefinition(M.workingCode(tr));
        if (!tsd) {
          return null;
        }
        return this.findElementById(tsd, tsd.type + '.' + parts.slice(i).join('.'), depth + 1);
      }
    }
    return null;
  }

  unslicedId(id) {
    const b = [];
    for (const p of id.split('.')) { //single literal character split
      b.push(p.includes(':') ? p.substring(0, p.indexOf(':')) : p);
    }
    return b.join('.');
  }

  /**
   * Type slicing is always closed. When the slices don't cover every type that the element still allows, an
   * empty slice is added for each remaining type, so that closing the slicing doesn't exclude them. These
   * slices add no constraints of their own - each is a copy of the base element (not the slicer - the rules on
   * the slicer apply to all the slices anyway) restricted to the one type the slicer allows - and they are marked with ExtensionDefinitions.EXT_IMPLIED_TYPE_SLICE so that renderers can leave them out.
   * They are not inherited as such: when a profile is derived from this one, they're regenerated for
   * whatever types are still uncovered (see processPathWithSlicedBaseWhereDiffsConstrainTypes)
   */
  addImpliedTypeSlices(slicer, base, baseSD, currentBasePath, missingTypes) {
    const pu = this.profileUtilities;
    for (const tr of M.items(slicer, 'type')) {
      if (missingTypes.has(tr.code)) {
        const slice = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(base), baseSD, true);
        pu.updateFromBase(slice, base, this.getSourceStructureDefinition().url);
        setOrDelete(slice, 'path', slicer.path);
        delete slice.slicing;
        slice.sliceName = pu.rootName(currentBasePath) + capitalize(tr.code);
        if (M.has(slicer, 'id')) {
          slice.id = slicer.id + ':' + slice.sliceName;
        }
        slice.min = 0;
        const tl = M.list(slice, 'type');
        tl.length = 0;
        tl.push(M.copy(tr));
        // the constraints on the base element that don't make sense for this type don't apply to it (e.g. a binding on a boolean)
        pu.removeInapplicableTypeConstraints(slice, true);
        M.addExtension(slice, M.ExtensionDefinitions.EXT_IMPLIED_TYPE_SLICE, { type: 'boolean', v: { value: true } });
        this.addToResult(slice);
      }
    }
  }

  static isImpliedTypeSlice(ed) {
    return M.hasExtension(ed, M.ExtensionDefinitions.EXT_IMPLIED_TYPE_SLICE);
  }

  addToResult(outcome) {
    els(this.getResult()).push(outcome);
    return true;
  }

  // debugCheck: debug output, not ported

  processPathWithSlicedBaseWhereDiffsConstrainTypes(currentBasePath, diffMatches, typeList, cursors, mapHelper) {
    const pu = this.profileUtilities;
    const diffEls = this.diffEls();
    let impliedSliceBase = els(cursors.base)[cursors.baseCursor]; // implied type slices are built from this, not from the slicer
    const impliedSliceTemplate = this.findSliceTemplate(cursors.baseSource, impliedSliceBase); // the base element is the inherited slicer - use what its slices were built from
    if (impliedSliceTemplate !== null) {
      impliedSliceBase = impliedSliceTemplate.ed;
    }
    let start = 0;
    const newBaseLimit = pu.findEndOfElement(cursors.base, cursors.baseCursor);
    let newDiffCursor = diffEls.indexOf(diffMatches[0]);
    let elementToRemove = null;
    const shortCut = (typeList.length > 0 && typeList[0].type !== null && typeList[0].type !== undefined) || (M.has(diffMatches[0], 'sliceName') && !M.has(diffMatches[0], 'slicing'));
    // we come here whether they are sliced in the diff, or whether the short cut is used.
    if (shortCut) {
      // this is the short cut method, we've just dived in and specified a type slice.
      // in R3 (and unpatched R4, as a workaround right now...
      if (!isR4Plus(pu.getContext().getFHIRVersion()) || !pu.isNewSlicingProcessing()) { // newSlicingProcessing is a work around for editorial loop dependency
        // we insert a cloned element with the right types at the start of the diffMatches
        const ed = {};
        setOrDelete(ed, 'path', pu.determineTypeSlicePath(diffMatches[0].path, currentBasePath));
        for (const ts of typeList)
          M.list(ed, 'type').push(typeRef(ts.type));
        ed.slicing = typeSlicing();
        diffMatches.splice(0, 0, ed);
        diffEls.splice(newDiffCursor, 0, ed);
        elementToRemove = ed;
      } else {
        // as of R4, this changed; if there's no slice, there's no constraint on the slice types, only one the type.
        // so the element we insert specifies no types (= all types) allowed in the base, not just the listed type.
        // see also discussion here: https://chat.fhir.org/#narrow/stream/179177-conformance/topic/Slicing.20a.20non-repeating.20element
        const ed = {};
        setOrDelete(ed, 'path', pu.determineTypeSlicePath(diffMatches[0].path, currentBasePath));
        ed.slicing = typeSlicing();
        diffMatches.splice(0, 0, ed);
        diffEls.splice(newDiffCursor, 0, ed);
        elementToRemove = ed;
      }
    }
    let newDiffLimit = pu.findEndOfElement(this.getDifferential(), newDiffCursor);
    // the first element is setting up the slicing

    const d0slicing = diffMatches[0].slicing;
    if (M.has(d0slicing, 'ordered')) {
      if (d0slicing.ordered === true) {
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__IN__TYPE_SLICING_WITH_SLICINGORDERED__TRUE, currentBasePath, this.getUrl()));
      }
    }
    if (M.has(d0slicing, 'discriminator')) {
      if (M.items(d0slicing, 'discriminator').length !== 1) {
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__IN__TYPE_SLICING_WITH_SLICINGDISCRIMINATORCOUNT__1, currentBasePath, this.getUrl()));
      }
      if (M.items(d0slicing, 'discriminator')[0].type !== 'type') {
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__IN__TYPE_SLICING_WITH_SLICINGDISCRIMINATORTYPE__TYPE, currentBasePath, this.getUrl()));
      }
      if ('$this' !== M.items(d0slicing, 'discriminator')[0].path) {
        throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__IN__TYPE_SLICING_WITH_SLICINGDISCRIMINATORPATH__THIS, currentBasePath, this.getUrl()));
      }
    }
    // check the slice names too while we're at it...
    for (const ts of typeList) {
      if (ts.type !== null && ts.type !== undefined) {
        const tn = pu.rootName(currentBasePath) + capitalize(ts.type);
        if (!M.has(ts.defn, 'sliceName')) {
          ts.defn.sliceName = tn;
        } else if (ts.defn.sliceName !== tn) {
          throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__SLICE_NAME_MUST_BE__BUT_IS_, (!M.noString(this.getContextPathSource()) ? this.getContextPathSource() : currentBasePath), tn, ts.defn.sliceName));
        }
        if (!M.has(ts.defn, 'type')) {
          M.list(ts.defn, 'type').push(typeRef(ts.type));
        } else if (M.items(ts.defn, 'type').length > 1) {
          throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__SLICE_FOR_TYPE__HAS_MORE_THAN_ONE_TYPE_, (!M.noString(this.getContextPathSource()) ? this.getContextPathSource() : currentBasePath), tn, M.typeSummary(ts.defn)));
        } else if (M.items(ts.defn, 'type')[0].code !== ts.type) {
          throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.ERROR_AT_PATH__SLICE_FOR_TYPE__HAS_WRONG_TYPE_, (!M.noString(this.getContextPathSource()) ? this.getContextPathSource() : currentBasePath), tn, M.typeSummary(ts.defn)));
        }
      }
    }

    // ok passed the checks.
    // copy the root diff, and then process any children it has
    const nc = new ProfilePathProcessorState(cursors.baseSource, cursors.base, cursors.baseCursor, newDiffCursor,
      cursors.contextName, cursors.resultPathBase);
    const e =
      this
        .incrementDebugIndent()
        .withBaseLimit(newBaseLimit)
        .withDiffLimit(newDiffLimit)
        .withProfileName(this.getProfileName() + pu.pathTail(diffMatches, 0))
        .withSlicing(new PathSlicingParams(true, null, currentBasePath))
        .processPathsInner(nc, mapHelper, null);
    if (e === null)
      throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.DID_NOT_FIND_TYPE_ROOT_, diffMatches[0].path));
    // now set up slicing on the e (cause it was wiped by what we called.
    // (type slicing is always closed; the differential might call it open, but that just means it's not constraining the slices it doesn't mention)
    e.slicing = typeSlicing();
    start++;

    let fixedType = null;
    const baseSlices = pu.findBaseSlices(cursors.base, cursors.baseCursor);
    // implied type slices in the base are not inherited as such - they're regenerated below for whatever types are still uncovered
    const realSlices = [];
    const coveredTypes = new Set();
    for (const bs of baseSlices) {
      if (!ProfilePathProcessor.isImpliedTypeSlice(bs.getDefn())) {
        realSlices.push(bs);
        if (bs.getType() !== null && bs.getType() !== undefined) {
          coveredTypes.add(bs.getType());
        }
      }
    }
    // now process the siblings, which should each be type constrained - and may also have their own children. they may match existing slices
    // now we process the base scope repeatedly for each instance of the item in the differential list
    for (let i = start; i < diffMatches.length; i++) {
      const type = pu.determineFixedType(diffMatches, fixedType, i);
      // our processing scope for the differential is the item in the list, and all the items before the next one in the list
      if ((diffMatches[i].min ?? 0) > 0) {
        if (diffMatches.length > i + 1) {
          throw new M.FHIRException(pu.getContext().formatMessage(I18nConstants.INVALID_SLICING__THERE_IS_MORE_THAN_ONE_TYPE_SLICE_AT__BUT_ONE_OF_THEM__HAS_MIN__1_SO_THE_OTHER_SLICES_CANNOT_EXIST, diffMatches[i].path, diffMatches[i].sliceName));
        }
        fixedType = type;
      }
      newDiffCursor = diffEls.indexOf(diffMatches[i]);
      newDiffLimit = pu.findEndOfElement(this.getDifferential(), newDiffCursor);
      let sStart = cursors.baseCursor;
      let sEnd = newBaseLimit;
      if (type !== null && type !== undefined) {
        coveredTypes.add(type);
      }
      const bs = pu.chooseMatchingBaseSlice(realSlices, type);
      if (bs) {
        sStart = bs.getStart();
        sEnd = bs.getEnd();
        bs.setHandled(true);
      }
      let nc2 = new ProfilePathProcessorState(cursors.baseSource, cursors.base, sStart, newDiffCursor, cursors.contextName, cursors.resultPathBase);
      let sliceSource = null;
      if (!bs && impliedSliceTemplate !== null && impliedSliceTemplate.ed.path === els(cursors.base)[cursors.baseCursor].path) {
        // a new slice: it's built from what the other slices were built from, not from the slicer (see findSliceTemplate)
        const ti = els(snap(impliedSliceTemplate.sd)).indexOf(impliedSliceTemplate.ed);
        nc2 = new ProfilePathProcessorState(impliedSliceTemplate.sd, snap(impliedSliceTemplate.sd), ti, newDiffCursor, cursors.contextName, cursors.resultPathBase);
        sEnd = pu.findEndOfElement(snap(impliedSliceTemplate.sd), ti);
        sliceSource = impliedSliceTemplate.sd;
      }
      let sliceProcessor = this
        .incrementDebugIndent()
        .withBaseLimit(sEnd)
        .withDiffLimit(newDiffLimit)
        .withProfileName(this.getProfileName() + pu.pathTail(diffMatches, i))
        .withSlicing(new PathSlicingParams(true, e, currentBasePath));
      if (sliceSource !== null && sliceSource !== this.getSourceStructureDefinition()) {
        sliceProcessor = sliceProcessor.withSourceStructureDefinition(sliceSource);
      }
      sliceProcessor.processPathsInner(nc2, mapHelper, null);
    }
    if (elementToRemove !== null) {
      listRemove(diffEls, elementToRemove);
      newDiffLimit--;
    }
    if (fixedType !== null && fixedType !== undefined) {
      removeWhere(M.list(e, 'type'), tr => tr.code !== fixedType);
    }
    for (const bs of realSlices) {
      if (!bs.isHandled()) {
        // ok we gimme up a fake differential that says nothing, and run that against the slice.
        const fakeDiff = { element: [{ path: bs.getDefn().path }] };
        const nc3 = new ProfilePathProcessorState(cursors.baseSource, cursors.base, bs.getStart(), 0, cursors.contextName, cursors.resultPathBase);
        this
          .incrementDebugIndent()
          .withDifferential(fakeDiff)
          .withBaseLimit(bs.getEnd())
          .withDiffLimit(0)
          .withProfileName(this.getProfileName() + pu.tail(bs.getDefn().path)).withSlicing(new PathSlicingParams(true, e, currentBasePath))
          .processPathsInner(nc3, mapHelper, null);

      }
    }
    if ('0' !== e.max) {
      const missingTypes = new Set(pu.getListOfTypes(e));
      for (const t of coveredTypes) {
        missingTypes.delete(t);
      }
      this.addImpliedTypeSlices(e, impliedSliceBase, impliedSliceTemplate !== null ? impliedSliceTemplate.sd : cursors.baseSource, currentBasePath, missingTypes);
    }
    // ok, done with that - next in the base list. A base snapshot from an older generator can have a type slicer with
    // no slices under it (no implied type slices), and then the slicer's own scope is what has been dealt with (#2662)
    cursors.baseCursor = baseSlices.length === 0 ? newBaseLimit + 1 : baseSlices[baseSlices.length - 1].getEnd() + 1;
    cursors.diffCursor = newDiffLimit + 1;
    //throw new Error("not done yet - slicing / types @ "+cpath);
  }

  processPathWithSlicedBaseAndEmptyDiffMatches(currentBase, currentBasePath, diffMatches, cursors, path, mapHelper) {
    const pu = this.profileUtilities;
    const diffEls = this.diffEls();
    if (pu.hasInnerDiffMatches(this.getDifferential(), path, cursors.diffCursor, this.getDiffLimit(), els(cursors.base), true)) {
      // so we just copy it in
      const outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(currentBase), cursors.baseSource, true);
      setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));
      pu.updateFromBase(outcome, currentBase, this.getSourceStructureDefinition().url);
      pu.markDerived(outcome);
      if (cursors.resultPathBase === null || cursors.resultPathBase === undefined)
        cursors.resultPathBase = outcome.path;
      else if (!outcome.path.startsWith(cursors.resultPathBase))
        throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.ADDING_WRONG_PATH));
      this.addToResult(outcome);
      // the profile walks into this, so we need to as well
      // did we implicitly step into a new type?
      if (this.baseHasChildren(cursors.base, currentBase)) { // not a new type here
        const nc = new ProfilePathProcessorState(cursors.baseSource, cursors.base, cursors.baseCursor + 1, cursors.diffCursor, cursors.contextName, cursors.resultPathBase);
        this
          .incrementDebugIndent()
          .withSlicing(new PathSlicingParams())
          .processPathsInner(nc, mapHelper, null);
        cursors.baseCursor = this.indexOfFirstNonChild(cursors.base, currentBase, cursors.baseCursor, this.getBaseLimit());
      } else {
        const dt = pu.getTypeForElement(this.getDifferential(), cursors.diffCursor, this.getProfileName(), diffMatches, outcome, this.getWebUrl(), this.getDerived());
        cursors.contextName = dt.url;
        const start = cursors.diffCursor;
        if (diffEls[cursors.diffCursor].path === currentBasePath) {
          cursors.diffCursor++;
        }
        while (diffEls.length > cursors.diffCursor && pu.pathStartsWith(diffEls[cursors.diffCursor].path, currentBasePath + '.')) {
          cursors.diffCursor++;
        }
        if (cursors.diffCursor > start) {
          /* starting again on the data type, but skip the root */
          const nc2 = new ProfilePathProcessorState(dt, snap(dt), 1 /* starting again on the data type, but skip the root */, start,
            cursors.contextName, cursors.resultPathBase);
          this
            .incrementDebugIndent()
            .withBaseLimit(els(snap(dt)).length - 1)
            .withDiffLimit(cursors.diffCursor - 1)
            .withWebUrl(pu.getWebUrl(dt, this.getWebUrl()))
            .withContextPathSource(currentBasePath)
            .withContextPathTarget(outcome.path).withSlicing(new PathSlicingParams())
            .processPathsInner(nc2, mapHelper, null);
        }
      }
      cursors.baseCursor++;
    }
    else {
      // the differential doesn't say anything about this item
      // copy across the currentbase, and all of its children and siblings
      const baseEls = els(cursors.base);
      while (cursors.baseCursor < baseEls.length && baseEls[cursors.baseCursor].path.startsWith(path)) {
        const outcome = pu.updateURLs(this.getUrl(), this.getWebUrl(), M.copy(baseEls[cursors.baseCursor]), cursors.baseSource, true);
        setOrDelete(outcome, 'path', pu.fixedPathDest(this.getContextPathTarget(), outcome.path, this.getRedirector(), this.getContextPathSource()));
        if (!outcome.path.startsWith(cursors.resultPathBase))
          throw new M.DefinitionException(pu.getContext().formatMessage(I18nConstants.ADDING_WRONG_PATH_IN_PROFILE___VS_, this.getProfileName(), outcome.path, cursors.resultPathBase));
        PUClass().markExtensions(outcome, false, this.sourceStructureDefinition);
        // (the obligations that the profile inherits for this element: it is not in the differential, but it gets them all the same)
        pu.updateFromObligationProfiles(outcome, this.getObligationProfiles());
        this.addToResult(outcome); // so we just copy it in
        M.setUserData(outcome, M.UserDataNames.SNAPSHOT_BASE_MODEL, this.getSourceStructureDefinition().url);
        M.setUserData(outcome, M.UserDataNames.SNAPSHOT_BASE_PATH, cursors.resultPathBase);
        cursors.baseCursor++;
      }
    }
  }

  oneMatchingElementInDifferential(slicingDone, path, diffMatches) {
    if (diffMatches.length !== 1) {
      return false;
    }
    if (slicingDone) {
      return true;
    }
    if (this.profileUtilities.isImplicitSlicing(diffMatches[0], path)) {
      return false;
    }
    return !(M.has(diffMatches[0], 'slicing')
      || (this.profileUtilities.isExtension(diffMatches[0])
      && M.has(diffMatches[0], 'sliceName')));
  }

}

module.exports = {
  ProfilePathProcessor,
  ProfilePathProcessorState,
  PathSlicingParams,
  TypeSlice,
  BaseTypeSlice
};
