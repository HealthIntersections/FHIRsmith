# sqlite-v2 files: proposed next revision

Status: a proposal. Nothing here is implemented; `README.md` describes the format as the code
reads it today. Counts come from queries on built files unless a line says "reported" (found by a
reviewer, not re-run) or "not checked".

## The idea

A file has four layers, and each fact belongs to exactly one.

1. **Source material.** `concept`, `item`, `link`, `literal`, `identifier`, `record` and `mapping`
   hold what the release says, under the release's own names and values. No row is there to make
   a server behave some way.
2. **The FHIR reading.** A small amount of metadata says what the source material means in FHIR's
   terms. It is always a mapping from something the source has to a FHIR notion, and there is one
   place per notion, the same for every terminology:

   | FHIR notion | Where the file maps it | Maps from |
   |---|---|---|
   | concept status: `inactive`, `deprecated`, `notSelectable` | meta `conceptStatus` | values of a source property |
   | `CodeSystem.property` | `property` rows | source properties |
   | `designation.use` | `item_use` rows | the source's kinds of name |
   | `CodeSystem.filter` | `filter` rows | source properties |
   | version matching, order, text search, expansion limits | one meta key each | |

3. **Derived data.** `concept.active`, `concept.display`, `item.rank` and the `ix_*` tables are
   computed from layer 1 by the rules of layer 2. They are labelled derived, a tool can rebuild
   them, and `verify` checks them against the rules.
4. **Named procedures.** What needs an algorithm (an expression grammar, a stemmer) is named in the
   file. A name stands for code only; it hides no data.

A reader has general rules only: no table, fallback or branch by code system. A reader obeys
every key it accepts or refuses the file.

