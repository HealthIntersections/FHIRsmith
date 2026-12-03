# sqlite-v2: terminology files

The `sqlite-v2` providers (`tx/sqlite-v2/`) serve SNOMED CT, LOINC and RxNorm from one SQLite file per
code system version. The importers in `tx/importers/` write those files; the format is
`tx/importers/sqlite-v2/schema.sql`. A file says what it is in `meta` `format` = `tx-terminology/1`
and `PRAGMA user_version = 1`. The file states facts about terminology content; how a server presents
a system is that server's rule for the system (`dialects.js`), not something the file says.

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
- **Meta.** A closed list of keys (below): a reader refuses a file with a key it does not know, a
  malformed value, or a required feature (`requires`) it does not know. A finished file states
  integrity facts that a reader checks at open.

## Tables

Fact tables:

| table | holds |
|---|---|
| `code_system` | the served system (`served = 1`; other rows only for sources that contribute items): uri, version, name, title, description, content, default language, `compositional` (codes may be expressions: no expansion is closed), counts, `resource` (a CodeSystem resource without concepts, where there is one). Codes are always case-sensitive: matched exactly |
| `meta` | the closed list of keys under "Meta keys": the format, `requires`, `integrity`, release facts with no column (`languages`, `displayContexts`, `moduleDependencies`, `edition`, `titles`), `derived-by-importer`, facts about indexes (`ix.<table>.<name>`), `behaviour.grammar`, `behaviour.filters`, and provenance (`provenance.*`: importer, sources with sha256, timings, normal-form statistics) |
| `concept` | id, code, active, display (derived) |
| `item` | id (> N), concept, kind (0 term, 1 definition), external id (description SCTID, RXAUI: INTEGER when a canonical decimal integer, else TEXT), language, use, text, active, preferred (the source's own flag), rank (derived display order). A definition is a designation too only when it has a use. An inactive item is still a designation of its concept: RxNorm stores an archived concept's RXNATOMARCHIVE atoms with `active = 0`, and they are that concept's designations |
| `item_use` | the uses (SNOMED CT description types, LOINC name kinds, RxNorm TTYs) |
| `property`, `property_member` | the catalog; a union property's members |
| `link` | subject, property, role group, target, active, seq (source order) |
| `literal` | subject, property, role group, value, active |
| `identifier` | property (the scheme), value (TEXT: feature `identifier-text`; a file without `requires` may hold INTEGER for a canonical decimal integer), subject, `resolves`: 0 not a code; 1 an alias, accepted as a code and answered with the subject's own code (ICD-11 short codes); 2 a code in its own right, answered as written (NDC 11-digit forms). A concept code always wins over an identifier with the same value. A probe for codes that are identifiers says `resolves > 0` as well as `value = ?`: only then does SQLite use the partial index `identifier_code` (the readers' probes do); without it the probe scans every identifier row. The catalog's `by_subject` says which properties' rows are also read by subject (`ix_by_subject`) |
| `record` | relation, subject, seq (order within the relation), target (the field the schema marks `target`, when it is a node), active, fields (JSON array of the other fields in schema order; in a field typed `c` or `n` a JSON number is a node id of this file and a JSON string a code that is not in it) |
| `value_label` | displays of literal values (LOINC CLASSTYPE 1 = Laboratory class) |
| `mapping` | maps to other systems (LOINC part and answer maps, IEEE device codes); `relationship` holds FHIR R4 ConceptMap equivalence codes (`equivalent`, `wider`, `narrower`, `relatedto`, ...), as main's providers report them |
| `resource` | resources the release defines that cannot be derived from its facts (none of the three systems has one; value sets that follow from stored records are not stored) |
| `node_extra` | FHIR extensions of a node, for round trip (none of the three systems has one; package-store files write and read it) |

Index tables (rebuildable):

