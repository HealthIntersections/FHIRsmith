# Search in the rest module

What an endpoint's search supports: the prefixes, the modifiers for each type of search
parameter, the common parameters, and what is not done yet. See [README.md](README.md) for the
module as a whole.

An unknown parameter or modifier is ignored, with a warning in the result Bundle (an
OperationOutcome entry, `search.mode` = `outcome`), and left out of the self link. With
`Prefer: handling=strict` it is refused with 400.

## Prefixes

On date, number and quantity parameters, and on `_lastUpdated`: `eq` `ne` `gt` `lt` `ge` `le`
`sa` `eb` `ap`.

- Dates are ranges: a date's precision is the range it covers (`2020` is the whole year), and
  a date without a time zone is in the endpoint's time zone (the `timeZone` setting; else the
  server's). Each prefix compares the search value's range with the resource's.
- `ne` with several values matches only when none of the resource's values is equal.
- `ap` on dates widens the range by 10% of the distance from now, at least a day; on numbers
  and quantities it is ±10% of the value, or the value's precision if that is wider.

## Modifiers, by type of search parameter

| Type | Supported | Values |
|---|---|---|
| string | (none): starts with; `:exact`; `:contains`; `:missing` | Accents and case are folded, except for `:exact`. `:text` is accepted, and behaves as the default |
| token | (none); `:not`; `:text`; `:code-text`; `:of-type`; `:below`; `:above`; `:in`; `:not-in`; `:missing` | `code`, `system\|code`, `\|code` (no system), `system\|`. `:text` and `:code-text` are both "starts with" on the display or text. `:of-type` is `system\|code\|value`. `:below` and `:above` use the closure tables (see below). `:in` and `:not-in` need the endpoint's `txServer`, and a value set of at most 10,000 codes: see below |
| reference | (none); `:[type]` (e.g. `subject:Patient`); `:identifier`; `:below`; `:above`; `:missing` | A bare id, `Type/id`, `Type/id/_history/n`, an absolute URL (a local reference when it is this server's address), a canonical `url\|version` (without a version, any version). `:below` and `:above`: see below |
| date | prefixes; `:missing` | |
| number | prefixes; `:missing` | The value's precision is its range: `1.5` is [1.45, 1.55) |
| quantity | prefixes; `:missing` | `value`, `value\|system\|code`, `value\|\|code`. With a UCUM code, values are compared in canonical units, so `72\|http://unitsofmeasure.org\|kg` finds `72000 g` |
| uri | (none): exact; `:below`; `:above`; `:contains`; `:missing` | |
| composite | `:missing` | The components' values joined with `$`, matched within one repetition of the element (one component of an Observation, not two) |

Several values separated by commas are OR'd; a parameter repeated is AND'd.

### `:below` and `:above` on references

On a reference to a resource, they follow a hierarchy: `Patient?organization:below=123` finds
patients managed by Organization 123 or by any organization that is part of it, at any depth;
`Observation?encounter:above=45` finds observations in Encounter 45 or in any encounter it is
part of. The value is an id or `Type/id` (no version).

The hierarchy is the target type's reference to itself, which the definitions don't mark: the
server takes the reference parameters called `partof`, `part-of` or `parent` whose only target
is their own type (Location, Organization, Encounter, Task, CarePlan, ResearchStudy,
Specimen, Device...). A target type with no such parameter is an error (400). It is followed
over the index, as it is now (the current versions), up to 30 levels, which also ends a
cycle. A parameter with several target types (`performer`) follows the hierarchy of each
target type that has one.

On a canonical reference, they are about the version. Without a version, the canonical matches
any version, with or without `:below`. `url|1.2` matches version 1.2 exactly; with `:below`,
also the versions below it (1.2.0, 1.2.3...); with `:above`, also those above it (1, and a
reference with no version).

### `:in` and `:not-in` on tokens

These need the endpoint's `txServer`. There are two ways a value set is searched.

**By expanding it**, for value sets that aren't registered (below). The server expands it
(`$expand`, nested contents flattened, abstract codes left out), and a token matches if its
system and code are in the expansion. A code element, which has no system in the resource,
matches on its code alone, as for a plain token search. An expansion is kept for 5 minutes (200
value sets at most), so a changed value set takes up to 5 minutes to show.

A value set with more codes than `maxValueSetExpansion` (10,000 by default), or one whose
expansion isn't closed (the server marks it `valueset-unclosed`: a grammar-based code system,
say), can't be searched this way: the search fails (400, too-costly), saying why, and that an
administrator can register the value set for searching. One the server can't expand at all is
also 400.

**By membership**, for value sets an administrator has registered (`[base]/_admin/valuesets`,
the manage role), whatever their size. The administrator chooses the version, from those the
terminology server has (or whatever version it has). In the background, the master asks the
server about each code in the endpoint's resources (`$batch-validate-code`), and records
whether it is in the value set; a search then matches the codes recorded as in it. A search
ignores the version it asks for (`url|version`): the registered version is used.

- Codes in code systems the value set doesn't draw on (from its `compose`, following the value
  sets it includes) are recorded as not in it without asking. When the compose can't be had
  (an implicit value set, say), every code is asked about.
