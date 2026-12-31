# Mappings

A module for maintaining mappings between code systems (SNOMED CT, LOINC, RxNorm, OMOP...),
crowdsourced: people propose changes, and groups of editors review them and commit them; the whole
approved set is released regularly as a FHIR package of ConceptMaps.

This first part is the code systems themselves, held across their versions, since maps change as
the code systems do. It is at `/mappings`.

## What it does now

- **Browsing.** `/mappings` lists the code systems. A code system's page has a search on the left
  (codes that start with the text, or, with 3 characters or more, whose latest display contains
  it; codes that are not in the current version only when asked for; at most 200, and the first
  200 codes before a search. Searching is open to anyone, so no search reads a whole code system:
  of more than 2,000 codes or displays that match, the 200 shown, shortest first, are from the
  first 2,000 found) and
  a code's details on the right: in a chosen version
  (default: the current one), its display, definition, status, parents and children, designations
  and properties, and its history across the versions loaded. Every state is a link
  (`/mappings/cs/{id}?q=...&code=...&version=...`). In a version with an is-a hierarchy, a code's
  "Search: descendants / ancestors" makes the search on the left work within that code's
  descendants or ancestors (not the code itself) in that version, from the closure
  (`&focus={code}&axis=ancestors`); the bar above the results switches between the two or clears
  the focus. The divider between the two sides can be
  dragged; the browser remembers where (local storage).
- **Uploading.** Managers upload a CodeSystem resource (JSON or XML; R3, R4 or R5, converted to R5
  as the tx module reads them). It must be `complete` and have a `version`; a version already
  loaded is refused. Supplements aren't loaded yet. The resource itself is kept (gzipped, as
  uploaded: `cs_version_source`) for the tx server; one that is more than 60 MB gzipped isn't
  loaded.
- **Packages.** A FHIR package (NPM `.tgz`) is uploaded the same way, or named (`id` or
  `id#version`; no version: the latest) on the upload page and fetched from the package servers
  (the tx module's `packageServers`, else packages2.fhir.org). It is unpacked into the task's own
  folder (`packages/{task}` in the module's data folder; the package manager's size limit and name
  checks apply), and removed after. Its CodeSystems are loaded, then its ConceptMaps (once the code
  systems they use are there), each as if uploaded on its own, with the FHIR version the package
  says: each is loaded or skipped with the reason (already loaded, not complete, a code system the
  uploader doesn't manage, a ConceptMap from someone who isn't a mapper), and the task's result
  lists them. Its ValueSets aren't read. So a terminology package (hl7.terminology.r4 has over a
  thousand CodeSystems) loads what is complete and new, as often as it's loaded.
- **Terminology files from the server.** SNOMED CT, LOINC and RxNorm come as sqlite-v2 terminology
  files (`tx/sqlite-v2/README.md`), up to a few GB: too big to upload sensibly, and the server
  usually has them already. `/mappings/files` lists only the files the tx library (the tx module's
  `librarySource`) names as `snomed-v2`, `loinc-v2` or `rxnorm-v2` sources, so that the tx server
  has every version loaded here: those in the terminology cache (`<data>/terminology-cache`, the
  tx module's), and those that aren't there yet. A manager picks one and a task loads it; a file that isn't there is downloaded first from the
  library's base URL into this module's own folder (`<data>/mappings/downloads`, never the tx
  module's cache), and removed once loaded. A request names a file, and only a name on that list
  is opened or downloaded. What is read from a file is in `cs-v2.js`: concepts, definitions,
  designations, active link and literal properties (with SNOMED CT role groups), the hierarchy, and
  the closure where the file has it (LOINC); not yet reference sets or identifiers. A file's own
  concept maps are loaded with it: see "Maps a terminology file defines" below.
- **Editions.** A code system is a URL and an edition: each SNOMED CT edition (its module id, from
  the file) is a code system of its own, with its own versions. SNOMED CT versions are ordered by
  their dates.
- **Concept maps.** Mappers upload ConceptMaps (JSON or XML; R3, R4 or R5) on the same upload
  page; `/mappings/maps` (Concept Maps, in the top bar) lists them, and `/mappings/maps/{id}` shows a map's groups and, a page at a
  time, a group's elements, each as a card (the same cards as a code's maps, below), with the code
  systems' displays, links to the codes, and the codes no code system in the group's scope has
  flagged. Only simple maps for now: a map must
  be new (its url and version; no updates yet), and nothing is checked about properties, dependsOn
  and products (they are kept). See "Concept maps" below.
- **A code's maps.** Below a code's details, the map elements that use it: "Maps from this
  code" (elements whose source it is, in groups whose source scope has this code system) and "Maps
  to this code" (elements with it as a target). Each is a card with the whole element (its source,
  and all its targets and relationships), since the element is what gets edited; the code itself
  is highlighted, and a card whose group's range of versions doesn't include the version shown is
  dimmed. At most 50 each way; only the maps, and the code systems' displays, the user may see.
  Then, in a version with an is-a hierarchy, the code's ancestors that maps use (as a source or a
  target), nearest first: links to them, with how many elements, not the maps themselves.