| table | holds |
|---|---|
| `ix_set` | Roaring bitmaps of concept ids by (kind, property, value, value kind): 1 all, 2 active, 3 leaf, 4 descendants of a concept, 5 property = value (only for properties a filter can name: `filterable = 1`, or a member of a filterable union), 6 has property (every property; for an inverse row, the targets of what it reverses), 7 record members (rows about items count for their concept) |
| `ix_in` | links by target, for the properties with `by_target = 1` (SNOMED CT children in release order, ECL reverse attributes) |
| `ix_by_subject` | identifier rows by subject (subject, property, value), for the properties with `by_subject = 1`: SNOMED CT alternate identifiers, aliases. The builder sets `by_subject = 1` on every identifier property unless the importer says otherwise; RxNorm's atom relationships (`AUI:*`, read only by value) are `by_subject = 0`. Every other identifier read goes by the primary key (property, value, subject) or `identifier_code` |
| `ix_order` | per-concept arrays (little-endian u32) in 1,024-entry blocks 0..k, all full but the last: `rank`, `ids` (the system order, N+1 entries each), `walk` (the whole system in the built-in walk order; `ix.ix_order.walk.reached` in meta), `active` (walk restricted to active concepts, stored only where they are not a prefix of walk: LOINC), `hier_start` / `hier` (LOINC parent and child entries in main's order, where the parent links' seq does not give it) |
| `ix_key` | text keys of nodes (SNOMED CT normal forms) |
| `ix_word` | the text-filter word index per language: word, stem, concept bitmap; the row with word `''` and stem `''` holds per-concept word counts (unsigned 16-bit little-endian by concept id 0..N). Facts in meta `ix.ix_word.*` ("Word index facts") |
| `ix_text_display`, `ix_text_item` | FTS5 trigram indexes over displays and item texts (regex prefilter) |

## Meta keys

**The rule.** `meta` is a closed vocabulary. A reader knows every key listed below and refuses a file
that has any other key, with a message naming the key. The one open namespace is `provenance.`:
those keys are informational, never read, and any of them may appear. A reader checks the value of
every listed key and refuses a malformed value (it does not treat it as absent). The builder runs the
same check (`meta.js` `readFileMeta`) on what it writes.

**`requires`** (JSON list of distinct strings): the features beyond the base format that the file's
content uses. A reader refuses a file whose `requires` names a feature it does not know, with a message
naming it. The known features:

| feature | meaning | written by |
|---|---|---|
| `identifier-text` | every `identifier.value` is TEXT; a reader probes identifiers with text values | every writer, every file (also a file with no identifier rows) |

**Files without `requires`** were written before it existed. A reader accepts them, and for such a file
only (`readFileMeta` is the one place that decides it):

- `integrity`, `ix.ix_word.stemmers` and `ix.ix_word.scope` are absent and not checked; the stored word
  index is used when `ix.ix_word.format` is `text-match/1`;
- `identifier.value` may be INTEGER (a canonical decimal integer) or TEXT; probes bind a canonical
  decimal as INTEGER and anything else as TEXT;
- the retired keys are accepted and ignored: `behaviour.<key>` for every key but `grammar` and
  `filters`, `linkOrder`, `searchTieBreak`, `ix.ix_key.normalForm.stats`.

A file with `requires` carries `integrity`, and `ix.ix_word.stemmers` and `ix.ix_word.scope` whenever it
carries `ix.ix_word.format`. A retired key in such a file is an unknown key (refused).

The keys (any other key outside `provenance.` is refused):