- Until every code has been checked, a search using the value set says, in its
  OperationOutcome, that results may be incomplete; that's while it's first worked out, and
  after *Work out again* (after a new release of a code system, say). A code indexed later is
  checked at the next round, a few seconds on.
- Code elements (no system in the resource) aren't covered by membership: they match by
  expanding the value set, if it can be expanded.

`:not-in` is the negation, either way: it finds resources with no value in the value set,
including those with no value at all. `in` and `ni` in `_filter` are the same.

### `:below` and `:above` on tokens

These need the endpoint's `txServer`, and its `$closure` (in FHIRsmith's tx module, turned on
with `modules.tx.closure.enabled`); without a `txServer` they are refused (501), as `:in` is,
and so they are when the terminology server isn't working: it can't be reached, or answers
with something that isn't FHIR (a `txServer` that points where there is no terminology server),
or with a server error. Each process checks it at most once a minute (its metadata), and
whenever it uses `$closure`. A code it doesn't know (an OperationOutcome) isn't that: the
search then matches only the code itself. The endpoint keeps a closure table on the terminology server
for each place a code can be: each resource type's token search parameter (`Observation.code`
and `Condition.code` are two places, though one SearchParameter defines both). The table
holds the codes found in that place, and the server says how they relate; a job on the master
sends it new codes every few seconds, so a code indexed just now isn't related to anything
yet. The composite parameters' components have no tables of their own.

The code searched for is added to the table of each place searched, if it isn't there:
`Condition?code:below=X` works when no Condition has X. The server's answer is used for that
search, and kept (written after the search) for the next; that costs a `$closure` call the
first time a code is searched for in a place. A place with no codes has no table, and nothing
for X to relate to.

What the server refuses isn't sent again: a code it doesn't know (or in a code system it
doesn't know), and anything sent to a table that is full (the tx module holds 10,000 codes in
a table by default: `modules.tx.closure.maxConceptsPerTable`), which is logged as a warning.
A refused code is still found by relationships learned in other places' tables (they are
facts about the codes, whichever table they came from), but not otherwise. If the server
loses a table, the endpoint starts it again.

## Common parameters

| Parameter | Supported |
|---|---|
| `_id` | `:not` |
| `_lastUpdated` | prefixes |
| `_tag`, `_security` | `:not`, `:missing` |
| `_profile` | `:below`, `:not`, `:missing` |
| `_list` | the id of a List on the endpoint |
| `_type` | on a search of the whole endpoint |
| `_text`, `_content` | full-text: see below |
| `_has` | `_has:Type:reference:parameter=value`, nested up to 3 levels |
| chains | `subject.name=x`, `subject:Patient.name=x`, up to 3 links |
| `_filter` | operators `eq` `ne` `co` `sw` `ew` `gt` `lt` `ge` `le` `ap` `sa` `eb` `pr` `po` `ss` `sb` `in` `ni` `re`; `and`, `or`, `not`, brackets; chains through reference parameters; `_has:Type:reference[filter]` (below). `sw` on a uri is `:below`; `ss` and `sb` on a token are `:below` and `:above` |

Compartment searches (`Patient/123/Observation`, `Patient/123/*`) are supported too.

### Filters on a path step in `_filter`

A chain step can carry a filter in brackets: conditions the same target must meet, before the
path carries on.

```
performer[family eq Smith].active eq true
```

is an Observation with a performer who is both called Smith and active. Without the brackets,

```
performer.family eq Smith and performer.active eq true
```

each half is matched on its own, so an Observation whose performers are an inactive Smith and
an active Jones matches too. The two only differ when the reference can repeat (`performer`,
`participant`, `general-practitioner`...).

The filter in brackets is a whole `_filter` expression (`and`, `or`, `not`, its own chains and
brackets), about the reference's target types. Brackets go only on reference parameters, and
always with a parameter after them (`performer[...].active eq true`, not `performer[...] pr
true`). Chains, brackets included, are limited to 3 links.

### `_has` in `_filter`

A reverse chain, with a filter in brackets: resources that a resource of another type refers
to, where that one resource meets the whole filter.

```
Task?_filter=_has:Communication:part-of[
  sender re Practitioner/123
  and _content co "quorum"
]
```

is a Task that some Communication is part of, where that Communication is both from
Practitioner/123 and mentions quorum. As ordinary parameters
(`_has:Communication:part-of:sender=...&_has:Communication:part-of:_content=...`) each is
matched on its own, so a Task with one Communication from the practitioner and another that
mentions quorum matches too.

