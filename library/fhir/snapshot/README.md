# Snapshot generation

A port of the R6 snapshot generator in org.hl7.fhir.core (`org.hl7.fhir.services`,
`conformance/profile`, core commit 225518545f, with the changes to the generator up to
2027-01-01: the slicing and reslicing work after core commit 8d5430da19, and the checks on what a profile can change from its base), so that FHIRsmith generates the snapshots Java
does. It is tested by the R6 snapshot generation tests in fhir-test-cases
(`r6/snapshot-generation`, `tests/library/fhir/snapshot-generation.test.js`).

Only what generating a snapshot needs is ported: `generateSnapshot`, `sortDifferential`, `setIds`
and what they call. Not ported: tables, schematrons, rendering, `populateLogicalSnapshot`.

| Java | JavaScript |
|---|---|
| `ProfileUtilities` (to line 2400) | `profile-utilities.js` |
| `ProfileUtilities` (from line 2400) | `profile-utilities-2.js` (more methods on the same class) |
| `ProfilePathProcessor`, `ProfilePathProcessorState`, `PathSlicingParams`, `TypeSlice`, `BaseTypeSlice` | `profile-path-processor.js` |
| `SnapshotGenerationPreProcessor` | `snapshot-generation-preprocessor.js` |
| `TypeProfileRootMerger` | `type-profile-root-merger.js` |
| `MappingAssistant` | `mapping-assistant.js` |
| `DefinitionNavigator` (services/utilities) | `definition-navigator.js` |
| `XVerExtensionManager`, `XVerExtensionManagerNew` (services/xver) | `xver-extension-manager.js` |
| `IWorkerContext` (the parts used) | `worker-context.js` |
| the Java object model | `model-utils.js` |
| `I18nConstants` | `i18n-constants.js` |
| `ElementRedirection`, `BindingResolution`, `ProfileKnowledgeProvider` | `profile-classes.js` |

## Design decisions (2026-12-12)

1. The generator is synchronous: the StructureDefinitionContext asks for a snapshot from inside
   its (synchronous) fetches. Its one use of terminology - checking that a binding that narrows
   a required binding is a subset of it (`updateFromDefinition`) - is not done during generation:
   the pairs to check are collected (`ProfileUtilities.bindingChecks`) and `checkBindings()` checks
   them afterwards, asynchronously, with the terminology service, adding its messages then.
2. Plain R6 JSON, with `model-utils.js` for what Java's object model does (below).
3. StructureDefinitions are R6: R4 ones are converted when the context sees them (R5 ones are
   taken as they are); the package hacks are applied after the conversion.
4. Cross-version extensions: the package based manager (`XVerExtensionManagerNew`). The
   packages are not loaded on demand (loading is asynchronous): they have to be in the context.
5. The recursion protection in the Java (MAX_RECURSION_LIMIT, the snapshot stack, ...) is ported
   as it is.

## How the Java is carried across

Line by line, in the same order, with the same method names, so a change in the Java can be
found and made here. Comments in the Java are kept.

**Model access.** `M` is `require('./model-utils')`.