| key | value | present |
|---|---|---|
| `format` | `tx-terminology/1` (checked first) | always |
| `requires` | JSON list of feature names | every file written from now on |
| `integrity` | JSON object ("Integrity facts") | with `requires` |
| `languages` | JSON list of language tags: the served system's item languages, in order of first appearance | always written |
| `displayContexts` | JSON `{"relations": [codes], "preferred": code, "use": {"system", "code"}}` | SNOMED CT |
| `moduleDependencies` | JSON `[[module, dependency, sourceEffectiveTime, targetEffectiveTime]]`, strings | SNOMED CT |
| `edition` | text: the SNOMED CT edition module | SNOMED CT |
| `titles` | JSON object, language -> the system's title in that language | ICD-11 |
| `derived-by-importer` | JSON `[{"table", "name"}]` | when an importer wrote ix rows (kept at an index rebuild) |
| `ix.ix_word.format` | `text-match/1` (another value: the stored word index is not used) | with ix_word rows |
| `ix.ix_word.stemmers` | JSON object: language (primary subtag of every ix_word language) -> stemmer name | with `ix.ix_word.format` (files with `requires`) |
| `ix.ix_word.scope` | `snomed`, `loinc` or `rxnorm`: which names the word index holds | with `ix.ix_word.format` (files with `requires`) |
| `ix.ix_order.walk.reached` | decimal integer: how many concepts the walk reaches | when a walk is stored |
| `behaviour.grammar` | JSON `"snomed"`, `"icd11"`, `"cpt"` or `null` ("Behaviour") | SNOMED CT, ICD-11 MMS and ICF, CPT |
| `behaviour.filters` | JSON `null`, or a list of `{"code", "operator": [...], "values": [...]}` ("Behaviour") | systems that understand only some filters (NDC, CPT) |
| `provenance.*` | anything | informational: importer, builtAt, sources (with sha256), timings, `normalFormStats` (SNOMED CT normal forms) |

## Integrity facts

`meta` `integrity` = JSON `{"items": M, "schema": "<sha256 hex>", "catalog": "<sha256 hex>"}`, written by
the step that finishes a file (the builder's `finishFile`: at the end of `finish()`, or in `vacuumFile()`
after an importer's derived-by-importer rows; `indexes.js <file>` after a rebuild), after every other
table, meta row and ANALYZE. A tool that rewrites a finished file writes it again (`finishFile`).

- `items`: the number of `item` rows. Item ids are exactly N+1 .. N+M (N = `concept_count`).
- `schema`: SHA-256 (lower-case hex) of the UTF-8 text made from
  `SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name`: each row as
  `type TAB name TAB tbl_name TAB sql` (NULL sql as the empty string), rows joined by LF, no trailing LF.
- `catalog`: SHA-256 (lower-case hex) of the UTF-8 text made from these tables in this order:
  `code_system` (ORDER BY cs_id), `meta` (ORDER BY key; leaving out keys that start with `provenance.`
  and the key `integrity`), `property` (ORDER BY id), `property_member` (ORDER BY parent_id, child_id),
  `item_use` (ORDER BY use_id), `value_label` (ORDER BY property_id, value). Each row is the table name,
  TAB, then every column of the table in `PRAGMA table_info` order as SQLite's `quote(column)`, joined
  by `,` (in SQL: `SELECT quote("c1")||','||quote("c2")... FROM t ORDER BY ...`); all rows of all tables
  joined by LF, no trailing LF.

A reader checks a file with `requires` at open (`integrity.js`); each failure refuses the file with a
message naming the check. No check reads more than the catalog tables and a few index pages.

| check | catches |
|---|---|
| 1. the file length equals `page_count * page_size` | truncation, appended bytes |
| 2. `schema` equals the recomputed digest | a changed table, column or index |
| 3. `catalog` equals the recomputed digest | a hand-edited catalog, meta or code_system |
| 4. `min(concept.id) = 1`, `max(concept.id) = N`; concept A (= `active_count`) is active when A > 0, concept A+1 inactive when A < N | concept rows that do not match the counts |
| 5. `min(item.id) = N+1`, `max(item.id) = N+M` (no rows when M = 0) | item rows that do not match `items` |
| 6. `ix_set` kind 1 (property 0, value 0, value kind 0) has `card = N`, kind 2 `card = A` | indexes rebuilt from other facts |

## Word index facts

- `ix.ix_word.scope` names which names the word index holds (a reader's text search for the system
  reads the same names, `text-index.js` `eachSearchName`):
  - `snomed`: the active items of the served system that are designations (kind 0, or a use), each in
    its language's primary subtag (NULL language: the code system's default language); with the
    per-concept counts row;
  - `loinc`: every concept display (as `en`) and every item of the served system whose use is not
    RELATEDNAMES2 and whose text is not empty, each in its primary subtag (NULL: the default language);
  - `rxnorm`: every item of the concepts that have a SUPPRESS literal, as `en`.
