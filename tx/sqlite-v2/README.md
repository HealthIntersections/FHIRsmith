# sqlite-v2: terminology files

The `sqlite-v2` providers (`tx/sqlite-v2/`) serve SNOMED CT, LOINC and RxNorm from one SQLite file per
code system version. The importers in `tx/importers/` write those files; the format is
`tx/importers/sqlite-v2/schema.sql`. A file says what it is in `meta` `format` = `tx-terminology/1`
and `PRAGMA user_version = 1`.

## The model

A file holds one code system version as **nodes**, a **catalog** and **statements**.

- **Nodes.** Concepts have ids 1..N, active ones first. Items (terms, descriptions, atoms,
  definitions) hang under a concept and have ids above N. Both share one id space, so a statement
  can be about either, and a set of concepts is a dense bitmap.
- **Statements** come in four shapes. The shape follows from the structure of the fact, not from the
  terminology:

  | shape | table | read | examples |
  |---|---|---|---|
  | subject -> node | `link` | by subject; by target through `ix_in` | SNOMED CT relationships, LOINC parts and answer lists (ordered), RxNorm RELA, ancestor pairs |
  | subject -> value | `literal` | by subject; sets in `ix_set` | concrete values, TTY, STATUS, effectiveTime |
  | value -> subject | `identifier` | by value; by subject through `ix_by_subject` (rows with `by_subject = 1`) | SNOMED CT alternate identifiers, ICD-11 short codes, NDC 11-digit forms, RxNorm atom relationships (optional) |
  | n-ary row about a subject | `record` | by relation, then subject | every SNOMED CT reference set, language reference sets included |

  Two-column facts are `link` or `literal`; anything with more columns, or several rows per pair, is
  a `record`. A property can have both links and literals (shape `both`: SNOMED CT attributes that
  have relationship rows and concrete values).
