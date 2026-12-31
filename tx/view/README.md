# The view of a tx endpoint's content

`modules.tx.view` gives a tx endpoint a browser for what it has loaded: its code systems, searched
by code or display, each code with its details and the mappings that use it, and its concept maps.
It is at `<endpoint>/browse` (`/tx/r5/browse`), open to anyone, as the endpoint's content is.
Nothing is uploaded to it and nothing in it can be changed.

```jsonc
"tx": {
  "view": {
    "enabled": true,
    "endpoint": "/tx/r5",            // optional: the first R5 endpoint; the pages are at /tx/r5/browse
    "file": "/data/view.db",         // optional: tx-view/view.db in the data directory
    "maxClosurePerConcept": 100      // optional: the largest hierarchy closure, in rows a concept (default 100)
  }
}
```

The pages read a SQLite file (the tables in `schema-sqlite.js`), built by a background
thread (`view.js`, `view-worker.js`) from the endpoint's content, in this order:

- each sqlite-v2 terminology file, with the concept maps it defines
- each CodeSystem resource that has concepts (not supplements, nor `content: not-present`)
- each other code system provider, through `indexIterator()` (`tx/cs/cs-api.js`): the codes it can
  list, with their displays. A provider whose codes can't be enumerated gives what it knows of:
  HGVS, the codes it has found valid. One that lists nothing isn't in the view
- each ConceptMap resource

The file is kept across restarts. Each thing in it records what it was built from (a file's name,
size and date; a hash of a resource), so an update only builds what is new or changed and drops
what the endpoint no longer has. An update runs after the server starts, and again when the
endpoint's code systems change. Until the first update after a start has finished, every page
says "Building view" and what it is doing (`<endpoint>/browse/status` shows the last update's result
afterwards, and what could not be brought in). The file is a copy: delete it and it is built
again; it needs no backup.

In a cluster the master builds the file and has the pages: the launcher sends `<endpoint>/browse`
to it (`cluster.js`). An nginx that does the launcher's job needs the same rule.

## The code

| | |
|---|---|
| `browser.js` | `TerminologyBrowser`: the pages' handlers, over the two stores. `TxContentBrowser`: the view (its routes, its template, the "building" state). The mappings module extends the first |
| `view.js`, `view-worker.js` | working out what the endpoint has, and the thread that writes it |
| `db-sqlite.js`, `schema-sqlite.js` | the SQLite database and its tables |
| `cs-store.js`, `cm-store.js` | reading and writing code systems and concept maps (SQLite here; MySQL for the mappings module, `mappings/db.js`) |
| `cs-content.js`, `cm-content.js`, `cs-v2.js` | the rows of a CodeSystem, a ConceptMap, a sqlite-v2 terminology file |
| `pages.js`, `view-template.html`, `assets/` | the HTML. `pages.at(base)` makes the pages for another path |

Tests: `tests/tx/view/`, and the stores' in `tests/mappings/` (on SQLite always; on MySQL when one is configured).