- `ix.ix_word.stemmers`: for every language of the word index, the stemmer that made its `stem`
  column. Names: `none` (stem = word); `natural:<Class>` for a stemmer class of the `natural` package
  (this server's: `natural:PorterStemmer` for en, `natural:PorterStemmerDe`, `...Es`, `...Fa`, `...Fr`,
  `natural:StemmerId`, `...It`, `...No` (nb, nn, no), `...Nl`, `...Pt`, `...Ru`, `...Sv`, `...Uk`;
  `tx/library/text-match.js` `stemmerName`); another writer may record `snowball:<algorithm>` for a
  Snowball algorithm (`snowball:german`, `spanish`, ...).
- A reader uses the stored word index only when `ix.ix_word.format` is `text-match/1` and, in a file
  with `requires`, `ix.ix_word.scope` is the scope its text search reads for the system and every
  entry of `ix.ix_word.stemmers` (and every language of the index) names the reader's own stemmer for
  that language: otherwise a stored stem may not equal the query's stem, and a match would be
  missed. Otherwise it builds the index in memory on the first search (`store.js` `wordIndexState`).
- The counts row (word `''`, stem `''`): per concept id 0..N an unsigned 16-bit count,
  little-endian, so `length(ids) = 2 * (N + 1)`. Written and read little-endian on every host (files
  without `requires` were written in host order on little-endian hosts: the same bytes).

## Contracts

What every file keeps, and which of them the builder checks before it finishes a file
(`builder.js` `checkContracts`, after the derived-by-importer rows; a broken one throws `contract: ...`):

