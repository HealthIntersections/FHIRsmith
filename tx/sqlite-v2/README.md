# sqlite-v2: terminology files (tx-terminology/1, revision fhir-reading)

A terminology file holds one code system version in one SQLite file. The importers in
`tx/importers/` write it; the providers in `tx/sqlite-v2/` serve it. The schema is
`tx/importers/sqlite-v2/schema.sql`.

This document is the format. It describes the revision named `fhir-reading`: every file of it says
`format` = `tx-terminology/1`, `PRAGMA user_version = 1`, and `requires` =
`["identifier-text", "fhir-reading"]`. Files written before it are refused (see "Identification").

RxNorm is served only this way. Its earlier provider (`tx/cs/cs-rxnorm.js`) and importer
(`tx/importers/import-rxnorm.module.js`, with `rxnorm-text-index.js`) were removed once
`rxnorm-v2` was live (Dec 2026). The comments here that say "as cs-rxnorm.js" describe the
behaviour that was carried over from it (git history has the file). The tests that compared the
two now compare sqlite-v2 with that provider's answers, recorded before it was removed
(`tests/data/rxnorm-v1-answers.json`).

## Layers

Each fact in a file belongs to one of four layers.

| layer | what it is | where | who writes it | can a tool rebuild it |
|---|---|---|---|---|
| source material | what the release says, under the release's own names and values | `concept` (id, code), `item`, `link`, `literal`, `identifier`, `record`, `mapping`, `value_label`, `code_system`, `resource`, `node_extra` | importer | no |
| the FHIR reading | how the source material maps to FHIR notions, one place per notion, the same shape for every terminology | `property` (reporting columns), `item_use`, `filter`, meta `conceptStatus`, `expansionLimits`, `order`, `search`, `version`, `implicitValueSets`, `implicitMaps`, `grammar`, `compatibility`, `codeLink` | importer | no |
| derived | computed from the two layers above | `concept.active` (when `conceptStatus` gives any value the meaning `inactive`), `concept.display`, `item.rank`, the concept numbering (active first), every `ix_*` table | importer and index builder | yes |
| named procedures | what needs an algorithm, named in the file | `grammar` values, the text-match rules (`ix.ix_word.format`), stemmer names | reader code | n/a |

A reader has general rules only. It has no table, fallback or branch keyed on a code system's
URI or name: what differs between terminologies is in the file. A reader obeys every key and
column it accepts, or refuses the file.

The FHIR reading maps these FHIR notions:

| FHIR notion | where the file maps it | maps from |
|---|---|---|
| concept status (`inactive`, `deprecated`, `notSelectable`, and `unlisted`) | meta `conceptStatus` | values of a source literal |
| `CodeSystem.property` and how `$lookup` / expansions report it | `property` rows | source properties |
| `designation.use`, which names are displays | `item_use` rows | the source's kinds of name |
| `CodeSystem.filter` | `filter` rows | source properties, the hierarchy, the display |
| version matching, answer order, text search, expansion limits, implicit value sets and maps, code links | one meta key each | |
| an upstream provider's answer where it differs from FHIR | meta `compatibility` | |

## The model

- **Nodes.** Concepts have ids 1..N, active ones first. Items (terms, descriptions, atoms,
  definitions) hang under a concept and have ids above N. Both share one id space, so a statement
  can be about either, and a set of concepts is a dense bitmap.
- **Statements** come in four shapes. The shape follows from the structure of the fact, not from the
  terminology:

  | shape | table | read | examples |
  |---|---|---|---|
  | subject -> node | `link` | by subject; by target through `ix_in` | SNOMED CT relationships, LOINC parts and answer lists (ordered), RxNorm RELA, ancestor pairs |
  | subject -> value | `literal` | by subject; sets in `ix_set` | concrete values, TTY, STATUS, effectiveTime |
  | value -> subject | `identifier` | by value; by subject through `ix_by_subject` (rows with `by_subject = 1`) | SNOMED CT alternate identifiers, ICD-11 short codes, NDC 11-digit forms |
  | n-ary row about a subject | `record` | by relation, then subject | every SNOMED CT reference set, language reference sets included |

  Two-column facts are `link` or `literal`; anything with more columns, or several rows per pair, is
  a `record`. A property can have both links and literals (shape `both`).
