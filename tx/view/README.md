# The view of a tx endpoint's content

`modules.tx.view` gives a tx endpoint a browser for what it has loaded: its code systems, searched
by code or display, each code with its details and the mappings that use it, its value sets and
what they depend on, and its concept maps.
It is at `<endpoint>/browse` (`/tx/r5/browse`), open to anyone, as the endpoint's content is.
Nothing is uploaded to it and nothing in it can be changed.

`<endpoint>/browse/search` (Search, in the menu) searches every code system at once: the codes
that are the text or start with it, then the codes whose display has its words (whole words, the
last one possibly just started; case and accents don't matter), best match first, then the codes
with another designation, or another form of the code, that has them (the table says which). The matches are a
table (code, display, code system, version), since each says which code system it is in; a
SNOMED CT version is shown as its edition's short code and date, and an inactive code is greyed.
It uses full text indexes of the displays and the other designations (`code_text` and
`designation_text` in `schema-sqlite.js`), so it is only in this SQLite view, not the mappings
module's MySQL database.

The search within one code system finds codes by their other designations and forms too, after
its matches on the code and the display.

A code's parents and children are listed under its details here, before the maps from and to it
(in the mappings module's pages they are a tab).

`<endpoint>/browse/vs` (Value Sets, in the menu) lists the value sets, a page at a time, filtered
by the server (there are too many for the page to do it): `q`, words of the name, title, URL or
source (`-word`: without it; a word the lists contract a URL to, such as `vsac` or `tho`, is in
the URLs that start that way; the filters of the other lists take `-word` too);
`system=<code system URL>`, the value sets that depend on a code system (they name it, or include
a value set that does, at any depth; with `edition=<module id>`, on that edition of SNOMED CT);
`uses=<value set>`, the value sets that depend on a value
set (the same closure); `usedby=<value set>`, the value sets it depends on. The code system list
and a code system's page say how many value sets depend on it, and link to them. A value set's
page (`<endpoint>/browse/vs/<n>`) has the code systems it takes codes from, the value sets it
includes, how many depend on it, the concept maps it is the source or target scope of, and a
link to the endpoint's own page for it (`<endpoint>/ValueSet/<id>`: its definition, expansion
and operations). A concept map's page links to the value sets of its scopes.

SNOMED CT is held an edition at a time, and a value set depends on an edition by the version it
names SNOMED CT at (`compose.include.version`, or an expansion's): the edition of that version,
or every edition when it names no version. So the editions' counts differ, and each edition's
links list its own.
Most value sets name SNOMED CT without a version, so most of an edition's count is value sets
that were not written for it. An edition's count therefore also says how many depend on it by a
version of it ("by version", linked to them: `&named=1`).

A concept map is different: a group that names SNOMED CT without a version is taken to be the
International Edition's (or the only edition held), not every edition's.

The view holds one row a value set URL: the version the server gives when asked for the URL
alone, from the first provider that has it. It holds what a value set is known by and what its
compose names (an expansion's code systems, when there is no compose), not its codes.

```jsonc
"tx": {
  "view": {
    "enabled": true,
    "endpoint": "/tx/r5",            // optional: the first R5 endpoint; the pages are at /tx/r5/browse
    "file": "/data/view.db",         // optional: tx-view/view.db in the data directory
    "maxClosurePerConcept": 100,     // optional: the largest hierarchy closure, in rows a concept (default 100)
    "baseUrl": "https://tx.example.org" // optional: the server's public address, for the sitemap
  }
}
```

## Crawlers

The pages are open to crawlers, except a search (`q=`) and a later page of a list (`offset=`), in
any page, and the parts of a page that are fetched on their own (`search/results`,
`cs/<n>/search`, `cs/<n>/code`). Those are sent with `X-Robots-Tag: noindex, nofollow` (and the
same in the page), and the server's default `/robots.txt` disallows them. That keeps out the
crawlers that do as they are asked; the ones that don't meet the limits below.

`<endpoint>/browse/sitemap.xml` leads crawlers to the rest: a sitemap index of
`sitemap-1.xml.gz`, ... (50,000 pages each), naming the three lists and the page of each code
system, value set and concept map (not each code). It is built when first asked for and kept
until the view is next updated. A sitemap's URLs are absolute: they start with `baseUrl`, or
without it the address the request came to (right only behind a proxy that passes the host and
scheme on; two such addresses are kept). The server's default `/robots.txt` names the sitemap
(a `Sitemap:` line, at the same address); a `robots.txt` of your own in `server.webBase` replaces
the default, and has to name it itself.

The pages read a SQLite file (the tables in `schema-sqlite.js`), built by a background
thread (`view.js`, `view-worker.js`) from the endpoint's content, in this order:

- each sqlite-v2 terminology file, with the concept maps it defines
- each CodeSystem resource that has concepts (not supplements, nor `content: not-present`)
- each other code system provider, through `indexIterator()` (`tx/cs/cs-api.js`): the codes it can
  list, with their displays and properties (`indexProperties()`: what `properties()` gives,
  unless the provider says otherwise; NDC gives none), and whatever else a code is to be found
  by (`indexTerms()`: ICD-11's short codes, since its codes are entity ids), and their designations where the provider gives them
  (`indexDesignations()`: ICD-11's, in every language it has). A provider whose codes can't be enumerated gives what it knows of:
  HGVS, the codes it has found valid; UCUM, the common units and the units UCUM defines. NDC
  lists its packages' 11-digit codes as well as their 10-digit ones. One that lists nothing
  isn't in the view
- the concept maps those providers give for the index (`indexMaps()`): NDC's, from each
  package's 10-digit code to its 11-digit form. These are for browsing: `$translate` doesn't
  know of them
- each ConceptMap resource
- each value set the value set providers give (`scanAllValueSets()`), then the closure of what
  they include (`vs_closure`), worked out again each time

The file is kept across restarts. Each thing in it records what it was built from (a file's name,
size and date; a resource's URL, version and package, and for a provider's codes the code
system's version, since content doesn't change without a version change; and what the provider's `indexKey()` says besides: HGVS, how
many codes it knows), so an update only builds what is new or changed and drops
what the endpoint no longer has. An update runs after the server starts, and again when the
endpoint's code systems change. When only the value sets may have changed (a provider's
`scanSignature()` does: VSAC's, when it is synchronised) only they are gone through, and the
pages stay up meanwhile. Until the first update after a start has finished, every page
says "Indexing terminology content for use" and what it is doing (`<endpoint>/browse/status` shows the last update's result
afterwards, and what could not be brought in). The file is a copy: delete it and it is built
again; it needs no backup.

The pages' queries may take 10 seconds each: one that takes longer is stopped and the page says so
(503), and so does a page asked for while 24 others are being answered, so that searches can't
hold every connection to the file. A full text search whose words are in too many displays to
put in order (more than 50,000: "of") gives the first matches there are, not the best. What the
status page says of a failure has files' names without their folders; the log has the whole text.

In a cluster the master builds the file and has the pages: the launcher sends `<endpoint>/browse`
to it (`cluster.js`). An nginx that does the launcher's job needs the same rule.

## Licence and copyright statements

A code system whose provider has a statement for the client (SNOMED CT, CPT: `clientStatement()`,
see `tx/cs/cs-api.md`) has it wherever the pages show its concepts: a code system's page (the
matches and the code's details), the search of every code system (for the code systems the matches
are from), a code's mappings (the code systems they go to and come from), and a concept map's
elements (the group's two code systems). The lists of code systems, value sets and concept maps
show no concepts, and have none.

The mappings module's proposal page and list of proposals have them as well, for the code systems
of each proposal's group.

## The endpoint's operations

The list of code systems and a code system's page link to the endpoint's own page for the code
system, at its Operations tab (`<endpoint>/CodeSystem/<id>?_format=html/ops`): a provider's under
the id the endpoint gives it (`x-<id>`), a resource's under its own. The id is taken from the
endpoint's provider when the page is made, not kept in the view.

## The code

| | |
|---|---|
| `browser.js` | `TerminologyBrowser`: the pages' handlers, over the two stores. `TxContentBrowser`: the view (its routes, its template, the "building" state). The mappings module extends the first |
| `view.js`, `view-worker.js` | working out what the endpoint has, and the thread that writes it |
| `db-sqlite.js`, `schema-sqlite.js` | the SQLite database and its tables |
| `cs-store.js`, `cm-store.js` | reading and writing code systems and concept maps (SQLite here; MySQL for the mappings module, `mappings/db.js`) |
| `vs-store.js` | reading and writing value sets (SQLite only: the mappings module has none) |
| `cs-content.js`, `cm-content.js`, `cs-v2.js`, `vs-content.js` | the rows of a CodeSystem, a ConceptMap, a sqlite-v2 terminology file, a ValueSet |
| `pages.js`, `view-template.html`, `assets/` | the HTML. `pages.at(base)` makes the pages for another path |

Tests: `tests/tx/view/`, and the stores' in `tests/mappings/` (on SQLite always; on MySQL when one is configured).