| contract | checked by the builder |
|---|---|
| concept ids are exactly 1..N, N = `concept_count`; concepts 1..A active, A+1..N inactive | yes |
| item ids are exactly N+1..N+M, in one id space with concepts | yes |
| at most one property with `subsumption = 1` (the hierarchy) | yes |
| at most one `ordered = 1` link property (the list property) | yes |
| codes are unique per system and matched exactly (binary, case-sensitive) | yes (the unique index `concept_code`) |
| `identifier.value` is TEXT | yes |
| `ix_set` kinds 1, 2, 3 have property_id 0, value 0, value_kind 0; kinds 6 and 7 value 0, value_kind 0; kind 4 value_kind 1 | yes |
| a kind 4 set (the descendants of the concept `value`) does not contain `value` | yes (every kind 4 set decoded) |
| `ix_set` bitmaps hold concept ids only (1..N) | yes (kinds 1, 2 and 4 decoded; kinds 1 and 2 have N and A members) |
| `ix_in` holds exactly the links of the `by_target = 1` properties; `ix_by_subject` exactly the identifier rows of the `by_subject = 1` properties | yes (row counts) |
| `ix_order` arrays: little-endian u32, blocks 0..k of 1,024 entries, all full but the last; `rank` and `ids` have N+1 entries; `walk` and `active` at most N; `ix.ix_order.walk.reached` at most the walk's length | yes |
| the `ix_word` counts row is 2*(N+1) bytes; every `ix_word` language has an `ix.ix_word.stemmers` entry | yes |
| a record's `fields` is a JSON array in the order of the relation's non-target fields (positional) | stated (not checked: it needs a JSON parse of every record row) |
| a record with no `target_id` whose relation has a target field holds the target value as the last element of `fields` | stated (not checked, as above) |
| ancestors are numbered before descendants | not a contract (no reader relies on it; the builder numbers them so for compact sets) |
| the secondary indexes of the schema exist; `sqlite_stat1` exists, `sqlite_stat4` does not | yes |
| meta follows "Meta keys" (keys, values, `requires`) | yes (the builder runs the reader's meta check) |

## Behaviour

Two `behaviour.*` keys remain, both facts about the content:

| key | values | meaning |
|---|---|---|
| `grammar` | `"snomed"`, `"icd11"`, `"cpt"`, `null` | the grammar of the system's codes. `"snomed"`: codes are SNOMED CT expressions and ECL applies (this server serves the file with the SNOMED CT provider); `"icd11"`: codes may be ICD-11 postcoordinated expressions over the `postcoordinationAxis` / `postcoordinationRoot` records; `"cpt"`: codes may be written `<code>:<modifier>[:<modifier>...]`, the modifier rules being the grammar's (the reader's), not data in the file; absent or `null`: plain codes. A reader that does not implement a file's grammar refuses the file: this server refuses `"icd11"` and `"cpt"` |
| `filters` | `null` (absent), or a list of `{"code", "operator": [...], "values": [...]}` | the only filters the system understands, as FHIR CodeSystem.filter. `operator` lists FHIR filter operators (at least one); `values` (optional) the only values a filter accepts (each item of an `in` list). `code` is a catalog property, `inactive` (concept status: `= true` the inactive concepts, `= false` the active ones), or a filter the file's grammar defines (the CPT grammar: `modified`, operator `=`, values `true` / `false`: `true` selects no stored concept and leaves the selection open, `false` selects every concept). Any other filter, operator or value is FILTER_NOT_UNDERSTOOD. A reader that serves such a file must apply the list; this server does not, and refuses a file that carries one (a file it serves, of any system, could otherwise answer filters the system does not understand) |

Retired keys (they told a server how to present the system; this server keeps each rule in code, by
system). A file without `requires` may still carry them (with the values below); they are ignored.

| retired key | where the rule is now |
|---|---|
| `expansionOrder` | `dialects.js` `expansionOrder`: SNOMED CT `stored-self-first`; LOINC and RxNorm `stored`; any other system `stored` when the file has an `ix_order` `rank` (the content fact), else `ids` |
| `lookupName`, `description` | `dialects.js`: LOINC lookup name the title, description the name; RxNorm and others lookup name the name, description the title; SNOMED CT: the SNOMED CT provider (`snomed.js`) |
| `versionAlgorithm` | `dialects.js`: LOINC `natural`, RxNorm `date`, others none; SNOMED CT `url` (`snomed.js`) |
| `designationUses` | `dialects.js`: RxNorm `drop` (no designation reports its use) |
| `distinctDesignationTexts` | `dialects.js`: RxNorm (each atom text once) |
| `lookupSkipsMixedLinks` | `store.js`: grammar `snomed` (a `both` attribute's links are not read where no property is named) |
| `aliasProperty`, `aliasExtension`, `preferredForLanguage`, `aliasLiterals` | not used by this server (systems it does not serve from a file) |

`linkOrder`, `searchTieBreak` and `ix.ix_key.normalForm.stats` (now `provenance.normalFormStats`) are
retired the same way.

Per property: `filter_ops` (JSON list of the operators a filter on it accepts; RxNorm TTY, STY, SAB
and the relationships: `=`, `in`) and `report` (`named`: $lookup returns it only when asked for;
`always`: also on expansions; NULL: the server's rule; none of the three systems sets it; ICD-11 files
set `named` on `child`, `browserUrl` and `residual`, and `always` on `classificationCode` in MMS and ICF;
NDC files `named` on `kind`).

## Removed columns

`property.n_rows`, `property.target_kind`, `code_system.release_date`, `code_system.hierarchy_meaning`
and `code_system.case_sensitive` are not in the schema any more (no reader used them; codes are always
case-sensitive: matched exactly). Files that have them still open: readers read columns by name.
Kept: `property.by_subject` (it says which identifier rows `ix_by_subject` holds; the index builder
reads it at every rebuild) and the table `node_extra` (as it is).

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
then numbers the concepts, writes the fact tables in key order, builds the indexes, finishes the
file (checks the contracts, writes `integrity`) and VACUUMs.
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