- **Background tasks.** Loading (and deleting) a version or a map runs as a task, at `/mappings/tasks`.

## Who can do what

| | |
|---|---|
| Anyone (as the code system's visibility allows) | browse it |
| `mappings` `manager` for a code system's URL | upload its versions, or load them from the server's terminology files; its title, visibility and current version; delete versions (for SNOMED CT: every edition) |
| `mappings` `manager` unscoped (every code system) | the above for every code system, and upload new ones |
| `mappings` `mapper` | upload ConceptMaps; owns the maps they upload (an owner can delete the map, and make a group of users an owner: any group for an administrator, otherwise one they are in) |
| Anyone logged in | propose changes to the maps they can see; comment on proposals; revise or withdraw their own |
| `mappings` `editor` for a map's URL (and the map's owners) | the map's proposals: their status (not `applied`) and category; hide proposals and comments |
| `mappings` `editor` unscoped (every map) | the above for every map, and the list of categories (`/mappings/categories`) |

A code system's visibility is `public` (anyone), `login` (logged in users) or `managers` (its
managers); a map's is `public`, `login` or `managers` (its owners, and mappers). The roles can
be a user's own or come from a group they are in, and a map's owners are users and groups: a
member of a group that owns a map is an owner, while the group is turned on. A code system or
map someone can't see is answered as if it didn't exist.

Uploading from software takes an API token (from the account page):

```
curl -u {login}:{token} --data-binary @codesystem.json -H "Content-Type: application/octet-stream" \
  "https://{server}/mappings/upload?fhirVersion=R4&visibility=public"
```

The answer (202) gives the task: `/mappings/tasks/{id}`, and `/mappings/tasks/{id}/status` as JSON.
An upload is streamed to a file in the data directory (`mappings/uploads`), after the permission
checks, and removed once the task has read it. The task reads it whole, so it can be no bigger than
`maxUploadMB` (default 256): a bigger one gets a 413. The same limit applies to each file read from
a package (a bigger one is skipped, with the reason).

- **The terminology server.** The module relies on a tx endpoint (`txServer`: an R5 one on this
  server) having every code system version it has, to search them with `$expand` (for proposals,
  to come):
  - a version loaded from a terminology file is one the tx library loads already. At start-up
    every such version (`cs_version.source`) must be named in the library: if one isn't, the
    server doesn't start (put the file back in the library, or delete the version);
  - an uploaded CodeSystem is published by that tx endpoint, from this module's database
    (`tx/mappings/mappings-source.js`), every ready version of it, in the id space `mappings`, and
    taking precedence over any other copy. Only the code systems whose visibility is public:
    anything on the tx server is as public as the tx server. The tx server picks up a version
    loaded or deleted, or a visibility change, within a minute.

## The model

The tables are in `schema.js`, which says what each holds.

- A **line** is one code system (later, one SNOMED CT edition each). Its codes are held once each
  (`code`: a code_id that stays the same across versions, and its latest display), and each
  **version**'s facts about them separately: display, definition, status (`inactive`, `deprecated`,
  `notSelectable`, from the FHIR concept properties as `CodeSystemUtilities` reads them),
  designations and properties.
- The hierarchy (nested concepts, and the `parent` and `child` properties) is held as child ->
  parent relationships per version, not as properties, with the closure (ancestor -> descendant)
  when the hierarchy means is-a (`hierarchyMeaning` `is-a` or absent).
- Every version keeps its relationships and closure, so any version can be made current, and
  maps can be checked against any version.
- The current version is the highest by version (compared as
  `VersionUtilities.compareVersionsGeneral` does) when the versions declare a `versionAlgorithm`,
  or when they all look like the same kind of version (all semver, all dates or all integers);
  else it is the one loaded last. A manager can fix it to another version.