- **The catalog** (`property`) has one row per source property, reference set, identifier scheme
  and relation, plus rows that exist only in the FHIR reading (shapes `item-use`, `mapping`,
  `reading`). It says where the rows are (shape, `inverse_of`, unions through `property_member`,
  `closure_from`, `ordered`, `by_target`, `by_subject`, a record's field schema) and how the
  property is reported (below). Readers never probe tables to find out.
- **Facts and indexes.** The `ix_*` tables are derived and can be dropped and rebuilt from the facts
  (`tx/importers/sqlite-v2/indexes.js`; `verify-indexes.js` checks a file). A few index rows need
  terminology logic (SNOMED CT normal forms, the SNOMED CT walk, LOINC's key order): the importer
  writes those and lists them in meta `derived-by-importer`.
- **Statistics.** A file carries `sqlite_stat1` and no `sqlite_stat4`: with stat4 SQLite re-plans a
  `col = ?` statement on every bind. Readers never run `ANALYZE` or `PRAGMA optimize`.

## Identification

- meta `format` = `tx-terminology/1`, `PRAGMA user_version = 1`.
- meta `complete` = `true`: the last row written to a file, by the step that finishes it (`builder.js`
  `finishFile`, after every table, meta row, index and ANALYZE, after `integrity`). A reader refuses
  a file without it: `<file> is an incomplete terminology file (meta complete is missing: its import or
  index build did not finish): re-import it with tx-import`. Dropping the indexes
  (`indexes.js --drop-only`) removes it, and rebuilding them writes it again.
- meta `requires` (JSON list) names the features a reader must understand. A reader refuses a file
  that requires a feature it does not know, and says which. This revision's files require exactly
  two:

  | feature | meaning |
  |---|---|
  | `identifier-text` | `identifier.value` (and `ix_by_subject.value`) is declared `TEXT`: every value is text. A reader binds identifier probes as text, lists passed through `json_each` included. |
  | `fhir-reading` | the file has the tables, columns and meta keys of this document, and none of the earlier revision's. |

- A file whose `requires` lacks `fhir-reading` is refused: `<file>: a terminology file written
  before the fhir-reading revision; re-import it with the importers (tx-import), or upgrade it`.
  There is no reading of the earlier keys.
- A file of this revision with any meta key starting `behaviour.`, or `linkOrder`,
  `searchTieBreak`, `propertyUris`, `ix.ix_word.names`, or with a `property` column `filterable`,
  `filter_ops`, `report`, `reported_as`, `named_links`, `name_any_case`, `value_any_case`,
  `default_value`, `match_display`, `selects_members`, `n_rows`, `target_kind`, or an `item_use`
  column `reported_as`, is refused: that is a writer's mistake.
- A reader ignores a meta key it does not know. A known key with a malformed value refuses the file,
  naming key and value. `provenance.*` is free-form and never read, with one exception that decides
  nothing: `provenance.fhirsmith`, the FHIRsmith release whose importers wrote the file (the builder
  writes it, from 1.2.0), is quoted in the message when a server refuses the file as one to import
  again. Whether a file can be read is decided by `format` and `requires`, never by that version.
- A reader that does not implement a value this document allows (a `grammar` it has no code for, a
  `compatibility` member, ...) refuses the file and names the key and value. It never reads the file
  with that key ignored.
- A builder checks every key it writes against its own list and refuses to finish a file with a key
  it does not know.

## Tables

Fact tables:

| table | holds |
|---|---|
| `code_system` | the served system (`served = 1`; other rows only for sources that contribute items): uri, version, name, title, description, `release_date`, content, `case_sensitive`, `hierarchy_meaning` (CodeSystem.hierarchyMeaning; a value other than `is-a` makes `$subsumes` refuse, as upstream does), `default_language`, `compositional` (codes may be expressions: no expansion is closed), counts, `resource` (a CodeSystem resource without concepts: the id a server serves the system under is `resource.id` as it is, its catalog name `resource.name`, else `name`; `resource.copyright` is what `compatibility.lookupListsCopyright` lists) |
| `meta` | key -> text: the format, `requires`, release facts with no column, the FHIR reading's keys, facts about indexes (`ix.*`), `provenance.*` (importer, sources with sha256, timings; for SNOMED CT, `provenance.license`, the license the edition is distributed under; a reader doesn't load `provenance.*`) |
| `concept` | id, code, active (see "Concept status"), display (derived by the importer) |
| `item` | id (> N), concept, kind (0 term, 1 definition), external id (description SCTID, RXAUI: INTEGER when a canonical decimal integer, else TEXT), language, use (`item_use`), text, active, preferred (the source's own flag), rank (derived display order). A definition is a designation too only when it has a use |
| `item_use` | the kinds of name (below) |
| `property`, `property_member` | the catalog (below); a union property's members |
| `filter` | the filters the system understands (below) |
| `link` | subject, property, role group, target, active, seq (source order) |
| `literal` | subject, property, role group, value, active, seq (source order among the subject's values of the property; NULL as 0; read only through `order.literals` `stored`, so a file written before the column is read as before) |
| `identifier` | property (the scheme), value (text), subject, `resolves`: 0 not a code; 1 an alias, accepted as a code and answered with the subject's own code (ICD-11 short codes); 2 a code in its own right, answered as written (NDC 11-digit forms). A concept code always wins. A probe for codes that are identifiers says `resolves > 0` as well as `value = ?` (the partial index `identifier_code`) |
| `record` | relation, subject, seq, target (the field the schema marks `target`, when it is a node), active, fields (JSON array of the other fields in schema order; in a field typed `c` or `n` a number is a node id of this file, a string a code that is not in it) |
| `value_label` | displays of literal values (LOINC CLASSTYPE `1` = `Laboratory class`) |
| `mapping` | maps to other systems: concept, `property_id` (the `mapping`-shape row that reports it in `$lookup`; NULL: not reported), system, version, code, display, `relationship` (FHIR R4 ConceptMap equivalence: `equivalent`, `wider`, `narrower`, `relatedto`, ...); secondary index `mapping_system_code` on `(system, code)` for reverse lookups |
| `resource` | resources the release defines that cannot be derived from its facts |
| `node_extra` | FHIR extensions of a node, for round trip |

Index tables (rebuildable):

| table | holds |
|---|---|
| `ix_set` | Roaring bitmaps of concept ids by (kind, property, value, value kind): 1 all, 2 active, 3 leaf, 4 descendants of a concept, 5 property = value, 6 has property (for an inverse row: the targets of what it reverses), 7 record members. Kind 5 sets exist for: the properties a `filter` row reads by code (the members of a union it reads too; a `{1}` row: every link, literal, both, union or identifier row whose code its capture group matches), the literals a `where_literal` names, the `refinable` properties, the hierarchy property (`subsumption = 1`: its sets are each concept's children, for `child-of` and the hierarchy walk), the literal property of `search.candidates.hasLiteral`, and the properties `conceptStatus` names. A closure source (LOINC `ancestor`) has none: its pairs are the kind 4 sets |
| `ix_in` | links by target, for the properties with `by_target = 1` (`seq`: `link.seq`, or 0) |
| `ix_by_subject` | identifier rows by subject, for the properties with `by_subject = 1` |
| `ix_order` | per-concept arrays in 1,024-entry blocks (little-endian u32): `rank`, `ids` (the stored order), `walk` (the whole system in the stored walk order; `ix.ix_order.walk.reached` in meta), `active` |
| `ix_key` | text keys of nodes (SNOMED CT normal forms) |
| `ix_word` | the text-search word index per language over the names `search.names` selects: word, stem, concept bitmap; with `search.shortlist`, the row with word `''` holds per-concept distinct-word counts (unsigned 16-bit little-endian, `2 * (N + 1)` bytes) |
| `ix_text_display`, `ix_text_item` | FTS5 trigram indexes over displays and item texts (regex prefilter) |

## property: the catalog

One row per source property, relation and identifier scheme, under the source's name (`code`), plus
rows that exist only to report something (shapes `item-use`, `mapping`, `reading`).

| column | values | NULL / default | meaning |
|---|---|---|---|
| `code` | text | required | the source's name (`116680003`, `STATUS`, `TTY`) |
| `fhir_code` | text | `code` | the name it is reported under and asked for by (SNOMED CT `116680003` is reported as `parent`) |
| `also_asked_as` | JSON list of names | `[]` | further names a `$lookup` or expansion request may use for it (SNOMED CT `moduleId` also as `module`); never a filter name |
| `uri`, `display` | text | none | `CodeSystem.property.uri` / `description`; `display` is also the `code-display` part (below) |
| `shape` | `link`, `literal`, `both`, `identifier`, `record`, `union`, `item-use`, `mapping`, `reading` | required | where its values are |
| `role` | `language`, `status` | none | `language`: a relation on items that ranks displays (SNOMED CT language reference sets); `status`: the literal that holds the status text (at most one row) |
| `fhir_type` | FHIR type | `code` | `CodeSystem.property.type`; a literal without a `presentation` is reported in this type (`dateTime`: an 8-digit `YYYYMMDD` as `YYYY-MM-DD`; `date` (OMOP) as a `dateTime`: a concept property has no date value) |
| `lookup` | `default`, `named`, `never` | `default` | `$lookup`: listed with no `property` parameter (`default`), only when asked for by name or `*` (`named`), not at all (`never`) |
| `expansion` | `asked`, `always`, `never` | `asked` | expansion rows: when asked for by name or `*`, on every row, or never |
| `lookup_rank` | integer >= 0 | after every ranked row | its place among the properties `$lookup` lists |
| `expansion_rank` | integer >= 0 | after the ranked rows | its place in an expansion that asks for `*` |
| `true_value` | text | none | reported as a boolean: true when the value (a link's target code, a literal's value) equals this (SNOMED CT `definitionStatusId` -> `sufficientlyDefined` true for `900000000000073002`) |
| `presentation` | JSON `{value?: code, string, display, coding; parts?: [description, code-display, partCode, equivalence, version]}` | none | the value's form and extra parts: `description` the target's display (or a literal's `value_label`), `code-display` what the property is called (`display`, else the display of the concept whose code is the property's code, else the code), `partCode` the target's code; on a `mapping` row only: `equivalence` (each value carries the subproperty `equivalence`, the row's `mapping.relationship`), `version` (the Coding carries `mapping.version` when the row has one) |
| `value_system` | a system URI | none | an identifier scheme's values are codes of this system (reported as a Coding) |
| `internal` | 0, 1 | 0 | 1: storage only (RxNorm `has_precise_ingredient@RN`, `AUI:has_ingredient`); never reported or declared, and never a filter's name (a filter row may read it) |
| `alias_parameter`, `alias_extension`, `alias_literals` | text / JSON | none | identifier rows only: how a code read through an alias identifier is reported (ICD-11, NDC); see "Alternate codes" |
| structural columns | `concept_id`, `subject_kind`, `subsumption`, `closure_from`, `refinable`, `wildcard`, `inverse_of`, `by_target`, `by_subject`, `ordered`, `fields` | | the hierarchy (`subsumption = 1`, at most one row), explicit ancestor pairs (`closure_from`), ECL attributes (`refinable`, `wildcard`), virtual inverse rows (`inverse_of`), an ordered list property (`ordered = 1`, at most one link row), record field schemas |

The three shapes without rows of their own:

- `item-use`: the values are the texts of the active items whose use has `item_use.as_property` =
  this row's `code`, each with its language, in item rank then id order. Example: LOINC
  `RELATEDNAMES2`, so `$lookup` of `2160-0` lists `{"code": "RELATEDNAMES2", "value": "Creat; ...", "language": "en-US"}` and no such designation.
- `mapping`: the values are the `mapping` rows whose `property_id` is this row, each a Coding
  (`system`, `code`, `display`), ordered by system then code; with the `presentation` part `version`
  the Coding carries the row's `version` when it has one, with the part `equivalence` each value
  carries the subproperty `equivalence`. Example: LOINC `sct` (12 such rows, one per implicit map key,
  each with both parts).
- `reading`: a FHIR status property computed from `conceptStatus` (`code` `inactive`, `deprecated`
  or `notSelectable`, `fhir_type` `boolean`): `true` when the concept has that meaning, no value
  otherwise (ICD-11 `notSelectable`).

## item_use: kinds of name

| column | meaning |
|---|---|
| `system`, `code`, `display` | the use's Coding, as a designation reports it |
| `role` | `fsn`, `synonym` (SNOMED CT description types: the `display regex` filter reads these designations), `display` (the use's texts are accepted as a display by `$validate-code`; LOINC `LONG_COMMON_NAME`, `SHORTNAME`, `LinguisticVariantDisplayName`); NULL: none |
| `as_property` | the code of an `item-use` property row: the items of this use are that property's values, not designations (LOINC `RELATEDNAMES2`); at most one use per row |
| `language_display_rank` | the use gives the display in a requested language, in this order (LOINC `LONG_COMMON_NAME` 1, `SHORTNAME` 2, `DisplayName` 3; see "Display in a requested language") |

## filter: the filters a system understands

`CodeSystem.filter`, complete: a filter that no row understands is `FILTER_NOT_UNDERSTOOD` (422,
`The filter "{name} {op} {value}" is not understood or supported`). Filter names never come from
`property.also_asked_as`.

| column | values | NULL / default | meaning |
|---|---|---|---|
| `id` | integer | | the order `CodeSystem.filter` lists them in |
| `code` | text | | the filter's name (exactly one of `code`, `code_pattern`) |
| `code_pattern` | regular expression | | a name matching it in full; group 1 is the capture `{1}` (SNOMED CT `^([0-9]{6,18})$`: an attribute named by its id) |
| `code_any_case` | 0, 1 | 0 | the name may be written in any case (RxNorm `tty`) |
| `description` | text | | `CodeSystem.filter.description` |
| `operators` | JSON list of FHIR filter operators, and `of` | required | the operators this row takes; two rows with one `code` have disjoint operators (LOINC `answers-for`), or share operators other than `exists` and have value prefixes no value has both of (neither starts with the other; RxNorm `CUI:` and `AUI:`). `of` is no filter operator: it offers VCL `of` and set-valued `in` on the row (below); a filter with the operator `of` is never understood by it |
| `reads` | JSON string or list | required | what the filter selects by (below); a list is the union |
| `allowed_values` | JSON list, or `"codes"` | any value | the only values accepted; `"codes"`: every value must be a code of the file |
| `value_prefix` | text | none | every value starts with this, removed before matching (RxNorm `CUI:`). Rows of one name that share an operator: each value is read by the row whose prefix it has (RxNorm `has_ingredient = AUI:828` by the `AUI:` row) |
| `value_case` | `any`, `exact` | `any` | a value matches a stored literal ignoring case, or exactly |
| `value_as_display` | 0, 1 | 0 | a value may also be a link target's display, or a literal's value label (ignoring case) |
| `where_literal` | JSON `{literal property: value}` | none | the selection is also cut to concepts with each value (exact) |
| `then_link` | a link property code | none | the result is the targets of these links from what was read, in the order of what was read, then `link.seq` |

Values: `in` / `not-in` take a comma-separated list (items trimmed, empty ones dropped; at least one
must remain); every other operator one non-empty value; `exists` takes `true` or `false`. For the operators
other than `exists`, a value outside `allowed_values`, or without the `value_prefix`, is not understood;
where several rows take the name and operator, a value with none of their prefixes is not understood,
and `in` (`not-in`) is the union of (the listed concepts minus) each row's selection of its values.

What a row reads, for one value x (`in`: the union over the values; `not-in`: the listed concepts
minus the `in` selection; every selection is cut to the listed concepts, see "Concept status"):

| `reads` | `=` | `exists` | `regex` (whole text, case-sensitive) | hierarchy operators |
|---|---|---|---|---|
| a link, union or inverse property | concepts with a link to the concept coded x (with `value_as_display`, else to the concepts whose display is x, ignoring case) | with / without a link | the targets' displays | |
| a closure source (`closure_from` of the hierarchy) | the strict descendants of x (its pairs are the descendants sets) | | | |
| a literal property | concepts whose value is x (by `value_case`; labels with `value_as_display`; FHIR search prefixes `ge5` on integer, decimal, dateTime) | with / without a value | the stored values, or their labels where the property has `value_label` rows | |
| a `both` property | a code of the file: as a link; else as a literal | | | |
| an identifier property, or a union of identifier properties | the subjects of its identifiers whose value is x (a union: of each member's) | with / without an identifier of the scheme (not a union) | | |
| `concept` | the concept x (`in`: a concept that defines a record relation contributes its members, none when it has no active ones; one whose relation has role `language`, whose members are items, is refused: 400 `invalid`, or the grammar's own error (`snomed`: 422 `SNOMED_REFSET_NOT_CONCEPTS`, as main)) | | the code | `is-a`, `descendent-of`, `is-not-a`, `descendent-leaf`, `child-of`, `generalizes` by the hierarchy |
| `inactive` | `true`: inactive concepts; `false`: active ones | | | |
| `display` | `concept.display` is x | | `concept.display` | |
| `designations` | | | an active designation whose use has role `fsn` or `synonym`, in the text-search language | |
| `grammar` | what the grammar defines (SNOMED CT `constraint` = ECL, `expressions`) | | | |
| `{1}` | as the property whose code is the captured text; none, or another shape: nothing | | | |

An unknown concept x on a `concept` row selects nothing (the server's expansion notes it), unless the
grammar makes it an error.

`then_link` order: a row whose `reads` names a property (LOINC `answers-for`) lists the concepts it
read in `order.expansion` order, each one's links by `link.seq`, a target reached twice once, at its
first place; a row that reads `concept` alone (LOINC `LIST`) lists its selection in the order of any
other selection (LOINC: the stored rank, as cs-loinc.js's `LIST =`); the `enumerate` of an implicit
value set lists the list's targets in `link.seq` order.

VCL `of` and set-valued `in` are offered for a row whose `operators` contain `in` or `of` and whose
`reads` is one property code (link, union, literal, both), `{1}` or `concept`; nothing else. A row whose
only operator is `of` names no filter and is not listed in a generated `CodeSystem.filter`, which lists
one `filter` per row with `code`, its operators without `of`. (The JS server hands VCL `of` to the code
system as the filter `=` with the R6 operator extension, which it does not read: VCL `of` is not
implemented by this server.)

Example, LOINC (`answers-for` as two rows):

```
code         operators          reads                      other
answers-for  ["=","in"]         ["concept","answers-for"]  then_link Answer
answers-for  ["regex","exists"] "answers-for"              value_as_display 1
STATUS       ["=","exists"]     "STATUS"                   allowed_values ["ACTIVE","DEPRECATED",...]
LIST         ["="]              "concept"                  allowed_values "codes", then_link Answer
```

`answers-for = LL6136-7` reads the list itself and the lists that answer it, then their `Answer`
links: the list's answers in their sequence. `STATUS = Active` (not one of the allowed values) is not
understood, and neither is `refset = LL6136-7` (no row has that name; upstream's LOINC provider has no
such filter, so a list's answers are asked for with `LIST` or `answers-for`).

## Meta keys

Every value below is JSON. An absent key has the default.

| key | default | section |
|---|---|---|
| `conceptStatus` | `[]` | Concept status |
| `expansionLimits` | `{}` | Expansion limits |
| `order` | `{}`: each member its default | Order |
| `search` | absent: no text search | Text search |
| `version` | `{"match": "exact"}` | Versions |
| `implicitValueSets` | `[]` | Implicit value sets |
| `implicitMaps` | `{}` | Implicit maps |
| `grammar` | absent: plain codes | Grammar |
| `compatibility` | `{}` | Compatibility |
| `codeLink` | absent: no link | Code links |

Release facts and facts about indexes:

| key | value | meaning |
|---|---|---|
| `languages` | JSON list of tags | the languages of the served system's items |
| `displayContexts` | JSON `{relations, preferred, use}` | the language relations that rank displays (SNOMED CT; read by the `snomed` grammar) |
| `moduleDependencies` | JSON list of `[module, target module, effective time, target effective time]` | SNOMED CT module dependencies |
| `edition` | text | the SNOMED CT edition (module id) |
| `titles` | JSON object, language -> title | the system's title per language |
| `derived-by-importer` | JSON list of `{table, name}` | index rows the importer writes (`ix_order` arrays, `ix_key` normal forms) |
| `integrity` | JSON `{items, schema, catalog}` | facts a tool checks on request (below) |
| `complete` | `true` (text) | the file is finished (see "Identification"); written last |
| `ix.ix_word.format` | text | the word index's rules (`text-match/1`) |
| `ix.ix_word.stemmers` | JSON object, language -> stemmer name | the stemmer that made each language's `stem` column |
| `ix.ix_set.hierarchyIsTree` | `true` or `false` | whether no concept has more than one active link of the hierarchy property; exactly where the file has a hierarchy. An expansion nests only a tree ("Expansions") |
| `ix.ix_order.<name>.reached` | decimal integer | how many concepts a stored walk reaches |
| `ix.ix_key.<name>.stats` | JSON | informational (SNOMED CT normal forms written, failed, seconds) |

## Concept status

```json
"conceptStatus": [{"property": "<literal property code>", "values": {"<source value>": ["<meaning>", ...]}}]
```

Each entry names a literal property; each listed value has meanings: `inactive`, `deprecated`,
`notSelectable` (FHIR's concept properties) and `unlisted`. A value not listed means nothing; a
concept without a row of the property gets nothing from that entry. At most one entry per property.

A concept's **readings** are the meanings of the values of its rows of each entry's property, minus
those `compatibility.statusReadingsIgnored` lists.

- **inactive**: `concept.active = 0`. When some entry gives a value the meaning `inactive`, the
  writer stores `concept.active = 0` for exactly the concepts whose readings contain it (derived:
  after an edit of `conceptStatus` or `statusReadingsIgnored` the file is rebuilt, which renumbers
  the concepts, active first). Otherwise `concept.active` is source material (SNOMED CT's RF2 flag).
- **deprecated**: the readings contain `deprecated` and the concept is not inactive.
- **notSelectable**: the readings contain it. It is the concept's `abstract` in `$lookup` and
  `$validate-code`; `excludeNotForUI` leaves it out.
- **unlisted**: the readings contain it. The concept is found by `$lookup`, by `$validate-code`
  against the code system, and by a compose include that lists it by code. It is never in an
  include of the whole system in `$expand`, a filtered include, a count of the system's concepts, a
  hierarchy walk, or a text search.
- **Status text**: the value of the concept's `role = 'status'` literal as stored when it has one
  (LOINC `ACTIVE` included); else `inactive` for an inactive concept; else none. Where an operation
  reports it is the operation's rule, not the file's: an expansion row's `status` is the status text
  unless it is `active` (ignoring case), and `deprecated` when none is reported and the concept is
  deprecated; `$validate-code` reports it as `status` for an inactive concept unless it is
  `inactive`, and the `INACTIVE_CONCEPT_FOUND` text names it.

Examples:

```json
// LOINC: DISCOURAGED is inactive, DEPRECATED inactive and deprecated
[{"property": "STATUS", "values": {"DISCOURAGED": ["inactive"], "DEPRECATED": ["inactive", "deprecated"]}}]
// (a file that keeps DEPRECATED active would add
//  "compatibility": {"statusReadingsIgnored": [{"property": "STATUS", "values": {"DEPRECATED": ["inactive"]}}]})

// RxNorm: obsolete concepts are inactive; archived ones (only in RXNATOMARCHIVE) also unlisted
[{"property": "status", "values": {"obsolete": ["inactive"], "archived": ["inactive", "deprecated", "unlisted"]}}]

// ICD-11 MMS: blocks, chapters and windows cannot be selected
[{"property": "classKind", "values": {"block": ["notSelectable"], "chapter": ["notSelectable"], "window": ["notSelectable"]}}]
```

What LOINC's entry makes a server answer: `$validate-code` of `101155-0` (STATUS `DISCOURAGED`,
stored inactive) returns `inactive` true and `status` `DISCOURAGED`; `14320-6` (STATUS
`DEPRECATED`) is stored inactive too, as are all 6,018 DEPRECATED concepts of LOINC 2.83.
The earlier LOINC provider treated only DISCOURAGED as inactive; files built before this were
given the `statusReadingsIgnored` member above to match it, and the importer no longer sets it.

## Designations and display

**The designation list** of a concept: its items with `kind = 0` or a use, whose use has no
`as_property`, in item `rank` order (NULL last), then item id; active and inactive (an inactive item is
listed with status inactive and is a retired display for `$validate-code`). Each designation has the
item's text and language, and as use the use's Coding (with `compatibility.designationUse` `source`,
the default), else `preferredForLanguage`
(`http://terminology.hl7.org/CodeSystem/hl7TermMaintInfra`) for an item with `preferred = 1`, else
none.

**The display designation**: `concept.display`, use none in the list (`preferredForLanguage` where a
designation needs one), language `code_system.default_language`, else `en`. No item is consulted: an
item equal to the display may be in another language (LOINC 2.83 part LP7786-9 "CHEM" has a `cs-CZ`
PartName equal to its display; upstream answers `en-US`). On the built files: `en-US` for LOINC,
RxNorm and SNOMED CT, `en` for UNII, CPT, NDC, OMOP and ICD-11.

The list is the display designation, then every designation, as for a CodeSystem resource
(cs-cs.js), but for one that is the display designation: an active item whose text is the display,
in the display designation's language, reported as `preferredForLanguage`, is not listed again
(the item stays for search: ICD-11's English title, CPT's first designation row, NDC's one item).
A designation with the same text as the display that differs in language, use or status, or one
with the same text as another designation, is still listed.
Without it, a request with no language would get the first designation as its display, whatever
its language. A grammar may list designations itself: SNOMED CT's display is one of its
descriptions, chosen by language reference set (`displayContexts`), so it lists no display
designation.

**Definitions**: the text of the concept's first `kind = 1` item with `preferred = 1`, unless
`compatibility.lookupOmitsTextDefinitions`.

**Display in a requested language**: `concept.display` is the display. When the request asks for
display languages, some use has `language_display_rank`, and a requested language is not the
display designation's (by primary subtag): the candidates are the display designation, then the
items whose use has `language_display_rank`, in that rank. For exact matching, then by primary
subtag, for each requested language in order, the first candidate in that language is the display.
Example: LOINC `$lookup` of `2160-0` with `displayLanguage=de` returns the German
`LONG_COMMON_NAME` item where there is one. A grammar may rank displays itself (SNOMED CT:
`displayContexts`).

**`$validate-code` display check**: a display is valid when it equals, ignoring case,
`concept.display` or a designation in a requested language. The alternatives listed in an error are
the designations with no use, `preferredForLanguage`, or a use with role `display`, `fsn` or
`synonym`.

## Properties in `$lookup` and expansions

Which rows are reported:

- never a row with `internal = 1`, shape `record`, or role `language`;
- `$lookup` with no `property` parameter: the rows with `lookup = 'default'`; with `property`
  parameters, the rows whose `fhir_code` (else `code`) or an `also_asked_as` name equals one
  (ignoring ASCII case), and with `*` every row with `lookup` `default` or `named`;
- expansion rows: the rows asked for by name or `*` with `expansion` `asked` or `always`, plus every
  `always` row.

A row is reported under its `fhir_code` (else `code`); a property lists one target once.

**`$lookup` order**: every reported value gets one key, compared in order:

1. the row's `lookup_rank` (unranked after every ranked row);
2. links (inverse links too), then literals, identifiers, mappings, item-use values, readings;
3. links by meta `order.links`, literals by `order.literals`, identifiers by name then value,
   mappings by system then code, item-use values by item rank then id;
4. the reported name, then the value, as binary text.

`compatibility.lookupRankWhenConceptHas` changes a row's rank for some concepts (NDC: a package lists
its FDA rows before its product's).

Example, LOINC: `CLASS` 0, `COMPONENT` 10 ... `METHOD_TYP` 60, every other link 80, `answers-for` 85,
`parent` and `child` 90, the literals 100, `STATUS` 110, `RELATEDNAMES2` 120, the twelve map keys
130; `order.links` `["stored", "property-id", "group", "code"]` lists an answer list's answers in their
sequence (`link.seq`; an inverse link takes the seq of the link it reverses).

**Expansion rows**: properties named in the request are listed in the request's order; `*` lists the
rows with `expansion_rank` first, then the rest in the `$lookup` order. An expansion declares
(`expansion.property`) each listed row that has a `uri`, unless
`compatibility.expansionDeclaresProperties` is false.

## Alternate codes

An identifier with `resolves` 1 or 2 is accepted as a code wherever a code is (a concept code
always wins): by `$lookup`, `$validate-code`, a compose's `concept` list and a filter value. With
`resolves` 1 (an alias: ICD-11 short codes) the code is answered with its concept's code (an
expansion lists the concept's code); with 2 (a code in its own right: NDC's 11-digit forms) as
written. The identifier's scheme (its `property` row) carries how such a code is reported:

- `alias_literals` (JSON `{fhir code: template}`; NDC `{"code-type": "11-digit", "synonym": "{code}"}`):
  a code read through an identifier of the scheme with `resolves` 2 reports these values for those
  properties instead of its concept's stored ones (`{code}`: the concept's own code). A filter on
  such a property whose value is a template's (one without `{code}`: `code-type = 11-digit`) lists
  the scheme's identifiers with `resolves` 2 for which every filter of the include holds (on such a
  property: the template's value; on any other: the concept's own), in the order of their concepts
  (the expansion order), then by value, after the concepts the filters select by their stored
  values (NDC: none). A membership check of such a code tests the same way, filter by filter: a
  package's 11-digit form is in `kind = package` and `code-type = 11-digit`, and not in
  `code-type = 10-digit`.
- `alias_parameter` (the name of an output parameter; this server reports `classificationCode`
  only, and refuses another name): the concept's identifier of this scheme with `resolves` 1 (the
  least value) is the code's classification-code form. `$validate-code` of a code written as its
  concept's code (an expression: every part so written) returns it as that parameter, and an
  expansion's membership check of a code written another way reports the normal form.
- `alias_extension` (a URL): a Coding extension of this URL restates the code's alias form, and
  `$validate-code` checks it: `ICD11_CLASSIFICATION_CODE_SYSTEM` when no scheme of the file has
  `alias_parameter` (ICD-11 Foundation), `_NOT_ID` beside a code not written as its concept's code,
  `_NONE` for a code without an alias form, `_WRONG` when it differs.

## Expansion limits

```json
"expansionLimits": {"maxCodes": 1000, "wholeSystem": "refuse"}
```

| member | values | default | meaning |
|---|---|---|---|
| `maxCodes` | integer >= 1 | none | an expansion lists or walks at most this many codes of the system; the rest are dropped with the warning `VALUESET_EXPANSION_CODESYSTEM_LIMITED` (CPT 1000) |
| `wholeSystem` | `list`, `refuse` | `list` | `refuse`: an `$expand` with an include of the whole system is refused (422, `too-costly`, `CODESYSTEM_TOO_LARGE_TO_ITERATE`, matching `cs-omop.js`); `count=0` of one include and no exclude is still counted (OMOP) |

## Order

```json
"order": {"expansion": ["stored"], "searchTies": ["display", "stored"], "links": ["stored", "property-id", "group", "code"], "literals": ["property-id", "group", "value"]}
```

Each member is a list of words compared left to right; a final tie makes the order total.

| member | words | default | final tie |
|---|---|---|---|
| `expansion` | `id`, `stored`, `code` | `["id"]` | concept id |
| `searchTies` | `id`, `stored`, `code`, `code-number`, `display` | `["id"]` | concept id |
| `links` | `property-id`, `property`, `group`, `stored`, `code`, `code-number` | `["property-id", "group", "code"]` | property id, group, target code, target id |
| `literals` | `property-id`, `property`, `group`, `stored`, `value` | `["property-id", "group", "value"]` | property id, group, value |

| word | concepts | links | literals |
|---|---|---|---|
| `id` | concept id | | |
| `stored` | `ix_order` `rank` (the file must have `rank` and `ids`) | `link.seq` (NULL as 0); an inverse link takes the seq of the link it reverses, and inverse links of one seq keep the order of the links by target (`ix_in`: then the subject's id) | `literal.seq` (NULL as 0; the file must have the column) |
| `code` | code as binary text | target code as binary text | |
| `code-number` | code as an unsigned integer: shorter digit strings (without leading zeros) first, then binary text | the same on the target code | |
| `display` | `concept.display` in the Unicode root collation | | |
| `property-id` | | property id | property id |
| `property` | | the reported name as binary text | the same |
| `group` | | role group | role group |
| `value` | | | numbers numerically, text as binary text |

An expansion nests a row under its parent where expand.js would (the system's hierarchy is a tree,
no `excludeNested`, no offset, every row on the page; the JS reader's own selection: each include
and exclude with one filter): the parent is the concept's hierarchy link (ICD-11 MMS `is-a` lists a
block with its codes inside it). The hierarchy is a tree where no concept has more than one active
hierarchy link: meta `ix.ix_set.hierarchyIsTree`, written by the index builder (`true` or `false`,
absent without a hierarchy). A polyhierarchy (SNOMED CT, LOINC, the ICD-11 Foundation) is listed
flat, as nesting would show each concept under one parent and hide the others.

Expansions: with `["stored"]`, an include of the whole system walks the stored `walk` (up to
`reached`) where the file has one; every other selection is listed in `rank` order. `["id"]`:
concept id; `["code"]`: code. A list of concepts written in the compose is listed in its own order.
Whatever the order: an `is-a` (or ECL `<<`) selection lists its focus first, then the rest in the
order above; `child-of` lists the children in `ix_in` seq order (where the file has it); and
`generalizes` (or ECL `>>`) lists the concept first, then its ancestors level by level from its
parents, each concept's parents in `link` seq order (ECL `>`: the same, without the concept). When an include has
several filters, the first one's order holds if it is one of these. Example: SNOMED CT `["stored"]`:
`concept is-a 86273004` lists 86273004, then its descendants by code number.

## Text search

Absent `search`: the system has no text search, and an `$expand` with a text `filter` is refused
(422 `not-supported`, `TEXT_SEARCH_NOT_SUPPORTED`, `Text search is not supported for the code
system '{system}'`).

```json
"search": {"names": {"display": "en", "items": {"active": true, "designations": true, "includeUses": [null, "x"], "excludeUses": ["y"], "language": "en"}},
           "candidates": {"active": true, "hasLiteral": {"property": "TTY", "except": ["SY"]}},
           "codeMatch": "number-prefix", "codeHits": "first", "nameScore": "as-written",
           "shortlist": 200, "supplementsChooseLanguage": false}
```

| member | values | default | meaning |
|---|---|---|---|
| `names` | `display` (a language tag: each concept's display is a name in it), `items` {`active`, `designations` (only `kind = 0` or with a use), `includeUses` (use codes, `null` for no use), `excludeUses`, `language` (every item under this language; else its own, NULL as `code_system.default_language`)} | `{}`: no names | which texts are names |
| `candidates` | `active` (bool), `hasLiteral` {`property`, `except`} | every listed concept | which concepts may be hits (names and codes) |
| `codeMatch` | `text-prefix`, `number-prefix` | `text-prefix` | the query as a code prefix (written in upper and in lower case; identifiers with `resolves > 0` too), or as digits: the codes of digits whose value starts with the query's value (leading zeros ignored) |
| `codeHits` | `merged`, `first` | `merged` | an exact code scores 100, a prefix 90, combined with the name score by maximum; or code hits first (exact first, then by `code-number`) |
| `nameScore` | `distinct-words`, `as-written` | `distinct-words` | a name is scored on its distinct words, or as stored |
| `shortlist` | integer >= 1 | none | a one-word query scores only the candidates with the fewest distinct words (up to the n-th smallest count; at least 10); the others follow with score 0. The word index keeps the per-concept counts exactly when it is set |
| `supplementsChooseLanguage` | bool | `true` | whether a supplement in use can choose the search language |

The procedure (rules of `tx/library/text-match.js`, named by `ix.ix_word.format` `text-match/1`):
the query's words in the search language; candidate concepts that have a name with every word (a
word matches the words it starts and those with its stem; one character only itself); a name scores 0
unless it contains every word, 90 for an exact name, else 60/45/30/20 plus up to 10; a concept scores
its best name; concepts that score 0 are not hits (except the shortlist's tail); hits by score, then
`order.searchTies`.

The search language: the first requested language the file has names in (or, with
`supplementsChooseLanguage`, an applied supplement has), else `code_system.default_language`, else
`en`.

Examples:

| system | `search` | ties |
|---|---|---|
| SNOMED CT | names: active designations; candidates active; `number-prefix`, codes `first`, `as-written`, shortlist 200, supplements do not choose the language | `["code-number"]` |
| LOINC | names: the display (en) and designations but `RELATEDNAMES2` | `["display", "stored"]` |
| RxNorm | names: designations, in `en`; candidates with a TTY other than SY | `["code"]` |
| UNII, CPT, NDC, OMOP | none (no text search) | |

`ix.ix_word.stemmers` names, for each language of the word index, the stemmer that made its `stem`
column: `none`, `natural:<class>` (`natural:PorterStemmer` for en), `snowball:<algorithm>`. A
reader that cannot reproduce a language's stemmer searches that language over the same names in
memory; the other languages keep the stored index.

## Versions

```json
"version": {"match": "prefix", "partial": "/version/", "describe": "release-date"}
```

| member | values | default | meaning |
|---|---|---|---|
| `match` | `exact`, `prefix` | `exact` | a requested version matches the file's when equal, or (`prefix`) when the file's starts with it and it ends where one of the file's parts does: before a `.`, or before the `partial` separator (`2` and `2.81` match `2.81`, `2.8` doesn't; with `partial` `-`, `2027` matches `2027-1`; without it, `20260829` doesn't match `20260829-test`); no other rule (a file without `version` matches exactly, whatever `versionAlgorithm` its stored CodeSystem resource declares) |
| `partial` | a separator | none | a request whose version does not contain the separator names this file when the file's version starts with it followed by the separator (SNOMED CT: `http://snomed.info/sct/731000124108` names `.../version/20250901`; CPT, `-`: `2027` names `2027-1`); such a version is "less detailed" |
| `describe` | `release-date` | none | the version is described to people by `code_system.release_date` as `DD-Mon YYYY` (RxNorm `03022026` -> `02-Mar 2026`) |

## Implicit value sets

A list of templates, tried in order; the first whose `url` and `v` match answers.

```json
[{"url": "http://loinc.org/vs", "include": {}, "name": "LOINC Value Set - all LOINC codes", "description": "All LOINC codes"},
 {"url": "http://loinc.org/vs/{v}", "v": "^LP", "mustBeCode": true,
  "include": {"filter": [{"property": "ancestor", "op": "=", "value": "{v}"}]},
  "name": "LOINCValueSetFor{v_}", "description": "LOINC value set for code {v}: {display}"},
 {"url": "http://loinc.org/vs/{v}", "v": "^LL", "mustBeCode": true, "enumerate": {"property": "LIST", "op": "=", "value": "{v}"},
  "name": "LOINCAnswerList{v_}", "description": "LOINC Answer list for code {v}: {display}"}]
```

| member | meaning |
|---|---|
| `url` | the value set URL; `{v}` stands for the rest of the requested URL |
| `v` | a regular expression `{v}` must match (search) |
| `mustBeCode` | `{v}` must be a code of the file, else the URL names no value set |
| `include` | the compose include (system the file's; no `version` unless the template sets one, so `system-version` overrides apply), `{v}` substituted in every string |
| `enumerate` | instead of `include`: one filter whose concepts, in the filter's order (a `then_link` row: the list's `link.seq` order), are listed as `include.concept` |
| `name`, `title`, `description` | the resource's texts: the reader substitutes `{v}`, `{v_}` (`{v}` with each `-` written `_`, as cs-loinc.js), `{display}` (the display of concept `{v}`) and `{version}` (the file's version); no other `{...}` placeholder is allowed; absent: the reader's own text |
| `grammar` | alone: the grammar answers the URLs of its form (SNOMED CT `{"grammar": "fhir_vs"}`: `?fhir_vs`, `?fhir_vs=isa/<id>`, `refset/<id>`, `ecl/<ecl>`, on the system, an edition or a version URI) |

So `http://loinc.org/vs/LL6136-7` is the list's answers, enumerated in sequence; `http://loinc.org/vs/LP14355-9` everything with an `ancestor` link to the part.

## Implicit maps

```json
{"base": "http://loinc.org/cm/", "maps": [["http://snomed.info/sct", "sct"], ...]}
{"base": "https://fhir-terminology.ohdsi.org/ConceptMap/", "maps": [...], "used": "to-", "forwardOnly": true}
{"associations": [{"relation": "900000000000526001", "equivalence": "equivalent", "relationship": "equivalent"}]}
```

- `base` and `maps`: the map `{base}{key}` (`http://loinc.org/cm/sct`) translates over the `mapping`
  rows of that system, whatever their `property_id`, both ways. How a mapping row is reported by
  `$lookup` is decided by its `property_id` only.
- `forwardOnly` (bool, default false): the maps translate this system's concepts into the other
  systems only; a `$translate` of a code of another system into this one finds nothing (OMOP).
- `used` (text): the maps are offered for a translation between this system and the map's system
  whether or not they translate the code (both ways; with `forwardOnly` a translation into this
  system still finds nothing, so it answers no match), and each map is `{base}{used}{key}` in
  place of `{base}{key}`: the url a translation names (`used-conceptmap`, OMOP:
  `.../ConceptMap/to-44819097|20260829`), the url it is resolved by, and the url the mappings
  module loads it as.
- `within` (`[{key, property}]`, OMOP): the map `{base}{key}` from this system to itself, over the
  mapping rows to this system of that property (a mapping-shape catalog row, usually `internal`, so
  `$lookup` does not list them), forward only, each target Coding with its own display; resolved by
  URL even when `used` is set. OMOP: `.../ConceptMap/maps-to` (and `maps-to-value`) translates
  `1576196` (ICD10CM Z82.4) to `4148407`.
- `through` (`{key, property}`, OMOP): for each two systems of `maps`, the map
  `{base}{from key}-{key}-{to key}` from a code of the first to the codes of the second, through
  this system: the concepts with a mapping row to (first, code), their mapping rows of that
  property to this system, and those concepts' mapping rows to the second. Forward only; the
  relationship is the `property` row's; the target display is its concept's here; resolved by URL.
  OMOP: `.../ConceptMap/44819098-maps-to-44819097` translates ICD-10-CM `Z82.4` to SNOMED CT
  `266894000`. A file that names a property `within` or `through` does not have as a mapping row
  is refused at load.
- `associations` (SNOMED CT): each entry is the map `<system>?fhir_cm=<relation>` over the active
  `record` rows of that relation (subject -> target, in seq order), forward only, with R4
  `equivalence` and R5 `relationship`. `$translate` of `307530000` with
  `http://snomed.info/sct?fhir_cm=900000000000526001` gives its REPLACED BY target.

Each of these maps has a `name` made of the keys above, and a `title` for people, which names the
systems (`implicit-map-names.js`: `ICD-10-CM to SNOMED CT (through OMOP "Maps to")`).

The `snomed` grammar also has maps that no meta key names (`snomed.js`), from the content:

- `<edition version>?fhir_cm=<module>`: for each module whose concepts have alternate identifiers
  of a scheme whose values are codes of another system (`property.value_system`), its concepts and
  those codes, `equivalent`, both ways. The LOINC Extension's LOINC codes:
  `http://snomed.info/sct/11010000107/version/20261021?fhir_cm=11010000107` translates
  `480081010000105` to LOINC `1-8`, and back.
- `<edition version>?fhir_cm=edition/<module>`: to an edition this one depends on, from the
  concept definitions.

The mappings module loads a file's maps with the code system (`mappings/cs-v2.js` `maps()`): those
of `implicitMaps` (`within` and `through` included: a `through` map for each two systems a code maps
between), and the alternate identifier maps (not the edition translations: they are computed, not
rows).

## Code links

Meta `codeLink` is a JSON string, a URL with `{code}`: the link a rendered page (a value set's or
code system's list of codes) gives a code, with `{code}` replaced by the code, URI-encoded
(`encodeURIComponent`). Absent: codes have no link. LOINC writes `https://loinc.org/{code}/`
(codes, parts, answers and groups, as org.hl7.fhir.core's LoincLinker), RxNorm
`https://mor.nlm.nih.gov/RxNav/search?searchBy=RXCUI&searchTerm={code}`. A grammar may give its
own links instead (`snomed`).

## Grammar

A grammar name: the expression syntax of the codes, the filters whose `reads` is `grammar`, and the
value checks below. A reader holds its implementations by name and refuses a file whose grammar it
does not implement. There is no fallback by system URI.

| name | used by | defines | JS reader |
|---|---|---|---|
| `snomed` | SNOMED CT | expressions and ECL; filters `constraint =` (ECL), `expressions =`; a `concept` or concept-valued attribute value that is not 6-18 digits is `VALUESET_BAD_FILTER_VALUE_CODE` (422), a concrete attribute's value (`#4000` or `4000`) is matched as a literal; `concept in` a language reference set is `SNOMED_REFSET_NOT_CONCEPTS` (422); an unknown concept on a `concept` row is `The SNOMED CT Concept {x} is not known`; the display ranking from `displayContexts`; the MRCM typing of concrete values; `?fhir_vs`; code links (a concept to snomed.info, in its edition when snomed.info knows it, `tx/sct/editions.js` snomedCodeLink; an expression of more than one concept to the browser's home page) | implemented (`snomed.js`) |
| `icd11` | ICD-11 MMS, ICF | postcoordinated expressions over the record relations `postcoordinationAxis` (fields `axis`, `axisCode`, `required`, `allowMultiple`, `valueSet`; `seq` the axis) and `postcoordinationRoot` (target the root of an axis's values, field `axisSeq`); an expression's display (its parts' displays; its designation in their language where they share one, else the display designation's), `$lookup` (`stem`, `postcoordination`) and validation issues; a plain code's axes in `$lookup` with `post-coordination-metadata`; no filter selects an expression; the value set an axis row names in `valueSet` (a postcoordination scale: an include `concept is-a <root>` per root of the axis, upstream's names and texts); a located code an include of one filter does not select: `'<code>' is not in the value set`, the code in its `alias_parameter` form | implemented (`icd11.js`, with upstream's parser `tx/cs/icd11-expressions.js`) |
| `cpt` | CPT | expressions: a 5-character code followed by `:`-separated modifiers and further codes (`<code>:<modifier>:<code>...`), valid by the rules in `cpt.js` (what a modifier may follow, modifiers of which a code takes one); an expression's display (its parts' displays joined by ` \| `), which is its one designation; it is inactive when a part is; `$lookup` of one (`kind` `expression`, each part as `code` or `modifier` with its display). Filters that read `grammar`: `kind` = / in `expression` (no concept, an open selection), `mod-*` (`true`: the concepts with the property; `false`: every other), `code in` ranges (alphabetical, over codes as long as the ends; the values are not codes for the server to check), `modified =` (`true`: no concept, an open selection; `false`: every concept). An expression is a member of a filtered include when each filter is `modified = true`, or `kind` naming `expression` (or `not-in` without it) | implemented (`cpt.js`) |

## Compatibility

Meta `compatibility` is a JSON object. Each member reproduces one upstream provider's answer where
it differs from FHIR or from the other providers; it is no fact about the terminology. An absent
member has the default, which is the plain behaviour of the sections above. Removing a member
switches the file to the plain behaviour (for `statusReadingsIgnored`, after a rebuild). A reader
refuses a file with a member it does not implement, and refuses an unknown member.

| member | values | default | set in | what happens |
|---|---|---|---|---|
| `statusReadingsIgnored` | list, shape of `conceptStatus` | `[]` | (optional) | the listed readings are removed before the status is read, so the derived `concept.active` is computed without them |
| `generalizesLeavesOutFocus` | bool | false | (optional) | `generalizes` selects the ancestors without the focus concept |
| `wholeSystemIncludeActiveOnly` | bool | false | (optional) | an include of the whole system holds active concepts only, listed in the same order (the stored `walk` where there is one); `count=0` still counts every concept (the active ones with `activeOnly`) |
| `wholeSystemIncludeEmpty` | bool | false | (optional) | an `$expand` include of the whole system has no codes |
| `lookupOmitsTextDefinitions` | bool | false | (optional) | `$lookup` lists no `definition` |
| `designationUse` | `source`, `none` | `source` | (optional) `none` | designations report no use from the item's kind |
| `typedDesignationsInLookup` | bool | false | (optional) | `$lookup` lists each item with a use again as a designation with parts `code` (the use's code), `value`, `language` |
| `lookupListsCopyright` | bool | false | CPT | `$lookup` lists `code_system.resource.copyright` as a property `copyright` (refused without one) |
| `lookupNameIsTitle` | bool | false | ICD-11, OMOP | `$lookup` `name` is the title (meta `titles` in the requested language, else `code_system.title`) |
| `expansionDeclaresProperties` | bool | true | (optional) false | no `expansion.property` declarations |
| `expansionKeepsRepeatedDesignations` | bool | false | ICD-11 | an expansion row keeps a designation that repeats another exactly. (The JS server's expansion code lists every designation a provider gives, repeats included, for every system: a file that sets it is served as it says; the default, dropping repeats, is not what this server's expansions do for any system) |
| `unknownCodeMessageId` | a message (below) | none | UNII `UNII_CODE_NOT_FOUND` (code) | the reason for a code the system does not have |
| `filterUnknownCodeMessageId` | a message (below) | none | OMOP `FILTER_CODE_NOT_IN_VALUE_SET` (code) | the reason for a code a value-set filter check cannot locate |
| `filterRejectMessageId` | a message (below) | none | OMOP `FILTER_CODE_NOT_IN_VALUE_SET` (code) | the reason for a located code a filter does not select |
| `translationDisplayIsSourceDisplay` | bool | false | OMOP | a translation by `implicitMaps` gives each target Coding the display of the concept translated, not the target's own |
| `lookupRankWhenConceptHas` | list of `{property, rank, when}` | `[]` | NDC | for a concept with a value of `when`, the row `property` takes `rank` |

A message is named, never written out: `{"id": <message id>, "params": [...]}`, the id one of the
server's translations (`translations/Messages.properties`, the message ids the Java core library
uses), so the reader answers in the request's language like every other message. `params` fill
`{0}`, `{1}`, ... in order, each one of `code` (the code asked about), `system` (the code system's
URI) and `version` (the file's version). A reader refuses a file that names a message its
translations do not have, and so does the builder. Files written before messages were named carried
the text instead (`unknownCodeMessage`, `filterUnknownCodeMessage`, `filterRejectMessage`,
`wholeSystemRefusalMessage`); a reader refuses them as written before this revision (re-import).
A whole-system refusal (`expansionLimits.wholeSystem`) needs no member: it is the 422 `too-costly`
issue `CODESYSTEM_TOO_LARGE_TO_ITERATE`, as upstream's OMOP provider answers.

## Per-system content

What each importer writes (the reader knows none of it):

| | SNOMED CT | LOINC | RxNorm | UNII |
|---|---|---|---|---|
| `conceptStatus` | none (`concept.active` is the RF2 flag) | `STATUS`: DISCOURAGED inactive; DEPRECATED inactive, deprecated | `status`: obsolete inactive; archived inactive, deprecated, unlisted | none |
| `order` | expansion stored; ties code-number; links stored, property-id, group, code; literals property, value | expansion stored; ties display, stored; links stored, property-id, group, code | expansion stored; ties code; links property, code | default |
| `search` | yes (above) | yes | yes | none |
| `version` | prefix, partial `/version/` | prefix | prefix, describe release-date | prefix |
| `implicitValueSets` | `{"grammar": "fhir_vs"}` | `/vs`, `/vs/LP...`, `/vs/LL...`, with upstream's names and descriptions | none | none |
| `implicitMaps` | the association relations the file has | the twelve map keys | none | none |
| `grammar` | `snomed` | none | none | none |
| `codeLink` | none (the grammar's) | `https://loinc.org/{code}/` | RxNav | none |
| `compatibility` | none | none | none | unknownCodeMessageId |
| `filter` rows | 13 (concept, code, inactive, display, moduleId `=` `of`, definitionStatusId, effectiveTime, constraint, expressions, attribute pattern `=` `of`, `mapped:` pattern, parent `of`, child `of`) | 61 | 61 (TTY, STY, SAB any case; relationships with `CUI:`; concept, code); built with `--atom-relationships`, each relationship also with `AUI:`, reading `AUI:<name>` (below) | none |
| `item_use` | synonym, fsn roles | display roles, `language_display_rank`, `RELATEDNAMES2` as property | the term types | none |
| `presentation` | `116680003`, `child`, `moduleId`: description; other SCTID links: description, code-display; concrete values: code-display | the twelve map rows: equivalence, version | | |

RxNorm atom-level relationships (`rxnorm-v2 import --atom-relationships`): RXNREL's rows between
atoms (STYPE `AUI`, any source) are identifier statements, value RXAUI1, subject the concept that
owns RXAUI2 (in RXNCONSO, any source), under one internal identifier row per (REL, RELA) pair
`AUI:<REL>:<RELA>`; `AUI:<REL>` and `AUI:<RELA>` are internal unions of the pairs, and a REL or RELA
with no atom-level rows has `AUI:<name>` as an identifier row with no statements. Each relationship
filter has a second row, value prefix `AUI:`, that reads `AUI:<name>`, so `has_ingredient = AUI:828`
selects the concepts owning an atom RXAUI2 of a `has_ingredient` row whose RXAUI1 is 828 (as the
concept-level rows: the subject is the second concept), and `in` may mix `CUI:`
and `AUI:` values. A file built without the option has no `AUI:` rows: such values are not understood.

UNII (above, `unii-v2-classic`) and the other systems are converted from the classic databases upstream's providers read
(`ndc-v2-classic`, `cpt-v2-classic`, `icd11-v2-classic`; see "Importers"), or, for OMOP, imported from the Athena download
as the classic OMOP provider reads it (`omop-v2`):

| | NDC | CPT | OMOP | ICD-11 MMS, ICF | ICD-11 Foundation |
|---|---|---|---|---|---|
| `conceptStatus` | `active`: false inactive | none (`concept.active` from the source: the deleted codes) | `invalid-reason`: D, U inactive | `classKind`: block, chapter, window notSelectable | none |
| `order` | expansion stored; literals property-id, stored, value | literals stored | expansion stored; links stored, property-id, code | ties id; links property-id, stored, code | expansion stored (the classic order, and its whole-system walk); ties stored; links property-id, stored, code |
| `search` | none | none | none | items: designations, uses none, indexTerm, inclusion, fullySpecifiedName | as MMS |
| `version` | prefix | prefix | prefix | prefix | prefix |
| `expansionLimits` | none | maxCodes 1000 | wholeSystem refuse | none | none |
| `implicitValueSets` | none | none | `/ValueSet/{v}` per domain | none | none |
| `implicitMaps` | none | none | the 11 vocabularies of `source-concept-code`, used `to-`, forwardOnly; within `maps-to`, `maps-to-value`; through `maps-to` | none | none |
| `grammar` | none | `cpt` | none | `icd11` | none |
| `compatibility` | lookupRankWhenConceptHas (a package's own `ndc_exclude_flag`) | lookupListsCopyright | lookupNameIsTitle, translationDisplayIsSourceDisplay, filterUnknownCodeMessageId and filterRejectMessageId `FILTER_CODE_NOT_IN_VALUE_SET` | lookupNameIsTitle, expansionKeepsRepeatedDesignations | as MMS |
| `filter` rows | 4 (inactive, kind, category `=` `in`, code-type) | 8 (kind `=` `in` `not-in`; mod-cat-I-and-III, mod-cat-II, mod-aps, mod-hou, code `in`, modified read the grammar; modifier) | 1 (domain `=`, where standard-concept S) | 1 (concept is-a, descendent-of) | as MMS |
| identifiers | the 11-digit code (`code11`, resolves 2: the package it means) | none | none | short codes (resolves 1, `alias_parameter` classificationCode) | none |

## What the JS reader serves

It reads every file of this revision, whatever the system: the library loads a file of any code
system from a `sqlite-v2:` source line (and `snomed-v2:`, `loinc-v2:`, `rxnorm-v2:`, `ndc-v2:`,
`unii-v2:`, `cpt-v2:` lines, which also check the system). The file's grammar chooses the
provider (index.js): none, the generic provider (`provider.js`); `snomed` (`snomed.js`), `cpt`
(`cpt.js`), `icd11` (`icd11.js`). It refuses a file with a key or value it does not implement,
naming it; no file of the installed editions has one.

| file | the keys beyond the generic provider's | where |
|---|---|---|
| SNOMED CT | `grammar` `snomed` | `snomed.js` |
| ICD-11 MMS, ICF | `grammar` `icd11`; `alias_parameter`, `alias_extension` on `shortCode`; `compatibility.expansionKeepsRepeatedDesignations` | `icd11.js`; "Alternate codes"; "Compatibility" |
| ICD-11 Foundation | `alias_extension` on `shortCode` (no `alias_parameter`, no identifier rows: every extension is `ICD11_CLASSIFICATION_CODE_SYSTEM`); `compatibility.expansionKeepsRepeatedDesignations` | "Alternate codes" |
| CPT | `grammar` `cpt` | `cpt.js` |
| NDC | `alias_literals` on `code11` (11-digit codes as codes in their own right) | "Alternate codes" |
| OMOP | `implicitMaps.used`, with `forwardOnly` and `compatibility.translationDisplayIsSourceDisplay`; `implicitMaps.within` and `.through` | "Implicit maps" |

## Reader notes

Behaviour shared across systems or governed by grammar/server rules rather than a file key:

| topic | behaviour |
|---|---|
| SNOMED CT concept filter value validation | a value on a concept or concept-valued attribute filter row (an attribute the file doesn't have counts as concept-valued; a concrete attribute's value is a literal) that is not 6-18 digits raises `Invalid concept ID: <value>`, reported as `VALUESET_BAD_FILTER_VALUE_CODE`, 422 (the `snomed` grammar's value check) |
| supplement designations in expansions and `$lookup` | follows `tx/cs/cs-api.js`: an expansion row may take a supplement designation in the requested language as its display; `$lookup` lists supplement designations while dropping repeats of an existing designation |
| `include.concept.display` in `$validate-code` | follows the server's standard rule for all code systems: checks the code system's designations and then the value set include's display, reporting the preferred native display |
| `mapping(system, code)` reverse-lookup fallback | files built with `schema.sql` carry the secondary index `mapping_system_code` on `mapping(system, code)`, and `Store` checks for it once at open (`PRAGMA index_list` / `index_info`). When the index is present, `hasMap` and `hasMapForCode` run indexed SQLite probes directly and never allocate an in-memory map. The lazy in-memory `_mappingIndex` fallback exists only for older files built before this index was added and can be removed once those files have been rebuilt |

## Contracts

What every file keeps, and every reader may rely on. The builder checks those marked before it
finishes a file (`builder.js` `checkContracts`); `node tx/importers/sqlite-v2/verify.js <file>` checks
them on request.

| contract | checked by the builder |
|---|---|
| concept ids are exactly 1..N (N = `concept_count`); concepts 1..A active (A = `active_count`), A+1..N inactive | yes |
| item ids are exactly N+1..N+M | yes |
| at most one property with `subsumption = 1`, at most one `ordered = 1` link property, at most one `role = 'status'` row (a literal) | yes |
| codes are unique per system and matched exactly (the unique index `concept_code`) | yes |
| `requires` = `["identifier-text", "fhir-reading"]`; no `behaviour.*`, `linkOrder`, `searchTieBreak`, `propertyUris`, `ix.ix_word.names` key; none of the removed columns; every meta key one the builder knows, every value well-formed | yes |
| `concept.active` agrees with "Concept status" when `conceptStatus` gives any value the meaning `inactive` | yes |
| `property`: `fhir_code` (else `code`) unique among reportable rows; a union's members (through nested unions) all identifier rows or none; `lookup`, `expansion`, `shape`, `role` in their lists; an `internal` row has `lookup` and `expansion` `never` and no `uri`; `alias_*` only on identifier rows; a `reading` row is `inactive`, `deprecated` or `notSelectable`, boolean, with no fact rows | yes |
| `item_use`: `role` in its list; `as_property` names an `item-use` row, at most one use per row; every `item-use` row is named by one use | yes |
| `filter`: exactly one of `code`, `code_pattern`; `operators` a non-empty list of FHIR operators; rows of one code with disjoint operators, or told apart by value prefixes (above); no row named by an `internal` property's code; `reads` names catalog properties or `concept`, `inactive`, `display`, `designations`, `grammar` (needs meta `grammar`), `{1}` (a pattern with a group); `then_link` a link property; `where_literal` literal properties | yes |
| `conceptStatus` names literal rows; `compatibility` members known and well-formed; `lookupListsCopyright` needs `code_system.resource.copyright`; every non-NULL `mapping.property_id` names a `mapping` row; an `implicitValueSets` grammar template needs meta `grammar` | yes |
| `ix_set` keys: kinds 1, 2, 3 property 0, value 0, value kind 0; kinds 6, 7 value 0, value kind 0; kind 4 value kind 1, without its anchor; kind 5 sets only for the properties of `ix_set` above | yes |
| `ix_in` holds exactly the links of the `by_target = 1` properties; `ix_by_subject` exactly the identifier rows of the `by_subject = 1` properties | yes |
| `ix_order` arrays: little-endian u32 in 1,024-entry blocks, all full but the last; `rank` and `ids` N+1 entries; an `order` member that uses `stored` for concepts needs `rank` and `ids` | yes |
| `order.literals` that uses `stored` needs the column `literal.seq` | yes |
| `ix_word` rows exist exactly when `search` does; the counts row (`2 * (N + 1)` bytes) exactly when `search.shortlist` does; every language has an `ix.ix_word.stemmers` entry | yes |
| the secondary indexes of `schema.sql` exist; `sqlite_stat1` exists and `sqlite_stat4` does not | yes |

At open the JS reader checks meta `complete`, the id ranges it relies on (three rowid probes), the meta values, and
the `property`, `item_use` and `filter` columns and values listed above: among them at most one hierarchy
and one ordered link property, one row per reported name, `inverse_of` and `property_member` naming
catalog rows, and no `property_member` cycle (`schema-contract.js` `validateCatalogRows`, which the
builder runs too). Nothing else: the checks that read the fact or index tables are the builder's.

## Integrity facts

meta `integrity` (optional) = `{"items": M, "schema": "<sha256 hex>", "catalog": "<sha256 hex>"}`,
written by the step that finishes a file (`builder.js` `finishFile`, also after `node indexes.js
<file>`), after every other table, meta row and ANALYZE and just before `complete`; a tool that
rewrites a finished file writes both again (the index builder removes both when it drops the indexes).

- `items`: the number of `item` rows.
- `schema`: SHA-256 (lower-case hex) of the UTF-8 text made from `SELECT type, name, tbl_name, sql
  FROM sqlite_master ORDER BY type, name`: each row as `type TAB name TAB tbl_name TAB sql` (NULL
  sql as the empty string), rows joined by LF, no trailing LF.
- `catalog`: SHA-256 (lower-case hex) of the UTF-8 text made from these tables in this order:
  `code_system` (ORDER BY cs_id), `meta` (ORDER BY key; leaving out keys that start with
  `provenance.` and the keys `integrity` and `complete`), `property` (ORDER BY id), `property_member` (ORDER BY
  parent_id, child_id), `item_use` (ORDER BY use_id), `filter` (ORDER BY id), `value_label` (ORDER BY
  property_id, value).
  Each row is the table name, TAB, then every column in `PRAGMA table_info` order as SQLite's
  `quote(column)`, joined by `,`; all rows of all tables joined by LF, no trailing LF.

`node tx/importers/sqlite-v2/verify.js <file>` checks a file on request, read-only: the format, the
meta values, the contracts above (id ranges included), and, where the file states them, the
integrity facts (file length = `page_count * page_size`, both digests, the item count). It prints
each check and exits 1 when one fails, the file cannot be read included (non-zero for every failure). Readers do not check digests.

## Importers

```
node tx/importers/tx-import.js snomed-v2 import -s <RF2 release dir> -d sct-intl-20260701.db -e 900000000000207008 -v 20260701
node tx/importers/tx-import.js loinc-v2 import -s <LOINC release dir> -d loinc-2.83.db -v 2.83
node tx/importers/tx-import.js rxnorm-v2 import -s <RxNorm rrf dir> -d rxnorm-03022026.db -v 03022026 [--atom-relationships]
node tx/importers/tx-import.js ndc-v2-classic import -s ndc-20261117.db -d ndc-v2-20261117.db
node tx/importers/tx-import.js unii-v2-classic import -s unii_20240622.db -d unii-2024-06-22.db
node tx/importers/tx-import.js cpt-v2 import -s <CPT release dir> -d cpt-2027.db -v 2027
node tx/importers/tx-import.js cpt-v2-classic import -s CodeSystem-cpt-2023.db -d cpt-2023.db
node tx/importers/tx-import.js omop-v2 import -s <Athena download dir> -d omop-20260829.db [--seeds <seed list> -v <label>]
node tx/importers/tx-import.js icd11-v2-classic import -s icd11-2026-01.db -d icd11-mms-2026-01.db --system mms|icf|foundation
```

Every importer takes `-v, --version` for the release's version and `-y, --yes` to replace an existing destination; see
[tx/importers/readme.md](../importers/readme.md#sqlite-v2-terminology-files) for all the options.

`cpt-v2` reads an AMA CPT release as it is distributed; `cpt-v2-classic` a classic CPT db. Both write CPT
as "Using CPT with HL7 Standards" describes it (`tx/importers/cpt-v2-common.js`).
The `-classic` importers reverse-load the files main's providers use: for NDC, UNII, OMOP and
ICD-11, the only importers (the classic databases are what upstream builds or distributes for them). Every importer stages into `<dest>.stage` beside the destination,
then numbers the concepts, writes the fact tables in key order into `<dest>.build`, builds the indexes,
finishes the file (meta `complete` last) and VACUUMs; only then is `<dest>.build` renamed over the
destination, so an import that fails or is killed leaves an existing destination as it was. A
failure removes `<dest>.stage` and `<dest>.build`; the next import removes ones a killed run left.
`tx/importers/sqlite-v2/diff.js A.db B.db` compares two files by codes (the reverse loaders are
checked against release builds with it); `verify-indexes.js <copy>` drops and rebuilds every index
table and compares.

A file of the earlier sqlite-v2 schema (user_version 5), and a tx-terminology/1 file written before
the fhir-reading revision, is refused at start-up with a message to re-import it.

## Known differences from main

Each row is a request that main's providers (`snomed` on a cache from its importer; `ndc`, `cpt`,
`unii`, `icd11`, `loinc` on databases from its importers, ICD-11 with its text index; `rxnorm-v2` on a
file from main's importer) and this reader, on files of the same release, answer differently. SNOMED CT
rows are on the test edition (31000003106, 20250909).

| request | main | sqlite-v2 |
|---|---|---|
| SNOMED CT `$expand`, `concept in 1000901000003102,1000891000003103` | the first set's members, then the second's: 262797004, 262798009, 16763008, 262796008 | by concept id: 16763008, 262796008, 262797004, 262798009 |
| SNOMED CT `$expand`, `expressions = true` (or `= false`) as the only filter | no codes, total 0 | every concept, total 2,286 |
| RxNorm `$expand`, a `=` filter value with white space around it: `has_ingredient = " CUI:161"` (or `" AUI:828"`, `"AUI:828 "`), `TTY = "SBD "`, `STY = " T200"` | the value trimmed first (cs-rxnorm.js), then the prefix removed: the same answer as without the white space | the value as written: a leading space before `CUI:` / `AUI:` is 422 FILTER_NOT_UNDERSTOOD; a trailing one is ignored after `CUI:` (codes are looked up trimmed), not after `AUI:` (no codes); `TTY` / `STY` select no codes. No file fact says a system's values are trimmed |