`_has:Type:reference[filter]` is a whole term: no operator or value follows it, and the `[`
comes straight after the reference parameter's name. It combines with `and`, `or` and `not
(...)` like any other term. The filter is a whole `_filter` expression about the type named,
with its own chains, brackets and `_has`. `_has` and chains together are limited to 3 levels.

This form is FHIRsmith's own: the `_filter` specification has no reverse chain, so other servers
won't accept it.

## Full-text search: `_text` and `_content`

`_text` searches the narrative (the text of `text.div`, without the markup); `_content` searches
the whole resource: every string and number in it, the narrative's text included, but not the
names of the elements, the `meta`, or base64 `data`.

The value is words and phrases:

| | |
|---|---|
| `chest pain` | both words (terms next to each other are AND'd) |
| `chest AND pain` | the same |
| `pain OR ache` | either |
| `chest -child`, `chest NOT child` | chest, but not child |
| `"blood pressure"` | the phrase, as it is |
| `(pain OR ache) chest` | brackets group |

- A word matches as a prefix (`chalm` finds Chalmers); a phrase matches as it is. Accents and
  case are folded, as for string parameters (`muller` finds Müller).
- A word the index splits into several (`anna@example.org`) is matched as a phrase.
- Each part of the search needs a word that isn't negated (`-child` on its own can't be
  searched). At most 32 words and phrases, and 1,000 characters.
- `_text` and `_content` work on a chain (`Observation?subject._text=pressure`) and with
  `_type`, and take no modifiers.
- In `_filter`, `_text` and `_content` take `co` or `eq` (the same: the value is a search as
  above) and `ne`: `_text co "chest -child" and family eq smith`, `subject._content co anna`.
  A phrase inside the filter's string needs its quotes escaped: `_text co "\"blood pressure\""`.

The text is indexed with the resource, in its write transaction. A database made before
full-text search (schema version 1) gets the index when the server starts, and the master fills
it in the background; until it has, searches using `_text` or `_content` say so in the result's
OperationOutcome.

What differs between the engines:

- **MySQL ignores short words and stopwords.** Words shorter than `innodb_ft_min_token_size`
  (3 by default) aren't indexed, so they find nothing, and nor do words on MySQL's stopword
  list ("about", "the", ...). SQLite indexes every word.
- **Inside a transaction, MySQL doesn't see the transaction's own writes**: a `_text` search in
  a transaction's GET entry finds what was there before the transaction (MySQL updates a
  FULLTEXT index at commit). SQLite sees them.

## Contained resources

A contained resource that the resource refers to (`#id`) is indexed with its own type's
search parameters, so a chain reaches into it: `Patient?general-practitioner.name=smith`
finds a patient whose GP is contained, as well as one whose GP is a Practitioner of its own.
A contained resource's references are indexed too: `#id` finds a sibling, `#` the container,
and references to other resources are kept, so a chain can go on through them
(`Observation?subject:Patient.organization.name=acme`).

By default, searching a type (`Practitioner?name=smith`) doesn't find contained resources,
nor does `_has`, nor does `_include` bring them in: they come back in the resource that
contains them. `_contained` changes what a search finds:

| `_contained` | finds |
| --- | --- |
| `false` (the default) | resources of their own |
| `true` | contained resources only |
| `both` | either |

and `_containedType` what comes back for a contained resource that matches:

| `_containedType` | returns |
| --- | --- |
| `container` (the default) | the resource that contains it, once however many of its contained resources match, with mode `match`; `total` counts containers |
| `contained` | the contained resource itself, with the fullUrl `[base]/[container type]/[container id]#[local id]`; `total` counts contained resources |

For a contained resource, `_id` is its local id, and `_lastUpdated` its container's;
`_tag`, `_profile`, `_security`, `_list`, `_text` and `_content` don't find it. A compartment
search (`Patient/123/Observation?_contained=true`), and a user limited to compartments, go by
the container. Sorting and paging work as for anything else; `_include` and `_revinclude`
work from contained matches (`Practitioner?_contained=true&_containedType=contained&_revinclude=Patient:general-practitioner`
brings in the patients that contain them).

A contained resource that nothing refers to isn't indexed, so no search finds it, nor is one
past the first 100 in a resource.

A reference to a contained resource that isn't there (`#nobody`) makes the resource invalid:
422. (Resources that were stored before this was checked are indexed regardless, with the
reference going nowhere.)

## Results

| Parameter | |
|---|---|
| `_sort` | several keys, `-` for descending; by any search parameter but composites, `_id` and `_lastUpdated` |
| `_count` | page size: the endpoint's `defaultCount`, at most its `maxCount` |
| `_total` | `none`, `estimate`, `accurate`. Above `searchMaxResults` (20,000 by default) the total is only given when asked for as `accurate` |
| `_summary` | `true`, `text`, `data`, `count`, `false` |
| `_elements` | the elements to keep (with the mandatory ones) |
| `_include`, `_revinclude` | `Type:parameter`, `Type:parameter:target`, `Type:*`, `*`; `:iterate` (up to 3 rounds, at most 1,000 resources a page) |

A search that needs more than one page keeps its results (up to `searchMaxResults`) for
`searchKeepMinutes` (30 by default); the paging links are
`[base]?_getpages=[id]&_offset=[n]&_count=[n]`, which any process can serve, but only to the
user who ran the search.

## Not supported yet

- `:text-advanced`, and `:text` on references
- `:not` on anything but tokens and `_id`, `_tag`, `_security`, `_profile`
- `:code-text` as it is defined (matching the code's display): it is treated as `:text`
- `_query`
- relevance ranking for `_text` and `_content`, and `:text-advanced`