- A version is read only once it is `ready`: that is set when its load has finished. A load that
  fails, or whose task is abandoned, is taken away again.

## Concept maps

A map is held as the R5 resource has it (`concept_map`, `cm_group`, `cm_element`, `cm_target`,
`cm_target_attr`, `cm_attr_def`), with three differences:

- **Relationships only.** An R4 (or R3) map is converted as the tx module converts it, but the tx
  module keeps each target's R4 equivalence beside the relationship, and this module doesn't:
  `equal`, `inexact`, `subsumes`, `specializes`, `disjoint`... become the nearest R5 relationship.
  A target with no relationship, or one that isn't an R5 relationship, refuses the upload.
- **A group applies to lines and versions (its scope), not to one version.** Each side of a group
  lists the lines it applies to (lines that share the URL: SNOMED CT editions), each with a range
  of versions, from and to (open at either end), in the line's release order. Loading a map works
  it out from the group's `source` / `target` and the version the map names:
  - the line: the code system's line; for SNOMED CT, the edition the version URI names (its
    module), or, with no version, the edition the uploader chose (default: the International
    Edition, 900000000000207008)
  - the range: from the version named onwards; with no version, every version; a version that isn't
    loaded leaves the range open (and the task's result says so)
  - a system that isn't held here has no scope: its codes aren't checked, until it is loaded

  Loading a code system later brings the groups that name it up to date: a side with no scope gets
  one (worked out as above; for SNOMED CT, with the edition chosen when the map was uploaded), and a
  range left open because the version named wasn't loaded starts at that version once it is. The
  server does the same at start up, for every code system some group names. A code system whose
  last version is deleted drops out of the scopes.

  When a map is exported, a group will say one version (the latest in its range). A version that a
  group's range starts or ends at can't be deleted.
- **Editing is by element, and kept.** A source code is one element in a group (repeats in an
  upload are merged, their targets together; targets beat noMap). Every change is a commit
  (`cm_commit`, in one sequence), and element rows are valid from one commit to another
  (`valid_from` / `valid_to`), so any past state of a map can be rebuilt. Loading a map is its first
  commit. Codes are held as text: with the group's lines they find the code systems' codes (a code
  id is per line, and one side can have several lines).

### Maps a terminology file defines

A sqlite-v2 terminology file can define concept maps (meta `implicitMaps`: the maps the tx server
serves from it, tx/sqlite-v2/README.md "Implicit maps"). Loading a version from the file loads
them too, after the code system (`cs-v2.js` `maps()`), and the task's result lists them:

- `{base}{key}` for each system the file maps to (LOINC: `http://loinc.org/cm/sct`,
  `http://loinc.org/cm/rxnorm`...): this code system to that one, over the file's mapping rows for
  that system, a group for each version the rows name. Each R4 equivalence becomes the R5
  relationship the tx server's `$translate` gives from this code system's side. One group, this
  system to the other: the tx server translates the other way too, and here the same elements are
  the maps to a code of the other system
- `<system>?fhir_cm=<relation>` for each association (SNOMED CT's historical associations:
  REPLACED BY, SAME AS, POSSIBLY EQUIVALENT TO, ALTERNATIVE): the code system to itself, over the
  active reference set rows that have a target

- `<edition version>?fhir_cm=<module>` (SNOMED CT) for each module whose concepts have alternate
  identifiers that are codes of another system (the LOINC Extension's LOINC codes): the module's
  concepts to those codes, `equivalent`, a group for each system. The tx server serves these from
  the content (`tx/sqlite-v2/snomed.js`), not from `implicitMaps`
- `{base}{key}` for each of `implicitMaps.within` (OMOP's `maps-to` and `maps-to-value`): the code
  system to itself, over its mapping rows of that property
- `{base}{from}-{key}-{to}` for `implicitMaps.through` (OMOP's `maps-to`), one for each two
  systems of `maps` that a code maps between (ICD-10-CM to SNOMED CT: `44819098-maps-to-44819097`):
  the first system's codes to the second's, through the code system's concepts. These are big: an
  OMOP release's `maps-to` has about 1.8 million mappings

Each has the file's version (a SNOMED CT version URI names the edition, so the editions' maps are
different maps), and `concept_map.defined_by` is the code system version. Its name is made of the
file's own keys (`OMOP_Concepts 44819098 maps-to 44819097 Concept Map`: OMOP's are vocabulary
concept ids), so each also has a title, which is what the pages show: the systems by what people
call them (`ICD-10-CM to SNOMED CT (through OMOP "Maps to")`, `OMOP to SNOMED CT`,
`SNOMED CT: REPLACED BY`), from `tx/sqlite-v2/implicit-map-names.js` (the tx server gives its
copy of the map the same name and title; a system that file has no label for is shown by its URL).
A map loaded before these maps had titles is given its title at start-up, from the file it came
from, if the server still has that file as that version. Such a map:

- applies, on each side that is that code system, to that version only (from and to it); its other
  systems are scoped as an uploaded map's are
- is read-only: it has no owners (not even an administrator can delete it or add owners), and no
  proposals can be made about it. It is visible as its code system is (and follows changes to that):
  when that is `managers`, to the code system's managers, not to the mappers who see other maps
- says what defined it: "defined by X version" on its page, in the list of maps, and on its cards
- goes when that version is deleted, and doesn't stop the version being deleted
- isn't loaded if a map with its url and version already is (the task's result says so)

A version loaded from a file before its maps came with it gets them from the terminology files
page (`/mappings/files`, beside the file the version came from) or its code system's Manage page:
"Load the file's concept maps" on the version (a task, `cm-load-file-maps`, for a manager of
the code system). The file is the one the version was loaded from (`cs_version.source`), from the
terminology cache or downloaded as for loading it, and must still be that version; the maps
already there are skipped, so it also loads any that are missing. Both pages say how many of the
file's maps are loaded (the file's header counts the maps it defines: `fileMaps`), and offer the
load only while some are missing; a file that defines none (RxNorm) says so.