Today the format has 33 `behaviour.*` keys, 18 of them set by one terminology each, and several
work by proxy (RxNorm's `domain = "SUPPRESS"` means "in the current release"). Most are an old
provider's `if` statement renamed as a key. This revision replaces them with the mappings above.
Section 12 accounts for every existing key.

## 1. Concept status

**Source material.** Whatever the release says about a concept's standing, stored as an ordinary
property with the release's values.

**Mapping.** Meta `conceptStatus`: a list of properties, and for each value what it means. The
meanings are FHIR's three plus one of the format's:

- `inactive`, `deprecated`, `notSelectable`: as FHIR defines the concept properties.
- `unlisted`: the code is known (`$lookup` and `$validate-code` find it) but no expansion, filter
  or text search returns it.

```json
// LOINC
[{"property": "STATUS",
  "values": {"DISCOURAGED": ["inactive"], "DEPRECATED": ["deprecated"]}}]

// RxNorm
[{"property": "status",
  "values": {"obsolete": ["inactive"],
             "archived": ["inactive", "deprecated", "unlisted"]}}]

// ICD-11 MMS
[{"property": "classKind",
  "values": {"block": ["notSelectable"], "chapter": ["notSelectable"], "window": ["notSelectable"]}}]

// NDC
[{"property": "active", "values": {"false": ["inactive"]}}]
```

A value that is not named means nothing special. A file with no `conceptStatus` has no deprecated,
not-selectable or unlisted concepts.

| System | Source property | Concepts | Reading |
|---|---|---|---|
| LOINC 2.83 | `STATUS` | ACTIVE 173,664; TRIAL 5,436; DEPRECATED 6,018; DISCOURAGED 2,224 | DISCOURAGED inactive; DEPRECATED deprecated |
| RxNorm | `status` | obsolete 99,140; archived 108,388 | obsolete inactive; archived inactive, deprecated, unlisted |
| ICD-11 MMS | `classKind` | block 1,360; chapter 28; window 159; category 35,664 | the first three not selectable |
| NDC | `active` | false 653,541; true 396,156 | false inactive |
| OMOP (fixture) | `invalid-reason` | D 14; U 9 | none today: the upstream provider reports them active. FHIR's reading would be inactive |
| SNOMED CT | the RF2 concept row's `active` | | copied to `concept.active`; no mapping needed |
| UNII, CPT | none | | |

`concept.active` becomes a derived column, like `concept.display`: where `conceptStatus` names
inactive values, it is computed from them, and `verify` checks that it agrees. Concept ids still
run active first. Readers get the other three meanings as bitmaps from the stored property-value
sets.

Which property is reported as the concept's `status` stays a catalog fact (`property.role =
'status'`).

**Two things the importers change.**

- RxNorm's `status` is not yet source material. The importer computes `obsolete` and `archived`
  and writes them only on inactive concepts. It should write one value on every concept and say
  in the mapping table how it is formed: `active`; `obsolete` (in RXNCONSO, and the atom that
  gives its display has SUPPRESS = O); `archived` (only in RXNATOMARCHIVE). Folding atom-level
  flags into one concept-level value is normalisation and stays in the importer.
- ICD-11 stops writing the `notSelectable` literal, which repeats `classKind` exactly (checked on
  MMS: 1,547 concepts; ICF and Foundation not checked).

**Replaces:** `domain`, `ix.ix_word.names.conceptsWith`, `deprecatedStatus`, the ICD-11
`notSelectable` literal that readers match by name, the importer's unstated LOINC rule, and one
reader's check of the LOINC URL to report DEPRECATED.

**Choices this makes visible.** LOINC DEPRECATED is active (as upstream) and OMOP's invalid
concepts are active (as upstream). Each is now one word in one file.

## 2. Expansion limits

Meta `expansionLimits`, an object; absent means none.

```json
{"maxCodes": 1000}            // CPT: a licence term
{"wholeSystem": "refuse"}     // OMOP: an include of the whole system is refused as too costly
```

**Replaces:** `expansionLimit`, `wholeSystem`. UNII's `wholeSystem = "empty"` (a 154,561-concept
system answers that it has no codes) and SNOMED CT's `wholeActiveOnly` copy upstream providers;
see section 11.

## 3. Names and designations

**Source material.** `item` rows: text, language, the source's kind of name (`use_id`), the
source's own active flag and preferred flag.

**Mapping.** `item_use`, one row per kind of name the source has:

| column | meaning | default |
|---|---|---|
| `system`, `code`, `display` | the source's kind, as a Coding | |
| `role` | what the kind is: `fsn`, `synonym`, `definition`, `display` (its text is accepted as a display) | none |
| `as_property` | its items are reported as values of a property of this name, not as designations | none |
| `display_rank` | the kinds that can supply `concept.display`, in order | none |

| System | Kinds (rows) | Roles |
|---|---|---|
| SNOMED CT | Synonym, Fully specified name, Definition | `synonym`, `fsn`, `definition` |
| LOINC | LONG_COMMON_NAME, SHORTNAME, DisplayName, ConsumerName, LinguisticVariantDisplayName, PartName, RELATEDNAMES2 | `display` on three; RELATEDNAMES2 `as_property` |
| RxNorm | the 23 term types (PSN, SCD, SBD, IN, SY, ...) | |
| ICD-11 | fullySpecifiedName, indexTerm, inclusion, longDefinition, codingNote, diagnosticCriteria | `fsn`, `definition` (both missing today) |
| CPT | its six designation types | today these are an item literal, not rows |
| NDC, OMOP, UNII | none (one plain name per concept) | |

**General rules, the same for every file.**

- A designation is reported with its kind as the use.
- An item with no kind and the source's preferred flag is reported with FHIR's use
  `preferredForLanguage`. (ICD-11 titles; the single names of NDC and OMOP. Reported: applying
  this to every file changes nothing for SNOMED CT, LOINC and RxNorm.)
- An inactive item is listed and marked inactive. Only SNOMED CT (306,090 items, the release's own
  flag) and RxNorm (177,997) have any. RxNorm's are the atoms of RXNATOMARCHIVE, which has no
  active flag: the importer invented `active = 0` and a key then told readers to ignore it. The
  importer should store them active.
- The display's language is the language of the item it came from, else
  `code_system.default_language`.

**Replaces:** `preferredForLanguage` (which in one reader also switches off an unrelated step),
`inactiveDesignations`, `lookupDesignationCode`, `item_use.reported_as`, `plainDesignationIsDisplay`
(UNII: the importer stops storing the display a second time as a plain item), a hard-coded list
of LOINC kinds in the JS reader.

How the display row and repeated texts are listed differs between three upstream providers and is
no fact about a terminology; see section 11.

## 4. Properties

**Source material.** `link`, `literal`, `identifier`, `record` rows under the source's property
names.

**Mapping.** `property`, one row per source property:

| column | meaning | default |
|---|---|---|
| `code` | the source's name | |
| `fhir_code` | the name it is reported under and asked for by | `code` |
| `also_asked_as` | further names a request may use | none |
| `uri`, `fhir_type` | as `CodeSystem.property` | |
| `lookup` | `default`, `named` (only when asked for by name or `*`), `never` | `default` |
| `expansion` | `asked`, `always`, `never` | `asked` |
| `lookup_rank` | position among the properties `$lookup` lists; unranked ones follow, by code | none |
| `true_value` | reported as a boolean, true when the value equals this | none |
| `presentation` | how a value is shown (unchanged) | |
| `internal` | a row the importer needs for storage: never reported, filtered or declared | 0 |

| System | Row | Mapping |
|---|---|---|
| SNOMED CT | `116680003` | `fhir_code` `parent`, rank 1 |
| SNOMED CT | `definitionStatusId` | `fhir_code` `sufficientlyDefined`, `true_value` `900000000000073002`, `lookup` `named` |
| RxNorm | `TTY`, `STY`, `SAB` | ranks 0, 1, 2 |
| RxNorm | the relationships | `lookup` `named` |
| RxNorm | `RN@RB` and the other storage rows | `internal` |
| ICD-11 MMS | `classificationCode` | `expansion` `always` |
| ICD-11 | `code`, `classKind`, `classificationCode` | `expansion` `asked`; every other row `never` |
| ICD-11 | `child`, `browserUrl` | `lookup` `named` |

**Replaces:** `report` (one column with four values covering two contexts), `reported_as`,
`lookupOrder`, `propertyUris`, and a JS rule that hides codes containing `@`.

`lookupOrder` is also where the format is wrong today: the CPT, NDC, UNII and three ICD-11 files
carry LOINC's order (`CLASS`, `COMPONENT`, ...), and the order ICD-11 and NDC really use is in one
reader's code. With a rank on each row there is nothing to copy.

Not settled: NDC lists a package's properties before its product's, which needs one more fact per
row. SNOMED CT's `named_links` (a property with both links and concrete values) is the same idea
as `lookup = named` for half a property and should fold into it; not designed.

## 5. Filters

**Mapping.** A `filter` table shaped like `CodeSystem.filter`, complete in every file. A filter
that is not a row is not understood, for every terminology.

| column | meaning |
|---|---|
| `code` | the filter's name |
| `operators` | JSON list of FHIR filter operators |
| `reads` | a property code; or `concept` (the hierarchy), `inactive`, `display`, `designations`; or `grammar` (the file's grammar defines it) |
| `values` | JSON list of the only values accepted; absent: any |
| `where` | JSON `{property: value}` that must also hold |
| `then` | a property to follow from the concepts found (LOINC `answers-for` -> `Answer`) |
| `code_any_case` | the name may be written in any case |
| `value_as_display` | a value may be the target's display |

| System | Filter rows |
|---|---|
| RxNorm | 59, each `=`, `in`; `TTY`, `STY`, `SAB` with `code_any_case` |
| NDC | `inactive`, `kind`, `category`, `code-type` |
| OMOP | `domain` `=`: reads `domain-id`, where `standard-concept` = `S` |
| ICD-11 | `concept` `is-a`, `descendent-of` |
| CPT | `kind`, `modifier`, `modified`, each `=` |
| UNII | none |
| SNOMED CT | `concept`, every attribute, `display` (reads `designations`), and `constraint`, `expressions` (read `grammar`) |
| LOINC | every relationship and axis, `STATUS`, `copyright`, `answers-for` (then `Answer`), `LIST`, `ancestor`, ... |

One general rule: a filter value matches a stored literal value in any case. (The JS reader does
this for every file today and ignores the `value_any_case` column; the other reader obeys the
column, so the two differ on NDC, OMOP and ICD-11.)

**Replaces:** `property.filterable`, `filter_ops`, `name_any_case`, `value_any_case`,
`match_display`, `selects_members`, `behaviour.filters`, `displayRegex`, and the filter names
still in code. Today three sources disagree: ICD-11 marks 9 properties filterable while its
`filters` list allows one filter, and a file with no `filters` list gets LOINC's filter names in
one reader. The CodeSystem resource's `filter` list is generated from the table.

## 6. Order

Meta `order`, an object. Every member takes words from one list.

| word | meaning |
|---|---|
| `id` | concept id |
| `stored` | the order the importer stored (`ix_order` for concepts, `seq` for links) |
| `code` | the code as text |
| `code-number` | the code as a number |
| `display` | the display |
| `property` | by property, then target code |

| member | default | SNOMED CT | LOINC | RxNorm | ICD-11 | NDC | OMOP |
|---|---|---|---|---|---|---|---|
| `expansion` | `id` | `stored` | `stored` | `stored` | | `stored` | |
| `searchTies` | `id` | `code-number` | `display` | `code` | `stored` | `code` | `code` |
| `links` | `property` | | `stored` | | `property`, then `stored` | | `code-number` |

```json
{"expansion": "stored", "searchTies": "display", "links": "stored"}     // LOINC
```

**Replaces:** `expansionOrder`, `searchTieBreak`, `linkOrder`: three keys in two namespaces whose
values say "the stored order" as `stored`, `rank` and `seq`, and "the code as a number" as
`code-length` and `target-int`.

Reported: ICD-11 asks for search ties in stored order but stores no concept order, so it gets
concept id. The importer should store the order or say `id`.

## 7. Text search

Meta `search`, an object. `names` (which texts are searched) is today's `ix.ix_word.names`
without `conceptsWith`: an unlisted concept is never a search candidate, by the general rule of
section 1.

The four named algorithms (`snomed`, `loinc`, `rxnorm`, `icd11`) differ in rules that are data.
Reported from a reading of both readers; no run yet shows the parameters reproduce the rankings:

| parameter | SNOMED CT | LOINC | RxNorm | other files |
|---|---|---|---|---|
| `candidates` | `active` | `all` | `all`, and the concept has a name of a kind other than `SY` | `all` |
| `codeMatch` | `number-prefix` | `text-prefix` | `text-prefix` | `text-prefix` |
| `codeHits` | `first` | `merged` | `merged` | `merged` |
| `allWordsInOneName` | true | false | true | false |
| `shortlist` | by distinct-word count | | | |

What stays code is the scoring of one name against the query, named `text-match/1` as now.
`icd11` adds no rule in one reader and makes the other refuse the file; it goes.

Plan: move `candidates` and `names` to data first (certain), then replace each algorithm name
with parameters only where a run shows identical answers.

## 8. Versions

Meta `version`:

```json
{"match": "prefix", "algorithm": "date"}
```

- `match`: how a requested version names this file: `exact` or `prefix`.
- `algorithm`: FHIR's `versionAlgorithm` code, used only to order versions.

| System | Version | Today | Proposed |
|---|---|---|---|
| SNOMED CT | `http://snomed.info/sct/<edition>/version/<date>` | `url` | `prefix` (the edition URI without its date is a prefix) |
| LOINC | `2.83` | `natural` | `prefix`, `natural` |
| RxNorm | `03022026` | `date`, `versionFormat` `MMDDYYYY` | `prefix`; order and description from `code_system.release_date` |
| the others | dates or years | `date` | `prefix`, `date` |

**Replaces:** `versionAlgorithm`, whose three values in use all behave as a prefix match (`url` is
not a FHIR code, and `date` on `03022026` compares no dates), and `versionFormat`, which restates
`release_date`.

## 9. Alternate forms of a code

**Source material.** `identifier` rows; `resolves` says whether a value is accepted as a code.

**Mapping.** On the identifier scheme's own `property` row: `alias_parameter` (the output
parameter that returns the alias: ICD-11 `classificationCode`), `alias_extension` (the Coding
extension that restates it), `alias_literals` (the property values a concept reports when read
through the alias: NDC's 11-digit form).

**Replaces:** `behaviour.aliases`, one system-wide key holding three facts about one scheme.
`alias_literals` is the least clean piece here: it is a small template (`{"synonym": "{code}"}`).
The alternative is to store NDC's 11-digit forms as concepts.

## 10. Implicit value sets and concept maps

URL templates in the file, in place of a grammar name per system:

```json
[{"url": "http://loinc.org/vs", "include": {}},
 {"url": "http://loinc.org/vs/{code}", "when": {"code": "^LP"},
  "include": {"filter": [{"property": "ancestor", "op": "=", "value": "{code}"}]}}]
```

SNOMED CT's `?fhir_vs=ecl/...` hands the rest of the URL to the grammar. Implicit concept maps
keep today's `implicitMaps` shape; a map's `$lookup` property becomes a `property` row that the
`mapping` rows point at, as ICD-11 and OMOP already do, and SNOMED CT's association maps, today
only in code, are declared the same way. Reported feasible; not designed in detail.

## 11. What copies an upstream provider

Some settings state no fact about a terminology. Each reproduces the answer of one existing
provider where it differs from FHIR or from the other providers.

| Setting | System | What it copies |
|---|---|---|
| `generalizes` leaves out the concept itself | SNOMED CT | against FHIR's definition of the operator |
| a whole-system include holds active concepts only | SNOMED CT | FHIR includes inactive ones unless `activeOnly` |
| an is-a selection lists its focus concept first | SNOMED CT | |
| text definitions are not reported | SNOMED CT | |
| a whole-system include is empty | UNII | |
| the display is listed as a designation: never / once / with every repeat | SNOMED CT / RxNorm / LOINC, ICD-11 | four keys today |
| designations carry no use | RxNorm | the term type is dropped |
| a designation is listed again with its type as a code | CPT | |
| `$lookup` reports the title, not the name | LOINC, ICD-11, OMOP | |
| `$lookup` lists the copyright | CPT | |
| property definitions are not declared on expansions | SNOMED CT, LOINC, RxNorm | |
| the wording of three not-found messages | UNII, LOINC, OMOP | |
| a concept with no `STATUS` filters as `NotStated` | LOINC | |
| every display is tagged `en-US` | all | five systems' own items are tagged `en` |

Two ways to handle them:

- **(a)** One behaviour for every system, FHIR's where FHIR defines it. These settings disappear,
  and answers differ from upstream's providers in the listed ways.
- **(b)** Keep upstream's answers in one meta key, `compatibility`, with a member per row above.
  Nobody then mistakes them for facts, and each can be deleted on its own later.

Recommendation: (b) now, because (a) changes answers that are compared against upstream; then
delete rows one at a time as each difference is accepted.

## 12. Every existing key

| Today | Becomes |
|---|---|
| `domain`, `deprecatedStatus`, `ix.ix_word.names.conceptsWith` | `conceptStatus` (1) |
| `expansionLimit`, `wholeSystem` | `expansionLimits` (2) |
| `preferredForLanguage`, `inactiveDesignations` | general rules (3) |
| `lookupDesignationCode`, `plainDesignationIsDisplay` | `item_use` rows; importer content (3) |
| `lookupOrder`, `propertyUris`, `property.report`, `reported_as` | `property` columns (4) |
| `filters`, `displayRegex`, `filterable`, `filter_ops`, the four case and display columns | `filter` table (5) |
| `expansionOrder`, `searchTieBreak`, `linkOrder` | `order` (6) |
| `textSearch`, `ix.ix_word.names` | `search` (7) |
| `versionAlgorithm`, `versionFormat` | `version` (8) |
| `aliases` | identifier scheme row (9) |
| `implicitValueSets`, `implicitMaps` | templates (10) |
| `grammar` | unchanged: a named procedure |
| `generalizesExcludesSelf`, `wholeActiveOnly`, `lookupDefinition`, `displayDesignation`, `distinctDesignationTexts`, `keepDuplicateDesignations`, `designationUses`, `lookupName`, `lookupCopyright`, `declaresProperties`, `locateMessage`, `filterLocateMessage`, `filterCheckMessage`, `displayLanguage`, `property.default_value` | `compatibility`, or gone (11) |

33 `behaviour.*` keys and 2 order keys become 8 meta keys (`conceptStatus`, `expansionLimits`,
`order`, `search`, `version`, `implicitValueSets`, `implicitMaps`, `grammar`), three mapping tables
(`property`, `item_use`, `filter`) and, under (b), `compatibility`. Every meta value is JSON and no
key has a `behaviour.` prefix.

Named procedures that remain: the SNOMED CT expression grammar and ECL, ICD-11 postcoordination,
CPT modifiers, the stemmers, the scoring of one name in text search, and SNOMED CT's ranking of
displays by language reference set.

## 13. Not checked

- That one parameterised search reproduces the four rankings (7).
- That `display_rank` reproduces each importer's choice of display, RxNorm's in particular (3).
- The answer changes of each row in section 11 if it is removed.
- `classKind` against `notSelectable` on ICD-11 ICF and Foundation (1).
- Whether NDC's source has an active flag of its own or the importer derives the `active` literal
  from dates; if derived, the source dates are the material and the rule needs a second form.
- The URL-template form for SNOMED CT and OMOP (10).
- The complete LOINC and SNOMED CT filter lists (5): to be written from what the readers' code
  understands today, then compared.