| Java | JavaScript |
|---|---|
| `ed.getPath()`, `ed.getMin()` (a primitive's value) | `ed.path`, `ed.min` (null/undefined when absent: Java gives the default - `ed.min ?? 0` where it matters) |
| `ed.hasPath()`, `ed.hasBinding()`, `ed.hasSlicing()` | `M.has(ed, 'path')` (content all the way down, as Java) |
| `ed.getPathElement()` (a primitive as an object) | `M.el(ed, 'path')` - a `PrimitiveElement`: `.value`, `.hasValue()`, `.extension`, `.hasExtension(url)`; the same object each time, so user data can be put on it |
| `ed.setPath(v)` | `ed.path = v` (null: `delete ed.path`) |
| `a.setShortElement(b.getShortElement().copy())` | `M.copyEl(b, 'short', a)` (value, extensions and user data) |
| `a.setShortElement(x)` where x is a PrimitiveElement or holder | `M.setEl(a, 'short', x)` |
| `ed.getBinding()` (auto-create) | `M.obj(ed, 'binding')` when it's written to; `ed.binding` when it's only read |
| `ed.getTypeList()`, `getConstraintList()` (complex, repeating) | `M.list(ed, 'type')` (made and attached if absent) to change it; `M.items(ed, 'type')` to read |
| `ed.getTypeFirstRep()` | `M.firstRep(ed, 'type')` |
| `tr.getProfileList()`, `ed.getAliasList()` (repeating primitives) | `M.primitives(tr, 'profile')`: holders `{ value, id, extension }` (copies); write back with `M.setPrimitives(tr, 'profile', holders)`; values only: `M.primitiveValues(tr, 'profile')`; add: `M.addPrimitive(tr, 'profile', value)` |
| `ed.getFixed()`, `getPattern()`, `getMinValue()`, `getDefaultValue()`, `ext.getValue()` (choice) | `M.getTyped(ed, 'fixed')`: `{ type, v }` or null (v is a holder for a primitive type, the object for a complex one) |
| `ed.hasFixed()`, `ed.setFixed(v)` | `M.hasTyped(ed, 'fixed')`, `M.setTyped(ed, 'fixed', tv)` (null removes it) |
| `x.copy()` | `M.copy(x)` (user data goes with it, as `copy(Base.COPY_DATA)`, which is what the generator uses) |
| `Base.compareDeep(a, b, allowNull)` | `M.compareDeep(a, b, allowNull)` |
| `a.equalsDeep(b)` | `M.equalsDeep(a, b)` |
| `x.setUserData(n, v)`, `getUserData`, `hasUserData`, `getUserString`, `clearUserData` | `M.setUserData(x, n, v)`... (x can be an object or a PrimitiveElement); `UserDataNames.X` is `M.UserDataNames.X` |
| `ExtensionDefinitions.X` | `M.ExtensionDefinitions.X` |
| `x.hasExtension(url)`, `getExtensionByUrl`, `getExtensionsByUrl`, `ExtensionUtilities.readStringExtension`, `readBoolExtension`, `removeExtension`, `addExtension(url, value)` | `M.hasExtension(x, url)`, ... `M.addExtension(x, url, { type, v })` |
| `ExtensionUtilities.getVersionResolutionRules(...)` | `M.getVersionResolutionRules()` (null: the rules aren't used) |
| `tr.getWorkingCode()`, `ed.getName()`, `ed.typeSummary()`, `ed.isChoice()`, `ed.getMaxAsInt()`, `ed.isMandatory()`, `ed.isInlineType()`, `ed.hasFixedOrPattern()`, `ed.getIdOrPath()`, `sd.getVersionedUrl()`, `sd.getTypeName()`, `sd.getBaseDefinitionNoVersion()`, `sd.getElementById(id)` | `M.workingCode(tr)`, `M.edName(ed)`, `M.typeSummary(ed)`, `M.isChoice(ed)`, `M.maxAsInt(ed)`, `M.isMandatory(ed)`, `M.isInlineType(ed)`, `M.hasFixedOrPattern(ed)`, `M.idOrPath(ed)`, `M.versionedUrl(sd)`, `M.sdTypeName(sd)`, `M.baseDefinitionNoVersion(sd)`, `M.elementById(sd, id)` |
| `new ElementDefinition()` | `{}` |
| `Utilities.existsInList`, `noString` | `M.existsInList`, `M.noString`; other `Utilities` methods: write them in the file that needs them, or in `model-utils.js` if more than one file does |
| `DefinitionException`, `FHIRException`, `FHIRFormatError` | `M.DefinitionException`, ... |
| `Integer.MAX_VALUE` | `Number.MAX_SAFE_INTEGER` |

An absent list or object isn't an error: reading code uses `M.items()` / optional chaining, and
code that writes makes what it needs (`M.list()`, `M.obj()`). Java's composer leaves out empty
elements, so the generated StructureDefinition is pruned (`M.prune`) when it is done.

**The worker context.** `context` is a `SnapshotWorkerContext` (`worker-context.js`), with Java's
method names: `fetchResource('StructureDefinition', url, rules, version, source)`,
`fetchResourceRaw(...)` (without generating a snapshot), `fetchResourcesByType('StructureDefinition')`,
`fetchTypeDefinition(name)`, `fetchTypeDefinitionRaw(name)`, `getResourceNames()`,
`getResourceNamesAsSet()`, `isPrimitiveType(name)`, `isDataType(name)`, `getSpecUrl()`,
`getFHIRVersion()`, `formatMessage(id, ...args)`, `formatMessagePlural(n, id, ...args)`,
`cacheResource(sd)`, `hasPackage(id, version)`. Only StructureDefinitions are fetched.

**Messages.** `ValidationMessage` is a plain object made by `ProfileUtilities.makeMessage` /
`addMessage`: `{ source, type, path, message, level, messageId?, ignorableError? }`, `type` and
`level` as the FHIR codes (`'business-rule'`, `'error'`, `'warning'`, `'information'`).
`I18nConstants.X` is `require('./i18n-constants').I18nConstants.X` (the message id).

**Overloads.** Where Java overloads differ in the number of arguments, one JS method takes them
all, with Java's defaults for the missing ones. Where they differ in type, one method looks at the
type of the argument - except these, which have their own names (use them across files):

| Java | JavaScript |
|---|---|
| `ProfileUtilities.getChildList(profile, String path, String id, diff, refs)` | `getChildList(profile, path, id, diff = false, refs = false)` |
| `ProfileUtilities.getChildList(profile, ElementDefinition element, diff, refs)` | `getChildListByElement(profile, element, diff = false, refs = false)` |
| `ProfileUtilities.isMatchingType(sd, types, inner)` / `isMatchingType(test, desired)` | `isMatchingType(sd, types, inner)` / `isMatchingTypeList(test, desired)` |
| `ProfileUtilities.pathMatches(path, ed)` / `pathMatches(p1, p2)` | `pathMatches(path, ed)` / `pathMatchesPaths(p1, p2)` |
| `ProfileUtilities.getProfileForDataType(type, webUrl, src)` / `(String type)` | `getProfileForDataType(type, webUrl, src)` (type a TypeRefComponent or a string) |
| `ProfileUtilities.isDataType(List types)` / `(String)` | `isDataType(typesOrName)` |
| `ProfilePathProcessor.processPaths(profileUtilities, base, derived, url, webUrl, differential, baseSnapshot, mapHelper)` (static) | `ProfilePathProcessor.processPaths(...)` (static), the instance one `processPathsInner(cursors, mapHelper, slicerElement)` |
| `TypeProfileRootMerger.merge(element, typeProfile, path)` / `merge(element, typeRoot, coreRoot, profileUrl, path)` | `merge(element, typeProfile, path)` / `mergeRoots(element, typeRoot, coreRoot, profileUrl, path)` |

**Inner classes.** An inner class of `ProfileUtilities` is a class in the file its lines are in,
exported, and also a static property of `ProfileUtilities` (`ProfileUtilities.SourcedChildDefinitions`).
Static methods stay static. A Java getter on a small class (`getSource()`) stays a method.

**Requires.** The files require each other (ProfileUtilities uses ProfilePathProcessor, which uses
ProfileUtilities): require the module object (`const PPP = require('./profile-path-processor')`)
and use `PPP.ProfilePathProcessor` when it is called, never destructure a require at the top.

**Not ported** (left as a comment saying so): debug output (`System.out`, `debug` dumps),
rendering, anything about tables or schematrons.