- **The catalog** (`property`) has one row per property, reference set, identifier scheme and
  relation. It says where the rows are and what may search them (shape, subject and target kinds,
  `filterable`, `refinable`, `wildcard`, `subsumption`, `closure_from`, `inverse_of`, unions through
  `property_member`, `ordered`, `by_target`, `by_subject`, a record's field schema). Readers never probe tables to
  find out.
- **Facts and indexes.** Fact tables hold what the release says. The `ix_*` tables are derived and
  can be dropped and rebuilt from the facts (`indexes.js`; `verify-indexes.js` checks a file). A few
  index rows need terminology logic (SNOMED CT normal forms, the SNOMED CT walk, LOINC's key order):
  the importer writes those and lists them in `meta` `derived-by-importer`. Two derived columns sit
  in fact tables, named as such: `concept.display` and `item.rank`.
- **Statistics.** A file carries `sqlite_stat1` and no `sqlite_stat4`: the builder runs `ANALYZE` and
  then drops `sqlite_stat4` (`analyze()` in `builder.js`; `vacuumFile()` drops it too). With stat4
  SQLite re-plans a `col = ?` statement on every bind (better-sqlite3 on RxNorm: `item WHERE
  concept_id = ?` 12.1 -> 8.0 us, an `ix_set` point read 16.1 -> 7.5 us without stat4); the benchmark
  requests of the four editions give the same answers at the same speed with stat1 alone. Readers
  never run `ANALYZE` or `PRAGMA optimize`.
- **Behaviour settings.** Where every server reading the file would present the system the same
  way, the file says how (`meta` `behaviour.*`, `property.filter_ops`, `property.report`, below).
  Facts about one server stay in that server.

## Tables

Fact tables:

| table | holds |
|---|---|
| `code_system` | the served system (`served = 1`; other rows only for sources that contribute items): uri, version, name, title, description, release date, content, case sensitivity, hierarchy meaning, default language, `compositional` (codes may be expressions: no expansion is closed), counts, `resource` (a CodeSystem resource without concepts, where there is one). The CodeSystem id a server serves the system under is `resource.id` as it is (`x-` included), and its catalog name `resource.name` (else `name`); the importers write what main's provider for the system forms: SNOMED CT `x-SCT-<edition>-<date>` (`x-xSCT-...` for an xsct edition; no id for an undated version) named `SCT <edition code>` (`SNOMED CT Test Set` for xsct), LOINC `x-loinc<version>`, RxNorm `x-RxNorm-<version>`; a file without a resource id has no catalog id |
| `meta` | release facts with no column (`displayContexts`, `moduleDependencies`, `languages`, `edition`, `titles`), the format, provenance (`provenance.*`: importer, sources with sha256, timings), facts about indexes (`ix.<table>.<name>`), behaviour settings (`behaviour.*`) |
| `concept` | id, code, active, display (derived) |
| `item` | id (> N), concept, kind (0 term, 1 definition), external id (description SCTID, RXAUI: INTEGER when a canonical decimal integer, else TEXT), language, use, text, active, preferred (the source's own flag), rank (derived display order). A definition is a designation too only when it has a use. An inactive item is still a designation of its concept: RxNorm stores an archived concept's RXNATOMARCHIVE atoms with `active = 0`, and they are that concept's designations |
| `item_use` | the uses (SNOMED CT description types, LOINC name kinds, RxNorm TTYs); `reported_as` (NULL default; at most one per file): the active items of this use are reported as values of a property of this name (`$lookup`: the item's text, with its language), not as designations; listed by default, by name or `*` (LOINC `RELATEDNAMES2`); `role` (NULL default): `fsn`, `synonym` (SNOMED CT description types), `name` (a use whose text is accepted as a display: LOINC `LONG_COMMON_NAME`, `SHORTNAME`, `LinguisticVariantDisplayName`); readers find these uses by role, never by code |
| `property`, `property_member` | the catalog; a union property's members |
| `link` | subject, property, role group, target, active, seq (source order) |
| `literal` | subject, property, role group, value, active |
| `identifier` | property (the scheme), value (declared `TEXT`: every value is stored as text, whatever a writer binds; see `identifier-text`), subject, `resolves`: 0 not a code; 1 an alias, accepted as a code and answered with the subject's own code (ICD-11 short codes); 2 a code in its own right, answered as written (NDC 11-digit forms). A concept code always wins over an identifier with the same value. A probe for codes that are identifiers says `resolves > 0` as well as `value = ?`: only then does SQLite use the partial index `identifier_code` (the readers' probes do); without it the probe scans every identifier row. The catalog's `by_subject` says which properties' rows are also read by subject (`ix_by_subject`) |
| `record` | relation, subject, seq (order within the relation), target (the field the schema marks `target`, when it is a node), active, fields (JSON array of the other fields in schema order; in a field typed `c` or `n` a JSON number is a node id of this file and a JSON string a code that is not in it) |
| `value_label` | displays of literal values (LOINC CLASSTYPE 1 = Laboratory class) |
| `mapping` | maps to other systems (LOINC part and answer maps, IEEE device codes); `relationship` holds FHIR R4 ConceptMap equivalence codes (`equivalent`, `wider`, `narrower`, `relatedto`, ...), as main's providers report them |
| `resource` | resources the release defines that cannot be derived from its facts (none of the three systems has one; value sets that follow from stored records are not stored) |
| `node_extra` | FHIR extensions of a node, for round trip (none of the three systems has one) |

Index tables (rebuildable):

| table | holds |
|---|---|
| `ix_set` | Roaring bitmaps of concept ids by (kind, property, value, value kind): 1 all, 2 active, 3 leaf, 4 descendants of a concept, 5 property = value (only for properties a filter can name: `filterable = 1`, or a member of a filterable union), 6 has property (every property; for an inverse row, the targets of what it reverses), 7 record members (rows about items count for their concept) |
| `ix_in` | links by target, for the properties with `by_target = 1` (SNOMED CT children in release order, ECL reverse attributes) |
| `ix_by_subject` | identifier rows by subject (subject, property, value), for the properties with `by_subject = 1`: SNOMED CT alternate identifiers, aliases. The builder sets `by_subject = 1` on every identifier property unless the importer says otherwise; RxNorm's atom relationships (`AUI:*`, read only by value) are `by_subject = 0`. Every other identifier read goes by the primary key (property, value, subject) or `identifier_code` |
| `ix_order` | (written by the importer, listed in `derived-by-importer`; the index builder computes none) per-concept arrays in 1,024-entry blocks: `rank`, `ids` (the system order), `walk` (the whole system in the built-in walk order; `ix.ix_order.walk.reached` in meta), `active` (walk restricted to active concepts, stored only where they are not a prefix of walk: LOINC), `hier_start` / `hier` (LOINC parent and child entries in main's order, where the parent links' seq does not give it) |
| `ix_key` | text keys of nodes (SNOMED CT normal forms) |
| `ix_word` | the text-filter word index per language over the names `ix.ix_word.names` selects: word, stem, concept bitmap; the row with word `''` and stem `''` holds per-concept word counts (below) |
| `ix_text_display`, `ix_text_item` | FTS5 trigram indexes over displays and item texts (regex prefilter) |

## Contracts

What every file keeps, and every reader may rely on. The builder checks those marked before it
finishes a file (`builder.js` `checkContracts`, run by `finishFile`; `node indexes.js <file>` runs it
after a rebuild); `verify.js` checks them on request.

| contract | checked by the builder |
|---|---|
| concept ids are exactly 1..N (N = `concept_count`); concepts 1..A active (A = `active_count`), A+1..N inactive | yes |
| item ids are exactly N+1..N+M, one id space with the concepts | yes |
| at most one property with `subsumption = 1` (the hierarchy), at most one `ordered = 1` link property (the list property), at most one with `role = 'status'` | yes |
| codes are unique per system and matched exactly (binary): the unique index `concept_code` | yes |
| `identifier.value` is text | by the schema (`TEXT`; `identifier-text`) |
| `ix_set` keys: kinds 1, 2, 3 have property 0, value 0, value kind 0; kinds 6 and 7 value 0, value kind 0; kind 4 value kind 1 | yes |
| a kind 4 set (the descendants of the concept `value`) does not hold `value`; the all and active sets have N and A members; sets hold concept ids only | yes (kinds 1, 2, 4 decoded) |
| `ix_in` holds exactly the links of the `by_target = 1` properties; `ix_by_subject` exactly the identifier rows of the `by_subject = 1` properties | yes (row counts) |
| `ix_order` arrays: little-endian u32 in 1,024-entry blocks 0..k, all full but the last; `rank` and `ids` N+1 entries, `walk` and `active` at most N; `ix.ix_order.walk.reached` at most the walk's length | yes |
| `behaviour.expansionOrder` other than `ids`: `ix_order` has `rank` and `ids` | yes |
| the `ix_word` counts rows are `2 * (N + 1)` bytes; every `ix_word` language has an `ix.ix_word.stemmers` entry | yes |
| the secondary indexes of `schema.sql` exist; `sqlite_stat1` exists and `sqlite_stat4` does not | yes |
| meta follows "Meta" (every key one the builder knows, every value well-formed); `requires` is stated; a word index has its `ix.ix_word.names` | yes |
| record `fields` is a JSON array in the order of the relation's non-target fields | stated (a check would parse every record row) |

The JS reader checks the id ranges it relies on at open (an id up to N is a concept, above N an
item): `min(concept.id) = 1`, `max(concept.id) = N`, `min(item.id) > N`, three probes of the rowid
b-trees. It checks nothing else of the list at open.

Columns: `code_system.case_sensitive`, `hierarchy_meaning` and `release_date` are the FHIR
CodeSystem facts (the JS provider's `isCaseSensitive()` reads `case_sensitive`; NULL: true).
`property.n_rows` and `property.target_kind` are gone: derived, and read by no reader (a file built
before still has them; readers ignore them).

## Integrity facts

meta `integrity` (optional) = `{"items": M, "schema": "<sha256 hex>", "catalog": "<sha256 hex>"}`,
written by the step that finishes a file (`builder.js` `finishFile`, also after `node indexes.js
<file>`), after every other table, meta row and ANALYZE; a tool that rewrites a finished file writes
it again (the index builder removes it when it drops the indexes).

- `items`: the number of `item` rows.
- `schema`: SHA-256 (lower-case hex) of the UTF-8 text made from `SELECT type, name, tbl_name, sql
  FROM sqlite_master ORDER BY type, name`: each row as `type TAB name TAB tbl_name TAB sql` (NULL
  sql as the empty string), rows joined by LF, no trailing LF.
- `catalog`: SHA-256 (lower-case hex) of the UTF-8 text made from these tables in this order:
  `code_system` (ORDER BY cs_id), `meta` (ORDER BY key; leaving out keys that start with
  `provenance.` and the key `integrity`), `property` (ORDER BY id), `property_member` (ORDER BY
  parent_id, child_id), `item_use` (ORDER BY use_id), `value_label` (ORDER BY property_id, value).
  Each row is the table name, TAB, then every column in `PRAGMA table_info` order as SQLite's
  `quote(column)`, joined by `,`; all rows of all tables joined by LF, no trailing LF.

`node tx/importers/sqlite-v2/verify.js <file>` checks a file on request, read-only: the format, the
meta values, the contracts above (id ranges included), and, where the file states them, the
integrity facts (file length = `page_count * page_size`, both digests, the item count). It prints
each check and exits 1 when one fails, the file cannot be read included (non-zero for every failure). Readers do not check digests.

## Files built before a key existed

Readers carry no path for a file built before a key existed: such a file is read by the rules above
(an absent key has its default) or refused where that would give wrong answers (no
`identifier-text`; a catalog without the columns `reported_as`, `also_asked_as`, `true_value` and
`named_links`). Rebuild it with the importers, or upgrade it (the other implementation's
`tx-import upgrade` writes a file with every key this format now has).

## Meta

`meta` is key -> text. One rule for every key:

- `requires` (JSON list of distinct strings; absent: `[]`) names the features the file's content
  uses that a reader must understand. A reader refuses a file that requires a feature it does not
  know, and says which. A writer that adds something every reader must understand names a feature
  here; nothing else makes an older reader refuse a file.

  | feature | meaning |
  |---|---|
  | `identifier-text` | every `identifier.value` (and `ix_by_subject.value`) is text: the column is declared `TEXT`. A reader binds identifier probe values as text, lists passed through `json_each` included (an integer there does not match a text value). Every file the builder writes requires it; the JS reader refuses a file that does not (one built before the column was declared `TEXT`, which may hold INTEGER values a text probe misses: rebuild or upgrade it). The name stays in `requires` so that a reader that does not know it, and would bind integers, refuses such a file. |
- A reader ignores a key it does not know. A key it knows with a malformed value is refused, with
  the key and the value in the message, in every file.
- Each key has one meaning and a default (absent means the default). A reader obeys the file's
  value; it has no rule of its own for a system that overrides the file or fills in for an absent key.
  An importer writes the values its system needs.
- A builder checks every key it writes against its own list and refuses to finish a file with a key
  it does not know (a typo is caught where it is made). `provenance.*` is free-form and never read.

| key | value | default | meaning |
|---|---|---|---|
| `format` | `tx-terminology/1` | (required) | the format |
| `requires` | JSON list of feature names | `[]` | above |
| `integrity` | JSON `{items, schema, catalog}` | none | facts a tool checks on request (below); readers do not |
| `languages` | JSON list of language tags | `[]` | the languages of the served system's items, in order of first appearance |
| `displayContexts` | JSON `{relations, preferred, use}` | none (no display reference sets) | the language relations that rank displays (SNOMED CT; the importer always writes it) |
| `moduleDependencies` | JSON list of `[module, target module, effective time, target effective time]` | `[]` | SNOMED CT module dependencies |
| `edition` | text | none | the SNOMED CT edition (module id) |
| `titles` | JSON object, language -> title | `{}` | the system's title per language (ICD-11) |
| `derived-by-importer` | JSON list of `{table, name}` | `[]` | index rows the importer writes (below) |
| `ix.ix_word.format` | text | none | the word index's rules (`text-match/1`); absent: no word index |
| `ix.ix_word.names` | JSON object | below | which names the word index holds, and so which names text search reads |
| `ix.ix_word.stemmers` | JSON object, language -> stemmer name | below | the stemmer that made each language's `stem` column |
| `ix.ix_order.<name>.reached` | decimal integer | none | how many concepts a stored walk reaches |
| `behaviour.*` | JSON | per key | below |

Informational keys a builder writes that no reader reads: `ix.ix_key.normalForm.stats` (SNOMED CT
normal forms written, failed, seconds).

## Behaviour settings

`meta` keys `behaviour.<key>`, JSON values. A key that is absent has its default; a malformed value is
refused (the builders check the same at build).

| key | values | default | written by |
|---|---|---|---|
| `grammar` | a grammar name (an open string), `null` | `null` (plain codes) | the grammar of the system's codes. A reader holds its implementations by name and refuses a file whose grammar it does not implement ("its codes are in the grammar X, which this server does not implement"); there is no fallback by system URI. Names in use: `"snomed"` (SNOMED CT expressions and ECL; the JS reader's SNOMED CT provider, `index.js` `GRAMMARS`), `"icd11"` (ICD-11 MMS and ICF files: postcoordinated expressions, bound over the `postcoordinationAxis` and `postcoordinationRoot` records), and a code system whose codes carry modifiers. The JS reader implements `snomed` only |
| `expansionOrder` | `"ids"`, `"stored"`, `"stored-self-first"` | `"ids"` | SNOMED CT `"stored-self-first"`; LOINC, RxNorm `"stored"`; NDC files `"stored"` (every selection, filtered or not, in `ix_order` `rank`) |
| `lookupName` | `"name"`, `"title"` | `"name"` | the name `$lookup` reports: `code_system.name` (no name: the system URI), or the title (below; no title: the name). LOINC `"title"` |
| `versionAlgorithm` | a string, `null` | `null` | CodeSystem.versionAlgorithm: how a requested version (check-system-version) matches the file's version (FHIRsmith `versionMatchesByAlgorithm`: `semver` with wildcards, `integer` exactly, any other value by prefix). `null`: what the stored CodeSystem resource declares (`versionAlgorithmString` / `versionAlgorithmCoding`), else only the exact version matches; no guess from the version string and no rule of the reader's own for a system. Every importer writes it: SNOMED CT `"url"` (versions are edition URIs, matched by prefix), LOINC `"natural"`, RxNorm `"date"`. A request naming a partial version resolves by it too: with `url`, the version before `/version/` (an edition URI without its date) names the file; any other algorithm resolves exact versions only (which of several files with the same partial version is the library's rule: the JS library takes the one it loaded last) |
| `designationUses` | `"keep"`, `"drop"` | `"keep"` | `"drop"`: no designation reports a use. RxNorm `"drop"` |
| `distinctDesignationTexts` | `true`, `false` | `false` | RxNorm `true` (each atom text once, as cs-rxnorm.js) |
| `aliases` | `null`, or `{"parameter"?, "extension"?, "literals"?}` (any other field: malformed) | `null` | identifier-aliased codes (identifiers with `resolves` 1 or 2). `parameter`: `$validate-code` of a code written in its canonical form also returns its alias (`resolves = 1`) as an output parameter of this name. `extension`: a Coding extension that restates the alias form of its code, which `$validate-code` checks against the code's alias. `literals` (property code -> value): the literal values a concept reports when read through an identifier code instead of its stored values of those properties; `{code}` is the concept's own code. ICD-11 MMS and ICF `{"parameter": "classificationCode", "extension": "http://id.who.int/icd/schema/extension/classificationCode"}`, Foundation `{"extension": ...}`, NDC `{"literals": {"code-type": "11-digit", "synonym": "{code}"}}`. The JS reader does not implement identifier aliases and refuses a file that sets it |
| `preferredForLanguage` | `true`, `false` | `false` | ICD-11 and NDC files `true`: a designation whose item has `preferred = 1` and no use is reported with the use `preferredForLanguage` (`http://terminology.hl7.org/CodeSystem/hl7TermMaintInfra`) in its own language; other designations keep their stored use |
| `textSearch` | a search name (open string), `null` | `null` (the generic search: each concept rated by its best name in the search language, the display above a designation, or a code it starts) | the text-search algorithm, by name; a reader holds its implementations by name and refuses a file whose search it does not implement. Names: `snomed` (SNOMED CT: designations in the request's language, a one-word filter shortlisted by each concept's distinct-word count (`ix.ix_word.names` `counts`), then the best designation; identifier digits first; active concepts), `loinc` (each concept's best name or a code in the filter's code ranges, every concept), `rxnorm` (the best atom name or code, among the concepts with a SUPPRESS literal and a term type other than SY; several words must be in one name). Which names each reads is `ix.ix_word.names`; ties are `searchTieBreak`. ICD-11 files name `icd11`, which the JS reader does not implement (such a file is refused). SNOMED CT `snomed`, LOINC `loinc`, RxNorm `rxnorm` |
| `lookupCopyright` | `true`, `false` | `false` | `$lookup` lists `code_system.resource.copyright` as a `copyright` property; a file that sets it without a copyright is refused |
| `domain` | a property code, `null` | `null` (every concept) | the concepts answers select: those with a row of this property (active or not); the file's other concepts are kept (e.g. for history) but no expansion, filter, count, text-search base set or whole-system walk selects them. A code naming no catalog property refuses the file. RxNorm `"SUPPRESS"` (the concepts in RXNCONSO; RXNATOMARCHIVE-only concepts are never selected) |
| `lookupOrder` | `null`, or `{"ranks": {name: int}, "concept"?: int, "other": int, "byCode"?: bool}` | `null` (no reordering) | the order of the properties `$lookup` lists: by rank, `ranks[name]` (the reported name), else `concept` for a code-valued property where given, else `other`; ties in the order the reader lists them, or with `byCode` by name, then value code. SNOMED CT `{"ranks": {"effectiveTime": 0, "parent": 1, "child": 2, "moduleId": 3, "sufficientlyDefined": 4, "semanticTag": 5}, "other": 6}`; RxNorm `{"ranks": {"TTY": 0, "STY": 1, "SAB": 2}, "other": 3, "byCode": true}`; LOINC the axes 0-6, `AnswerList` 8, `parent`/`child` 9, `STATUS` 11, `RELATEDNAMES2` 12, each implicit map's key 13, `concept` 8, `other` 10 |
| `implicitMaps` | `null`, or `{"base": url prefix, "maps": [[target system, key], ...], "used"?: infix}` | `null` | the file's implicit ConceptMaps over its `mapping` rows: map `{base}{key}` translates to (and from) the target system, and `$lookup` lists a concept's mappings to it as a property named `key`. With `used`, a map is reported as used as `{base}{used}{key}|{version}` and offered whether or not it translates the code (OMOP); the JS reader does not implement `used` and refuses such a file. LOINC `{"base": "http://loinc.org/cm/", "maps": [...cs-loinc.js's twelve]}` |
| `displayRegex` | `"display"`, `"designations"` | `"display"` | what a `display regex` filter matches: the concept's display, or (`designations`) any active designation of a use with role `fsn` or `synonym` in the request's text-search language. SNOMED CT `"designations"` |
| `generalizesExcludesSelf` | boolean | `false` | `generalizes` leaves out the concept itself. SNOMED CT `true` |
| `wholeActiveOnly` | boolean | `false` | a whole-system selection, and the roots of a walk, hold active concepts only. SNOMED CT `true` |
| `lookupDefinition` | boolean | `true` | text definitions are reported (`$lookup` `definition`, expansion rows). SNOMED CT `false` |
| `keepDuplicateDesignations` | boolean | `false` | expansion rows keep a designation that repeats another. The JS reader does not implement it (the server's expansion code deduplicates) and refuses `true` |
| `plainDesignationIsDisplay` | boolean | `false` | a designation with no use whose text equals the display is the display (not listed again) |
| `wholeSystem` | `"list"`, `"empty"`, `"refuse"` | `"list"` | what an include of the whole system does |
| `unknownCodeVersion` | boolean | `false` | the unknown-code message names the version and edition (meta `edition`). SNOMED CT `true`. The JS server chooses that message in its shared worker code by the system URI, for every provider; the JS reader validates the key but cannot set the message |
| `locateMessage` | a string with `{code}`, `null` | `null` | the reason for a code the system does not have (`locate`). UNII |
| `filterLocateMessage` | a string with `{code}`, `null` | `null` | the reason for a code a value-set filter check cannot locate. LOINC `"Not a valid code: {code}"`, OMOP |
| `filterCheckMessage` | a string with `{code}`, `null` | `null` | the reason for a found code a filter clause does not select. OMOP |
| `versionFormat` | `"MMDDYYYY"`, `null` | `null` | versions are dates written MMDDYYYY (described as such; the JS reader's `describeVersion`). RxNorm `"MMDDYYYY"` |
| `inactiveDesignations` | `"omit"`, `"status"`, `"plain"` | `"omit"` | inactive items as designations: left out; listed with status inactive; listed like active ones. SNOMED CT `"status"`, RxNorm `"plain"` |
| `displayDesignation` | `"none"`, `"first"`, `"distinct"` | `"first"` | the display listed as the first designation: `first` (the default) also drops the first designation whose text equals it; `distinct` keeps every designation (equal texts too); `none` lists no display designation. SNOMED CT `"none"`, LOINC `"distinct"`, RxNorm `"first"` |
| `displayLanguage` | a language tag, `null` | `null` (`code_system.default_language`) | the language of the stored display (the display designation's language). SNOMED CT, LOINC, RxNorm `"en-US"` |
| `deprecatedStatus` | a list of status values | `[]` | the values of the status literal (`role = 'status'`) that mean deprecated. RxNorm `["archived"]` (RxNorm files store the status of an inactive concept: `obsolete`, still in RXNCONSO, or `archived`, RXNATOMARCHIVE only); LOINC `["DEPRECATED"]` |
| `declaresProperties` | boolean | `true` | the server declares the file's properties (expansion property definitions). SNOMED CT, LOINC, RxNorm `false` |
| `implicitValueSets` | a URL-grammar name, `null` | `null` (none) | the implicit value sets, by a named URL grammar (like `grammar`); a name the reader does not implement refuses the file. SNOMED CT `snomed` (`?fhir_vs=...`), LOINC `loinc` (`/vs`, `/vs/LP...`, `/vs/LL...`), OMOP `omop` (not in the JS reader) |
| `expansionLimit` | an integer >= 0 | `0` (no limit) | the most codes of this system an expansion lists or walks (the JS provider's `expandLimitation()`; such an expansion takes expand.js's usual path, which counts them) |
| `lookupDesignationCode` | a property code, `null` | `null` | `$lookup` lists each designation that has a literal of this property (a property of items) again, as a `designation` parameter with parts `code` (the literal's value), `value` (the item's text) and `language` (the item's language, else `en`), when designations are listed (by default, or `designation` asked for). A code that is not a literal property of the catalog refuses the file |
| `filters` | a list, `null` | `null` (every property with `filterable = 1`, with its `filter_ops`, and the server's built-in filters) | NDC files: the only filters the system understands, as FHIR CodeSystem.filter: `{"code", "operator": [...], "values": [...]}`; `values` (optional) lists the only values a filter accepts (each item of an `in` list). Any other filter, operator or value is FILTER_NOT_UNDERSTOOD. `code` names a catalog property, or `inactive` (FHIR's concept status: `= true` the inactive concepts, `= false` the active ones). `code` may also name a filter the file's grammar defines. A reader applies the list to every filter a request names (the JS reader in `engine/compile.js` `checkListedFilter`); it never refuses the file for having one. An entry may also name `property` (the stored literal property the filter reads: `=` / `in` select the concepts whose value is the filter value) and `where` (`{property code: value}` that must also hold) |

Release facts in `meta` that a reader also presents: `titles` (JSON object, language -> the system's
title in that language; ICD-11 files). With `lookupName` = `"title"`, $lookup reports the title in the
first requested language that has one (by primary subtag), else `code_system.title`.

## Order

Two plain-text meta keys say how a reader orders what no rule of its own lists:

| key | values | default | meaning |
|---|---|---|---|
| `linkOrder` | `property`, `seq`, `property-seq`, `target-int` | `property` | the order of a concept's links in `$lookup`: `property` by property id, role group, target code; `seq` by `link.seq` (none: 0), then property, group, target code; `property-seq` by property, `link.seq`, target code; `target-int` by the target code as a number, `link.seq`, property, target code. Codes compare as binary text. ICD-11 files `property-seq`, OMOP `target-int`, LOINC `seq` |
| `searchTieBreak` | `rank`, `display`, `code`, `code-length` | none | the order of text-search hits of equal score: `rank` the stored order (`ix_order` `rank`; by concept id where there is none); `display` the display (String.localeCompare), then the stored order; `code` the code as binary text; `code-length` the code's length, then the code as binary text (numeric order for numeric codes such as SCTIDs); absent: concept id. SNOMED CT `code-length`, ICD-11 `rank`, LOINC `display`, RxNorm `code` |

The JS reader obeys `linkOrder` in the `$lookup` of a system with no adapter of its own; its LOINC
and RxNorm adapters list `$lookup` properties in the order of the providers they follow (their
property lists, `dialects.js` / `provider.js`), which no value of the key describes.

Per property: `filter_ops` (JSON list of the operators a filter on it accepts; RxNorm TTY, STY, SAB
and the relationships: `=`, `in`) and `report`, when `$lookup` and expansions report it: `never` (not
by `$lookup`, asked for or not, nor on expansions, nor among the declared properties: a filter only
where `filterable = 1`, hidden altogether where not), `named` (`$lookup` returns it only when the
request names it or asks for `*`, not by default), `always` (also on every expansion row), NULL (the default: `$lookup`
reports it by default and when asked for). RxNorm files set `never` on SUPPRESS and the `@` storage codes and `named` on the relationships ; ICD-11 files set
`named` on `child` and `browserUrl`, `never` on `residual` (a filter only), and `always` on
`classificationCode` in MMS and ICF; NDC files `never` on `kind` (a filter only). A filter-only property is `never` with `filterable = 1`: one value, as
filterability is the separate `filterable` column.

`property.named_links` (0 or 1, default 0): 1 = the property's links are read only where the property
is named (a `$lookup` asking for it, a filter, an ECL refinement); where no property is named they are
left out (its literals follow `report` as usual). SNOMED CT files set it on every shape `both`
attribute (one with relationship rows and concrete values). The links a reader leaves out where no
property is named are those of the closure sources and the `named_links = 1` properties.

How a property is reported and asked for (three nullable columns; NULL: absent):

| column | meaning | default |
|---|---|---|
| `reported_as` | the name it is reported under (`$lookup`, expansion rows) and asked for by | its `code` |
| `also_asked_as` | JSON list of further names a request may ask for it by; it is still listed under `reported_as` (or `code`) | `[]` |
| `true_value` | reported as a boolean: `true` when its value (a link's target code, a literal's value) equals this, else `false` | its own value |

A request asks for a property by its reported name or a name in `also_asked_as`, or by `*`; `report`
applies under the reported name. SNOMED CT files: `116680003` reported as `parent`; `moduleId` also
asked for as `module`; `definitionStatusId` reported as `sufficientlyDefined`, true for
`900000000000073002`, `report` `named`. No other system sets them. Readers keep no table of names
by system.

Designations are listed in `item.rank` order (unranked last), then item order; the LOINC importer
writes ranks in cs-loinc.js's order (by use, en-US first).

SNOMED CT files store each concept's semantic tag as a literal `semanticTag` (string, `filterable =
0`, `report = 'named'`, one value per concept that has one): among the concept's active items with
the FSN use, any language, in order of `rank` (unranked last) then item id, the first whose text ends
with `)` and contains `(`: the text between the last `(` and that final `)`. Readers report it like
any property and derive nothing. Answer change: on installed SNOMED CT files this rule differs from the earlier JS provider's
regular expression `/\(([^()]+)\)\s*$/` on 3 concepts per edition (nested brackets) and 94 in the UK
editions (nested brackets and trailing spaces), as counted by the other implementation; for those
concepts `$lookup`'s `semanticTag` changes (to the stored value).

Filter and presentation facts (nullable columns; NULL or 0: absent):

| column | meaning | written by |
|---|---|---|
| `selects_members` | `=` / `in` on it select the members of the lists it links to (`in`: the union of `=`) | LOINC `answers-for` |
| `name_any_case` | a filter may name the property in any case | RxNorm `TTY`, `SAB`, `STY` |
| `value_any_case` | filter values match its stored values in any case | LOINC, RxNorm, SNOMED CT literals |
| `default_value` | the value of a concept with no row of it (a filter `=` on it selects those too) | LOINC `STATUS` `NotStated` |
| `match_display` | a link filter value may be the target's display (case-folded) | LOINC links |
| `value_system` | an identifier property's values are codes of this system | SNOMED CT scheme 30051010000102 `http://loinc.org` (reported as `loinc`) |
| `presentation` | JSON `{"value"?: "code"\|"string"\|"display"\|"coding", "parts"?: ["description"\|"code-display"\|"partCode"]}`: how a value is reported | SNOMED CT links `{"parts": ["description", "code-display"]}` (is-a `["description"]`), concrete literals `{"parts": ["code-display"]}`; LOINC `CLASS` `{"value": "display", "parts": ["partCode"]}`, literals `{"value": "string"}`, `CLASSTYPE` `{"value": "string", "parts": ["description"]}`, relationships `{"parts": ["description"]}` |

`concept in X, Y`: a concept that defines a record relation with members (a reference set)
contributes its members, any other concept itself. A file with no hierarchy property answers
`$subsumes` not-subsumed (the same code too) and has no ancestors (`$closure`).

A filter names a property by its code, by its code in any case (`name_any_case`), or by a name in
`also_asked_as` (LOINC `Answer` as `answer-list`). LOINC files have a catalog row for every
relationship type cs-loinc.js knows (a type without rows selects nothing) and a literal `copyright`
(`LOINC` or `3rdParty`, `report = 'never'`). The JS reader applies `presentation` in the generic
`$lookup`; its SNOMED CT and LOINC `$lookup` adapters still form those values in code. It matches
literal values without case for every property (`value_any_case` is written but changes nothing in
the JS reader), and its LOINC filter grammar still selects answer-list members (`selects_members`).

`property.role = 'status'`: the literal that holds the concept's status (at most one per system):
every row reads it (the provider's `getStatus()`), and `$lookup` lists it by default under its name.
LOINC files: `STATUS`.

## Word index

`ix.ix_word.names` says which names the word index holds, and so which names a reader's text search
reads (the stored index or, where a reader does without it, its own built from the same names):

```json
{"display": "en", "items": {"active": true, "designations": true, "excludeUses": ["RELATEDNAMES2"], "language": "en", "conceptsWith": "SUPPRESS"}, "counts": true}
```

- `display` (a language tag, optional): each concept's non-empty `concept.display`, under this
  language. Absent: displays are not names.
- `items` (object, optional; absent: items are not names): the items of the served system
  (`item.cs_id` = the served `cs_id`), filtered by `active` (bool, default false: only `active = 1`),
  `designations` (bool, default false: only designations, `kind = 0 OR use_id IS NOT NULL`),
  `excludeUses` (list of `item_use.code`, default `[]`: not the items with one of these uses),
  `includeUses` (list of `item_use.code` and/or `null`, optional: only the items with one of these
  uses, `null` meaning an item without a use; absent: every use; combines with the others),
  `conceptsWith` (a property code, optional: only the items of concepts with a row of that property,
  active or not, in the table its catalog shape says; a code not in the catalog selects nothing) and
  `language` (a tag, optional: every item under it; absent: the item's own language, NULL ->
  `code_system.default_language`, then `en`).
- `counts` (bool, default false): the row with word `''` holds per-concept distinct-word counts.

Languages are compared by primary subtag. A value with any other field is malformed. The importers
write:

| system | `ix.ix_word.names` |
|---|---|
| SNOMED CT | `{"items": {"active": true, "designations": true}, "counts": true}` |
| LOINC | `{"display": "en", "items": {"designations": true, "excludeUses": ["RELATEDNAMES2"]}}` |
| RxNorm | `{"items": {"designations": true, "conceptsWith": "SUPPRESS", "language": "en"}}` |
| ICD-11 | `{"items": {"designations": true, "includeUses": [null, "indexTerm", "inclusion", "fullySpecifiedName"]}}` |
| NDC, OMOP, UNII, CPT | `{"items": {"designations": true}}` |

A file without the key has no names to search (text search matches codes only), whatever its
system: no reader holds a table of systems for it. The index builder keeps the key across a
rebuild, and builds no word index for a file without it.

`ix.ix_word.stemmers`: for each language of the word index, the stemmer that made its `stem` column,
an open string: `none` (a word is its own stem), `natural:<class>` (a stemmer class of the `natural`
package: `natural:PorterStemmer` for en, `natural:PorterStemmerDe`, `...Es`, `...Fa`, `...Fr`,
`natural:StemmerId`, `...It`, `...No` for nb / nn / no, `...Nl`, `...Pt`, `...Ru`, `...Sv`, `...Uk`),
`snowball:<algorithm>` (a Snowball algorithm: `snowball:german`, ...). A reader that cannot
reproduce a language's stemmer searches that language without the stored index (the JS reader
builds the names of that language in memory on the first search); other languages keep using it. A
file without the key (or without `ix.ix_word.names`) is searched without its stored index.

The counts row: for each concept id 0..N an unsigned 16-bit count, little-endian, `2 * (N + 1)`
bytes, written and read little-endian on every host.

## How each terminology maps

| source | becomes |
|---|---|
| SNOMED CT concept | `concept`; module and definition status as links `moduleId` / `definitionStatusId`, effectiveTime as a literal (filterable, not refinable: ECL concept filters and the FHIR `moduleId` filter name them) |
| SNOMED CT description, text definition | `item` (external id = SCTID, use = type); the display from the edition's display refsets, then any preferred synonym, the FSN, the first description |
| SNOMED CT relationship (inferred, active and inactive), concrete value | `link` (group, seq = row order) / `literal`; one property may have both (`both`) |
| SNOMED CT language refset | `record` (role `language`, target = acceptability); `item.rank` derived with `meta` `displayContexts` |
| SNOMED CT other refsets (on concepts or on descriptions) | `record` with the field schema (effectiveTime, moduleId, the refset's own columns); members in `ix_set` kind 7 |
| SNOMED CT alternate identifier | `identifier` (`resolves = 0`) |
| SNOMED CT `child` | catalog row `inverse_of` is-a |
| LOINC terms, parts, answer lists, answers, hierarchy-only nodes | `concept`; designations as items |
| LOINC part links, CLASS, parent, Answer (ordered, seq = SequenceNumber), answers-for | `link` |
| LOINC PATH_TO_ROOT | `link` under `ancestor`, the hierarchy's `closure_from` |
| LOINC `child`, `AnswerList` | catalog rows `inverse_of` parent and of the union of Answer and answers-for |
| LOINC properties, STATUS, CLASSTYPE labels | `literal`, `value_label` |
| LOINC key order and walk | `ix_order` (derived-by-importer) |
| RxNorm RXCUI with an RxNorm atom (and archived ones) | `concept`; its RxNorm atoms as items (external id = RXAUI, use = TTY); an archived concept (only in RXNATOMARCHIVE) is inactive and its archive atoms are items with `active = 0`, still its designations |
| RxNorm TTY, SAB, SUPPRESS, STY | `literal` on the concept |
| RxNorm RXNREL concept rows | `link` under the RELA; a REL is the union of its RELAs (`RELA@REL` where a RELA occurs under two RELs; `@REL` for rows with none) |
| RxNorm RXNREL atom rows (option `atomRelationships`) | `identifier` value RXAUI1 -> the concept of RXAUI2, one per row under its pair `AUI:<REL>:<RELA>`; `AUI:<REL>` and `AUI:<RELA>` are unions of the pairs; `by_subject = 0` (read by value only) |
| ICD-11, NDC (files built by other readers of this format) | short codes `identifier resolves = 1`, 11-digit NDC forms `resolves = 2` (a form shared by two packages: `resolves = 0` on the package that loses); post-coordination axes as relation `postcoordinationAxis` (seq = axis order; fields axis, axisCode, required, allowMultiple, valueSet) and their roots as relation `postcoordinationRoot` (target = root; field axisSeq); scale value sets derived from those records, not stored; definitions as kind 1 items without a use; the Foundation entity of an MMS or ICF concept as a `mapping` row |

## How filters and ECL find their rows

A filter name resolves to one catalog row (base file, then supplements in order). The row picks the path:

| catalog field | what the compiler does | read |
|---|---|---|
| `shape = 'link'` | `=` / `in`: the property = value set of each value's concept; `exists`: has property; `regex`: the targets' displays | `ix_set` 5 / 6 |
| `shape = 'literal'` (+ `fhir_type`, `value_label`) | the stored values that match (no case; labels to values; search prefixes on numbers and dates) | `ix_set` 5 keys |
| `shape = 'both'` | a code of the file: the link set; else (and `#n`, quoted) the literal sets | `ix_set` 5 by value kind |
| `shape = 'union'` | the union of the members' sets | `ix_set` per member |
| `inverse_of` | the reversed properties from the value's concepts; `exists` one set | `link` by subject; `ix_set` 6 |
| `closure_from`, `subsumption` | hierarchy filters and ECL `<`, `<<`, `>`, `>>`, `<!`, `>!` | `ix_set` 3-6; `link`; `ix_in` |
| `ordered` | a list's members in seq (LOINC answer lists) | `link` by subject |
| `role = 'language'` | display ranking, `{{ D dialect }}`, acceptability | `record` |
| `shape = 'record'` | `^ R`, `concept in R`; `{{ M field op v }}` over the stored rows (node fields compared as node ids) | `ix_set` 7; `record` |
| `shape = 'identifier'` | `mapped:<scheme> exists`, alternate identifiers, codes that are identifiers (`resolves > 0`) | `identifier` by property and value; `identifier_code`; `ix_by_subject` (`by_subject`) |
| `refinable`, `wildcard` | ECL attribute names; `*` | the attribute's sets and links |

What stays in each system's adapter (`dialects.js`, `snomed.js`, `provider.js`) is value grammar and
upstream naming: LOINC's filter names (`answers-for`, `LIST`, `copyright`, `ancestor`,
`STATUS = NotStated`) and its answer-list order; RxNorm's `CUI:` / `AUI:` prefixes and the live
domain (concepts with a SUPPRESS literal); SNOMED CT SCTID grammar, concept filter operators, ECL
description type and dialect aliases, history profiles, the English dialect display rules; each
system's text-search names and ranking; the $lookup property lists and order.

## Importers

```
node tx/importers/tx-import.js snomed-v2 import -s <RF2 release dir> -d sct-intl-20260701.db -e 900000000000207008 -v 20260701
node tx/importers/tx-import.js snomed-v2-from-cache import -s sct_uk_20261021.cache -d sct-uk-20261021.db
node tx/importers/tx-import.js snomed-v2-from-cache inspect <file.cache ...>
node tx/importers/tx-import.js loinc-v2 import -s <LOINC release dir> -d loinc-2.83.db -v 2.83
node tx/importers/tx-import.js loinc-v2-classic import -s loinc-2.77-a.db -d loinc-2.77.db
node tx/importers/tx-import.js rxnorm-v2 import -s <RxNorm rrf dir> -d rxnorm-03022026.db -v 03022026 [--atom-relationships]
```

Every importer takes `-v, --version` for the release's version (not `snomed-v2-from-cache`, which
reads it from the cache) and `-y, --yes` to replace an existing destination; see
[tx/importers/readme.md](../importers/readme.md#sqlite-v2-terminology-files) for all the options.

`snomed-v2-from-cache` and `loinc-v2-classic` reverse-load the files main's providers use, for
releases that are not at hand. Every importer stages into `<dest>.stage` beside the destination,
then numbers the concepts, writes the fact tables in key order, builds the indexes, and VACUUMs.
`tx/importers/sqlite-v2/diff.js A.db B.db` compares two files by codes (the reverse loaders are
checked against release builds with it); `verify-indexes.js <copy>` drops and rebuilds every index
table and compares.

A file of the earlier sqlite-v2 schema (user_version 5) is refused at start-up with a message to
re-import it; there is no in-place upgrade.

## Known differences from main

| case | main | sqlite-v2 |
|---|---|---|
| an unknown SNOMED CT concept in a `concept is-not-a` filter | 500 `exception` | 400 `invalid` |
| RxNorm `REL` / `RELA = AUI:<rxaui>` | follows RXNREL's atom-level rows of every source | default build: 422 FILTER_NOT_UNDERSTOOD; a file built with `--atom-relationships` answers as main |
| SNOMED CT `<attribute> = <number>` on a concrete attribute (`1142139005 = 1`) | 500 "Invalid concept ID: 1" | the concepts with that concrete value (`#1` too) |
| SNOMED CT ECL `{{ D id = <description id> }}` | the concepts of those descriptions | the same |
| SNOMED CT reference set whose members are descriptions (`^ R`, `concept in R`) | not compared on these editions | the concepts of the member descriptions |
| the opioid imported-value-set `$expand` (mix line 1685) | 422 too-costly, at its 20 s limit | 200 in 0.1 s |
| an AU refset in ECL; code `0` in the US edition; a code with its term attached; RxNorm PSN display in a VSAC value set sent as a tx-resource | `invalid`; a second issue; no `normalized-code`; rejected | `not-supported`; one issue; `normalized-code`; accepted |
| LOINC extension edition, concept 760691010000106: two synonyms both preferred, no display-refset entry | one synonym | the other |
| SNOMED CT `filter=0` with `count=0` | 20,184 on the test cache (each concept once per identifier length its range covers) | 2,227 (each concept once) |
| SNOMED CT `concept in A,B` | in list order | by concept id |
| SNOMED CT `concept generalizes X` | in its ancestor walk's order | by concept id |
| SNOMED CT `expressions = true/false` as the only filter | no codes | every concept |
| SNOMED CT `116680003 = X` (is-a as an attribute filter) | 1 code on the test cache | none |