Each version loaded has its own maps, so a code's page shows one version's: its own code system's
from the version shown (by default, the current one), and another code system's from that code
system's current version. The map pages and the list show every version's.

Loading reports, per group and side, how many codes the map uses, how many no line in the scope has,
and how many a line has but not in every version of the range. Users who change maps are copied
into `app_user` (id, login, name), so the rows that say who did something keep meaning it.

## Proposals

A change to a map is proposed, discussed, and decided, before it is made. A proposal is about one
element of a group (the unit of editing), at `/mappings/proposals/{id}`:

- **What it proposes.** A new element in a group, a change to one, or deleting one. A change gives
  the whole element as it should be: the source code, targets with relationships (R5 only),
  comments, no map, and each target's dependsOn and products. A change that takes away every
  target (and isn't no map) is a delete. A code that has an element in the group can only have a
  change proposed, not a new one. The proposal keeps the element as it was when proposed, and its
  page says if it has changed since.
- **Why, and what kind.** A justification (markdown: CommonMark, rendered with no HTML of its own)
  and the kind of change: correction, refinement, documentation or change proposal (a delete is
  only a correction or change proposal).
- **The panel.** Proposals are made in a panel over the page (`assets/propose.js`): from an
  element's card (on a code's page or the map's: "Propose a change"), from a code ("Propose a new
  mapping from this code": the groups whose source has the code system), or from a group on the
  map's page. Codes are searched on the module's terminology server (`txServer`, with `$expand`
  and a text filter, in the version at the end of the group's range); a code system it doesn't
  have (not held here, or not public) is typed in. dependsOn and product values: a code system
  from the module's, searched the same way.
- **The history.** Created, revisions (with what it said before), comments (markdown), status and
  category changes (with a note), withdrawn, hidden: one list, in order.
- **Statuses.** `proposed` (to start with), `waiting` (on input), `queued` (for discussion),
  `rejected`, `rejected-closed`, `approved`, `applied`, `closed`. Editors choose any but
  `applied`, which only processing the proposal sets (to come). `rejected-closed`, `applied` and
  `closed` are closed: no more comments. The proposer can revise or withdraw (closed) a proposal
  while it is `proposed` or `waiting`.
- **Categories.** One list for the module, kept by editors for every map; editors put a proposal
  in one, to manage the work. A retired category stays on its proposals but can't be chosen.
- **Hiding.** Editors hide a proposal (then only the map's editors and the proposer see it) or a
  comment (it stays in the history, hidden: editors see it).
- **Who sees them.** Anyone sees the proposals on the maps they can see, at `/mappings/proposals`,
  filtered by status (open by default), code system, category and who proposed them. A code's
  page flags each element card with its open proposals, and says how many open proposals for new
  mappings use the code (from it, or to it), with links to them.

## Scores

Users score points for what they do (`mappings/scores.js`):

| Action | Points |
|---|---|
| making a proposal | 5 |
| commenting on a proposal (an editor's note with no change of status is a comment) | 1 |
| uploading a code system or concept map: a load task that loads something (an upload, a server file, a package that loads at least one resource) | 10 |
| a proposal accepted: an editor moves it to approved (or it is applied); the proposer scores, not for accepting their own | 10 |

Each action scores once for what it is about (a proposal approved, sent back and approved again
scores once). The points are a ledger, `user_score`, one row for each action that scored, and a
user's score is the sum; the totals are held in memory, so a page shows a score without a query.
Nothing takes points back yet (a hidden comment, a deleted map, a proposal rejected after it was
approved keep what they scored).

A score above 0 shows after the user's name: in the navbar (their own, linked to `/mappings/score`,
the list of what they scored for), and wherever the mappings pages name a user (proposals and
their history, map owners, tasks, the versions a code system's Manage page lists).

Schema version 10 makes the table and scores what was done before: proposals made, comments,
proposals accepted, and the load tasks that finished.

## Tasks

Tasks are rows in the `task` table, so several processes can share the queue: a process claims a
queued task (`FOR UPDATE SKIP LOCKED`) and keeps its heartbeat fresh while it runs. A running task
whose heartbeat is older than `tasks.staleSeconds` belonged to a process that stopped; it is failed
and cleaned up after. Today the module runs on the master only (it is not one of the cluster's
worker modules).

A task is seen by who asked for it. A task about a map (loading or deleting one) is also seen by
mappers (who may see every map); any other by the managers of the code system it is about, once
it is known to be about one (only after the uploader is found to manage it), and by managers of
every code system.

## The pages without this module

The code system and concept map pages, and the stores under them, are the tx module's
(`tx/view/`: `browser.js`, `pages.js`, `cs-store.js`, `cm-store.js`, and the readers `cs-content.js`,
`cm-content.js` and `cs-v2.js`). This module extends them with who may see what, uploads, owners,
proposals and scores, over a MySQL database. The tx module can also show them by itself, over a
copy of an endpoint's own content, with none of that: see [tx/view/README.md](../tx/view/README.md).

## Configuration

```jsonc
"mappings": {
  "enabled": true,
  "database": {
    "type": "mysql",                  // optional: MySQL is the only kind
    "socketPath": "/var/run/mysqld/mysqld.sock",   // MySQL on this machine; else "host" and "port"
    "database": "mappings",
    "user": "fhirsmith",
    "passwordEnv": "FHIRSMITH_MAPPINGS_PASSWORD",   // or "passwordFile"
    "connections": 10
    // MySQL on another machine: "ssl" (TLS), or "serverPublicKeyFile": see mysql.md
  },
  "tasks": { "pollSeconds": 2, "staleSeconds": 120, "concurrency": 1 },
  "maxUploadMB": 256,
  "maxClosurePerConcept": 100,
  "txServer": "/tx/r5"
}
```

The `database` settings are the same as the rest module's: [Connecting to MySQL](../mysql.md)
says what each does, how to make the database, and how to set up the login so it survives a
MySQL restart.

`maxClosurePerConcept` (default 100) bounds an is-a hierarchy's closure (`cs_closure`): a version
whose closure has more rows than this many a concept (and more than a million) isn't loaded. It
is the average number of ancestors a concept has. A hierarchy that is one long chain has n²/2 rows, so without it a small upload could fill the database.

`maxUploadMB` (default 256) is the largest upload, and the largest file read from a package. A
load reads the file whole and parses it in the server process, so this bounds the memory one
upload can take (several times the file's size). Behind nginx, `client_max_body_size` for
`/mappings/upload` must be at least this.

`txServer` is the path of one of the tx module's endpoints, an R5 one; the tx module must be
enabled, in the same server. Left out, the uploaded code systems aren't published (a warning at
start-up). Every tx process reads the code systems from the module's database itself, so the
mappings module can run in the master only.

The database must exist, with a user that can create tables: the module creates and upgrades its
own schema at start-up (`schema_info` holds its version). MySQL 8 or later (`SKIP LOCKED`).

## Tests

`tests/mappings/`: the CodeSystem reading and closure run always; the database tests run when
`FHIRSMITH_TEST_MAPPINGS_MYSQL` names a MySQL database (`host:port/database:user`, the password in
`FHIRSMITH_TEST_MAPPINGS_MYSQL_PASSWORD`). That database is emptied by the tests.
