# Mappings

A module for maintaining mappings between code systems (SNOMED CT, LOINC, RxNorm, OMOP...),
crowdsourced: people propose changes, and groups of editors review them and commit them; the whole
approved set is released regularly as a FHIR package of ConceptMaps.

This first part is the code systems themselves, held across their versions, since maps change as
the code systems do. It is at `/mappings`.

## What it does now

- **Browsing.** `/mappings` lists the code systems. A code system's page has a search on the left
  (codes that start with the text, or whose latest display contains it; codes that are not in the
  current version only when asked for) and a code's details on the right: in a chosen version
  (default: the current one), its display, definition, status, parents and children, designations
  and properties, and its history across the versions loaded. Every state is a link
  (`/mappings/cs/{id}?q=...&code=...&version=...`).
- **Uploading.** Managers upload a CodeSystem resource (JSON or XML; R3, R4 or R5, converted to R5
  as the tx module reads them). It must be `complete` and have a `version`; a version already
  loaded is refused. Supplements aren't loaded yet; sqlite-v2 terminology files come next.
- **Background tasks.** Loading (and deleting) a version runs as a task, at `/mappings/tasks`.

## Who can do what

| | |
|---|---|
| Anyone (as the code system's visibility allows) | browse it |
| `mappings` `manager` for a code system's URL | upload its versions; its title, visibility and current version; delete versions |
| `mappings` `manager` unscoped (every code system) | the above for every code system, and upload new ones |

A code system's visibility is `public` (anyone), `login` (logged in users) or `managers` (its
managers). A code system someone can't see is answered as if it didn't exist.

Uploading from software takes an API token (from the account page):

```
curl -u {login}:{token} --data-binary @codesystem.json -H "Content-Type: application/octet-stream" \
  "https://{server}/mappings/upload?fhirVersion=R4&visibility=public"
```

The answer (202) gives the task: `/mappings/tasks/{id}`, and `/mappings/tasks/{id}/status` as JSON.
There is no size limit on an upload: it is streamed to a file in the data directory
(`mappings/uploads`), after the permission checks, and removed once the task has read it.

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
- Only the **current** version, and versions something is pinned to, keep their relationships and
  closure. The other versions keep their facts, so a code's history is complete, but their
  structure is dropped to save space (a version loaded that won't be current is loaded without
  it). Pins come with the maps.
- The current version is the highest by version when the versions declare a `versionAlgorithm`
  (compared as `VersionUtilities.compareVersionsGeneral` does), else the one loaded last. A manager
  can fix it to another version that still has its structure.
- A version is read only once it is `ready`: that is set when its load has finished. A load that
  fails, or whose task is abandoned, is taken away again.

## Tasks

Tasks are rows in the `task` table, so several processes can share the queue: a process claims a
queued task (`FOR UPDATE SKIP LOCKED`) and keeps its heartbeat fresh while it runs. A running task
whose heartbeat is older than `tasks.staleSeconds` belonged to a process that stopped; it is failed
and cleaned up after. Today the module runs on the master only (it is not one of the cluster's
worker modules).

## Configuration

```jsonc
"mappings": {
  "enabled": true,
  "database": {
    "type": "mysql",                  // optional: MySQL is the only kind
    "host": "localhost",              // or "socketPath"
    "port": 3306,
    "database": "mappings",
    "user": "fhirsmith",
    "passwordEnv": "FHIRSMITH_MAPPINGS_PASSWORD",   // or "passwordFile"
    "connections": 10
    // "serverPublicKeyFile" / "allowPublicKeyRetrieval": as for the rest module's MySQL databases
  },
  "tasks": { "pollSeconds": 2, "staleSeconds": 120, "concurrency": 1 }
}
```

The database must exist, with a user that can create tables: the module creates and upgrades its
own schema at start-up (`schema_info` holds its version). MySQL 8 or later (`SKIP LOCKED`).

## Tests

`tests/mappings/`: the CodeSystem reading and closure run always; the database tests run when
`FHIRSMITH_TEST_MAPPINGS_MYSQL` names a MySQL database (`host:port/database:user`, the password in
`FHIRSMITH_TEST_MAPPINGS_MYSQL_PASSWORD`). That database is emptied by the tests.
