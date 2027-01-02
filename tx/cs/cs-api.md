# CodeSystem Provider API

## Introduction

The CodeSystem Provider API defines the contract between the FHIR terminology server and the
individual code system implementations that back it. It consists of two abstract base classes:

- **`CodeSystemProvider`** — represents a live, per-request provider for a specific code system
  (bound to an `OperationContext`). One instance is created per request.
- **`CodeSystemFactoryProvider`** — a long-lived factory that the server holds in memory and
  uses to construct `CodeSystemProvider` instances on demand.

Implementors subclass `CodeSystemProvider` and override the methods marked *must override*.
The remaining methods have sensible defaults that can optionally be overridden to improve
fidelity or performance.

### OperationContext

Every `CodeSystemProvider` is constructed with an `OperationContext` that carries
per-request state: the requested languages (`opContext.langs`), a usage tracker, and other
request-scoped information. Providers must store and consult this context when making
language-sensitive decisions.

### Batches

`$batch-validate-code` validates its entries one at a time, each with its own copy of the
`OperationContext` and its own providers. So the batch worker collects the codes the entries
name, by code system, before the first entry runs. The first time an entry locates a code in a
code system version this server holds, and its provider overrides `prefetchCodes`, the batch
calls `prefetchCodes` once, on a provider of its own for that version, with all the entries'
codes of that system. It keeps the handles on the batch's context (`opContext.batchPrefetch`, by
`system|version`), which an entry's context reaches as `opContext.batch`, and each entry passes
the handle for its provider's system and version to `locate(code, prefetched)`
(`ValueSetChecker.batchPrefetched`). It waits for the first entry because which version answers
an entry is only decided as the entry runs (`system-version`, a value set's pinned version).

So in a batch the handle comes from another provider instance, built by the same factory, and it
lasts until the whole batch is answered. That reading provider is built with no supplements,
under the batch's context (the request's languages, not an entry's). An entry with supplements,
or with languages of its own, is passed a handle read without them. A provider that prefetches
should therefore:

- recognise its handles by what they were read from (the factory's data or file), not by `this`;
- keep in the handle only row data: what `locate` needs to build the context itself, nothing that
  depends on supplements or languages, and no reference to the reading provider or its state;
- treat a code the handle doesn't hold as usual (an entry may resolve to another version, or
  name codes the batch didn't collect), and ignore a handle that isn't one of its own.

### Statements to the client

Some code systems may only be distributed with a statement to whoever receives their content
(SNOMED CT, CPT). A provider returns it from `clientStatement()`, and calls `_noteContent()` each
time it hands out a concept (`locate` finds one, iteration or a filter yields one), which adds the
statement to the `OperationContext` (`addClientStatement`), each statement once. A provider that is
only consulted - a code it doesn't have, a value set include it isn't asked about - makes no
statement. `SqliteV2Provider` does this in `_concept()`, for every sqlite-v2 code system. The response
carries the statements in `X-Copyright-Statement` headers, one per statement, percent-encoded UTF-8
(also `%` and `,`, so headers a proxy joins with `,` still split): `decodeURIComponent` gives the
text back. A page has them at its foot as well. An expansion kept in the expansion cache keeps the
statements made while it was expanded, and they are made again when it is given out from the cache.

The factory returns the same statement from its own `clientStatement()`: the terminology browser
(`tx/view`) shows concepts from its copy of the content, without building a provider, and puts the
statement on every page that has concepts of the code system.
The texts are in `tx/library/client-statements.js`.

A browser script can read the header only if the server's CORS settings expose it
(`server.cors.exposedHeaders`).

### Supplements

A provider may be constructed with an array of `CodeSystem` supplement resources. These are
FHIR CodeSystem resources with `content = supplement`, and they supply additional displays and
designations for codes that exist in the base code system. The base class provides helper
methods (`_displayFromSupplements`, `_listSupplementDesignations`, `_hasAnySupplementDisplays`)
that implementors can call from their `display()` and `designations()` overrides.

### Codes and Contexts

Many methods accept either a raw `string` code or a `CodeSystemProviderContext` — an opaque
handle returned by `locate()` and the iteration/filter machinery. Passing a context instead
of a string allows implementations to avoid redundant lookups; the pattern is to locate a
concept once, obtain a context, and then pass that context to subsequent property queries.

---

## Metadata

These methods describe the code system as a whole. All are synchronous.

### Required overrides

| Method | Returns | Description |
|---|---|---|
| `system()` | `string` | The canonical URI of the code system (e.g. `http://loinc.org`). |
| `version()` | `string` | The version of the code system. |
| `description()` | `string` | A human-readable description of the code system. |
| `totalCount()` | `integer` | The total number of concepts in the code system. |

### Provided (with defaults)

| Method | Default | Description |
|---|---|---|
| `name()` | `system()` + `\|` + `version()` | The versioned URI for the code system. Returns `system()` alone if there is no version. |
| `vurl()` | Same as `name()` | Alias for the versioned URI. |
| `defLang()` | `'en'` | The default language for displays in this code system. |
| `contentMode()` | `CodeSystemContentMode.Complete` | Whether the code system is complete, a fragment, etc. |
| `expandLimitation()` | `0` | A cap on expansion size (e.g. for CPT). `0` means no limit. |
| `sourcePackage()` | `null` | The NPM package that contributed this code system, if known. |
| `clientStatement()` | `null` | A statement (plain text: a licence or copyright notice) to make to the client whenever the output has content from this code system. See *Statements to the client*. |
| `propertyDefinitions()` | `null` | The set of defined properties; override to expose them. |
| `isNotClosed()` | `false` | Return `true` for grammar-based systems (e.g. UCUM) that cannot be fully enumerated. |
| `openCodeSpaceReason()` | `null` | Why an expansion of all of the code system isn't closed although it lists every code the system defines - e.g. the system reserves code spaces for user-defined codes (`codesystem-reservedCodeSpace`). The expansion is marked unclosed with this as the reason. |
| `isCaseSensitive()` | `true` | Whether code comparisons are case-sensitive. |
| `hasParents()` | `false` | Whether the code system has a concept hierarchy. |
| `specialEnumeration()` | `null` | Override to nominate a substitute enumeration (used by UCUM). |
| `listFeatures()` | `null` | Return applicable server features. |
| `status()` | `{}` | Return status metadata: `{ status, standardsStatus, experimental }`. |
| `versionAlgorithm()` | `null` | The algorithm used for version comparison (e.g. `'semver'`, `'date'`). |
| `versionNeeded()` | `false` | Whether a version must be specified when using this code system. |
| `valueSet()` | `null` | The implicit value set URI for this code system, if any. |
| `versionIsMoreDetailed(check, actual)` | `false` | Return `true` if `actual` is a more specific version than `check` (used by SCT edition handling). |
| `hasSupplement(url)` | — | Returns `true` if the named supplement is in scope. |
| `listSupplements()` | — | Returns the versioned URIs of all supplements in scope. |
| `hasAnyDisplays(languages)` | — | Returns `true` if there are displays available in the requested languages. |

---

## Code Properties

These methods return information about an individual concept. Each accepts either a raw
`string` code or a `CodeSystemProviderContext` obtained from `locate()`.
All are `async`.

### Required overrides

| Method | Returns | Description |
|---|---|---|
| `code(code)` | `string` | Returns the canonical form of the code (may normalise case, whitespace, etc.). |
| `display(code)` | `string` | The best available display for the concept given the languages in `opContext.langs`. Should consult supplements via `_displayFromSupplements()`. |
| `definition(code)` | `string` | The definition for the concept, or `null`. |
| `designations(code, displays)` | — | Populates the `ConceptDesignations` object with all available designations across all languages. Should call `_listSupplementDesignations()` to include supplement designations. |

### Provided (with defaults)

| Method | Default | Description |
|---|---|---|
| `isAbstract(code)` | `false` | Whether the concept is abstract (cannot be used in instances). |
| `isInactive(code)` | `false` | Whether the concept is inactive. |
| `isDeprecated(code)` | `false` | Whether the concept is deprecated. |
| `getStatus(code)` | `null` | The status string for the concept. |
| `itemWeight(code)` | `null` | The assigned item weight (used in questionnaire scoring). |
| `parent(code)` | `null` | The parent concept, for hierarchical code systems. |
| `extensions(code)` | `null` | FHIR extensions on the concept, if any. |
| `properties(code)` | `[]` | The defined properties for the concept. |
| `incompleteValidationMessage(code)` | `null` | A message explaining why validation may be incomplete. No provider overrides this: SNOMED expressions are checked against the concept model, and the only things it cannot check are ones SNOMED itself publishes no rule for. |
| `sameConcept(a, b)` | `false` | Returns `true` if `a` and `b` refer to the same concept (e.g. different expression forms). |
| `isDisplay(designation)` | `false` | Called for designations not already marked with a standard display use code; return `true` to treat the designation as a display. |
| `hasBaseDisplay(context)` | `false` | Synchronous. Whether `context` already carries a non-empty base display without triggering a database or designations read; lets `ValueSetExpander` keep deferred detail loading active when a global supplement could only match on wildcard fallback. |
| `subsumesTest(codeA, codeB)` | `'not-subsumed'` | Returns one of `equivalent`, `subsumes`, `subsumed-by`, or `not-subsumed`. |
| `ancestorsOf(code)` | `null` | Optional. A `Set` of the codes this code sits under (all ancestors, not itself), in the form `code()` returns them. `$closure` uses it to relate concepts with one call per concept instead of one `subsumesTest()` per pair. It must agree with `subsumesTest()`: for different codes a and b it answers for, a is in `ancestorsOf(b)` exactly when `subsumesTest(a, b)` is `subsumes`, and the two are never `equivalent`. Return `null` for any code where that can't be promised (unknown, not in `code()` form, an expression); pairs involving it are tested with `subsumesTest()`. |
| `extendLookup(ctxt, props, params)` | — | Called during `$lookup`; add any additional properties to `params`. |

---

## Iteration

Iteration allows the server to enumerate all concepts in a code system, for use in value set
expansion. The pattern is:

```js
const iter = await provider.iteratorAll();
let ctxt;
while ((ctxt = await provider.nextContext(iter)) !== null) {
  const c = await provider.code(ctxt);
  const d = await provider.display(ctxt);
  // ...
}
```

For hierarchical code systems, `iterator(code)` returns an iterator over the *children* of
the given concept. Pass `null` to iterate the root concepts. `iteratorAll()` iterates
everything regardless of hierarchy.

| Method | Returns | Description |
|---|---|---|
| `iterator(code)` | `CodeSystemIterator \| null` | Returns an iterator over the children of the given concept, or over the root concepts if `code` is `null`. Return `null` if iteration is not supported. |
| `iteratorAll()` | `CodeSystemIterator \| null` | Returns an iterator over all concepts. For flat code systems this delegates to `iterator(null)`; for hierarchical systems this must be overridden. |
| `nextContext(iterator)` | `CodeSystemProviderContext \| null` | Advances the iterator and returns the next concept, or `null` when exhausted. |

The default `iterator()` returns `null` (iteration not supported). The default `nextContext()`
returns `null`. Override both to support expansion.

---

## Filters

Filters are used when expanding value sets that use `include.filter` clauses. The filter
workflow has two phases:

**Phase 1 — preparation.** The server calls `getPrepContext(iterate)` to obtain a
`FilterExecutionContext`, then calls `filter()` once for each filter clause in the include.
After all filters have been registered, `executeFilters()` is called to obtain one or more
`FilterConceptSet` objects.

**Phase 2 — evaluation.** The server either iterates the result set
(`filterMore` / `filterConcept`) or checks membership (`filterLocate` / `filterCheck`).

```js
const ctx = await provider.getPrepContext(true);
await provider.filter(ctx, 'concept', 'is-a', 'some-code');
const sets = await provider.executeFilters(ctx);
const set = sets[0];
while (await provider.filterMore(ctx, set)) {
  const concept = await provider.filterConcept(ctx, set);
  // ...
}
await provider.filterFinish(ctx);
```

| Method | Default | Description |
|---|---|---|
| `doesFilter(prop, op, value)` | `false` | Return `true` if the given filter property/operator/value combination is supported. |
| `filterConceptCodes(prop, op, value)` | a `concept`/`code` filter's value (each code of an `in` list) for `=`, `is-a`, `is-not-a`, `descendent-of`, `child-of`, `descendent-leaf`, `generalizes`, `in`; else `[]` | The codes of this code system an include filter names. The workers check each is there before the filter is used, and report an unknown one as `errorsForInvalidCodes` says (an error, or the include left out with a warning). Override to add other filter properties whose values are codes (SNOMED CT: `moduleId`, attributes). |
| `getPrepContext(iterate)` | Returns a `FilterExecutionContext` | Returns the shared context object that will be passed to all subsequent filter calls. |
| `filter(ctx, prop, op, value)` | *must override if filters supported* | Registers a single filter clause. |
| `searchFilter(ctx, text, sort)` | throws | Registers a free-text search filter. |
| `specialFilter(ctx, sort)` | throws if `specialEnumeration()` set | Registers a special enumeration filter (UCUM). |
| `executeFilters(ctx)` | *must override if filters supported* | Finalises filter setup and returns `FilterConceptSet[]` for iteration or membership testing. |
| `filterSize(ctx, set)` | *must override* | Returns the number of concepts in the filter set. |
| `filtersNotClosed(ctx)` | `false` | Return `true` if the filter set is open-ended (grammar-based system). |
| `filterMore(ctx, set)` | *must override* | Advances the iterator; returns `true` if there is a current concept. |
| `filterConcept(ctx, set)` | *must override* | Returns the current concept as a `CodeSystemProviderContext`. |
| `filterLocate(ctx, set, code)` | *must override* | Finds a specific code in the filter set. Returns a `CodeSystemProviderContext` if found, or an error string if not. |
| `filterCheck(ctx, set, concept)` | *must override* | Returns `true` if the concept is in the filter set, or an error string if not. |
| `filterFinish(ctx)` | no-op | Called when the filter session is complete; release any resources held. |

### Alternative: `handlesSelecting` / `processSelection`

For large code systems where a value set selects codes from only that system, the server can
hand the entire include/exclude list to the provider in one call rather than using the filter
workflow above.

Override `handlesSelecting()` to return `true` and then implement
`processSelection(params, includes, excludes, excludeInactive, offset, count, context)`.

- **When it is called.** `$expand` hands over a compose that selects from this code system
  alone (one system|version), imports no value sets and has no text filter. Its includes and
  excludes may list codes (`concept`), with or without filters.
- **Listed codes.** The provider selects them like any others: an include's listed codes first,
  in the order it lists them, then its filters'. It returns `null` when an include lists a code
  it doesn't have (the usual path reports that). What the value set says about a listed code
  (display, designations, extensions, item weight) is added by the worker, not the provider.
  A value set that lists more codes than the response limit, unpaged, is not handed over: it
  takes the usual path (`locate`, with a `prefetchCodes` handle: see Lookup), which refuses it
  before reading any.
- **Declining.** Return `null` for anything the provider doesn't support (an unknown filter,
  say). The compose then goes through the filter workflow above, as for any other provider.
- **Paging.** The provider applies `offset` (-1: none given, start at 0) and `count`
  (-1: none given, return all; 0: the total only). The sets it returns hold just that page,
  in expansion order.
- **Result.** `{ sets, total, notClosed }`: `sets` is a `FilterConceptSet[]` (in general one),
  iterated with `filterMore`/`filterConcept`; `total` is the size of the whole selection
  before paging, or -1 if the provider hasn't counted it (the expansion then has no total);
  `notClosed` marks an open-ended selection (a grammar-based code system).

- **Context.** The optional last argument, `context`, says what the selection is for:
  `context.valueSet` is `{ url, version }` of the value set whose compose this is (either may be
  undefined for a value set given inline without them). A provider may ignore it.
- **Too costly.** A provider that won't produce a selection because it would cost too much may
  throw the standard too-costly `Issue` (tx/library/operation-outcome.js), in the form `$expand`
  uses when it refuses a value set. Here `vurl` is `url|version`, or `url` when there is no
  version:

  ```js
  throw new Issue('error', 'too-costly', null, 'VALUESET_TOO_COSTLY',
    this.opContext.i18n.translate('VALUESET_TOO_COSTLY', params.httpLanguages, [vurl, '>' + limit]),
    null, 422).withDiagnostics(this.opContext.diagnostics());
  ```

  The response is a 422 with a `too-costly` issue, as for a value set `$expand` refuses itself.
- **Over the limit.** When an include takes the whole system and the reported `total` is over the
  request's limit, `$expand` refuses as it does on the usual path, unless the requested page
  fits inside the limit.

The default `handlesSelecting()` returns `false`, so a provider that doesn't override it is
never asked.

---

## Lookup

Lookup supports the `$lookup` and `$validate-code` operations.

| Method | Description |
|---|---|
| `locate(code, prefetched)` | Look up a code by string. `prefetched` is a handle from `prefetchCodes` for a list holding the code, or `null`; ignore it unless it is one of yours. Returns `{ context, message }`. If found, `context` is a `CodeSystemProviderContext` and `message` is `null`. If not found, `context` is `null` and `message` explains why. In a `$batch-validate-code`, see [Batches](#batches). **Must override.** |
| `locateIsA(code)` | Look up a code within the scope of a parent concept. Required only if `hasParents()` returns `true`. |
| `prefetchCodes(codes, withDesignations, hints)` | Called before the worker locates each code of a list (the concepts a value set include or exclude lists, in `$expand` and `$validate-code`). A database-backed provider may read them together and return a handle to what it read; the worker passes it back as `locate(code, prefetched)` for each code of that list, then drops it. No state on the provider. A `$batch-validate-code` calls it once per code system for all its entries, and passes the handle to other providers of the same factory: see [Batches](#batches). `hints.displayOnly` is `true` when the response shows each code's display and none of its other designations (`TxParameters.showsDisplayOnly`: the request's languages are English or none and it asks for no designations - `includeDesignations`, `designation`, `displayLanguage`; and there is no text filter). A provider that handles selecting asks `params.showsDisplayOnly(langs)` itself in `processSelection`. A provider whose display doesn't depend on its other designations may then leave them unread. Default: returns `null` (no prefetching). |
| `canUseDisplayOnly(languages)` | Synchronous. Whether the concept's stored base display alone answers display selection for `languages` (the parsed `Languages` list, or `null`), allowing `prefetchCodes(..., { displayOnly: true })` to leave other designations unread (used by `$batch-validate-code` when no entry validates a supplied display). Overrides should account for attached supplements and any dialect- or language-specific designations the provider holds. Default: returns `false`. |
| `locatePrefetchedSync(code, prefetched)` | Synchronous lookup of a listed code against a handle returned by `prefetchCodes`, used when counting codes outside a requested page without awaiting `locate` per code. Returns `undefined` if not supported, if `prefetched` is not one of this provider's handles or does not cover `code`, or if full async `locate` is needed (for example, expressions or code identifiers whose `expansionCode` may differ from `code`) — the worker falls back to `locate(code, prefetched)`. Returns `null` if the handle proves `code` does not exist. Returns `{ context, inactive }` if `code` exists, where `context` is the `CodeSystemProviderContext` (or `null` for an ids-only handle) and `inactive` is `true`/`false` (or `undefined` when an ids-only handle did not read concept status). Default: returns `undefined`. |
| `extendLookup(ctxt, props, params)` | Called during `$lookup` to allow the provider to add extra properties to the response `Parameters`. The `props` array lists the property names requested by the client. |

The server calls `locate()` first to confirm the code exists, then uses the returned context
to call `display()`, `definition()`, `designations()`, `properties()`, `extensions()`, and
`extendLookup()` as needed to build the lookup response.

---

## Translations

Code systems that define implicit concept maps (for example, cross-version extension mappings)
can surface translations via the `$translate` operation.

These methods are on **`CodeSystemProvider`**:

| Method | Default | Description |
|---|---|---|
| `registerConceptMaps(list)` | no-op (async) | Called at startup; the provider should add any implicit `ConceptMap` resources it owns to `list`. |
| `getTranslations(coding, target)` | `null` | Returns `CodeTranslation[]` mapping the given `coding` to the `target` system, or `null` if no translation is available. |

These methods are on **`CodeSystemFactoryProvider`**:

| Method | Default | Description |
|---|---|---|
| `findImplicitConceptMaps(conceptMaps, source, dest)` | `null` | Returns concept maps between `source` and `dest` that are implicitly defined by this code system. |
| `findImplicitConceptMap(url, version)` | `null` | Returns a single implicit concept map by URL and version. |

---

## Known Value Sets and Concept Maps

Code system providers may have built-in knowledge of value sets and concept maps that are
defined as part of the code system's specification (for example, the FHIR core code systems
ship with a number of defined value sets).

These methods are on **`CodeSystemFactoryProvider`**:

| Method | Default | Description |
|---|---|---|
| `buildKnownValueSet(url, version)` | `null` | If the factory knows of a value set at `url` (optionally at `version`), build and return it as a `ValueSet` resource. Return `null` if not known. |
| `registerSupplements()` | `[]` | Returns a list of `CodeSystem` supplement resources whose metadata is known to the factory. Content may be omitted; the server will call `fillOutSupplement()` if it needs the full content. |
| `fillOutSupplement(supplement)` | no-op | Called by the server when it needs the full content of a supplement that was registered with partial content. The factory should populate `supplement` in-place. |

---

## CodeSystemFactoryProvider

The factory is a long-lived singleton that the server registers at startup and holds in
memory for the lifetime of the server process. Its responsibilities are:

- Holding data loaded from disk or a database (call `load()` at startup).
- Creating per-request `CodeSystemProvider` instances via `build()`.
- Declaring implicit value sets, concept maps, and supplements.

### Required overrides

| Method | Description |
|---|---|
| `system()` | The canonical URI of the code system. |
| `name()` | A human-readable name including version information. |
| `version()` | The version of the code system data held by this factory. |
| `defaultVersion()` | The latest known version, used when no version is requested. |
| `id()` | A short identifier for this provider (used in logging and diagnostics). |
| `build(opContext, supplements)` | Construct and return a `CodeSystemProvider` bound to the given `OperationContext` and supplements. |

### Provided (with defaults)

| Method | Default | Description |
|---|---|---|
| `load()` | no-op | Called once at startup; load data from disk, database, or network here. |
| `nameBase()` | Delegates to `name()` | The name without version information. |
| `content()` | `'complete'` | The content mode of the code system (`complete`, `fragment`, etc.). |
| `getPartialVersion()` | Major.minor of `version()` if semver | A partial version string for flexible version matching. |
| `describeVersion(version)` | `'v' + version` | A display string for a version. |
| `useCount()` | — | The number of times `build()` has been called. |
| `recordUse()` | — | Increments the use count. |
| `iteratable()` | `false` | Return `true` if the code system supports iteration. |
| `codeLink(code)` | `undefined` | Return a URL linking to documentation for the given code, if available. |
| `close()` | no-op | Called at server shutdown; release database connections and other resources here. |