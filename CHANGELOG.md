# Changelog

All notable changes to Health Intersections FHIRsmith will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.8] - 2027-mm-dd

### Security

- 

### Added

- 

### Changed

- server: the stall watchdog counts garbage collection, and a stall is load only when the operations' steps account for it. A stall that is mostly garbage collection says so (how long, how many, the longest), and a step that held the loop says how much of it was collection: a 1.3 s step on tx.fhir.org that takes 23 ms without one. Steps that don't account for a stall (two steps of 17 ms in a stall of a second, 2027-01-01) no longer make it load: the verdict says what they account for, and that the rest was outside the JavaScript it could see. The counts are taken at the heartbeat, where the stall starts, not when it is noticed

### Fixed

- 

### Removed

-

### Tx Conformance Statement

(paste)

## [1.2.7] - 2027-01-01

### Security

- dependencies updated for `npm audit` (no change to package.json: newer versions within the ranges already allowed)

### Added

- tx: a browser for what an endpoint has loaded, at `<endpoint>/browse` (`modules.tx.view`: `{ "enabled": true }`, with `endpoint`, `file` and `maxClosurePerConcept`; off by default). Its code systems, searched by code or display, each code with its details, its parents and children, and the maps from and to it; a search of every code system at once (`/browse/search`: codes, displays, other designations and other forms of a code, by full text index); its value sets, with the code systems and value sets each depends on and what depends on it; and its concept maps. Read only, and open to anyone, as the endpoint's content is. The pages read a SQLite copy of the content, built in the background after the server starts and updated when the content changes (the pages say what is being indexed until the first update is done; `/browse/status` has the result); a page's query is stopped after 10 seconds. The tx pages' menu gets a Browse item, the server's home page a Terminology Browser panel, and the daily report says how many hits the browser had. In a cluster the master builds the file and has the pages (the launcher sends `<endpoint>/browse` to it; an nginx doing the launcher's job needs the same rule). See tx/view/README.md
- tx: code system providers can say what they have for the browser's index, where their codes can't be listed for an expansion: HGVS gives the codes it has found valid, UCUM the common units and the units UCUM defines, NDC its packages' 11-digit codes as well as the 10-digit ones, with a map from each package's 10-digit code to its 11-digit form (for browsing: `$translate` doesn't know of it), and ICD-11 its short codes (`1A00`) and its designations in every language
- publisher: the task tables (the publisher home page and the tasks page) have Draft and Publish columns: how long the draft build and the publication run each took, as mm:ss (to the failure, for a run that failed; so far, for one still running). The wait for approval is in neither. The Package column is `package#version` in the page's font (the ID and Version columns are gone), Queued is the date alone (dd-mm-yy; the time is the tooltip), and User is the login name, cut at an `@` (the name and whole login are the tooltip)

### Changed

- server: the stall watchdog says which kind of stall it was. A stall file ends with a verdict: one operation's step that held the loop (how long, without a pause), or load: many operations, each pausing as it should, whose steps ran one after another in one turn of the loop (how many, and the longest). Each sample says how long the operation's step under way had run. A stall that was load is logged as information, not a warning: a burst of type-ahead searches made a series of 1 s stalls on tx.fhir.org with nothing to fix in them. (OperationContext records where its steps begin and end, in shared memory: library/monitor/slice-meter.js)
- tx (sqlite-v2): a text search word's concepts (the index words it starts: 'no' is 816 words and 34,000 concepts in SNOMED CT) are unioned 200 words at a time with a pause between, by `orMany` (a quarter of the time), and the big sets are kept for the next search with the word: a burst of 495 type-ahead searches in 30 s ('no known allergies to medication', 'no allergy noted', ...) built the sets for 'no' and 'to' hundreds of times, each in one step, holding tx.fhir.org's event loop for 1-2 s at a time on all three processes. Ties ordered by code number compute each code's key once (a broad search under `<< 404684003` sorts 22,500 hits)
- tx (sqlite-v2): a code system's stored order arrays are read on first use by one load a block range at a time (`orderBlocksChunk`, 1 MiB), which requests wait for, rather than in one statement where the result is ordered: OMOP's are 29 MB each, and the first `$expand` in each process held the event loop for 1.5-2.7 s
- tx (HTML): the JSON and XML tabs of a resource page show its codes up to 256 KB of their JSON, as well as up to 1,000 of them, with the whole resource a link away as before: ICPC-2's 744 concepts, with their translations and inclusion and exclusion texts, made a 3.4 MB XML page that held tx.fhir.org's event loop for 1.2 s (now 111 concepts, 0.75 MB)
- mappings: the code system and concept map pages, and the stores under them, are now the tx module's (`tx/view/`), which this module extends with who may see what, uploads, owners, proposals and scores
- tx: a server that holds SNOMED CT now serves the code system `http://hl7.org/fhir/tools/CodeSystem/snomed-semantic-tags`: the semantic tags that fully specified names end in ("finding", "morphologic abnormality"), derived from each SNOMED CT file when it is loaded, with the editions and versions each tag is used in as the properties `edition` and `version`. A tag is listed if the fully specified names of at least 5 active concepts end in it. SNOMED CT has no list of its tags; this is for clients that need to tell a fully specified name from another term (the validator does)
- tx: `$validate-code` with a code system that is only a fragment: a filter that doesn't select the code in the fragment no longer makes the code "not in the value set" - the rest of the code system might put it there - so the result is true with a warning (`VALUESET_FILTER_FRAGMENT`). A list of codes, or an exclude that names codes, decides as before
- tx: `$validate-code`: a display given for a code that has no display and no designation at all is now wrong (`NO_KNOWN_DISPLAY_NONE`, an error unless display warnings are on), where it was not checked
- tx: `$validate-code` against a value set that lists codes of a code system (or version) the server doesn't have now uses the list. A code that isn't listed is not in the value set: the result is false with a `not-in-vs` error, and the unknown code system is reported as `x-unknown-system` (it was "could not be found, so the code cannot be validated", with `x-caused-by-unknown-system`, which validators report as a warning). A listed code still can't be validated, as before. A code that differs from a listed code only by case gets a new message (`UNKNOWN_CODESYSTEM_CASE`): without the code system it isn't known whether its codes are case sensitive. Includes with filters, or with no list, are unchanged

### Fixed

- library (FHIRPath): brought into line with fixes to the FHIRPath engines in org.hl7.fhir.core. Values of different types are not equal or equivalent unless one converts implicitly to the other (`1 = '1'` and `true = 'true'` are false, `1 = 1.0` and `1 = 1 '1'` are true), in `=`, `!=`, `~`, `!~`, `|`, `in`, `contains`, `distinct()`, `intersect()` and `exclude()`; `!=` on collections is true as soon as one pair of items differs; times are compared by their parts (`@T10:30:00 = @T10:30:00.0`, and times of different precisions are not comparable), in `|` and `distinct()` too; string equivalence normalises white space
- library (FHIRPath): adding a quantity to a date, date-time or time (and subtracting one) is done on the text of the value: the result has the precision and the time zone offset of the value (none, if it has none), whatever the time zone of the server. A quantity more precise than the value is converted to its precision (`@2014 + 23 months` is `@2015`). A Date takes only years, months, weeks and days, and a Time only hours, minutes, seconds and milliseconds: any other unit is an error (`today() + 12 hours`). An amount of more than 50 digits (`1E-400`) has no result
- library (FHIRPath): `$index` is set in `where()`, `exists()` and `all()`; a resource with no content exists (`exists()`, `empty()`); arithmetic with a Quantity whose unit is not a UCUM code (or a calendar duration) has no result, while one with no unit and no code counts as `1`; `abs()` and `power()` of Integers are Integers (`power()` of 0, 1 and -1 whatever the exponent; a result that isn't an Integer's is empty), and `truncate()` of -0.5 is 0; `toBoolean()` takes 't', 'yes', 'y', '1', '1.0' (and their opposites); `toInteger()` and `toDecimal()` take only what FHIRPath writes as a number (no exponent), though `toDecimal()` of what is already a number is that number; the `convertsToX()` functions are empty for an empty focus, and treat a value in a resource as a literal of its type; `single()` of nothing is empty; `matches()` and `matchesFull()` with an empty string or expression are empty; a time literal that isn't a time of day (`@T25:00`) is empty; an empty delimited name (` `` `) is a syntax error; `$total` outside `aggregate()` is empty
- library (FHIRPath): `memberOf()` on a CodeableConcept asks about each coding on its own (one that isn't valid doesn't hide one that is in the value set), and a wrong display doesn't make the answer false; `htmlChecks()` allows `nowrap` on `th`
- library (snapshot generation): follows the changes to the generator in org.hl7.fhir.core 7.1.0. A profile can't lower the minimum of a slice that its base defines, nor make a binding weaker than its base has it (an obligation profile is only held to this for a required binding); slicing rules can go from openAtEnd to closed and not the other way; only the first element of a differential can be the root; an element with an empty path is refused; inherited obligations are applied to the slices of the base that the profile doesn't mention; an inherited obligation on an element with a required binding no longer fails; two profiles that each need the elements of the other get an error saying so, whichever is generated first; a definition of one character is no longer lost; and a profile is an obligation profile if it has any of the three URLs the flag has had
- library (snapshot generation): a profile with no snapshot that had its element ids set is no longer left with an empty snapshot, which stopped a snapshot being generated for it when it was next asked for (so obligations inherited from such a profile were not applied)
- library (snapshot generation): slices and reslices are generated as org.hl7.fhir.core now does. A slicing on a slice says how that slice is resliced: it is kept in the snapshot (inherited, from the differential, or both - where the differential can only add to the inherited one), and no longer taken for the slicing of the slicer or dropped. An inherited reslice keeps its own cardinality. A rule for something inside an inherited slice applies to that slice when the differential has no element for the slice itself (it was applied to the unsliced element). New messages: a slice with a slicing where the differential doesn't restate the slicer (error), a slicing on a slice that has no reslices (warning), a reslice whose parent slice isn't there (`SLICE_RESLICE_NO_PARENT`, an error), and rules inside a slice that neither the differential nor the base defines (error or warning)
- publisher: a publication that fails after the IG Publisher has started writing to the web folder - the publisher failing, the checks, the commit - puts the web folder back as it was. Only a failed package check did; any other failure left its output there (staged, when the commit failed), and every later publication to that website failed with `cannot pull with rebase: Your index contains uncommitted changes` until it was cleaned up by hand
- tx (UCUM): what is in square brackets is one unit's name, whatever printable characters it has: `[m/s2/Hz^(1/2)]` is one unit, not an expression

### Tx Conformance Statement

FHIRsmith v1.2.7 passed all 7114 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner v7.0.11)

## [1.2.6] - 2026-12-30

### Changed

- tx (sqlite-v2, SNOMED CT): an ECL member filter reads its reference set's rows 5,000 concept ids at a time, not 25,000: one matching most of the ICD-10 map (`^ 447562003 {{ M correlationId = 447561005 }}`) decoded tens of thousands of rows between pauses, holding tx.fhir.org's event loop for 1 s; it now pauses about every 25 ms, and is faster in all (380 ms to 240 ms on the International edition)
- tx (sqlite-v2, SNOMED CT): the history index (`{{ + HISTORY }}`) is built in pieces of 5,000 concepts (`memberRangeChunk`), not 50,000: SAME AS's inactive concepts cluster, so one piece took 517 ms on the International edition, and held two of tx.fhir.org's processes for 1 s at once. It's now 15 ms at most, and the whole build 74 ms rather than 615
- tx: the operations page (`op.html`) asks the server for the value sets whose url contains what's typed (`op-value-sets`, 50 at most): it carried every value set url, 3.4 MB, and building it held tx.fhir.org's event loop for 1.1 s when a crawler fetched it. The page is now 6.6 KB. The value set urls are read a piece at a time, and kept 5 minutes for the suggestions
- tx (sqlite-v2, SNOMED CT): an ECL concrete-value comparison that matches many stored values (`(392259005 OR 323509004 OR 24700007) : * > #100`) loads their sets 500 values at a time with a pause between, not as one OR of thousands of sets loaded before evaluating: it held tx.fhir.org's event loop for 13.7 s (2.15 s unbroken on the International edition, now 0.73 s with no piece over 110 ms)
- tx (sqlite-v2): the order of text-search hits with equal scores reads their concept rows 5,000 at a time with a pause between: `filter=de` under a big hierarchy read tens of thousands of rows in one go, 3.2 s on tx.fhir.org
- tx: a value set sent with a request (tx-resource, valueSet) is converted to R5 a piece at a time (`ValueSet.createAsync`), letting other requests run: a `$validate-code` with an NDC/RxNorm value set whose expansion had tens of thousands of codes held tx.fhir.org's event loop for 3.4 s
- tx (sqlite-v2): a literal property filter with an `in` list reads the property's stored values once for the request and looks each value up, rather than reading and comparing every stored value for each value in the list: `EXAMPLE_UNITS in` its 1,093 LOINC values read 1,093 rows 1,093 times, a 323 ms block, now 14 ms

### Fixed

- tx ($expand): `property=*` on LOINC no longer takes time that grows with the square of a concept's property values: LOINC Parts are the target of up to 185,135 links (LP432695-7), and adding each value searched the entry's property list, so paging `http://loinc.org/vs` with `property=*` held tx.fhir.org's event loop for 21-30 s. The properties are found through an index (100,000 values: 24 s, now under 2 s)
- library (FHIRPath type checking): the type of `repeat()` is the types of every round, not only the first: `Patient.repeat(children()).lowerLimit` was reported as a name that isn't valid for any of the possible types
- library: a StructureDefinition whose elements refer to each other by contentReference (`X.a` to `#X.b`, and `X.b` to `#X.a`), or that has an element with no path, gets an error saying so when its children are asked for (snapshot generation, the element model), not a stack overflow or a `TypeError`
- publisher: a publication run's working copies of the IG (the publisher's `ig-builds` and `web-root` folders) are made in `publish-temp` in the task folder, not the system temp folder, and removed once the web folder is pushed. They were never removed, so on a server whose `/tmp` is in memory they accumulated until builds failed with `No space left on device`
- tx (UCUM): an annotation can only contain the characters 33 - 126: one with a space (`{delivered dose}`), a control character or DEL in it was accepted as a valid code, and is now an error saying which
- tx (UCUM): the value of a `canonical` filter is a unit, and need not be in canonical form itself: `canonical = a` selects the units of time, as `canonical = s` does (it selected nothing; the FHIR specification's all-time-units value set is `canonical = a`). A value that isn't a UCUM unit is an error (422), and a filter for the dimensionless units is no longer treated as no filter at all
- tx (UCUM): character references in the UCUM essence are read as the character they stand for: the name of the ampere was `amp&#232;re`, not `ampère`
- library (FHIRPath): the precision of `lowBoundary()` and `highBoundary()` on a date or dateTime is the number of digits, as `precision()` counts them, not the length of the string: 10 is the hour and 12 the minute (`@2014-03.lowBoundary(10)` is `@2014-03-01T00+14:00`; 10 gave the day, and 12 was an error), 7 is an error, and a date with no precision given gets its boundary to the day
- library (FHIRPath type checking): `repeat()` on something with no types (`{}.repeat(...)`) no longer goes around forever
- library (snapshot generation): profiles that can't have a snapshot get an error saying why, not a stack overflow or a request that never ends: a profile that is its own base, additional base or imposed profile (directly, or by way of others), a chain of more than 100 profiles with no snapshot, a differential path with more than 100 levels, and a differential element that isn't under the differential's first element. Errors in the profile are reported as such (`DefinitionException`), not as internal errors
- library (snapshot generation): generating a snapshot no longer changes the mappings of the profile an element's type refers to (they were shared, then merged into), nor adds an empty type to an element that has none; an `alias`, `condition` or `valueAlternatives` entry with no value, and an extension with no url in the base, are passed over

### Tx Conformance Statement

FHIRsmith v1.2.6 passed all 6877 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner v7.0.11)

## [1.2.5] - 2026-12-27

### Added

- Server tracker: a server's post also says how many requests it has served since its last post, whether it runs as a cluster, and whether its npm audit check has found known vulnerabilities in its packages (yes or no; nothing when the check is off)
- tracker: the page shows each server's total requests (what it has reported, added up) and whether it is a cluster; administrators logged in to the tracker's server also see which servers have known vulnerabilities, and can delete a server that is defunct

### Changed

- tx: HGVS codes: each answer NLM's validation service gives (valid or not, with its message) is kept in `hgvs-answers.db` in the terminology cache folder, by every process, and the service is only asked about a code that isn't there; requests asking about the same code at the same time share one call. The timeout is 30 s (it was 5). A failure (a timeout, an HTTP error, a page that isn't JSON, an `OperationOutcome`) isn't kept, and says what went wrong. The source has an info page (`/info/hgvs`): what is kept, this process's calls and last failure, and for the server's administrators a button to empty it. On tx.fhir.org, 15 validations a day failed with HTTP 500 when the service timed out or sent back HTML
- tracker: requests a day and total requests are shown as 2k, 4M (the exact number is the tooltip)
- tx (sqlite-v2, SNOMED CT): ECL with a part the engine doesn't evaluate (a role group with a cardinality, `!=` or a concrete value in it, an alternate identifier, ...) has only that part evaluated by main's ECL, and the rest by the engine; a refinement of a base with a filter or in brackets has only `* : refinement` handed on. The whole expression went: `(<< 404684003 {{ term = "heart" }}) AND (< 404684003 : { [1..1] 363698007 = << 39057004 })` took 4.3 s (now 2 ms), and `(>> (<< 64572001)) AND ...` 6 s and 1.5 GB (now 0.14 s). The answers are the same; a hierarchy operator or a dotted attribute applied to such a part (`<< (...)`, `(...) . 363698007`) lists its result in the engine's order, as it does for any other set
- tx (sqlite-v2, SNOMED CT): in ECL that main's evaluator answers, a hierarchy operator on a set (`>> (<< 64572001)`, `!!> (...)`, as an attribute's value in a role group, say) is answered from the file's stored sets, and a concept's record is made once a request: it was a walk from each member, reading each concept anew every time - 6 s and 2.3 GB for `>> (<< 64572001)`, now 0.2 s and 20 MB. The result is listed by concept, not in the order the walks reached them
- tx (sqlite-v2): the sets kept between requests (`setCacheMB`) are counted with what keeping each costs, and the least recently used is dropped in constant time. A key with no set was kept as an empty set counted as 16 bytes: a million of them (`^ (<< 138875005)`, an attribute `!=` a set) were counted as 15 MB and held 150 MB; and once the cache was full, each set added took longer than the last, so that a request reading many sets after one that had filled it ran out of time (10 s for 0.25 s of work)
- tx (sqlite-v2, SNOMED CT): a membership check against an ECL filter (`$validate-code`) pauses and is held to the request's time limits, as an expansion is. It ran straight through: an expression that has to be worked out whole (`>> (<< 404684003)`) held the event loop for 4.7 s for each code checked, with no limit
- tx (sqlite-v2, SNOMED CT): ECL hierarchy operators on a set (`!!>`, `!!<`, `<`, `<<`, `>`, `>>` of an expression) read the members' sets 1,000 at a time with a pause between, and the ancestors of a big set are found a level at a time (`>> (<< 404684003)`: 4.7 s to 0.2 s; `< (< 138875005)`: 2.5 s to 0.3 s). `^ (expression)` asks only the reference sets (`^ (<< 138875005)`: one piece of 0.9 s, now 12 ms)
- tx (sqlite-v2, SNOMED CT): an ECL attribute with many values (`363698007 != << 39057004`, `* = << 123037004`) asks each attribute for the values it has (0.9 s to 8 ms; any attribute with a value in a big set was refused as too costly, and is now answered); an attribute name `<< X` no longer reads X's descendants while compiling (`<< 138875005 = *`: 0.3 s a compile)
- tx (sqlite-v2, SNOMED CT): an ECL description filter with many terms pauses by the tests it makes (1,000 concepts against 900 terms was one piece of 1 s) and splits each description once for all the terms; a member filter's `=` or `!=` against a list looks the value up (1,000 values SQL can't choose rows by: pieces of 300-500 ms)
- tx (SNOMED CT): ECL that main's evaluator answers gives the event loop a turn at each node of a compound (60 big sets ANDed held it for 4 s), and on sqlite-v2 files reads a reference set the expression names in ranges first (the ICD-10 maps: one piece of 0.2-0.5 s)
- tx (sqlite-v2, SNOMED CT): an ECL member filter with a range on a string column, `^ 447562003 {{ M mapTarget >= "I50", mapTarget < "I51" }}`, chooses the rows in SQL when the value is capital letters, digits and `.` (which SQL orders as the filter does); the filter still tests what SQL returns, and every row SQL can't order. Each term read and decoded the whole ICD-10 map: 1.6 s each on tx.fhir.org, 10.6 s for an expression of 46, and blocks of 1 s; it's now about 4 times faster, in pieces of 25 ms
- tx (sqlite-v2, SNOMED CT): an ECL description filter's full-text pre-selection runs a query for each of its terms, with a pause between: one query ORing 18 terms held tx.fhir.org's event loop for 1 s
- tx (sqlite-v2, SNOMED CT): an ECL description filter's full-text pre-selection uses the text either side of a character whose lower case isn't one to one (`µ`, `ß`, `İ`), when it is 3 characters or more: a term with one such character wasn't pre-selected at all, and every candidate description was tested (`wild:"*approximately 10 µ; nucleoli*"` on every concept of the International edition: 280 ms to 17 ms). Thanks to Josh Mandel ([#557](https://github.com/HealthIntersections/FHIRsmith/pull/557))
- tx (sqlite-v2, SNOMED CT): an alternate identifier in ECL that SNOMED's own ECL evaluates (`<< LOINC#2160-0`) has its concepts read for it: each request read every alternate identifier of the edition into maps, 1.6 s a request on the SNOMED CT LOINC extension, holding tx.fhir.org's event loop for 1-2 s. It's now about 1 ms
- tx (sqlite-v2, SNOMED CT): ECL member filters on a number (`mapGroup = #2`), on a concept column (`mapCategoryId = 447639009`, when the expression has 10,000 concepts or fewer) and `target != <expression>` choose the rows in SQL; the filters still test what SQL returns, and every row SQL can't judge (a value of another kind). Each read and decoded the whole ICD-10 map: 1-4.4 s on tx.fhir.org; now 3 to 10 times faster, with pieces of 60 ms or less
- tx (sqlite-v2, SNOMED CT): an ECL refinement with a concrete value (`#160`) that SNOMED's own ECL evaluates (a role group, `<!`) reads the concrete values of each chunk of candidates with their other rows: each request read the whole edition's into a map, 1-3.6 s a request on the UK edition, holding tx.fhir.org's event loop for up to 2 s. On the International edition, `< 763158003 : { 762949000 = 387517004, 1142135004 = #500 }` went from 1,080 ms to 54 ms
- tx (sqlite-v2): a file keeps its last 1,024 text searches (in 8 MB at most), not 8: a LOINC type-ahead client sends tx.fhir.org 20,000 searches a day, in bursts of about 100 over 60-70 filters, so nearly every one was searched again, and a burst held the processes' event loops for 1-2 s. 8 answered 16% of that day's searches; 256 would answer 66%
- tx: a resource of 1 MB or more in a large request body is parsed a piece at a time (unless `asyncParseMB` is 0), as the body is: `JSON.parse` of one of nearly 10 MB held tx.fhir.org's event loop for 1.3 s

### Fixed

- tx (sqlite-v2, SNOMED CT): a reference set whose rows are about descriptions and that isn't a language reference set (900000000000490003 |Description inactivation indicator|, 900000000000531004 |REFERS TO|) is treated as a language reference set is: it has no concept members, so ECL `^` of it and `concept in` it are refused (`UNSUPPORTED_ECL`, `SNOMED_REFSET_NOT_CONCEPTS`), and it adds nothing to `^` of an expression or `^ *`. The concepts that own the descriptions were given as its members (`^ 900000000000490003`: 56,554 concepts on the US edition), and `^ (<< 138875005)` had 229 concepts `^ *` didn't. In ECL that main's evaluator answers, `^` of a reference set of descriptions was empty rather than refused. `^ (R)` is `^ R`, and `^ *` is answered by the engine (2 s to 30 ms)
- tx (sqlite-v2, SNOMED CT): an ECL description filter with a list of 1,000 short terms (`term = ("aa" "ab" ...)`) on most of the concepts was an SQLite error (`Expression tree is too large`); it is evaluated

### Tx Conformance Statement

FHIRsmith v1.2.5 passed all 6845 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner v7.0.11)

## [1.2.4] - 2026-12-25

### Added

- tx (sqlite-v2): the concept maps a terminology file defines have a `title` as well as a `name`, naming the systems as people call them (`ICD-10-CM to SNOMED CT (through OMOP "Maps to")`, `OMOP to SNOMED CT`, `SNOMED CT: REPLACED BY`): the name is made of the file's own keys (OMOP's are vocabulary concept ids: `OMOP_Concepts 44819098 maps-to 44819097 Concept Map`). A system without a label is named by its URL
- mappings: the concept maps list has Source and Target columns in place of the URL: the code systems held here (that the user may see) by name, linked, and any other by its URL. The map's URL is the name's tooltip, and the filter searches all of them
- mappings: the pages' footer says how big the database is (MySQL's own figure, read every 6 hours)
- mappings: a terminology file, or a version's concept maps, that has been asked to load says Queued or Loading (with how far it is), linked to the task

### Changed

- tx: the resources in a large request body (`asyncParseMB` or more) are worked through with a pause every 10 ms: each one under `asyncParseMB` was parsed in one go, and nothing else ran between them, so a body of hundreds of `tx-resource`s ran as one piece. A `$validate-code` with WHO ICHI resources held tx.fhir.org's event loop for 1.3 s
- tx: what each code system supplement has in the way of displays (whether any concept has one, and the languages of its display designations) is gathered as the supplement is loaded, and kept with it: each check walked every concept of every supplement in use, parsing the language of each designation, and a text filter's choice of language checks once for each language the request names. An `$expand` of LOINC with a big supplement held tx.fhir.org's event loop for 1.2 s
- tx (sqlite-v2, SNOMED CT): an ECL description filter on many concepts - a refinement such as `(<< 404684003) {{ term = wild:"*insomnia*" }}` - first cuts them to the concepts with a designation that contains the term's text (the trigram text index), then tests those as before: every candidate's designations were read and tested. A picker sending such ECL as the user typed (`count=8`) held tx.fhir.org's event loop in 233 of 245 stalls in a day; each request took 2-30 s, and now takes milliseconds. A term with no piece of 3 or more characters (`wild:"*a*"`), and `!=`, can't use the index (the next entry). The threshold is `descNarrowMin` in the sqlite-v2 settings (1,000 candidates)
- tx (sqlite-v2, SNOMED CT): an ECL description filter whose term has no piece of 3 or more characters (`wild:"*q*"`, `wild:"a*"`), or is a `!=`, on most of the concepts (a refinement of more than 20,000, as `<< 404684003`) is worked out by SQL over the designations, a slice at a time with pauses: it read every concept's designations into JavaScript and tested them, 2.0-2.3 s. SQL decides the designations of ASCII text (its `LIKE` folds the case of ASCII letters only); the others are tested as before. On the International edition, `*q*` and `*zz*` take about 0.3 s, a `dialect` filter 1 s (it was 5 s), and `*a*`, which matches 120,000 concepts, 1.2 s. The settings are `descScanShare` (15% of the concepts) and `descScanChunk` (50,000 designations)
- mappings: the concept maps loaded from terminology files before such maps had titles are given their titles at start-up, in the background, from the file each came from, if the server still has it as that version
- mappings: the headers of the terminology files in the cache are read in the background at start-up, a few at a time: the first page that listed them (the files page, a code system's Manage page) waited seconds for them
- library: the R4 <-> R6 convertors follow org.hl7.fhir.core as of [#2940](https://github.com/hapifhir/org.hl7.fhir.core/pull/2940): a `ValueSet.expansion.property` without a uri no longer becomes a `uri` sub-extension with no value in R4, and an R4 expansion that has one (or a `code` with no value) converts: it threw
- server: the SQLite pool's warnings about large results and results slow to reach the main thread aren't logged while the server starts: a result is late then because the main thread is loading everything else, and only the total start time matters

### Fixed

- tx: a terminology file whose download didn't finish is no longer opened as if it were whole. The server downloaded straight into `terminology-cache`, so a download that was stopped (the server killed or restarted, a start that timed out, a dropped connection) left a short file that every later start used: tx.fhir.org didn't start after upgrading to 1.2.2 (`database disk image is malformed`, from a partly downloaded 6 GB OMOP file). While a file downloads there is a `{file}.downloading` beside it, and a file with one is deleted and downloaded again at the next start; a download that stops early or doesn't match its `Content-Length` fails and leaves no file. Redirects are followed 5 deep at most, and a relative one is resolved. `--check` doesn't test a file that has a `.downloading` beside it. A short file left by 1.2.3 or earlier has no marker: delete it by hand
- mappings: asking a second time to load a terminology file, or a version's concept maps (a second click, or another manager), goes to the task that is already queued or running: it started another
- library: converting an R6 Bundle to R4 restores `Bundle.signature` when meta has more than one signature extension (the last that holds a Signature), and leaves an extension that doesn't hold a Signature on meta: it failed on that one

### Tx Conformance Statement

FHIRsmith v1.2.4 passed all 6839 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner

## [1.2.3] - 2026-12-24

### Changed

- tx: a supplement in a request with the url of the code system it supplements is an error when an operation looks up that code system: the operation is refused (422, `CODESYSTEM_CS_SUPP_SAME_URL`), and the error names the supplement. It was a warning, and the operation went ahead. A supplement needs a canonical url of its own
- tx: the server's own code systems, value sets and concept maps (from its packages and local sources, and each endpoint's core packages) are checked for modifier extensions in the background at startup, biggest first and with pauses, so that the first request to use a big one doesn't walk it: the first use of ICD-10-CM (98,000 concepts) after a restart held tx.fhir.org's event loop for 1.7 s. What passed is kept, by package, in `modifier-extension-scan.json` in the terminology cache (written by the master; workers read it): a package whose terminology files haven't changed isn't walked again. A resource with a modifier extension that isn't understood is refused when it is used, as before
- server: a `--check` that fails (`server.js` or `cluster.js`) also writes its errors and warnings to the server's log file, when the log folder exists: when the check runs as systemd's `ExecStartPre` and stops the server starting, the reason was only in the journal, and the server's log said nothing

### Fixed

- tx: the test.fhir.org library (`configurations/test.fhir.org.yml`) names the sqlite-v2 OMOP file (`omop-20260829.db`). It still named the classic OMOP database, which 1.2.2 no longer reads, so the configuration check failed and test.fhir.org didn't start after upgrading

### Tx Conformance Statement

FHIRsmith v1.2.3 passed all 6839 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner v7.0.10)

## [1.2.2] - 2026-12-23

### Security

- library: requests to addresses users give (the IPS viewer, the SMART client, the tx server's other ecosystem servers and their credentials, the package and registry crawlers, the npm registry checks) no longer go through an HTTP(S)_PROXY set in the server's environment, where the SSRF guard would only check the proxy's address
- Dependency updates for `npm audit` findings: axios 1.23.0, mysql2 3.27.0 (and its sql-escaper 1.10.5), parse5 8, and glob and minimatch under the test tools. `npm audit` now reports nothing

### Added

- library: `SqliteWorkerPool.iterate()` reads a query's rows a chunk at a time (1,000), each chunk sent by the worker when the main thread asks for it, and `runMany()` (also in a transaction) runs one statement for many sets of parameters in one message. A result taken whole by `all()` reaches the main thread as one message, unpacked there in one go; a result of 20,000 rows or more taken that way, or one that took 250 ms or more to reach the main thread, is now logged (`{sqlite}`) with its SQL
- tester: International Patient Access (IPA 1.1.0) tests (`/tester?kind=ipa`): a server, an optional token and one of its patients (found with the form's lookup, as the IPS module finds one), tested type by type: search parameters (results checked against the query), conformance to the IPA profiles (the FHIR validator), Must Support, `$docref` and the summary document (validated as an IPS). A run can be private: its details only for who asked for it and the administrators. Replaces core's unfinished `IPAValidator`
- rest: `DocumentReference/$docref` (IPA), and an endpoint setting `instantiates` (the CapabilityStatement's `instantiates`, to say the endpoint is an IPA server)
- ips: the analysis warns about contact details that may reach a real person: email addresses not at a domain reserved for examples (example.org, .test...), and phone numbers that aren't among those their country reserves for fiction (Australia, North America, the UK, France, Germany, Ireland and Sweden)
- rest: IPA test data: the built-in package `fhirsmith.ipa-sample` (R4) loads six test patients, made from IPS documents, with their summary documents for `$docref`: a **Load test data** button on the Packages page, or `initialSettings.loadPackages`. `utilities/ips-to-ipa.js` puts the record in any IPS document on an endpoint the same way
- library: FHIRsmith as a SMART on FHIR client (`smart` in config.json): standalone launch as a confidential server-side client, with servers an administrator registered it with (`/smart/admin`; public, asymmetric signed with a system key, or symmetric with the secret in an environment variable or file) or a user's own registration (an asymmetric one signed with the user's own key pair, published at their own JWKS URL). `/smart` says what to register
- tester: IPA runs can be authorized with SMART App Launch, and then test the launch: the patient in context, patient scopes, the id_token (OpenID Connect, fhirUser) and refreshing the token
- tx: every answer to a request with a client side cache (`X-Cache-Id`) says, in an `X-Cache-Added` header, whether the request added the resources it supplied (its `tx-resource`s, and the operation's own `valueSet` or `codeSystem`) to the cache, whatever its status: `true`, all of them are in the cache now, whether the operation then succeeded or not (an `$expand` that fails has still added them); `false`, none of them were (none supplied, a sealed cache, a refusal such as the 422 for a resource sent again or for a request too big for any cache, or a cache that is gone). A request's resources are added all together or not at all, and a `$batch-validate-code`'s for the whole batch. So a client no longer has to work out from the status what its cache holds; an answer without the header didn't come from the server (a proxy's), and leaves it in doubt (`$cache-control?mode=list` says). The answers made before the body is read (a cache this process doesn't have, a body too big) say `false`, and so do the cluster launcher's own that never reached a process (its 404 for a cache lost to a restart, its 503s); its 502 and 504, for a request it sent on, don't say. org.hl7.fhir.core's terminology client goes by it (hapifhir/org.hl7.fhir.core#2972). See "Knowing what a request added" on the tools IG's terminology-caching page
- tx: a code system can ask for a statement to be made to whoever receives its content (SNOMED CT and CPT do: their licence notices). A response with content from such a code system carries the statements in `X-Copyright-Statement` headers (one each, percent-encoded UTF-8), and a page shows them at its foot
- mappings: loading a code system version from a terminology file also loads the concept maps the file defines (the maps the tx server serves from it: LOINC's maps to SNOMED CT, RxNorm, ChEBI..., and SNOMED CT's historical associations, and the maps of a module's alternate identifiers: the SNOMED CT LOINC Extension's map to LOINC), so they show as mappings. They are read-only, say which code system version defined them, and are deleted with that version. A version loaded before this gets its file's maps from the terminology files page or its code system's Manage page ("Load the file's concept maps"). The database's schema goes to version 9 (`concept_map.defined_by`)
- mappings: the code systems page says how many concept maps go from and to each code system (those the user may see), each count linking to the concept maps list filtered to them (`/mappings/maps?cs=<id>&side=source|target`)
- mappings: the code system and concept map lists show well known URL beginnings contracted ([FHIR], [THO], [LOINC], [SCT], [CMS], [CDC], [AIR], [FHIR-TX], [OHDSI], and [SCT/us] etc. for the maps a SNOMED CT edition defines), and SNOMED CT versions as [us]/20260901 etc., with the whole URL on hover; the filter still matches the whole URL
- mappings: a code system's search results say how many mappings each code has (from it and to it, in the maps the user may see)
- tx-import: `omop-v2` imports an OMOP vocabulary download from Athena (the CDM v5 CSV files) into a sqlite-v2 terminology file, versioned as the release (the `None` vocabulary's date: Athena's v20260829 is 20260829); OMOP no longer needs a classic db made outside FHIRsmith. With `--seeds <file>` it imports a cut of the release: the seeds closed as the OMOP test extract's generator closes them (ancestors, Maps to, Mapped from), labelled with `-v` - the tx-ecosystem OMOP test data straight from a release
- tx: a library source marked `?` (`omop?:omop-20260829-test.db`) loads a code system version that is used only when a request names it: never the default, wherever it is listed, and its implicit maps and implicit value sets answer only a request that names its version. So the tx-ecosystem tests' OMOP cut can sit beside the full release on tx.fhir.org without answering anyone else's requests (tx/README.md, Used Only When Named)
- tx: OMOP terminology files have OMOP's own maps, from its `Maps to` and `Maps to value` relationships (the relationship from the predicate in `CONCEPT_RELATIONSHIP_METADATA`, where there is one): `https://fhir-terminology.ohdsi.org/ConceptMap/maps-to` and `maps-to-value` (OMOP concept to OMOP concept), and a map between each two vocabularies OMOP has a URI for, through OMOP's concepts (`.../ConceptMap/44819098-maps-to-44819097`: ICD-10-CM to SNOMED CT). `$translate` finds them, and the mappings module loads them with the code system. Files made before this have to be imported again to have them (sqlite-v2 meta `implicitMaps.within` and `.through`)
- tx: `code regex` filters on ISO 4217 currencies (`urn:iso:std:iso:4217`), US states (`https://www.usps.com/`) and UN M49 area codes (`http://unstats.un.org/unsd/methods/m49/m49.htm`), as ISO 3166 already had
- tx: tx.fhir.org serves the SNOMED CT Uzbekistan edition (`snomed:sct_uz_20261021.db` in `tx/tx.fhir.org.yml`), and the server knows its module (11000339101) as the Uzbekistan Edition (`UZ`)
- tx: a code system page's search and filter forms, and its ECL panel, put what was asked in the page's URL after the `#` (`#search=...`, `#property=...&op=...&value=...`, `#ecl=...&version=...`) and ask it again when the page is opened with one: a result can be bookmarked, linked to, and gone back to
- mappings: users score points: 5 for making a proposal, 1 for commenting on one, 10 for uploading a code system or concept map, and 10 when a proposal of theirs is accepted. A score above 0 shows after the user's name, in the navbar and wherever the mappings pages name a user; `/mappings/score` lists what a user scored for. The database's schema goes to version 10 (`user_score`), which scores what was done before

### Changed

- tx (sqlite-v2): `$lookup` works a concept's property values out, and adds them to the response, 2,000 at a time (`lookupChunk` in tx/sqlite-v2/settings.js), letting other requests run between: the links to the concept, their targets' rows, the sort and the values themselves. LOINC's LP248770-2 ("Lab terms not yet categorized") has 31,000 children; each `$lookup` of it, in HTML or JSON, held tx.fhir.org's event loop for 0.3-0.5 s, and once for 4 s. The answer is the same
- tx: a sqlite-v2 file's concept maps to other code systems where meta `implicitMaps.used` is set (OMOP's `.../ConceptMap/to-44819102`) are found by that URL (a `$translate` that names one), and carry the file's version
- tx: `$translate` with a version on the target system (`targetSystem` as `system|version`) uses the implicit maps of that version of the target code system, not of whichever version the library lists first; within one code system, a source version still decides
- ext-tracker: nothing the extension tracker does holds the event loop. Its pages read their rows a chunk at a time (`iterate()`) and are written a piece at a time, without the page ever being one string; submissions are written in a transaction on one of the module's worker connections, in batches, instead of on the main thread. On tx.fhir.org its unfiltered pages (133,000 usages by package: 35 MB) were taken from the worker as one result and built and sent as one string, which held the event loop for seconds (two stalls in two days). The pages are the same
- tx: the problems page no longer reads VSAC's value sets: they are served without the code system versions they ask for, so none of those versions is a problem. It was 18,000 value sets (200 MB of JSON parsed on the main thread) in each process, every 15 minutes the page was asked for on tx.fhir.org, for a section that was always empty
- server: the stall watchdog writes its heartbeat, and looks at it, every tenth of `logging.stallReportSeconds` (every 200 ms with 2 s), instead of every quarter of it and once a second: it missed most blocks only a little longer than the threshold (a 2.1 s block on tx.fhir.org had no stall file), which the block monitor logged
- tx: tx.fhir.org serves OMOP v20260829 (`omop:omop-20260829.db` in `tx/tx.fhir.org.yml`, with the tx-ecosystem tests' cut of it beside it as `omop?:omop-20260829-test.db`), in place of the classic v20250227 database
- tx: `$validate-code` of a coding that has a system but no code says `NO_CODE_PROVIDED_VERSION` or `NO_CODE_PROVIDED` ("No code provided for CodeSystem '...' version '...'"), as org.hl7.fhir.core does, naming the code system and version the server found; it was "Coding has no code for system ... and cannot be validated", with no message id. A coding with neither says `Coding_has_no_code__cannot_validate`. The refusals of a `$validate-code` with nothing to validate are translatable (`VALIDATE_NO_CODE_CS`, `VALIDATE_NO_CODE_VS`), and the value set one now lists what it looked for (coding | codeableConcept | code+system | code+inferSystem)
- server: the home page's module panels link to more of each module: the mappings module's concept maps and proposals, the test reports' summary, the tester's IPA tests, and the IPS module's SHL viewer
- library: the FHIRPath engine takes a frame (`FHIRPathEvaluationFrame`, `engine.newFrame()`) in every parse, check and evaluation, with the settings, the location, the type warnings and the `trace()` log, as the Java engine now does: evaluations at the same time on one engine no longer share them. The settings are a `FHIRPathEngineSettings` (`engine.getSettings()`), replacing the engine's setters; the host services are given the frame after the app context; the terminology service options (`terminologyServiceOptions`) are passed to the terminology service, and `TxServerTerminology` sends them to the server. Code that uses the engine has to change: see `library/fhir/fhirpath/README.md`
- library: the snapshot generator and the R4 <-> R6 convertors follow org.hl7.fhir.core as of commit 225518545f: relative links in markdown are resolved against the pages of the packages in scope (`TargetPageSet`, `getTargetPageSets()`, replacing `setMasterSourceFileNames()`), a type-specifier with no type is reported (`SD_TYPE_SPEC_NO_TYPE`), and the type `Base` in a ParameterDefinition, DataRequirement or OperationDefinition parameter survives a round trip through R4 (as `Type`, with an extension)

### Fixed

- tx: `$translate` reports a code system (`used-system`) and each map (`used-conceptmap`) once when it consults more than one of the code system's implicit maps (OMOP's `maps-to` and `maps-to-value`) (#546)
- tx: SNOMED CT ECL: description filters' token sets (`language`, `type`, `id`), dialect sets and acceptability sets are limited to 1,000 values, as string value sets are; and when a request's ECL runs out of time, `ECL_TOO_COSTLY_TIME` names the expression that was running, not the request's first (#546)
- server: the answers made before a request reaches a module have the CORS headers, so a browser client on another site sees them rather than a CORS failure: a body over `maxBodyMB` (413), the memory guard's 503, the tx module's refusals before the body is read (404 for an unknown cache, 413), and the cluster launcher's own 404 for a cache lost to a restart and its 503s. `X-Cache-Added` is now in the example `server.cors.exposedHeaders` (config-template.json, CONFIGURATION.md): add it to a server's own configuration for browser clients to read it (#546)
- tx: `X-Copyright-Statement`: `$translate` makes the SNOMED CT or CPT statement when its matches have codes from them that a map from elsewhere gave (OMOP's maps to SNOMED CT and CPT had none), and when a code system's own maps give a translation (SNOMED CT's association, identifier and edition maps); a CPT expression that the rules refuse (`23040:P1`) no longer makes the CPT statement (#546)
- tx: a code system version from the mappings module that is loaded or updated while a rest endpoint's code system has the same url and version is the one used once the rest endpoint's goes (it was dropped, and the old version came back, or none); deleting a version of a code system that isn't the default no longer takes out the default when that one has no version (#546)
- tx: CPT expressions with a physical status modifier (P1-P6) or modifier 63 on a code that isn't a Category I code are refused: a Category III, II, PLA or AMAAA code that falls in the modifier's range alphabetically (`0042T:P1`, `2010T:63`) was accepted. So are expressions that use a modifier twice with the same code (`23040:LT:LT`); only the modifiers of which a code takes one (`23040:52:52`) were refused before (#546)
- tx: a CPT version asked for by its year (`version=2027`, `system-version=http://www.ama-assn.org/go/cpt|2027`) finds that year's update (`2027-1`) instead of failing as an unknown version; CPT files need re-importing to get this. A `check-system-version` for a code system loaded from a terminology file (CPT, LOINC, OMOP, RxNorm, NDC, ICD-11, UNII) now matches only whole parts of the version: `2` and `202` no longer pass against CPT `2027-1`, `20260829` no longer passes against OMOP's `20260829-test`, and `2.8` no longer passes against LOINC `2.81` (#546)
- tx: an invalid regex in a `regex` filter is refused with 422 `INVALID_REGEX` (issue code `invalid`, was `exception`) whatever the filter is on and whichever code system. On ISO 3166 (`urn:iso:std:iso:3166`) it was a 500 (#547), as it was on the regex filters of sqlite-v2 terminology files (LOINC's properties, SNOMED CT's display); on a property of a CodeSystem resource (one it declares, a built-in one such as `status` or `inactive`) it matched nothing, and on a property a supplement defines it failed with an internal error
- tx: `$validate-code` against a value set whose includes name a code system version the server doesn't have says so once in its `message`, however many includes name it (as the issue already was), not once for each include
- tx: with the shared (sqlite) client side cache, a request that adds resources to a cache another process ended or expired a moment before now fails as a request on a cache that is gone does (404 cache-id-unknown, saying which fate it met). It returned as though they had been added, and went on to perform the operation without them
- tx: the code systems the mappings module publishes on its `txServer` endpoint (an R5 one) no longer replace that endpoint's own as what a reference with no version gets: the module can hold the code systems of hl7.fhir.r4.core and old hl7.terminology versions, loaded from packages, and these were answering for the R5 core code systems. They still answer for their own url|version, and for a url nothing else on the endpoint has
- mappings: the code systems page and the concept maps list no longer take seconds to open: each group of a map keeps how many elements it has, counted when the map is loaded, rather than counting every map's elements for each page. The database's schema goes to version 11 (`cm_group.element_count`, counted for the maps already loaded when the server starts)
- mappings: a code system version loaded from a terminology file that was downloaded to load it now records the file's name, not the name of the download (`<task>-<file>`), so the server's check that the tx library still loads every file versions came from finds it
- library: the FHIRPath maths functions (`sqrt()`, `abs()`, `ceiling()`, `floor()`, `exp()`, `ln()`, `log()`, `power()`, `truncate()`, `round()`, `lowBoundary()`, `highBoundary()`, `precision()`) are an error on something that isn't a number (or a date, for the boundaries and `precision()`), as in the Java engine, instead of giving nothing

### Removed

- tx: the classic CPT database (the `cpt:` library source) is no longer served: a library with a `cpt:` source doesn't load, and `--check` says so. Use a `cpt-v2:` source (`tx-import cpt-v2` imports an AMA release; `tx-import cpt-v2-classic` converts a classic CPT `.db`)
- tx-import: `omop-v2-classic` (a classic OMOP db to a terminology file): `omop-v2` imports the Athena download itself
- tx: the classic OMOP provider. The `omop:` library source now takes a sqlite-v2 terminology file (the same as the new `omop-v2:`), made with `tx-import omop-v2` from an Athena download; a classic OMOP database under `omop:` stops the library loading, with a message saying to import the release. Syndication offers OMOP files as `TX_TERMINOLOGY_DB`, not `OMOP_DB`

### Tx Conformance Statement

FHIRsmith v1.2.2 passed all 6839 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner v7.0.10)

## [1.2.1] - 2026-12-17

### Added

- tx-import: `cpt-v2` imports an AMA CPT release (the unzipped data files, as distributed: nothing is edited first) into a sqlite-v2 terminology file, in one step, replacing org.hl7.fhir.core's `CPTImporter` followed by `cpt-v2-classic`. It reads the release's Current Format files, which have codes the Legacy Format files lack, the PLA codes, the Spanish consumer descriptors and the deleted codes. `--fragment` writes the public fragment instead (the same few codes as before)
- tx: tx.fhir.org serves CPT 2027 (update 1) from a sqlite-v2 file (`cpt-v2:cpt-2027-1.db|cpt-2027-1-fragment.db` in `tx/tx.fhir.org.yml`), in place of the classic CPT 2023 database. A server using that list without the full file gets `cpt-2027-1-fragment.db`
- tx: CPT in a sqlite-v2 file follows [Using CPT with HL7 Standards](https://terminology.hl7.org/CPT.html) (both `cpt-v2` and `cpt-v2-classic` write it so; the classic `cpt:` source is unchanged):
  - `kind` is `cat-I`, `cat-II`, `cat-III`, `pla`, `amaaa` or `mod` (and `mod-hcpcs` for a HCPCS Level II modifier, which the page gives no kind), one per code; the modifier properties `mod-cat-I-and-III`, `mod-cat-II`, `mod-aps` and `mod-hou`
  - the codes the AMA has deleted are in the code system, inactive
  - an expression may have further 5-character codes as well as modifiers (`45378:43200:51`), a HCPCS modifier no longer needs modifier 59 beside it, and an expression has a display: its parts' displays joined by ` | `. An expression with an inactive part is inactive. The physical status modifiers are now refused outside the anesthesia codes (the rule never ran). Modifier 95 is no longer limited to the telemedicine codes, which aren't imported for now (nor the orthopoxvirus codes)
  - a modifier's display is its name, and its description the definition; the medium, short, consumer (English and Spanish) and clinician descriptors are designations with their type as the use, and any of them is a correct display
  - filters `kind` (`=`, `in`, `not-in`, with `expression`), `mod-*`, and `code in` ranges (`20100-69990, 92920`); `modifier` and `modified` stay
  - versions are `YYYY` or `YYYY-N` (an update); a request for the year is answered by an update of it. The copyright statement is the page's
- tx: the caches page lists three more of what the server keeps, and empties them (as does the memory guard): the indexes SNOMED CT's ECL history supplements are answered from, the mapping indexes kept in memory for terminology files built before they had one of their own (it names the files: re-import them), and the capability statements kept for `/metadata`
- tx: `modules.tx.textIndexStore` (and the `FHIRSMITH_TEXT_INDEX_STORE` environment variable): `false` to not use the text index store (the text indexes are then built in memory as they are needed), or the file to use for it. The store belongs to one server, which deletes the indexes it didn't use each time it starts: a second server on the same data folder needs its own. The tests no longer use the data folder's store (they and a developer's own server were building and deleting each other's indexes)
- tx: a limit on the time one request may spend on SNOMED CT ECL, compiling and evaluating it, with either evaluator: `modules.tx.eclTimeLimit`, in seconds, default 10, 0 = no limit. Over it, the request is answered 422 too-costly (`ECL_TOO_COSTLY_TIME`, naming the expression). Compiling ECL doesn't pause, so the request's own time limit wasn't checked while it ran: one expression held tx.fhir.org for 175 s
- tx: `$cache-control?mode=list` reports what a cache holds: a `resource` parameter for each resource in it, with parts `type` and `url` (the canonical url, with |version when it has one), as well as `valid`, `sealed` and `resource-count`. A client keeps its own record of what it has sent, and that record is only as good as its knowledge of which requests arrived (a timeout, a dropped connection, several threads): now it can ask, rather than send a resource again (which is refused above `cacheResendMaxConcepts`) or assume it arrived. Like `mode=check`, listing keeps the cache alive, and an unknown cache-id answers 200 with `valid` = false and the coded reason
- auth: a SCIM 2.0 API at `/scim` (`auth.scim`, off by default) for managing the users, the groups and their roles from a front end or an application, with the API token of an administrator or a user administrator. It follows the same rules as the users and groups pages: it has no say in how anyone logs in, doesn't make or delete accounts, and what a user administrator can't do on the pages their token can't do there. Roles are in an extension, the same for users and groups (see library/security/auth/README.md)
- ips: the projects page and a project's settings show the managers and the approved users who have the role from a group (with the group's name) as well as those given it themselves, and a user who is an IPS Project Admin because of a group can be made a manager. Saving a project changes only the managers given the role themselves
- mappings: a group of users can own a concept map. An owner adds and removes groups on the map's page (an administrator any group, others the groups they are in); the members of a group that owns a map can delete it, manage its proposals and see it whatever its visibility, while the group is turned on. The manager, mapper and editor roles can also come from a group. The database's schema goes to version 8 (a new table, `cm_owner_group`)
- rest: authorization scripts, a first version. An endpoint's `authorization` setting names scripts in the data folder (`rest/authorization/`) with read, search and write hooks that allow, deny or pass on each request of a user who isn't an administrator, a default for when none decides, redaction of what is read (marked SUBSETTED), limits added to a search, review of a search's matches, and a log of the decisions (`track`). Operations are refused for non-administrators on an endpoint that uses them. See rest/README.md, *Authorization scripts*
- auth: groups of users. A group has an id that never changes, a name, roles and members, and a member has the group's roles as well as their own; groups are made, renamed, enabled and disabled on the new Groups page (`/auth/admin/groups`), and a user's groups are set there or on the user's page. A new server role, user administrator, has the users and groups pages without being an administrator: it can't change an administrator's account, say who is an administrator or user administrator, make API tokens for others, or delete accounts. Every change to who has what role (a user's or a group's roles, a group's members, a group made, renamed, enabled or disabled) is recorded with when and who by, and shown on the user's and the group's page. The users list is now a page at a time, found by login, name, email or group. For modules: `principal.groups`, `principal.ownRoles`, `auth.effectiveHolders()`, `auth.groups()`, `auth.revokeScope()`
- tx-import: every sqlite-v2 terminology file records the FHIRsmith version whose importers wrote it (meta `provenance.fhirsmith`). When a later server refuses a file as one to import again, the message says which version wrote it. The version is only quoted: what a server can read is still decided by the file's format
- rest: `_filter` takes a reverse chain with a filter in brackets, `_has:Type:reference[filter]`: `Task?_filter=_has:Communication:part-of[sender re Practitioner/123 and _content co "quorum"]` is a Task with a Communication that is both from that practitioner and mentions quorum (two `_has` parameters could be met by two different Communications). A FHIRsmith extension to `_filter`: see [rest/search.md](rest/search.md)
- The server runs under Bun (1.4 or later): see "Running under Bun" in the README for what differs
- server: crawlers are kept off the terminology operations: a default `/robots.txt` (the operations and searches are disallowed; the resource pages are not), `X-Robots-Tag: noindex, nofollow` on the HTML of operation and search results, and `rel="nofollow"` on the links the pages make to code lookups, search results and their pages. An opt-in JavaScript check for those pages, `server.htmlBotChallenge`: a speed bump for crawlers that don't run JavaScript, not a barrier (the pages then need JavaScript and cookies; with more than one process it needs `auth.sessionSecret`). See CONFIGURATION.md

### Changed

- tx: lots of internal work to improve the speed of terminology responses (`$expand`, `$validate-code`, `$batch-validate-code`, `$lookup`, `/metadata`, reads, SNOMED CT ECL, large uploads), and to keep one slow request from holding up the others. The answers are the same, except as said below. Three settings come with it: `asyncParseMB` (a JSON body this big or bigger is parsed a piece at a time, default 10), `rawUploadCacheMB` (the resources sent in requests that are kept, to be used again when the same ones are sent, default 64) and `expansionCacheMinMs` (how long an expansion must take to be kept in the expansion cache, default 250); see tx/README.md
- tx: SNOMED CT ECL is at most 64 KB (65,536 characters), and a value set in it (`mapTarget = ("A01" "A02" ...)`, a term or time set) has at most 1,000 values: longer, or more, is a parse error, before any of it is evaluated. These join the limits on nesting (100) and terms (500)
- tx: `$expand` reports retired content (`warning-retired`) by the same check as withdrawn content (`warning-withdrawn`): a retired value set now says so about itself, as a withdrawn one does
- testing: the FHIR API's JSON is compact, unless the request has `_pretty=true` (it was always indented); a search Bundle is written a report at a time, each report as it was stored, not parsed and serialised again; a search's page is 10 reports unless `_count` says (it was 50; the HTML list is still 50); and `_summary=true` returns each report's summary elements and participants, without the tests. A search for all 45 reports on npm.fhir.org was a 67 MB Bundle, built in one go, which held the event loop for 4.7 s
- tx: JSON bodies from the FHIR validator and the IG Publisher (by their User-Agent) aren't checked for properties given twice: the check took a second or more of their big uploads. A client that says it is one of them and sends a property twice gets whichever one parsing keeps
- tx: when a code fails `$validate-code` against a value set, the server says that the value set is not valid (`vs-invalid`) only where that could be why this code failed: the value set lists this code, or one of the includes for this code's system filters on a code, that the code system doesn't have. It no longer checks every code the value set lists each time a code fails (0.6 s per failed code against a value set listing 137,000 SNOMED CT codes), and no longer reports other listed codes that the code system doesn't have, or anything about includes for other code systems; `$expand` still reports them all
- IPS: the patient notes section that is left out of signatures is narrowed to match the validator and the IG publisher: a section of the Composition itself (not one inside another section) with LOINC 51855-5 and the title 'Patient's Comments' (case doesn't matter). Only such a section is removed before signing and before verifying, and only such a section becomes the document's patient comment. A patient notes section inside another section, or with another title, is signed like the rest of the document and stays in it; it was removed, so a document signed over one failed verification
- tx: nothing is written straight to the console while a request is answered: `$compare` and CPT filters no longer print there, and an error rendering a response (or converting one to XML) goes to the log, with its stack, where `logging.console` and `consoleErrors` decide whether the console sees it
- tx: `/metadata` gives the server's `hostName` and the endpoint's path as the CapabilityStatement's and TerminologyCapabilities' url (they took the host from the request's Host header). Both are made once, the TerminologyCapabilities again when the code systems change, and have an ETag (304 to a conditional request); their `date` is when they were made
- tx: a supplement's concepts are found with the case sensitivity of the code system it supplements, and a supplement that says `caseSensitive` differently from that code system is an error (`CODESYSTEM_CS_SUPP_CASE_SENSITIVE`)
- tx: `$validate-code` of a code that a value set lists from a fragment code system that doesn't have it is answered as for an include of the whole fragment: in the value set, with a warning that the fragment may not have it - with `valueset-membership-only` too
- tx: `$expand` with `count=0` of a value set of more than 10,000 codes whose filter comes before its listed codes returns the total, as it did when the listed codes came first, instead of being refused as too costly
- tx-import: sqlite-v2 terminology files have an index on their mappings (`mapping_system_code`). `verify` reports a file built before as missing it: import it again. The server reads such a file as before, and indexes its mappings in memory (listed on the caches page)

### Fixed

- Package versions with wildcards (`4.x.x`, `6.1?`) sometimes failed to resolve ("Could not resolve version ... for package ...") when the package servers were up: with no `packageServerTimeout` set, a server that took more than 5 seconds to start answering was given up on (Node's own connection timeout was taken for the lookup's). It is now waited for, as documented. What each package server said is written to the log (`{packages}`), with where the time went (DNS, connecting, TLS, the response), as is a lookup that takes more than 2 seconds; and it is in the error when none can resolve the version
- The status section at the top of the home page and `/dashboard` reads its templates once, when the server starts, not for every request: a page asked for while `npm install -g fhirsmith` was replacing the installed files failed with `ENOENT: Failed to lookup "status-line"` until the server was restarted
- tx-import: `snomed-v2 import` takes `-b, --base <dir>` again (lost in 1.2.0 with the classic SNOMED CT importer): for an extension distributed without the edition it extends, the unzipped RF2 release of that edition. The base's Snapshot is read first and the extension's rows replace its rows for the same component. An extension imported without one is warned about (descriptions and relationships of concepts the source doesn't have), instead of quietly making a file with most of its content missing
- tx: the HTML page of a `$lookup` (any Parameters) lists the first 1,000 properties, and the first 1,000 designations, with a note saying how many there are and a link to the whole answer as JSON; the JSON source on the page is cut to match. A LOINC hierarchy node (LP248770-2) has 43,000 `child` properties: its page was 25 MB, and building it held the event loop for 2-4 s on tx.fhir.org
- tx: `$expand` of a value set whose exclude names a code system, or a version of one, that the server doesn't have is refused (422, not-found, saying what is missing and which versions there are), as an include is, and as `$validate-code` already did. The exclude was ignored, so the expansion listed the codes it should have removed
- tx: a value set's stored expansion is used when its compose imports a value set the server doesn't have, as it is when a code system the compose includes isn't available: `$expand` returns the stored expansion with the request applied to it, and `$validate-code` takes membership from it (both refuse a stored expansion that can't answer the request). `$expand` failed with "Unable to find included value set", and `$validate-code` reported the import as not found. With no stored expansion, the import is still reported as not found (tx-ecosystem `stored-expansion-import-unavailable`, `stored-expansion-validate-import-unavailable`)
- tx: `$expand` of a value set with no `url` that is experimental, draft, retired, deprecated or withdrawn (one sent in the request) failed with a 500
- tx: a page of an `$expand` that imports value sets left out the `expansion.property` declarations of the imported codes' properties when the page filled before the import was finished

### Tx Conformance Statement

FHIRsmith v1.2.1 passed all 6806 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner v7.0.10)

## [1.2.0] - 2026-12-14

**Upgrading: the terminology files have to be made again.** SNOMED CT, LOINC and RxNorm are served only from sqlite-v2 terminology files, and the server reads only files made by this version's importers. Before upgrading, import each release again with this version's importers (`tx-import snomed-v2`, `loinc-v2`, `rxnorm-v2`; and `ndc-v2-classic`, `unii-v2-classic`, `cpt-v2-classic`, `omop-v2-classic`, `icd11-v2-classic` for files converted from the classic databases), and name the new files in the tx library. A classic SNOMED CT `.cache` or LOINC / RxNorm database, and a sqlite-v2 file made by an earlier version, are refused when the server starts, with a message saying to import the release again (`node server.js --check` reports a classic file that is already in the terminology cache, but not every earlier sqlite-v2 file). See CONFIGURATION.md (Rebuilds) and tx/importers/readme.md

### Security

- ips: the SHL viewer's QR code reader loads ZXing from a fixed path beside its own script (`assets/vendor/zxing.min.js`), and reads nothing from the page to do it, so nothing in the page can choose what script runs
- ci: the CI Build workflow's token is read-only (`permissions: contents: read`)
- FHIRPath: isDistinct(), distinct(), union (`|` and union()), intersect(), exclude(), subsetOf() and supersetOf() compared every item with every other, so the time grew with the square of the number of items (2,000 strings: 114 ms for distinct(), 173 ms for a union): when every item is a primitive that isn't a date they use a set of keys, as Java does for isDistinct() and distinct() (20,000 strings: 5 ms). Complex values (Codings and the like), dates and quantities are still compared in pairs
- FHIRPath: an expression whose result (a function's, a group's, descendants(), select()...) has more than about 120,000 items stopped with a JavaScript stack overflow (RangeError) rather than a result or the engine's limit on items; on the rest and ips modules, SQL on FHIR and FHIRPath Patch, the expression or the resource comes from the request

### Added

- library: a port of the Java FHIRPathEngine in org.hl7.fhir.core (library/fhir/snapshot), tested by the full FHIRPath tests in fhir-test-cases, along with instructions for how to use it in other node projects
- library: a port of the R6 snapshot generator in org.hl7.fhir.core (library/fhir/snapshot), tested by the R6 snapshot generation tests in fhir-test-cases. Nothing in the server uses it yet
- tools: `node tools/sct-test-edition/build.js` builds the SNOMED CT test edition (`sct_test_20250909.db`) from `tx/data/snomed`, merging its modules and with the `xsct` version URI the tx-ecosystem tests expect
- ips: a project can be closed, by the administrator (the projects page) or one of its managers (its settings page), and opened again. A closed project takes no more documents - the form, the editors, Fetch Summary, the SHL viewer and the API all refuse them (403), whatever token or user they come with - while the documents it has can still be read and searched. The lists of projects show the open projects, then the closed ones, each under a row header
- server: the pages nginx shows while the server isn't answering, when `server.unavailablePages` names a folder for them: the server writes *isn't working at the moment* once it is listening, and *is restarting* as it shuts down; `node server.js --unavailable=upgrading`, for an upgrade script to run once it has stopped the server, writes *is being upgraded*, which stays until the new version is listening. An HTML page for people and an OperationOutcome for software, naming the server and its administrator; nginx.md, *While FHIRsmith is starting*, has the nginx configuration that shows them, with a 503 and Retry-After
- mappings: a new module (`modules.mappings`, MySQL only) for maintaining mappings between code systems. This first part holds code systems across their versions: managers (the module's `manager` role) upload CodeSystem resources (JSON or XML, R3, R4 or R5) as background tasks, and anyone a code system's visibility allows can search its codes (also within a code's descendants or ancestors) and see each code's details in any version, with its history across versions. SNOMED CT, LOINC and RxNorm load from the server's sqlite-v2 terminology files (downloaded first when the tx library names one the server doesn't have), each SNOMED CT edition as a code system of its own. Mappers (the module's `mapper` role) upload simple ConceptMaps (R5 relationships only: R4 equivalences are converted, not kept), each group applying to the code systems (or SNOMED CT editions) and range of versions it names, with codes the code systems don't have flagged. The tx endpoint named as the module's `txServer` publishes the uploaded code systems that are public, so it has every version the module has; terminology files can only be loaded if the tx library names them, and the server won't start if one loaded is no longer there. Anyone logged in can propose a new mapping, a change or a deletion (one element at a time, with a justification and the kind of change, in a panel over the page, searching codes with $expand), and comment; editors (the module's `editor` role, and a map's owners) move proposals through their statuses, put them in categories and hide proposals and comments; code pages flag the mappings that have open proposals. A FHIR package (uploaded, or fetched by id from the package servers) loads its CodeSystems and ConceptMaps, each loaded or skipped with the reason (mappings/readme.md)
- tx-import: `ndc-v2-classic`, `unii-v2-classic`, `cpt-v2-classic`, `omop-v2-classic` and `icd11-v2-classic` (`--system mms|icf|foundation`) convert the classic databases the NDC, UNII, CPT, OMOP and ICD-11 providers read into sqlite-v2 terminology files, which the sqlite-v2 provider serves with the classic providers' answers: every code system the sqlite-v2 provider serves can now be built with FHIRsmith's own importers (tx/importers/readme.md)
- mappings: a version's hierarchy closure is limited to `modules.mappings.maxClosurePerConcept` rows a concept (default 100, and at least a million rows): one deeper isn't loaded, and nothing of its closure is written. A chain of 200,000 concepts (a 10 MB upload) would have had 20 billion rows
- mappings: uploads are limited to `modules.mappings.maxUploadMB` (default 256): a bigger one gets a 413, and a bigger file in a package is skipped. An upload is read whole and parsed in the server process, so one with no limit could take all its memory
- rest: MySQL databases take socketPath, serverPublicKeyFile and allowPublicKeyRetrieval. mysql2 3.26 no longer fetches the server's RSA key over plain TCP, so a caching_sha2_password login whose fast path missed (e.g. after a MySQL restart) failed with PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED. See mysql.md
- rest, mappings: MySQL databases can connect with TLS (`ssl`: true, or caFile, certFile and keyFile, and verifyHostname for MySQL's auto-generated certificates). The server's certificate is always checked. See mysql.md

### Changed

- tx (sqlite-v2): LOINC, SNOMED CT and RxNorm files no longer reproduce the classic providers' answers where those differed from FHIR or from other code systems; files imported again answer like every other code system. LOINC: a DEPRECATED code is inactive (as well as deprecated); `$lookup`'s name is the code system's name, not its title; a code a filter check can't find gets the usual message (not `FILTER_CODE_NOT_VALID`). SNOMED CT: `generalizes` includes the concept itself; an include of the whole edition includes the inactive concepts; `$lookup` lists text definitions. SNOMED CT, LOINC and RxNorm expansions declare the properties they list (`expansion.property`), and RxNorm designations give their use. A file imported before this is refused when it is loaded, with a message saying to import it again (its `compatibility` asks for answers the server no longer gives, or names a message it no longer has)
- tx (sqlite-v2): every terminology file lists an `is-a` expansion's focus concept first, a `child-of` expansion's children in the code system's order, and a `generalizes` expansion's concept first, then its ancestors nearest first, as for CodeSystem resources; before, only SNOMED CT files did (with `generalizes` putting the concept last), and other files listed them in their usual expansion order. The `isAListsFocusFirst` setting is gone
- tx (sqlite-v2): an expansion is nested under the hierarchy only where the code system's hierarchy is a tree (no concept has two parents), which the importer now records; a polyhierarchy (SNOMED CT, LOINC, the ICD-11 Foundation) is listed flat, rather than showing each concept under one of its parents. The `expansionNeverNests` setting is gone. A file with a hierarchy that doesn't record this (an ICD-11 file made by an earlier importer) is loaded, with a warning in the log that its expansions are listed flat until it is imported again
- tx (sqlite-v2): every terminology file lists the display first among a code's designations, then every designation, as for CodeSystem resources; a request that asks for no language gets the display, not whichever designation comes first (LOINC answered in Uzbek or German without it). SNOMED CT is the exception: its display is one of its descriptions, chosen by language reference set. An item that is the display designation (the display's text, in its language, preferred) is not listed again, so CPT, NDC and ICD-11 answer as their classic providers did; in a UNII file converted from a classic file with no display names, the first name is now the preferred designation; RxNorm no longer drops a designation that repeats the display. The `displayDesignation` setting is gone
- tx (sqlite-v2): LOINC's `STATUS` filter takes `exists`: `STATUS exists false` selects the codes with no status (answers, answer lists and most parts). `STATUS = NotStated` is refused: NotStated was the classic provider's name for no status, not a LOINC status. The `missingValueFiltersAs` setting is gone. A filter with `exists` is no longer refused for a property whose values are limited to a list
- tx-import (loinc-v2): no longer writes the `hier_start` / `hier` order arrays, which nothing read
- tx (sqlite-v2): a terminology file whose property catalog breaks a rule the server relies on (two hierarchies, two properties reported under one name, a union that contains itself, an inverse or union member that names no property) is refused when it is loaded, saying which rule, rather than answering wrongly or failing on requests
- tx (sqlite-v2): what the SNOMED CT ECL evaluator the sqlite-v2 engine falls back to evaluated is kept for every file together within `eclCacheMaxConcepts` concepts (default 2,000,000, about 8 MB, outside the JS heap), least recently used dropped first, rather than 64 results a file whatever their size. The caches page lists them (ECL results (SNOMED CT))
- tx (sqlite-v2): the messages a terminology file gives for a code it doesn't have or a filter doesn't select are named by message id (translations/Messages.properties: `UNII_CODE_NOT_FOUND`, `FILTER_CODE_NOT_IN_VALUE_SET`, new) and translated, rather than written in the file in English; the classic UNII and OMOP providers use the same ids for the same messages. A file that still carries a message's text is refused at load, asking for it to be imported again
- tx: an include filter `concept is-not-a` on a code the code system doesn't have is reported like `is-a` (every code system): the include adds nothing, with a warning, or with `errorsForInvalidCodes` the expansion fails (422). For SNOMED CT the same goes for `moduleId =` and `<attribute> =` on a concept the edition doesn't have, and a value there that isn't an SCTID at all is `VALUESET_BAD_FILTER_VALUE_CODE`, 422 (was a 500). Providers say which codes a filter names with `filterConceptCodes` (cs-api).
- rest, ips: FHIRPath runs on a resource about 4 times faster when it is evaluated many times over: the indexer makes a resource's element tree once for all its search parameters (it made it again for each), the IPS profile rules share one tree per document, and the element model works out a resource type's properties once (not for every resource) and makes an element's children from the JSON's own properties (not by trying every name a choice element can have). Indexing the R4 examples with every R4 search parameter went from 33 to 9 µs a parameter
- tx (sqlite-v2): the stored sets read from a code system's file (an attribute's values, a concept's descendants, the active concepts) are kept between requests, up to 256 MB a process (`setCacheMB`, tx/sqlite-v2/settings.js), least recently used dropped first; they were read again by every request. A client sending 20 variants of one SNOMED CT refinement read the same sets 20 times. The caches page lists them (Stored sets read), and empties them
- tx: an expansion is kept in the expansion cache by what it used of the request's resources (tx-resource, or its client cache): the code systems, value sets and supplements it looked for, imports of imports included, and what it found. It was kept by all of them, and an IG build's client cache grows all through the build, with each build starting another, so the same value set was expanded again every time (on tx.fhir.org, the Taiwanese laboratory value sets took 11 s, each build). A resource it used that is different, or one that now stands in front of the server's own, or a supplement that now applies, means it is expanded again. Up to 8 expansions of the same value set are kept, for different resources
- tx: a page past the first of an expansion (offset > 0) is a slice of the whole expansion, which is expanded once and kept in the expansion cache, when it has fewer than 10,000 rows (or the response limit): each page was expanded from scratch, filter and all, so a client paging through an expansion paid for all of it on every page. Page 1 on its own (a type-ahead search) keeps nothing. A larger expansion, a hierarchy, or one that says something about itself (a cap on the codes listed) is expanded a page at a time, as before
- tx: with `auth.loginForExpensive`, a client not logged in that prefers XML but also accepts JSON (an `Accept` header listing both, as HAPI and the Firely SDK send) is answered in JSON, rather than refused with a 401 saying XML needs a login. Only XML asked for alone (`_format=xml`, or an `Accept` header with no JSON in it), or sent, needs a login.
- nginx.md: *While FHIRsmith is starting*: map nginx's 502 to a 503 with `Retry-After` and an OperationOutcome. With the common `error_page 500 502 503 504 /50x.html` and no such file, every request got a 404 while FHIRsmith restarted (70 s on tx.fhir.org)
- SQL on FHIR (library/fhir/sql-on-fhir): views run on the port of the Java FHIRPath engine (library/fhir/fhirpath) over the element model, as the Java runner does, instead of fhirpath.js. The runner is given the FHIR version's StructureDefinitions (`structures`, from library/fhir/fhir-model.js `loadStructures`) in place of a fhirpath.js model, and extra functions as the engine's host functions (`functions`) in place of a `userInvocationTable`. Constants keep their FHIR type (a valueCode is a code) and a decimal its precision, so `lowBoundary()` and `highBoundary()` of a decimal constant or element are right; a view using a `%constant` it doesn't define is refused. Beyond Java's runner: `resolve()` resolves through the provider (in a Bundle, contained resources; no stub targets), `trace()` writes to the console (or a `logger`), a `ucum` service makes quantities in different units compare and convert (as they did with fhirpath.js), and a `terminology` service (library/fhir/fhirpath/tx-server-terminology.js puts one over a terminology server) gives `memberOf()` and `%terminologies`. The IPS module's reports run on the R4 core package, fetched into the terminology cache when a report is first checked or run (`modules.ips.packageServers`), with the module's terminology server (and its own value sets) for `memberOf()`; what's written to the reports database while a document is being run through the views (a document or project deleted, a report saved or deleted) waits until that document's transaction is done
- IPS: the clinical profiles' rules run on FHIRsmith's FHIRPath engine (the port of Java's) instead of fhirpath.js, with its document functions (Java's `DocumentFunctions`: `section()`, `entry()`, `entryIn()`, `resources()`, `resourcesIn()`, `isKnown()`, `hasData()`, `sameSubject()`) in place of `ips/fhirpath-ips.js`, which is gone. They follow Java now: a choice element is named without its type (`medication`), `resourceType` isn't an element, a relative reference resolves only against the Composition's `fullUrl`, `sameSubject(other)` evaluates `other` on `$this`, and a value set the terminology server can't answer for stops the rule (still reported as not checked). A rule is parsed with the engine's parser when it is saved. A document's search index is made by the same engine when it arrives (the same values fhirpath.js gave for every parameter); if the R4 definitions can't be loaded, the document is still stored, unindexed, and the error logged. Which elements are CodeableConcepts (the terminology view and check) and dates (the analysis's dates in the future) comes from the R4 StructureDefinitions rather than fhirpath.js's R4 model, so the IPS module no longer uses fhirpath.js
- rest: search parameters and FHIRPath Patch paths are evaluated by FHIRsmith's FHIRPath engine instead of fhirpath.js, on the endpoint's core package StructureDefinitions (loaded when the endpoint starts; shared with anything else that loads the same package). Every R4 and R5 core search parameter parses, and the R4 examples index as they did, except `ConceptMap` `source-uri`/`target-uri`, which no longer match a `sourceCanonical`/`targetCanonical` (`as uri` isn't a canonical, as in Java). `resolve()` on a bare `#` (the container) finds nothing, as in Java. Indexing the 5,300 R4 examples takes about 4 s rather than 1. FHIRsmith no longer uses fhirpath.js
- server: browsers keep the static files (CSS, scripts, images) for an hour (`server.staticMaxAge`, in seconds) rather than asking for each of them again on every page: on tx.fhir.org they were 15% of the requests and half the bytes sent, and each one waited behind any event-loop block. Behind nginx, nginx can serve them itself (nginx.md, *Static files*)

### Fixed

- tx: a CodeSystem, ValueSet or ConceptMap sent with a request (`tx-resource`, `valueSet`, `codeSystem`, or a value set as the body of `$expand`) that fails its checks - a concept with no code, say - is the client's error: a 400 with issue code `invalid`, naming the element, rather than a 500 with `exception`, which invites a retry (#519)
- tx: SNOMED CT filters whose value should be a concept id and isn't an SCTID at all (`concept is-a abc`, `concept = abc`, `concept is-not-a abc`, `concept descendent-of abc`, `moduleId = abc`, `<attribute> = abc`) are all `VALUESET_BAD_FILTER_VALUE_CODE`, 422, in `$expand` and `$validate-code`: the concept filters were reported as naming an unknown code (a warning, and an expansion with nothing from the include), and `$validate-code` said `FILTER_NOT_UNDERSTOOD` for the others. A well-formed SCTID the edition doesn't have is still an unknown code (#518)
- tx: SNOMED CT `expressions =` takes `true` or `false` only: any other value (`maybe`, `TRUE`) is `VALUESET_BAD_FILTER_VALUE_BOOLEAN`, 422, in `$expand` and `$validate-code`; it was taken as `false`
- tx: `$validate-code` against a value set that includes more than one version of a code system and excludes codes in one of them: the exclude applies to the version it names, as `$expand` has it, so a code the expansion lists in another version is in the value set (it was excluded from every version). An exclude with no version still applies to every version, as does any exclude with `versionsMatch` = true, or when no excluded version is included (#517). Tested by the tx-ecosystem version suite (`version-mixed-exclude-version-*`)
- tx (sqlite-v2): an include of a whole SNOMED CT edition lists its inactive concepts, after the active ones: `count=0` counted them and `$validate-code` had them, but the listing left them out. Tested by the tx-ecosystem snomed suite (`snomed-expand-whole-inactive`, `snomed-validate-whole-inactive`)
- tx: a classic file where a sqlite-v2 terminology file is expected (a SNOMED CT `.cache`, a classic LOINC or RxNorm database, under `snomed:`, `loinc:`, `rxnorm:` or their `-v2` names) is refused at start-up with a message that says what it probably is and which `tx-import` command replaces it, rather than `file is not a database`; `node server.js --check` reports one that is already in the terminology cache
- mappings: the tx library's `snomed:`, `loinc:` and `rxnorm:` sources are terminology files the module can load from, like `snomed-v2:`, `loinc-v2:` and `rxnorm-v2:`: with a library that names its files that way (tx/tx.fhir.org.yml) none were offered, and the server wouldn't start once a code system version had been loaded from one
- server: memory is measured without file-backed pages (Linux) once a sqlite-v2 terminology file is loaded, as it was for memory-mapped SNOMED CT `.cache` files: the files are read through a memory map of up to 2 GB each, and counting the mapped pages could have the memory guard refuse requests on a server that is fine
- tx: a SNOMED CT edition's name in the CodeSystem list, search and read (`SCT US`, `SCT LOINC`...) comes from the server's edition table when the file is loaded, so an edition added to the table is named without re-importing it (the LOINC module showed as `SCT Unknown Edition`)
- tx-import (snomed-v2): a concept's semantic tag is found when its fully specified name has trailing white space, and an empty `()` or a bracketed phrase with brackets inside it is no longer taken as a tag
- tx (sqlite-v2): a `regex` filter on a property an alias scheme gives a value (NDC, ICD-11 alternate codes) runs through RE2 like every other regex filter; a pattern with a nested repeat could hold the process for seconds
- tx (sqlite-v2): a CPT expression (`code:modifier:...`) is read up to its first unknown part, as the classic provider does, and the request's time limit applies: 20,000 modifiers took 2.3 s
- tx: SNOMED CT `<attribute> =` on an attribute whose values are concrete (a number or a string, by its MRCM range), with a value that looks like a concept id, is no longer reported as naming an unknown concept
- tx: SNOMED CT post-coordinated expressions are displayed from the edition's display language reference sets, as concepts are (UK: GB English; Australia, New Zealand, Ireland: their own, then GB English), rather than from whichever language reference set's preferred term came first.
- tx: SNOMED CT `concept in` a language reference set (whose members are descriptions) is a 422 (`SNOMED_REFSET_NOT_CONCEPTS`, in `$expand` and `$validate-code`), rather than an expansion of description offsets read as concepts (the classic provider) or of the reference set concept itself (sqlite-v2 files)
- tx (sqlite-v2): SNOMED CT ECL with `{{ + HISTORY }}` uses an index of each historical association refset built once per file, in ranges with a pause between, and kept: each evaluation read the whole refset, turned its targets into codes and back, and built an index of it, holding the event loop for 2.4-6.3 s on the US and UK editions (tx.fhir.org). Its results are also listed in the base's order, then what history adds, rather than by id
- tx (sqlite-v2): an attribute's value sets in ECL (a SNOMED CT refinement) are read and merged in pieces of 500 values, and the codes a value set lists are read (rows, designations) 500 at a time, with a pause between, letting other requests run: on tx.fhir.org a refinement over thousands of values held the event loop for 1.5-2.3 s, and a value set listing thousands of codes for 2.7 s
- tx: a request body in R4 or R3 is converted to R5 a piece at a time, letting other requests run: a value set in it with an expansion of tens of thousands of codes (an inline VSAC value set sent to `$validate-code`) held the event loop for 2-5 s on tx.fhir.org while its expansion was converted
- tx (sqlite-v2): SNOMED CT ECL in brackets with nothing else in them is the expression itself: `<< (*)` is every concept, as `<< *` is, rather than a hierarchy check of each concept (2.5-4.3 s with a text filter on tx.fhir.org), and `< (404684003)` reads the concept's descendants directly
- server: the daily report listed upgrades from before the period (the upgrade that started a run still going when the period began), as well as those in it
- server: the daily report said a worker "was restarting" when requests came for its cache-ids while the whole server was starting (cache-ids from before an upgrade, say): it says the worker was still starting, and that the cache-ids were from before the server restarted. A worker that restarts on its own is reported as before
- tx: the OCL module's patch of the expansion cache key (TxParameters.hashSource) dropped its arguments
- tx: a large resource's JSON is written in parts, letting other requests run between them, as a Bundle's entries were: the items of a large array (a CodeSystem's concepts, an expansion's contains), and of the arrays inside them (ICD-10-CM's chapters, blocks and codes), are written a few at a time. A read of the whole of ICD-10-CM (28.7 MB) held the event loop for 2.4-2.8 s on tx.fhir.org; it now takes longer in all, but never more than about 20 ms at a time. The JSON of the resource's arrays is kept in the cache as the parts it was written in, so it isn't joined into one string
- tx: $validate-code: designations a value set's include lists for a concept (`compose.include.concept.designation`) are valid displays; they were ignored
- tx: $validate-code: a value set's useSupplement in a `valueset-expansion-parameter` on its compose is used, as $expand uses it; a value set it imports that asks for a supplement (`valueset-supplement`) has it, for its own includes (a filter on a property the supplement defines failed with FILTER_NOT_UNDERSTOOD). A supplement a value set asks for applies to that value set and the ones it imports, not to the value set that imports it or that one's other imports; the request's useSupplement applies to all of them
- tx: $expand: a value set that only imports others, and asks for a supplement (`valueset-supplement`, or the request's useSupplement), applies it to the imported value sets' codes; it failed with VALUESET_SUPPLEMENT_MISSING
- tx: $expand with `property=*`, where two sources give a property code different URIs (a code system and its supplement, say), is a 422 (VS_EXP_PROPERTY_URI_MISMATCH) rather than a 500

### Removed

- tx: the classic LOINC and SNOMED CT providers: LOINC and SNOMED CT are served from sqlite-v2 files, as RxNorm is. The library source types `snomed:`, `loinc:` and `rxnorm:` are now the same as `snomed-v2:`, `loinc-v2:` and `rxnorm-v2:`: they load a file built with `tx-import snomed-v2`, `loinc-v2` or `rxnorm-v2`, not a classic `.cache` or `.db`. Gone with them: the `tx-import` commands `loinc`, `loinc-subset`, `snomed`, `loinc-v2-classic` and `snomed-v2-from-cache` (`tx-import snomed`, `loinc` and `rxnorm` say to use the `-v2` command), the `.cache` files, and the settings `modules.tx.snomed` (how `.cache` files were loaded) and `modules.tx.loincConnections`, which `--check` now reports as no longer used. The tx-ecosystem tests run once, over the test library with LOINC and SNOMED CT as sqlite-v2 files (`Loinc_2.83f.db`, `sct_intl_20260701.db`, `sct_test_20250909.db`, downloaded as the other test files are)

### Tx Conformance Statement

FHIRsmith v1.2.0 passed all 6728 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner v7.0.10)

## [1.1.3] - 2026-12-11

### Security

- ips: trailing slashes are taken off URLs (a server to fetch a summary from, an AI account's base URL, a SMART Health Link) without a regex that slowed to seconds on a long run of slashes

### Added

- ips: Fetch Summary can use Basic authentication (a user name and password) instead of a bearer token, given on the page or for a server listed in the configuration (`modules.ips.summary.servers[].username` / `password`)
- tx: `modules.tx.packageServers` names the package servers the terminology library fetches packages from (in place of packages2.fhir.org), for a server that has to use an internal one - with no internet access, say. See AIRGAPPED.md, on running the terminology server with no internet access
- tx: `modules.tx.packageServerTimeout`: how long, in seconds, a package server may take to say what versions of a package it has (default: no limit), so a server on a network that drops connections to the outside doesn't wait minutes for each package at startup
- ips: Fetch Summary - "Fetch a summary" on a project's page gets a patient's IPS from another FHIR server with the IPS `$summary` operation: choose a server (the ones `modules.ips.summary.servers` lists, or any public https server), search for the patient with the Patient search parameters its CapabilityStatement offers, fetch the summary (by the patient found, or by identifier, with an optional profile), see it and the requests made, and add it to the project (the submission rules apply). A server can need a bearer token: the user's, or one the configuration gives the server. The requests are made by the server, through the SSRF guard
- ips: in the terminology, validation and jurisdictions views, a canonical URL in a message (and the profiles and concept maps) is shown as a link to its definition, with its title or name, when it can be found: an external code system (SNOMED CT with its edition, LOINC...), the module's own value sets (which now have pages, `/ips/ValueSet/[id]`), the terminology server, or the validator
- ips: the analysis says, on the Composition, which entries nothing in the document refers to (not Provenances, as the validator does); and on a section whose emptyReason says it is empty, when such entries are of the kind that would go in it (vital-sign Observations and the Vital Signs section, for example)
- ips: Sign with JAdES - a choice in the source view's Sign document (and `jades` on `$document`) to sign as Josh Mandel's JAdES proposal has it, for discussion: a JWS in JSON serialization (`application/jose+json`) with `iat` and `canon`, over the lexical-preserving canonicalization (numbers as they are written, so 70.50 stays 70.50), leaving out only Provenances that carry a digital signature; with both signers, the system counter-signs with a `cSig` in the user's signature. Checking a document's signatures takes either form, and checks `cSig` counter-signatures
- auth: logging in with an HL7 account (HL7's member portal, OpenID Connect with PKCE), alongside GitHub and Google: configured by `auth.hl7` (`clientId`, `clientSecret`), with `hl7:{email}` and `hl7:#{id}` administrators
- tx: what a SNOMED CT ECL expression evaluated to is kept for the process, for each edition, so the next request with the same expression doesn't evaluate it again, and a concept's membership is a search of a sorted array rather than a Set built for each request. A type-ahead client on tx.fhir.org sent `fhir_vs=ecl/<<71388002 OR <<404684003 OR <<363787002` with a new text filter 18,905 times in 17 minutes; each built sets of about 200,000 concepts, and the garbage collection that followed held the event loop for 1-4 s at a time. `eclCacheMaxConcepts` (default 2,000,000, about 16 MB, outside the JS heap) caps the concepts kept; only plain lists of concepts are kept (not `*`, a refset's members or a text search). The caches page lists them (ECL results (SNOMED CT)), and empties them
- tx: the sqlite-v2 SNOMED CT importers carry the license the edition is distributed under in the terminology file (meta `provenance.license`), as the classic importer does in the cache: `snomed-v2 import` requires `-k, --license <file>`; `snomed-v2-from-cache import` takes the cache's license, or `-k, --license` for a cache before format 21, which has none

### Changed

- tx: the code systems of `fhir.tx.support` aren't refused as tx-resources any more (1.1.1 refused all of them, any version, without the `upload-special-code-systems` role): other packages have copies of some, with other versions, and clients send those - US Core 3.1.1 has the CDC race and ethnicity code system as 3.1.1, so validating against Da Vinci PAS, which depends on it, got a 403. The ones a server wants refused go in `modules.tx.specialCodeSystems`, now documented (tx/README.md, *Code systems the server supports itself*, and config-template.json): tx.fhir.org lists the 7 biggest in `fhir.tx.support` (ICD-10-CM, ISO 11073 MDC, ICD-10-PCS, ICD-9-CM, ICD-10, the Uzbek LOINC supplement and RadLex). Code systems with providers of the server's own (LOINC, SNOMED CT, UCUM...) are refused as before
- tx: a package loaded without a version (the endpoints' FHIR core packages, and an `npm:` source that gives none) is taken from the terminology cache, the newest version there, when no package server can say what the latest is - so a server with no internet access starts from a pre-filled cache. The rest and tester modules' package loading does the same
- tx: when $translate finds no translation, it says why for each ConceptMap that could have given one - the one named by `url`, or each candidate (the code's system as a group source, and the requested targetSystem or targetScope as the target): an `issues` OperationOutcome with an error per map, naming it by url|version - the map isn't known, the code isn't in its sourceScope, it has no group from the code's system to the target, what it maps the code to is outside the requested targetScope, or it has no mapping for the code. A `url` naming a map that isn't known is now this answer (200, result false) rather than a 404
- ips: when the translate step finds no translation, its message starts with why it was looking for one - no coding is in the element's value set - and then gives what the terminology server said
- ips: when the translate step finds no translation, the terminology view lists why, as the terminology server says it (its $translate `issues`): for each ConceptMap that could have translated the concept, why it didn't (FHIRsmith's terminology server says this; others may not), each said once
- ips: a document that uses more than one approach to negation (section emptyReason, and codes in entries) is a warning on the Composition, not a problem: the Composition can still be All OK, and the warning says consumers of the document need to pay attention to both
- tx: in $expand, a display a value set gives for a code it lists is the display in the expansion (it was a designation, and only with includeDesignations), and the code system's display is returned with it as a designation (use SNOMED CT 900000000000549004, acceptable), with or without includeDesignations, since that is the display for a Coding made from the expansion
- tx: the HTML view of an expansion that has the code system's displays (designations with use acceptable) shows them in a "CodeSystem display" column beside the "ValueSet display" column
- tx: UCUM's displays are only advisory: a display for a UCUM code that isn't one of them is a hint (information), not a warning or error, and when a value set gives its own display for a UCUM code, the UCUM display isn't returned with it in an expansion
- ips: in the structure and analysis views, a section with no entries says why it is empty when it has an emptyReason ("empty because Nil Known"); there, in the analysis's Empty finding and in how the document does negation, an emptyReason is the code's display, else the text, else the code
- ips: the validator reports a wrong display name as a warning, not an error (it is asked for on each validation, with `displayWarnings`, from validator 7.0.10 and fhir-validator-wrapper 1.8.0; and the validator is started with `-display-issues-are-warnings` for earlier ones), for the IPS profile and the national profiles; documents already validated keep their errors until they are processed again
- tx caches page: beside the entries, how much the caches hold - the expansion caches in codes, the client caches and the filter results in concepts, the XML cache and the recently read value sets in MB - in each process and in all of them, so it can be seen what the JS heap holds
### Fixed

- tx: $translate with a CodeableConcept (sourceCodeableConcept, R4's codeableConcept, targetCodeableConcept, and at instance level) translates every coding, not just the first: the matches of all of them, result true if any was translated, and - when none was - why for each
- tx: a code system, supplement or concept map with implicit rules the server doesn't understand is refused (422), like a value set already was, and so is a request whose Parameters resource has them (400); only https://hl7.org/fhir/implicit-rules/omitted-mandatory-interversion-code is accepted. The refusal now says where the implicit rules are, with a message id
- tx: a POST or PUT for a client side cache the process doesn't have (lost to a restart, closed, timed out) is answered (404 cache-id-unknown, saying which) before its body is read and parsed: after tx.fhir.org restarted, a client sent a 78,000 concept code system to a cache lost to the restart, and the server took 7 s reading it to say so
- ips: checking a document's signatures: a signature that also signs its own Provenance (target `#`) covers that Provenance's non-digital signatures (an image of a handwritten signature), which were left out, so changing one went unnoticed; the header's signing time (sigT) and purposes (srCms, all of them, not just the first) are checked against the Provenance's occurredDateTime and agent.type, not only Signature.when and type, which R6 says to leave out; and for a signature with a certificate (x5c), a warning when the certificate wasn't in force at the signing time, or doesn't name the signer (its subject or a subject alternative name). An R4 Bundle.signature (an image of the author's signature, say) is no longer left out of what a document's signatures sign: `#document` leaves out only Bundle.id and Bundle.meta, so signatures made before this on a document with a Bundle.signature no longer verify

### Tx Conformance Statement

FHIRsmith v1.1.3 passed all 6634 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner v7.0.10

## [1.1.2] - 2026-12-07

### Added

- Server tracker: every server posts its FHIRsmith version, host name, the names of its modules, its request rate and `server.administratorEmail` (if set - solely so the FHIRsmith team can contact the administrator about operational or security problems) to https://www.healthintersections.com.au/tracker an hour after startup and then daily. `"tracker": {"post": false}` in config.json turns this off (see CONFIGURATION.md, "Server tracker"). Development copies - a hostName of localhost, 127.0.0.1, local.fhir.org or the like - never post
- `tracker` module: receives those posts, and lists the servers heard from in the last two days, at `/tracker`. The administrators' email addresses are shown only to administrators logged in to the tracker's server
- xig: the login pages say that the whole XIG can be downloaded once, as one SQLite database (https://fhir.org/guides/stats/xig.db, no login needed), with its main tables and an example query, rather than paged through at /xig; software told to log in gets the same as text. The footer's "XIG built as of" links to the download. Any module can add such a note for its pages (`auth.addLoginNote`)

### Changed

- TerminologyCapabilities lists only the code systems (and versions) that the server supports, i.e. can `$validate-code` against: CodeSystem resources with content `complete` or `fragment`, and code systems with a native provider. `not-present` stubs, examples and supplements are no longer listed. `codeSystem.content` is the best content of the versions listed
- Registry and ecosystem resolution: a server that lists a code system in its TerminologyCapabilities supports it, whatever content it reports (as Ontoserver means it). Candidates are no longer passed over for reporting `not-present`; a candidate with only a `fragment` comes after the others

### Fixed

- `$validate-code` on a CodeableConcept with codings from several code systems the server doesn't know reports all of them - an issue at each coding's system and an `x-caused-by-unknown-system` for each system - not just the first (CodeSystem and ValueSet `$validate-code`; reported by the Ontoserver team)
- CodeSystem `$validate-code` on a CodeableConcept, with no `url`: the code system is that of the first coding whose system is known, not always the first coding's. A CodeableConcept with a valid coding was invalid if an unknown-system coding came before it
- tx: an expansion that includes a code system with a grammar (`urn:ietf:bcp:47`) has infinite members, so it has no total, even when the value set's other includes can be counted (#488)
- NDC: an include with a `category` filter and `code-type = 11-digit` lists the category's packages in their 11 digit form, whichever filter comes first - the filters are now one query (#484); and the whole code system can be expanded: its products, then its packages (#485)
- UNII: the whole code system can be expanded, and the total is the number of UNII codes, with or without `count` (#487)
- CPT: `$validate-code` of an expression (a code with modifiers) against a value set with the filter `modified = true` parses the code as an expression and checks it against the filter, instead of looking for it in the list of codes (#486)
- OMOP: a concept with an `invalid_reason` of D (deleted) or U (replaced by an update) is inactive (#475)
- VCL: an empty regex (`property/""`) is a parse error, as an empty quoted code or value is
- FHIRPath type checking: a System.Quantity's `value` is a Decimal and its `unit` a String
- Cluster: a request whose client went before the process began its answer was counted as the process failing to answer it (a 502 in the daily report), and the launcher wrote a 502 to the client that had gone. It's now counted apart - the report says how many requests' clients went before the answer began, as not failures - and nothing is written. A real 502 is counted by how the request to the process failed (`ECONNRESET`, `EPIPE`...), which the report gives, and is in the launcher's log with the request (up to 10 a minute)

### Tx Conformance Statement

FHIRsmith v1.1.2 passed all 6586 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.1-SNAPSHOT, runner v7.0.9)

## [1.1.1] - 2026-12-06

### Security

- GitHub workflows: the published install check, and the release's call of it, run with read-only access to the repository

### Added

- ips: documents are signed and their signatures checked (`ips/signatures.js`, `sign()` and `verify()`), as https://build.fhir.org/signatures.html has it and core's validator and the IG publisher do it: a Provenance entry targeting `#/` with a detached JWS over the `#document` canonical JSON (RFC 8785). The user signs (Review Signature) and the system counter-signs (Source Signature, targeting the user's Provenance as well); keys EC P-256/P-384, Ed25519 and RSA; existing signatures are kept. Signature.targetFormat quotes the canonicalization URL (RFC 9110); each signer's agent.type has the provenance-participant-type role too (verifier for the user, custodian for the system). An Ed25519 key signs with alg Ed25519 (RFC 9864), not the deprecated EdDSA, which verify() still accepts, with a note. Unlike core (to be fixed there), signing Provenances' entries are left out of what is signed entirely

### Changed

- ips: the PDF download (source view and the editors) was empty - jsPDF drew the document where its off-screen holder was (left: -10000px), off the page. The holder now sits at the origin inside a zero-size clipping wrapper
- tx: `$translate` from a SNOMED CT edition to an edition it depends on names the release depended on only when this server holds it; otherwise it names the edition alone (codes of a release the server doesn't have couldn't be checked by anyone asking it about them)
- ips: the terminology check treats a `false` the server gives because it doesn't know the code system or version (`x-unknown-system`, `x-caused-by-unknown-system`) as could not say (?), with the server's message, not as not in
- ips: the Translation and Terminology tabs are one Terminology tab. The translation summary sits at the top with the "Only concepts with a problem" filter; each concept has a Path (wrapping at the dots), its Contents, a Status (ok, warning, error or ?, after translation, with translated, no translation or translation failed where translation did something) and the translation's Details. Old `?view=translation` links land on it
- packages: the database is read and written through node:sqlite (library/sql/node-sqlite.js), not sqlite3. Searches and lists (the catalog, searches, `/updates`, `/broken`, the totals) read through connections on worker threads (`readConnections`, as before); the crawler, the download counts and the npm signatures write through one connection on a worker thread of its own, so a COMMIT, or a wait for another's lock, doesn't hold the event loop; reads of a row or a few (a package's versions, a signature) are done on the server's thread. `SqliteWorkerPool.transaction()` holds a worker's connection for a transaction across awaits (the crawler's), and BLOBs are read as Buffers, as sqlite3 gave them
- tx: a client may not send, as a tx-resource (or as the operation's codeSystem, or into a client side cache), a code system this server supports itself - one it has a provider of its own for (LOINC, SNOMED CT, UCUM...), one from fhir.tx.support, or one listed in the new `modules.tx.specialCodeSystems` - unless it is logged in with the new tx role `upload-special-code-systems`, which an administrator gives: anyone else gets 403 forbidden (`TX_SPECIAL_CODE_SYSTEM_SENT`), which says to leave it out (the server uses its own), or to ask the server's administrator. Clients were sending all of LOINC from a national package, and the ISO 11073 code system with every new cache, which then took the place of the server's (tx.fhir.org, 2026-12). The IG Publisher sends tx.fhir.org a token for the IGs listed in the IG registry's igs-with-special-codesystems.json
- The tx module needs `server.administratorEmail`, the email address of the server's administrator (the server doesn't start without it, and `--check` says so): a client refused for sending a code system the server supports itself is told to ask there. **Add it to the configuration before upgrading**
- FHIRsmith no longer uses the sqlite3 or better-sqlite3 packages: every database is read and written through `node:sqlite` (built into Node), through `library/sql/node-sqlite.js` (and `library/sql/better-sqlite3.js`, a synchronous adapter with better-sqlite3's API). The code system providers (LOINC, NDC, UNII, ICD-11, OMOP, CPT), the VSAC and package value set databases, the concept map database and the rest module's databases answer requests from worker threads of their own (`SqliteWorkerPool`), so a query doesn't hold the event loop; the importers work synchronously. What is stored is unchanged
- The native roaring addon is replaced by roaring-js (JavaScript, no dependencies). With sqlite3 and better-sqlite3 gone too, an install builds nothing and runs no install scripts: `npm install -g fhirsmith` is all it takes (with npm 12 as well), the Docker image has no build stage (python3, make, g++), and tar 7 and the tar adapter in vendor/ are gone. `engines` asks for Node 24 or later again
- Dependencies no longer used are gone: winston, winston-daily-rotate-file and fs-extra (and, from the development dependencies, @types/jest, eslint-plugin-promise, jest-environment-node and mock-fs)

### Fixed

- VCL: checking that a nested implicit value set has a system (when there's no default system) is worked out once for each node, not by walking the subtree again at each level (quadratic in the depth). This follows core
- FHIRPath type checking: an arithmetic operator (`+ - * / div mod &`) whose operands can't go together for any of their possible types is an error (`1 + 'a'`, `'a' - 'b'`, `true * 2`, a HumanName + 1), and Quantity arithmetic (with a Quantity, or a plain number) is typed System.Quantity. An operand of an abstract or unknown type is never an error. This follows core
- FHIRPath parser: an expression nested more than 100 deep, or with more than 1000 operators (or `.`s) in a row, is a parse error. It ran the stack out instead (a RangeError), in the fhirpath.js grammar it parses with. The limits are core's, and the fhir-test-cases `hacker` group's deep expressions expect them
- FHIRPath type checking: type names in `is`, `as` and `ofType` are resolved as FHIRPath says, in every version - an unqualified name is a FHIR type if there is one, else a System type (`String` is System.String, `Quantity` is FHIR.Quantity), and names are case sensitive. R4 and earlier no longer match type names whatever their case; `fhirPathTypesCaseInsensitive` (off by default, and discouraged) does that, for FHIR type names only. This follows core
- tx: codes from a sqlite-v2 file (`snomed-v2`, `loinc-v2`, `rxnorm-v2`) link where the other providers' do - SNOMED CT to snomed.info (in the edition, where snomed.info knows it), LOINC to loinc.org, RxNorm to RxNav - not to `$lookup` on the server. The SNOMED CT links are made in one place for both engines (`tx/sct/editions.js` `snomedCodeLink`)
- The 1.1.0 npm package didn't include `ips/vendor/` (the IPS export libraries the server loads at startup): `.npmignore` had an unanchored `vendor/`
- `npm install -g fhirsmith` with npm 12 left sqlite3, better-sqlite3 and roaring without their native binary (any FHIRsmith version): npm 12 doesn't run the install scripts of dependencies unless they are allowed, and for a global install it doesn't read the `allowScripts` in our package.json. None of them is a dependency now (see Changed), so nothing needs to be allowed; the published install check installs with a plain `npm install -g`
- tx: a package's concept map and value set caches (`.conceptmaps-2.db`, `.valuesets-2.db`) record the version of what they hold (`tx/library/package-cache-version.js`), and one made by an earlier version is rebuilt: a server upgraded in place went on serving what the old code had converted (the R4 -> R5 ConceptMap conversion fix in 1.1.0: 86 of 93 `product` entries, not 93). The existing caches have no version, so they are all rebuilt once
- tx: a Coding or CodeableConcept whose elements aren't what FHIR JSON says they are (a `code` that is a number, a `coding` that isn't an array) is a 400 (`TX_PARAM_INVALID_VALUE`), as for a top-level value - it was accepted and echoed back. In `$batch-validate-code` validation entries too
- tx: `$closure` works out the displays of the concepts added as `$lookup` does: the preferred designation in the languages asked for (`displayLanguage`, else Accept-Language), from the code system and the supplements the table was set up with (`useSupplement`); the supplements weren't used
- The daily npm audit read what is installed without letting anything else run: a global install (npm.fhir.org) has no lock file, so it read every package.json under node_modules. It now reads them asynchronously, and only once, as what is installed doesn't change while the server runs
- tx: stored expansions: a `system-version` (or `force-` / `check-system-version`) for a code system a value set's stored expansion has nothing from - the context's SNOMED CT version, on a value set of LOINC codes - no longer stops the stored expansion being used
- cluster.js: a failure while stopping is reported, and the launcher exits with 1 (it was an unhandled rejection)
- Web crawlers following the *Login* links made a login session for every page they fetched (npm.fhir.org, 2026-12: 30,000 a day, mostly Baiduspider): the login, forgotten password and password link forms kept their CSRF token in a session, and starting a GitHub or Google login kept its state there. Those are now in signed cookies (`fhirsmith.pre`, `fhirsmith.oauth`), and a session is saved only when someone logs in. The links to the login pages say `rel="nofollow"`
- The daily clean-up of expired login sessions deleted them in one statement with nothing else running, and with no index to find them by: on npm.fhir.org that held the server for 2-3s every day. The `expired` column is now indexed, and they are deleted 500 at a time, letting other work run between
- SNOMED CT ECL: an attribute with any value (`363714003 = *`) gathered every concept in the edition into a set to look values up in, reading each concept's record to do it; several such expansions at once held tx.fhir.org for up to 12s. Any value now needs no set, and listing every concept (for `*` as the focus) no longer reads each record

### Removed

- tx: the `rxnorm` library source type, its provider (`tx/cs/cs-rxnorm.js`, which also held an NCI Metathesaurus provider that nothing loaded) and its importer (`tx-import rxnorm`): RxNorm is served from a sqlite-v2 file - import the release with `tx-import rxnorm-v2`, and load it with `rxnorm-v2:<file>`. A library that still has an `rxnorm:` source fails at startup with a message saying so, and the configuration check (`--check`) reports it. The sqlite-v2 RxNorm tests that compared it with the old provider now compare it with the old provider's answers, recorded before it was removed (`tests/data/rxnorm-v1-answers.json`)

### Tx Conformance Statement

FHIRsmith v1.1.1 passed all 6529 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.0, runner v7.0.9)

## [1.1.0] - 2026-12-04

### Security

- Packages are read with tar 8 (was 7, which has 16 high advisories, most of them ways for an archive's links to get out of the folder it is extracted into): the package manager (the tx module's packages) and the packages crawler, which read packages from elsewhere. A package is unzipped against the unpacked size limit as before, and a second layer of compression inside one is now refused
- A clone (`npm install`, `npm ci`) and the Docker image no longer install tar 7. sqlite3, node-gyp and @mapbox/node-pre-gyp (under roaring) each ask for tar 7, which they use while installing to unpack a prebuilt binary, the Node headers or the SQLite source, and none has a release on tar 8. package.json `overrides` now gives them tar 8, through a small adapter for the two calls tar 8 changed (vendor/README.md). The tar advisories are gone from audit-allowlist.json. npm doesn't apply a package's `overrides` when the package is installed from the registry, so `npm install fhirsmith` still gets tar 7 under those three until they move to tar 8; the pipeline's audit of a published install accepts that, in audit-allowlist-published.json

### Added

- tx: support for a new common sqlite format for large code systems such as SNOMED CT, LOINC and RxNorm
- tx: the `generalizes` filter on a code system resource (the code and its ancestors)
- tx: `vsacCfg.enabled: false` - a server whose library names VSAC (`internal:vsac`) doesn't load it, and needs no API key: a library such as tx.fhir.org.yml can be used by a server without a VSAC account. Before, the server wouldn't start
- tx: modifier extensions: a resource or parameter with a modifier extension the server doesn't understand can't be used, wherever it is - on a value set, code system, supplement or concept map, or any element in one, or on a parameter or a part of one - whether or not the operation reads that element: a 422 (400 for a parameter) whose issue says where. The Java convertors' equivalence modifier on a concept map is understood
- tx: stored expansions: a value set's own expansion (`ValueSet.expansion`) is used when its compose can't be (there isn't one, or a code system it includes isn't available), as an expansion made with the parameters it records. `count`, `offset`, `filter`, `activeOnly`, `excludeNotForUI` and `excludeNested` are applied to it; the display language, designations, properties, code system versions and supplements must match what it was made with, and so must a filter, or it is refused (`VALUESET_STORED_EXPANSION_*`). The same for an import of such a value set, and for `$validate-code`, where only what decides membership must match. A stored expansion sent as R4 or R3 has its properties, `next` and `additionalUse` lifted out of the extensions
- tx: implicit VCL value sets: `http://fhir.org/VCL?v1={VCL}` is the value set the expression is, for `$expand` and `$validate-code` by url and as an `include.valueSet` - which is how the VCL parser now writes a sub-expression that one include can't hold (an exclusion inside a union, say)
- tx: `ValueSet/$compare` by GET (`thisUrl` and `otherUrl` at the type level, `otherUrl` on an instance)
- tx: supplement properties for every provider (LOINC, SNOMED CT and the rest, not only CodeSystem resources): `$expand` and `$lookup` report a supplement's properties with the uri it defines, alongside the code system's own
- tx: an R3 code system's `codesystem-subsumes` is converted to a declared `child` property, so its hierarchy is used for subsumption; a `child exists` filter works with or without a declared child property
- tx-import: `loinc --languages cs,fr,de` imports only the language variants asked for; a variant that isn't in the release fails before the import starts (PR #445)
- tx: the HTML view of a resource shows its tags and security labels, linked to the code where the server knows it

### Changed

- npm versions that only run the install scripts a project approves (npm 12, and recent npm 11) left sqlite3, better-sqlite3 and roaring without their native binary after `npm install`, with no error. package.json `allowScripts` now approves those three, and bcrypt (which comes with binaries for the usual platforms, and builds from source elsewhere)
- package.json `engines` asks for Node 24, not 24 or later: on Node 26 roaring 2.7.0 has no prebuilt binary and does not compile, and as an optional dependency it is left out without an error, so the sqlite-v2 providers cannot load
- tx: the `cache-id` parameter is refused, wherever it is (a parameter, a part, a `$batch-validate-code` validation entry, the query): a 400 (`TX_PARAM_CACHE_ID_WITHDRAWN`) that says to start a cache with `$cache-control` and send its id in the `X-Cache-Id` header. The tx-ecosystem IG withdrew it (servers SHOULD NOT accept it); `$batch-validate-code` ignored it, so a bad cache-id went unnoticed. Clients from before June 2026 that send it already got 404 cache-id-unknown, as the server issues the ids
- tx: a media type (`urn:ietf:bcp:13`) is valid only if it follows the grammar of RFC 9110 section 8.3.1 / RFC 2045: a parameter with no name or no value, an unclosed quoted string, a value that isn't a token or a quoted string (an unquoted URI, say), and whitespace around the `/` or `=` or at the ends are invalid, and the issue says where (`MIMETYPE_INVALID`). A `;` in a quoted value is part of the value (it split the parameter, and broke the normal form)
- tx: `$subsumes` on a code system whose `hierarchyMeaning` is not is-a (part-of, grouped-by, classified-with) is refused (422, `SUBSUMPTION_CS_HIERARCHY_MEANING`), as core's: its hierarchy doesn't describe subsumption. `$closure` finds no subsumption in it
- tx: a display for a code with no display, only other designations (a synonym), that is none of them: the message says there is no known display, and names the designations (`NO_KNOWN_DISPLAY`), on every path. It was a warning with a garbled message ("one of 0 choices: ")
- tx: SNOMED CT ECL: an exclusion has one expression on each side, so `A MINUS B MINUS C` needs brackets (it was accepted); `<<125605004.363698007` (a dotted attribute with no spaces) is accepted - a number with a decimal point is only read as one after `#`
- tx: `check-system-version` never influences which version of a code system is used (community decision on Zulip, Terminology Service Test Cases, check-system-version semantics): the version is chosen as if it weren't there - from the coding, the value set, `system-version`/`force-system-version`, or the default - and the operation fails (`VALUESET_VERSION_CHECK`) if that version doesn't match. Before, when nothing else named a version, the check's version was used. This includes the edition of an implicit SNOMED CT value set, and `$closure` tables. It is no longer echoed in expansion parameters. `check-valueset-version` is unchanged
- tx: the VCL parser is rewritten to follow the grammar, and checked against the shared VCL test cases (fhir-test-cases `vcl/vcl-tests.json`, which core's parser runs too). Large expressions - long unions and intersections of codes or filters, nested ones, ones across many systems - take linear time; nested filter lists (`{...}`) count towards the nesting limit
- tx: UCUM: complexity limits on a unit (exponents, components, terms, nesting), and multiplying long digit strings uses BigInt (`Ym30.Ym30` took cubic time). No unit at all is unity in arithmetic, but not a valid code
- tx: `$translate` reports `match.product` as each version has it: attribute and value[x] for R5, element and concept for R4 and R3
- tx.fhir.org.yml: RxNorm is loaded from a sqlite-v2 file (`rxnorm-v2:`); config-check knows the `snomed-v2`, `loinc-v2` and `rxnorm-v2` source types
- publisher, shl and extension-tracker use `node:sqlite` (built into Node), through `library/sql/node-sqlite.js`, not the sqlite3 package - the start of moving off it. What they store is unchanged
- tx: RxNorm keeps the codes it has looked up (most recently used), so a later provider in the same request doesn't ask the database again
- tx: the text index store starts again if its database is damaged (the machine stopped part way through a write, or its -wal was lost), or an index's build didn't finish: it is only a cache
- rest: the module has a paragraph in the daily report: each endpoint's reads, searches, writes and transactions
- library: FHIRPath: `toDate()`, and Java's function codes (`convertsToTime`, not `isTime`); the R4 <-> R6 convertors follow the Java convertors' latest changes
- tx-import: the sqlite-v2 importers (`loinc-v2`, `loinc-v2-classic`, `snomed-v2`, `snomed-v2-from-cache`, `rxnorm-v2`) take the classic importers' options: `-v, --version` for the release's version (`snomed-v2`'s was `--snomed-version`) and `-y, --yes` to replace an existing destination; without `-y` an existing destination is asked about. The earlier names (`--loinc-version`, `--rxnorm-version`, `--snomed-version`, `--overwrite`) still work. Documented in tx/importers/readme.md

### Fixed

- tx: a parameter whose value isn't what its value[x] says (`valueInteger: "x"`), or a known parameter with a value of the wrong kind (a `url` as a valueInteger), is a 400 (`TX_PARAM_INVALID_VALUE`, `TX_PARAM_WRONG_TYPE`), in the body or the query; it crashed, or echoed the invalid content back
- tx: a `system-version` (etc.) rule that isn't url|version is a 400 that says so (`TX_PARAM_VERSION_RULE_INVALID`)
- tx: `$expand` gave valueset-unclosed (0..1) and its reason once for each include that made the expansion unclosed (two includes of a fragment, say); now once, with the reasons together
- tx: SNOMED CT ECL `R 116680003 |Is a| = X` (reversed is-a: X's parents) matched nothing; is-a is an attribute in either direction. In sqlite-v2 files, a wildcard attribute (`* : * = X`) and `<< 246061005` include is-a, as in cs-snomed.js
- tx: SNOMED CT: a single concept written as an expression (`64572001 |Disease|`, `===64572001`) had no normal form (no `normalized-code`); it is the concept id. `<<<` (a subtype of) is kept in the normal form, of a simple expression and of a refined one (it was dropped)
- tx: SNOMED CT `$lookup` of a post-coordinated expression gave the refinement's attributes as properties when other properties were asked for; now only when they are asked for, or no property is
- tx: a designation whose use is `designation-usage#display` is a display: it is among the valid displays a wrong display is told about
- tx: a code that isn't in a fragment code system with no version said version 'null' (`UNKNOWN_CODE_IN_FRAGMENT_NO_VERSION`)
- tx: UCUM's unit `1`: a wrong display listed '1' (en) twice
- tx: a code system version that is known but can't be used for codes (content example or not-present) was listed among the valid versions when it was the one asked for; it is still listed, and says so (`CODESYSTEM_VERSION_NOT_USABLE`)
- tx: `$expand` with more than one version of a code system: the codes of an imported value set had no version, the others did
- tx: `count=0` totals with `activeOnly` or `excludeNotForUI` counted the codes the expansion would leave out (inactive, abstract), and a code that two includes both bring in twice; the totals are now the size of the expansion they stand for, for every provider (A9)
- tx: `activeOnly` with a text filter kept a code marked inactive by the `inactive` property (not by status), in a full expansion, a page, or `count=0` (A10)
- tx: `$expand` didn't report the issues of the value sets it imports (an unknown code in the import, say); it now does, and an issue it finds itself is reported once (A11)
- tx: `$lookup` parent and child descriptions are in the language asked for, by `displayLanguage` as well as `Accept-Language`, and from the supplements in use, as the display is (A13, A14). A designation with no language, in a supplement with no language, is not taken to be in the language asked for
- tx: OMOP `$lookup`: the `valid-start-date` and `valid-end-date` values are `valueDateTime`, not `valueDate`, which a `$lookup` property can't have (A6)
- tx: `$subsumes` wrote the issue code `not found` (with a space), so its OperationOutcome wasn't valid FHIR; every issue code the server writes is now an IssueType, checked by a test of the source (A7)
- tx: a filter value that should be true or false, or that a media type filter can't use, was a server error (500); it is a 422 (invalid)
- tx: the products of an unmatched target in a concept map were lost in the conversion through R5 (A3)
- tx: converting a ValueSet or CodeSystem to R3 treated the `generalizes` filter operator as one R3 doesn't have (a CodeSystem's was dropped, a ValueSet filter's put in the filter.op extension); STU3's filter-operator has it, as R4's does
- tx: ValueSet and ConceptMap `getFHIRVersion()` and `getInfo().fhirVersion` gave the resource's own version, not the FHIR version it was read as; ConceptMap `getInfo()` failed outright; ValueSet `getCode()`/`hasCode()` without a version didn't find a code whose expansion entry has one
- tx: a request with no client side cache over uncachedMaxBodyMB, behind the cluster launcher, mostly got a 502 "the tx process did not answer (EPIPE)", not the 413 too-costly: the process answered and closed the connection with the body still coming. It now takes the rest of the body (without parsing it) and then answers (#461)
- tx: a JSON Bundle (a search page, say) was made in one go: a search for CodeSystems, 200 a page, with no _summary or _elements, made a page of 89 MB and held the server for 3 seconds (tx.fhir.org). A Bundle is now made an entry at a time, letting other requests run between, and written out in its parts (with no ETag: it isn't hashed)
- tests: the ValueSet, ConceptMap and NamingSystem library tests (tests/library/*.tests.js, 104 tests) were never run, as jest runs only *.test.js; renamed, and a test now fails when a file of tests is one jest won't run
- The shl module and the VSAC value set database turned on sqlite3's verbose mode, which is for the whole process: every query of every module (the XIG and packages on npm.fhir.org) then captured a stack trace and formatted its arguments, to make the stack of an error longer. It is no longer turned on

### Tx Conformance Statement

FHIRsmith v1.1.0 passed all 6529 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.12.0, runner v7.0.9)

## [1.0.12] - 2026-12-01

### Added

- tx: new providers for Snomed CT, LOINC, and RxNorm
- tx: a client with a cache (cache-id) that sends a `tx-resource` the cache already has (the same type, url and version), when the copy held has more than `cacheResendMaxConcepts` concepts (default 20000; 0 = no limit), is refused: 422 too-costly, message id `CACHE_RESOURCE_RESENT`, and the cache is kept. A client that keeps track of what it has sent (fhir-core does) never needs to; one that doesn't was sending the same 12-40 MB with request after request. With `cacheResendPrimary` (default false), the operation's own `valueSet` or `codeSystem` is checked too: fhir-core before 7.0.9 sends the value set of an `$expand` every time; from 7.0.9 it names it by url once the cache has it
- tx: a POST or PUT to a tx endpoint with no client side cache (no `X-Cache-Id` header) may send a body of at most `uncachedMaxBodyMB` (default 10; 0 = no limit): a bigger one is refused, 413 too-costly (message id `UPLOAD_NEEDS_CACHE`), by its Content-Length before it is read, or once read and before it is parsed when it came without one. `$cache-control` isn't limited. On tx.fhir.org, old clients with no cache were sending the same 12 MB value set every two seconds
- ext-tracker: each package id's submissions are counted from now on (a new `submissions` table: the count, since when, and the last one), kept when a new submission replaces the package's data; the package list and each package's page show it
- library: groundwork for the R4/R6 interconverter and the JavaScript validator, not yet used by any module: the R4 <-> R6 resource convertors, ported from the Java convertors in org.hl7.fhir.core, with the scripts that regenerate them (`tools/java-convertors`); a StructureDefinition context (`library/fhir/structure-definition-context.js`); and FHIRPath type checking (`library/fhir/fhirpath`)

### Changed

- library: the `library/` folder is organised in subfolders (`utils`, `server`, `monitor`, `cluster`, `html`, `sql`, `fhir`, `security`, `i18n`). Nothing changes for someone running the server, but code that `require`s library files by path (a fork, a local module) needs the new paths
- ext-tracker: the pages' queries run on their own SQLite connections (`connections`, default 2), off the event loop; a long page lets other requests run while it is built; long URLs and element paths wrap in the tables

### Fixed

- tx: code systems that are not case sensitive (`caseSensitive` false or absent) found a code in any case, but a value set's concept list, its filters (is-a, property filters, including a filter's own code), an exclude, and `$subsumes` compared the code as written ([#434](https://github.com/HealthIntersections/FHIRsmith/issues/434)): `alpha` is now in a value set that lists `Alpha` (with `normalized-code` and the case difference issue, as for a value set that includes the whole code system), an exclude of `beta` excludes `Beta`, an expansion of a value set that lists `alpha` has `Alpha`, and `alpha` subsumes `Beta` and is equivalent to `Alpha`. BCP 47 tags and media types in a value set's list are matched the same way (`en-us` is in a list with `en-US`). A stored concept list may offer `lookupAnyCase` (otherwise it is read)
- tx: the Accept-Language and Content-Language headers were ignored by `ValueSet/{id}/$expand`, the instance `$validate-code` calls (`ValueSet/{id}` and `CodeSystem/{id}`), and `$lookup`, `$subsumes` and `$translate` (type level and instance) ([#455](https://github.com/HealthIntersections/FHIRsmith/issues/455)): only the type-level `$expand` and `$validate-code` used them. Every operation now uses them, so `$lookup` with `Accept-Language: de` gives the German display, and messages come back in the language asked for
- tx: `system-version` or `force-system-version` given more than once for the same code system ([#456](https://github.com/HealthIntersections/FHIRsmith/issues/456)): the same version twice is now accepted (it was a 500), and two different versions get a 400 OperationOutcome (`SYSTEM_VERSION_MULTIPLE_DEFAULT` / `SYSTEM_VERSION_MULTIPLE_OVERRIDE`) for `$expand` and `$validate-code` alike, instead of a 500. The message text also lost a stray `');` at the end
- tx: when `$validate-code` found that a value set refers to codes that aren't in its code system, the reasons said the value set "can't be expanded"; they are now worded for validation (`VALUESET_INVALID_INCLUDE_UNKNOWN_CODE`, `VALUESET_INVALID_FILTER_UNKNOWN_CODE`)
- tx: the check of a JSON body for properties that are in an object more than once scanned the whole body at once, with nothing else running: on tx.fhir.org, bodies of 12-40 MB (value sets sent inline, tx-resource uploads) stopped the server for 2-3.5s. The body is now scanned a megabyte at a time, letting other requests run between
- tx: SNOMED CT ECL member filters on a big reference set held the server: on tx.fhir.org, ECL on the ICD-10 map (447562003) that asked for thousands of map targets at once (`{{ M mapTarget = ("A00" "A00.0" ...) }}`), or for hundreds of `(^ 447562003 {{ M mapTarget = "x" }}) AND concept`, ORed, stopped it for up to 70s. A list of values is now looked up rather than compared one value at a time; an = on a string or integer field (mapTarget, mapGroup) takes its members from an index of that field, made once for each reference set and field and kept (the members' positions only, about 4 bytes a member: a few MB for the ICD-10 map; at most 5 million members in all); a field's position is looked up once, not for every member; and other requests run while the members of a big reference set are checked (so the operation time limit applies too)
- tx: a page of an expansion of the whole of SNOMED CT (`?fhir_vs`, or a value set that includes the code system with no filters) walked the hierarchy from the start to reach its offset, so each page cost more than the one before: on tx.fhir.org, a client paging through it 1000 at a time took 4-9s a page by offset 300,000. The walk is made once (letting other requests run) and kept, 4 bytes a concept, and a page is a slice of it: the same codes, in the same order, with the same total
- auth: the requests told to log in (auth.loginForExpensive) are no longer counted for the daily report. The count kept a row for every address they came from, every day, for 90 days - 315,000 a day on npm.fhir.org - and counting them at midnight held the server for 3 seconds; nothing used it. The table is dropped when the server starts. Logins and failed logins are still reported. The daily report also lets other requests run between the modules' reports, and logs any module whose report takes more than half a second
- publisher: a push that git refuses because someone else pushed first (ig-registry in particular) is now rebased on what's upstream and tried again; a registry commit that still can't be pushed is kept as a patch for an operator to apply (`git am`). Once the IG is on the web site, a failure in a later step (registry, announcement, release, website update) no longer reads as "the publication failed", which invited an operator to run it again

### Tx Conformance Statement

FHIRsmith v1.0.12 passed all 5881 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.8)

## [1.0.11] - 2026-11-29

### Fixed

- fix .npmIgnore so that install doesn't fail

### Tx Conformance Statement

FHIRsmith v1.0.10 passed all 5788 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.8)

## [1.0.10] - 2026-11-29

### Security

- rest: every resource written is checked for narrative that isn't safe to show, however it comes (create, update, patch, batch or transaction, a package load, X-Provenance), and refused (422, saying what and where): every narrative in it, wherever it is (`text`, contained resources', a Bundle's entries', a Composition's sections'). Refused: script (`<script>`, event attributes, `javascript:` URLs, script in styles), forms, frames and iframes, embedded documents, `svg` and `math`, style from elsewhere (`<style>`, `<link>`, `@import`, an absolute `url(...)` in a style attribute), images or other content loaded from elsewhere (an absolute `src` or `srcset`, other than an inline `data:image/`), and `<plaintext>`. The web pages check again as they show a narrative (for what was stored before), and draw it in a box its styles can't escape (`contain: paint`), so it can't lay anything over the page. Until the narrative is fully validated (library/narrative-check.js, strict). The tx module's check of package narratives is unchanged, except that `<plaintext>` is refused there too
- rest: a JSON Patch `copy` can't copy the whole document (`"from": ""`), and the patched resource can't be bigger than the biggest body the server takes (`server.maxBodyMB`): each copy doubles what it copies, so a patch of a few hundred bytes made a resource of hundreds of MB, and a few more operations would have run the server out of memory

### Added

- auth: login for expensive operations (`auth.loginForExpensive`, off by default). With it on, someone not logged in (a session, or an API token: any account, no role) can't have an answer in XML from the terminology API (JSON is unaffected), search results past the first page, *Show all*, or more than `auth.anonymousMaxRows` (1000) rows of an expansion in the terminology web pages, or a filtered XIG list past its first page. The links that would go there read *(log in)* and go to the login page and back; asking anyway gets a 401 page that says why, or an OperationOutcome (issue code `login`) in XML for the API. `/auth/why-login` explains what needs a login, why (crawlers on tens of thousands of addresses), and how software sends a token (`fhir-settings.json` for the IG Publisher and validator). The daily report counts the requests told to log in, by kind, with how many addresses. Package downloads and the package API never need a login
- auth: login for old tools, and for other clients (`auth.loginForOldTools`, `auth.loginForOtherClients`, both off by default), for the terminology API. `loginForOldTools`: `true` needs an API token from the FHIR validator and IG Publisher when they don't say which version they are (in their User-Agent, from FHIR core 7.0.7 on: `fhir-core/{version}`), or a version (`"7.0.8"`) from those that are older too; the 401 OperationOutcome says to upgrade or log in. `loginForOtherClients` needs one from any software other than those tools. The web pages are unaffected. Which client is which: `library/client-identity.js`
- ips: clinical profiles have a description (`StructureDefinition.description`) saying what the profile is for and where its content comes from. The administrator writes it on the profile's page (Write | Preview), in markdown - pure markdown: a description with HTML in it is refused, not just left unrendered (as for patient comments); saving it empty removes it. Everyone sees it rendered under the profile's banner. It is in downloads, and taken from uploads (one with HTML in it is refused)
- tx: a client logged in (an API token) may have a bigger client side cache: `cacheMaxConceptsLoggedIn` (default `cacheMaxConcepts`). A client not logged in whose cache is too big is told it could have that many with a token (`CACHE_LOGIN_FOR_MORE`, also added to core's Messages.properties)
- tester: a new module, `tester` ([tester/README.md](tester/README.md)): anyone logged in can test a server from the web pages, and see the results there and as a TestReport (sent on to the testing module, when `reportServer` is set). Three kinds of server: a FHIR server (its own suite of tests: capabilities, read and write, errors, history, search - every parameter type, modifiers, chains, `_include`, paging, contained resources -, conditional interactions, patch, transactions, operations, Observation `$lastn` and `$stats`, headers and formats, XML, Binary), an npm package registry (the npm registry check that was on the packages module, which redirects to it), and a terminology server (the HL7 terminology ecosystem tests, run by the FHIR validator, with the modes chosen; `tx.enabled`, needs Java). Runs are queued, one at a time, one per user, with a time limit for each kind (FHIR 15 minutes, npm 5, terminology 30). A FHIR or npm run can carry a bearer token: it is only sent to the server tested, never shown, and kept only while the run is queued or running (the database has secure_delete on). Everything else about a run is public. A run's step details are cleared after `detailDays` (30) and the run is deleted after `keepDays` (183). The servers tested must be public addresses, unless `allowPrivateAddresses`
- rest: what the endpoints do since 1.0.9 ([rest/README.md](rest/README.md)): XML, in and out (as the tx module now writes it, below), with the answer's `Content-Type` the generic type when that was asked for, and 406 for an `Accept` with no JSON or XML in it; FHIRPath Patch, as well as JSON Patch (passing fhir-test-cases' r4 and r5 patch tests), and conditional patch (in the R4 CapabilityStatement as the R5 cross-version extension); the `X-Provenance` header; async requests (`Prefer: respond-async`, `asyncRequests`, `asyncKeepHours`, `asyncMaxPerUser`); `$expunge` (the manage role); `Observation/$lastn` and `Observation/$stats`; Binary content, read and written as itself (sent with `nosniff` and `Content-Security-Policy: sandbox`); the endpoint's terminology operations, passed on to its `txServer`; loading packages (`initialSettings.loadPackages`, and the new *Packages* admin page) and resetting the database (*Reset*, the manage role); decimals kept as they were written (`1.50`, not `1.5`)
- cluster: a jobs process (`--role=jobs`, `server.cluster.jobsProcess`, on by default with the rest module), started by the launcher, runs the rest module's background jobs and queues (expired searches, the closure, package loads, value set membership, reindexing, async requests), so that they don't hold up the processes serving requests. The status page shows them under More: *Rest background jobs*, and an async request that has waited 5 minutes to be started is a problem ([cluster.md](cluster.md))
- tx: a tx endpoint publishes the CodeSystems, ValueSets and ConceptMaps stored in each rest module endpoint whose `txServer` (its `initialSettings.txServer`) is the tx endpoint's path, on that tx endpoint only, taking precedence over everything else, and picking up changes within a minute. Nothing in the library names them. They are as public as the tx server, whatever the endpoint's own access rules ([tx/README.md](tx/README.md#a-rest-module-endpoints-terminology))
- server: the home page has a panel for each module: its picture (`static/assets/images/[module].png`, 64x64), its title and what it does, and its links. `homePage` in config.json sets the order of the panels, each module's title and description, and can hide a module's panel without stopping the module ([CONFIGURATION.md](CONFIGURATION.md#home-page))
- ips: a guide's Apply makes what the guide's resource makes of its answers - so far a problem row (`Condition:problem`) from a yes/no first question, with the other answers in the fields their definitions name - and marks the guide handled; a guide whose code a Condition in its section already has is handled when a document is opened. Every problem row has a recordedDate
- ips: a document's page shows how old its information is: a bar for the document's age (from its date), and for each section and entry how much older its record is than the document, with an icon for the age band and the age in words; a record dated after the document is an error. The analysis flags clinical dates after the date a resource was recorded

### Changed

- ips: a clinical profile's page shows each code its rules name (a required entry's, a rule's resources', a category) with its display from the terminology server, after the code (`Code is SNOMED CT|364589006 Birth weight`); a code the server doesn't know is shown as before
- packages: a crawl on demand is started by the server's administrators, logged in, with *Start a crawl* on `/packages/log` (and the account page lists that page for them). The packages "crawl" role and API tokens for `POST /packages/crawl` (`Authorization: Bearer`, `x-crawl-token`) are gone: a scheduled job that started crawls that way gets the login page; the crawler's own schedule (`crawler.schedule`) is unaffected. The crawl runs in the background, the button goes back to the log page, and while a crawl is running another isn't started (two could overlap before). The home page's and the log page's *Manual Crawl* buttons, which did nothing, are gone
- tx: XML is written and read by the converter the rest module uses (library/fhir-xml.js), driven by the core packages' StructureDefinitions (hl7.fhir.r4.core for R3 and R4, hl7.fhir.r5.core for R5, through the package cache), instead of the tx module's own classes. `xmlConverter` (new, default `model`) goes back to the old classes (`legacy`), or uses them and logs where the converter differs (`compare`)
- tx, rest, ips: a JSON body with a property more than once in the same object is refused (400), since parsing keeps only one of them: the issues are like the Java validator's (`DUPLICATE_JSON_PROPERTY_REJECTED`, added to the translations), with the line and column, and the path of the object (library/json-duplicates.js)
- ips: decimals keep their precision (library/fhir-json.js): a `70.50` in a document is stored, returned, searched, shared and shown as `70.50`, not `70.5`, and so are the quantities the editors compose
- packages: the npm registry check is a kind of run in the tester module (above); `/packages/npm-check` redirects there (a web page), or is 410 (JSON)

### Fixed

- tx: an Accept-Language header with an entry that isn't a valid language tag (`de,en-a-bbb-a-ccc;q=0.5`, or a region that doesn't exist) failed the whole request with a 400. That entry is now left out and the rest of the header used (RFC 9110 12.5.4), and a header with no entry that can be read is the same as none; translated messages do the same. The `displayLanguage` parameter is still refused when it isn't valid (400)
- publisher: a publication's steps after the IG Publisher run (git add/commit/push, the website update script) said nothing while they ran, so a slow website update script (hl7.fhir.uv.extensions#5.4.1) looked like a stuck task. Each step now logs a heartbeat every minute (elapsed, output so far, time since the last output), and the website update script's output goes into the task log when it finishes. The steps no longer get an open stdin to wait on, and a step that exits but leaves a background process holding its output open no longer keeps the task waiting for that process
- packages: fetching a package from a URL (the package manager, used by the tx library and the IPS and REST modules) let the request that was redirected go on timing out while the download it led to was under way, and the timeout then named the first URL: packages2.fhir.org redirects every package to packages-cdn.fhir.org, and a slow or stalled answer from the CDN came back as "Timeout fetching https://packages2.fhir.org/...". A redirect's request is now finished with when it is followed (at most 5), a request that gets no answer, drops or gets a 5xx is tried once more, and an error names the URL that failed and the one asked for
- packages: fetching a package by id and version from the package servers (packages2.fhir.org, then the others) gave up on the first failure of any kind; on CI a passing DNS failure for packages-cdn.fhir.org ("getaddrinfo EAI_AGAIN") failed the tx tests now and again. A request that gets no answer, drops or gets a 5xx is now tried once more after a second
- tx: search results in the web pages show at most 20 codes of each resource (a code system's concepts, the codes of each include of a value set, a concept map's elements), with a link to its own page, rather than up to a thousand each: on tx-dev.fhir.org a search for "icd-10" was a 2 MB page of six code systems. With `auth.loginForExpensive` on, the link to the whole of a large resource as JSON (or XML) from its page goes through the login page for someone not logged in (*as JSON (log in)*); the JSON itself is still served to anyone
- packages: two files of exactly the same name in a package's example folders (`package/examples`, `package/example`) no longer get the package refused by the crawler, the package manager or the npm projector. Published packages have them (de.basisprofil.r4#0.9.13), and which of the two a reader keeps doesn't matter. Names that differ only in case, and duplicates anywhere else, are still refused, as in org.hl7.fhir.core. The npm registry check still reports all of them: a package being published can't have them
- xig: a list page stops once its client has gone, instead of running its queries and building the page for no one. On npm.fhir.org a crawler gave up on 1,000-3,000 list pages a minute (nginx's 499) while the server ran them all anyway, queued for a database connection, and the heap they held made garbage collection stop the server for 5-7 s at a time
- xig: the counts above a list (the total, and by version, authority and realm: about ten queries over the whole table) are kept per filter, as they are the same for every page of the list, up to `xig.listCacheMB` (default 32). Links that change a list's filter go to the first page of the new list instead of keeping the offset, and the filter selects on a list page are built once
- tx: a SNOMED CT text filter of one word that many concepts match (`Penicillin` on the allergy value set) let other requests run while its matches were ranked, and words are stemmed once (kept, 50,000 words a language) rather than for every description each time: on tx.fhir.org the ranking held the event loop for 2.5 s, most of it in the stemmer, which keeping the stems makes about 35 times faster
- tx: the problems page (`/{endpoint}/problems.html`) is kept for 15 minutes, or until VSAC's value sets change, instead of reading every value set (18,000 from VSAC) for each view; views that come while it is being made wait for that one. The VSAC scans it and the usage tracker do read on a database connection of their own and make each value set as they come to it, letting other work run: on the connection everything else uses, the main thread waited on its lock while a scan's reads ran, for 3-4 s on tx.fhir.org
- tx: the HTML page of a value set whose include lists many codes, with `?_showAll=true`, let other requests run while it was made: the codes of a code system held in memory (LOINC, say) were looked up for their links one after another with nothing else getting a turn, and on tx.fhir.org a VSAC value set of LOINC codes held the event loop for 4.4 s. Listing an include's codes and an expansion's rows lets other work run too
- xig: a list asked for with a filter value the XIG doesn't have (a resource type, realm, authority, FHIR version or list type it has none of) is a 404 that says which, without asking the database. On npm.fhir.org a crawler asked for lists with misspelt resource types (`rt=Iemunization`, `Immunizatign`, ... 153 different values in 10 minutes), each one a list the cache hadn't seen, counted and queried from scratch; the value was then left out of the filter, so it was a list of everything of that kind
- tx: `$expand` of a SNOMED CT reference set (`?fhir_vs=refset/...`, or a `concept in` filter) made a record of every one of its members on every request: for a big map reference set (`900000000000497000`) that stopped the server for 3s to show 3 codes. The members are now read as refs only, and what a big reference set comes to is kept for the next request (at most 2 million members in all)
- tx: `http://snomed.info/sct?fhir_vs=refset`, the list of an edition's reference sets, failed with a 500 for every request (#450, kadnaoui)
- tx: ISO 4217 value set filters on `decimals` take the FHIR `=` operator (they were refused, FILTER_NOT_UNDERSTOOD), and no longer `equals`, which isn't one (#438, kadnaoui). The currencies are those of ISO 4217's current list: the codes it has that were missing are added (SLE, UYW, VED, VES, XAD, XCG, ZWG); CVE, MGA and MRU have the list's minor units (2); the withdrawn codes (ANG, BGN, CUC, HRK, SLL, VEF, ZWL) are known but inactive, with status retired; and codes that aren't ISO's (GGP, IMP, JEP, TVD) are gone (#451, chenyangsu)
- tx: language tags are read as RFC 5646 says: any number of variants (registered, their prefixes checked, not repeated), one extension per singleton, private use subtags of 1-8 characters, and a tag that is all private use; `*` only alone (#449, kadnaoui). An Accept-Language entry that can't be read is left out (above)
- tx: a ConceptMap element with `noMap` (R5) goes out to an R3 or R4 endpoint as a target with equivalence `unmatched` (and its comment), instead of R5's elements (#439, kadnaoui)
- tx: OCL: a value set's filters failed ("Filter true concept is not supported by OCL provider": #432); a code system's cold cache is kept, however old, while the source is unchanged, rather than downloaded again after an hour (every restart re-synced every source), and a new default release is a change (#441); a cached value set's compose is no longer rebuilt because its collection's URLs were written two ways (#441); the OCL value sets are loaded as the library loads, not on the first request that needs them, 1-3 minutes per process after each start (#442); a source a request needs goes ahead of the proactive warm-up's queue, and the sizes the warm-up reads are asked for 4 at a time, and tried again (#443) (Italo Macedo)
- tx: UCUM temperatures on scales with an offset (Cel, [degF]) are converted through kelvin, offset and all (the offsets were wrong, and [degF]'s factor was worked out as 0.6), alone or in canonical form; [degRe] is known
- tx: RxNorm's version is the release's date (MMDDYYYY), as the importer records it in the database (RXNVer), else from the file name (`rxnorm_03022026.db`, `rxnorm_20261005-a.cache`); a file name with the date year first gave a version that wasn't one
- tx: value set filters on the properties of a code system from a CodeSystem resource. `exists` on a property the code system defines selected nothing in `$expand` and was refused by `$validate-code`, and `not-in` skipped the concepts with no properties at all (#440, kadnaoui). The properties with a built-in meaning - notSelectable, status, inactive and deprecated - take `exists` too, in both (notSelectable and status have no value when nothing says what they are; inactive and deprecated are always true or false), and `in` and `not-in` on inactive and deprecated work: they were treated as `=` with the whole value, so `inactive not-in true` selected the inactive concepts, and `inactive = TRUE` the active ones. Any other operator on these properties is refused (FILTER_NOT_UNDERSTOOD) instead of selecting nothing, `regex` on one the code system declares included. Tested by the tx-ecosystem suite known-properties
- tx: `$validate-code` reports a deprecated code - its status is deprecated, or its deprecated property is true - as deprecated (the warning `DEPRECATED_CONCEPT_FOUND`, and the `status` output parameter) when it isn't in the value set too, as it does an inactive one; it did only when the code was in the value set. Tested by the tx-ecosystem suite known-properties
- tx: `$expand` with a text `filter` of a value set that lists codes in `compose.exclude`: an excluded code that the filter matched by its display (and not by its code) was in the expansion (#448, jmandel). Tested by the tx-ecosystem suite search (`search-exclude`)
- rest: the parameters of a `POST [type]/_search` form were ignored in the full server (the tx module's form parser read the body first), so the search was of everything
- rest: `:below` and `:above` on a token with no terminology server (`txServer`), or one that isn't working (a wrong `txServer`, say: it is checked once a minute), are a 501 that says so, rather than an error or nothing found

### Removed

- npmprojector: the module is gone (the rest module does what it was for); `modules.npmprojector` in config.json is reported as no longer used. The chokidar dependency went with it
- packages: the npm registry check pages (`/packages/npm-check`), moved to the tester module

### Tx Conformance Statement

FHIRsmith v1.0.10 passed all 5788 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.8)

## [1.0.9] - 2026-11-24

### Added

- Cluster: a heavy lane. A tx request with a body over `server.cluster.heavyLaneMinBytes` (1 MB, by its Content-Length), or in or for XML (`heavyLaneXml`: by `_format`, else `Accept`, or an XML body; XML is slow to read and write, and rare), and no cache-id goes to one tx-worker (the last; `heavyLaneProcesses`, 1), which the other requests keep off while it has one: parsing a large body, and much of what is done with it, holds a process's event loop for seconds, and this keeps that to one process. On tx.fhir.org, bodies of tens of MB held every process's event loop for 2-5 s, once or twice a minute. `heavyLaneMinBytes` 0 and `heavyLaneXml` false turn it off; it is logged at start ([cluster.md](cluster.md))

### Fixed

- tx: a value set sent with an expansion (`tx-resource`) no longer has every code in the expansion indexed when it is read, which on tx.fhir.org held the event loop for 3 s and more for value sets with large expansions, on every request that sent one. The index is built when something uses it, and validation doesn't (it looks in the expansion itself)

### Tx Conformance Statement

FHIRsmith v1.0.8 passed all 5602 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.6)

## [1.0.7] - 2026-11-24

### Security

- Packages: a package may unzip to at most 1.5 GB wherever FHIRsmith unpacks one (the largest real package, us.nlm.vsac#0.18.0, is 1.25 GB). The package manager the tx module loads packages with, and the npm registry check, had no limit, so a decompression bomb could fill the disk or memory; they now stop at the limit (the package manager removes what it had extracted). The crawler's `maxUnpackedMB` default is now 1536 (was 4096)
- Packages: a package with two files of the same name is refused wherever FHIRsmith unpacks one (the crawler, so the feed check too; the package manager; the npm projector). Readers disagree on which copy wins, so a package with two package.json files could be one package to one reader and another to another. Names are compared after normalising `./`, `//`, `\` and Unicode form, and ignoring case (macOS and Windows file systems do). The npm registry check reports duplicate names as a failed check instead of refusing the package
- Packages: a package with a file whose name has a `..` segment (with `/` or `\` as the separator) is refused wherever FHIRsmith unpacks one; the package manager and the npm projector used to skip such files (node-tar's default) and load the rest. The npm registry check reports them as a failed check. The npm projector also gets the 1.5 GB limit
- Packages: a publisher's signature only counts if what is signed is a FHIR package signature (`predicateType` `http://hl7.org/fhir/package-signature/v1`): another kind of in-toto statement made with the same key (SLSA provenance, say) was accepted

### Added

- IPS: in the general editor, Apply on a `Condition:problem` guide makes a problem from the answers: the guide's code, active/confirmed for yes or inactive/refuted for no, a recordedDate of now, and the other answers in the fields their definitions name (a date, a choice) - others are skipped. It replaces the row the guide made before, or the section's blank row, or is the next entry, and the guide is marked handled; a guide whose Condition is already in a document that is opened is handled already. Problem rows have a hidden recordedDate, stamped by the form and by the build. A guide with questions to answer must have a resource, a yes/no first question, and a code
- IPS: the general IPS editor can follow a clinical profile (`?profile=profile-{id}`): the profile's section rules grey out the choices they don't allow (leaving a section out; narrative, with `hasData()` or an entry rule; empty, with an entry rule; any empty reason but nil known, with `isKnown()`), and its guided input is shown at the head of each section - each guide's questions in order with their inputs, dismissable (then greyed out, on one line), with Apply (not done yet) when there is something to answer. Guides for sections the editor doesn't have are shown above the sections. The compose page lists the clinical profiles after the two editors, each opening the general editor following it
- Cluster: `server.cluster.workerModules` (`["tx"]`): the modules the tx-workers run besides tx. `"rest"` is the only other one a worker can run; with it, the launcher sends the rest module's endpoints to any process, and the workers wait for the master's schema migrations and leave the rest module's background jobs to it
- Keys: a key store for the whole server (`keystore`, off unless enabled; [library/keystore/README.md](library/security/keystore/README.md)). `/keys` lists public keys for anyone, and as a JWKS (`/keys/jwks.json`). A logged in user can upload public keys (PEM, a certificate, a JWK or JWKS, an OpenSSH line, DER), claiming a key id or not, and have the server make key pairs for them (EC P-256, EC P-384, RSA, Ed25519; one of each type), whose private keys the server keeps and signs with when a module asks; the administrator makes the system's own key pairs. Private keys are never uploaded (an upload with one is refused) and never given out. Owners revoke their keys, administrators revoke, delete and change key ids. A key is shown only as uploaded or created by its owner's display name. Limits: 10 uploads, then one a day; one key pair a day of each type. Private keys are in a database of their own (`keystore-private.db`, 0600). The daily report has a paragraph on them. Modules sign with `keystore.sign`/`signJws` and check with `verify`/`verifyJws`; there is no endpoint that signs what it is given
- Keys: an account can't be called System, and a key's owner is shown with its kind (System, or User: name; `ownerKind` in the JWKS); `/keys/api` takes API tokens only; key pairs are made off the event loop; the private key database has no WAL
- Keys: `loadPrivateKey` gives a module a private key to sign with itself (logged, with what it is for, and in the daily report)
- Registry: a code system resolution that finds nothing says, with `unknown-host`, when no server hosts any code system on the url's host, so clients needn't ask about each of that host's code systems (the tx ecosystem IG's Unknown Hosts)
- IPS: clinical profiles have guided input - questions for the people filling a document in, about a section. A profile with any contains a Questionnaire (`#Q`) and has an `input-guide` extension (`http://www.healthintersections.com.au/fhir/StructureDefinition/input-guide`) for each guide: the Questionnaire, its questions' linkIds (made and kept by the server), the section (a Coding), and optionally the resource the answers make (`Condition:problem`, `Condition:diagnosis`, `Observation:vitals`, `MedicationStatement`, `AllergyIntolerance`) and its code. A question is text, a type (`display`, `boolean`, `quantity` with optional units, `date`, `choice` with its answer Codings) and optionally a definition (a path in a resource). The profile page shows them as a table grouped by section (IPS order, then the others), and the administrator adds, edits, deletes and moves them within a section a guide at a time, in a dialog. Uploads keep their guided input, and are refused if it is more than this or names a question the Questionnaire doesn't have
- IPS: a first processing step, signatures, checks the document's signatures, with keys from the key store (by key id, or by the key a signature's certificate carries, which may have been revoked here), and shows what it found at the top of the analysis view. The check itself (`ips/signatures.js`) is not written yet, and says so
- IPS: a document's source view has a banner with what can be done with the copy shown (the original, or the modified copy): download it as JSON, a ZIP, or a PDF with the document attached, and share it as an SHL or a VHL. The Download link at the top of the document page has moved there. `?download=1&source=modified` (and `?_format=json&source=modified`) gives the modified copy
- IPS: the source view's banner can sign what is downloaded or shared: as the logged in user (with a key pair in the key store of a type `ips/signatures.js` can use), as the system, or both. The signed copy is made when asked and not kept; the system signs for anyone, no more than once every `modules.ips.signing.systemSeconds` (10) per address. Signing needs a public URL for the keys' links that go into a signed document, from the configuration (`auth.publicUrl`, or `hostName`), never the request's Host header, which anyone can set: without one there is no signing (503). A user's signature names them (name, login and email). `sign()` has 30 seconds and `verify()` 60. The signing itself (`sign()` in `ips/signatures.js`) is not written yet, and gives the document back as it was
- IPS: a Patient Comments tab on a document, for any comments the patient wishes to make about the accuracy or appropriateness of its content (a diagnosis in the problems section, say). One comment per document, in pure markdown (CommonMark): a comment with any HTML in it is refused; everyone can see it, anyone logged in can write, replace or remove it. It is kept apart from the document and its processing results, so processing again leaves it alone; deleting the document deletes it. To keep the document's tabs on one line, National Profiles is now Jurisdictions and AI Assessment is AI Check, and the tabs are a little closer together
- IPS: when a document has patient comments, the source view's banner offers "Include Patient Comments", which, like the Sign choices, applies to every download (JSON, ZIP, PDF) and share (SHL, VHL). Any patient notes section (LOINC 51855-5) in the document is removed before signing; after signing, the comments go in as the Composition's first section - code LOINC 51855-5, title "Patient's Comments", the patient as author, and the comments as narrative (status `additional`), nothing else - so they are not signed. The signatures step checks a document's signatures with any patient notes section removed, for the same reason; and a patient notes section a document arrives with becomes its patient comment, converted to markdown (new dependency: turndown), when it has none yet. `{document}/signed` and `{document}/share` take `comments`
- IPS: the source view's banner also offers "Regenerate narrative": the server generates the narrative of the copy downloaded or shared as the narrative step does (the narrative tab's Generated), before it is signed. `{document}/signed` and `{document}/share` take `narrative`
- IPS: `$document` on a stored document (`GET {project}/Bundle/{id}/$document`, or POST a Parameters resource) gives the API what the source view's banner gives a browser. Parameters `source` (original | modified), `format-type`, `user-sign` (as the owner of the API token; 401 without one, 409 with no key pair), `system-sign`, `patient-notes` (nothing added, and no error, when there are none) and `regenerate-narrative`. What comes back: `format-type` (`json`, `pdf`, `zip`, `shl`, `vhl`) when given, whatever `Accept` says; otherwise `Accept` (or `_format`): the JSON (the default), `application/zip`, `application/pdf`, or `image/png` - a VHL's QR code. An SHL or VHL answer is the QR code (`image/png`), with the link, manifest and expiry in `X-Health-Link*` headers. The ZIP and PDF are made on the server (`ips/export.js`; the PDF is the browser's content laid out as text in the standard fonts, with the document attached). Same rate limit as sharing. Its OperationDefinition is `ips/OperationDefinition-ips-document.json`, which the CapabilityStatement refers to on GitHub
- tx: the ecosystem resolver remembers an `unknown-host` answer from the registry, and doesn't ask the registry about other code systems on that host for as long as it remembers a code system it was told nothing about; the cached answers viewer shows the hosts
- tx: `$validate-code` on a CodeableConcept says what the ConceptMaps the server can find say about its codings together: for each coding, the maps from its code system to the code system of another coding (packages, libraries, tx-resources, and the maps code systems imply), read forwards, both ways round. A map that says the code is `not-related-to` the other coding, or that it has no map (`noMap`), is a warning; a map that relates it only to other codes is a hint (`TRANSLATION_WARNING_*`). Several maps that say the same thing are named in one message. This is the server side of the core validator's check, with the same messages
- tx: `$translate` uses the value sets a ConceptMap names in place of codes. A target with `valueSet` maps to every code in it, as does a group's `unmapped` (`fixed`) with a `valueSet` (that used to be refused, 422); in reverse, an element with `valueSet` maps from every code in it. An element with `valueSet` (in reverse, a target with `valueSet`) is matched by checking the code against the value set only when `modules.tx.conceptMapValueSetMatching` is on (off by default; it's a membership check for every such element, on every translation)
- REST: a new module, `rest` ([rest/README.md](rest/README.md)): database-backed FHIR RESTful servers, each endpoint with its own FHIR version (3.0, 4.0, 4.3 or 5.0), definitions, data and roles, in SQLite or MySQL (new dependency: mysql2). JSON only. read, vread, create, update, patch (JSON Patch), delete, history, search, capabilities, batch and transaction, with conditional create, update, patch and delete; search with every parameter type, the usual modifiers and prefixes, chains and `_has`, composites, `_filter`, `_list`, `_sort`, `_include`/`_revinclude`, `_summary`, `_elements`, `_total` and paging ([rest/search.md](rest/search.md)); `:below`/`:above` through the endpoint's terminology server's `$closure`, `:in`/`:not-in` through its `$expand`; full-text search (`_text`, `_content`); contained resources indexed and searchable (`_contained`, `_containedType`); `$meta`, `$meta-add`, `$meta-delete` and `Patient/$everything`; AuditEvents for writes; a subscription queue (not delivered yet); users and roles from the server's logins. Not yet: XML, subscription delivery, validation on write, SMART on FHIR, admin pages
- Search (`CodeSystem?`, `ValueSet?`, `ConceptMap?`): the `url:below` (the url starts with the value, case-sensitive) and `url:contains` (the url contains the value, without regard to case) modifiers. The HTML search form still asks for `url:contains`

### Changed

- IPS: clinical profiles no longer have a full editor (Edit all, and the New profile page): a new profile is made from its title on the list page, renamed on its own page, and its rules and guided input edited there a row at a time
- IPS: the FHIRPath function `section(system, code)` without min and max is `1..1`, as it is in the Java `DocumentFunctions` (the validator's): a document with two of the same section has none, for a rule. It was no bounds. `entry()` and `entryIn()` are still `0..*`
- IPS: clinical profiles' required section rules no longer give the section a cardinality (a `section()` with bounds is now an other rule); instead three checkboxes say what the section must be - must be asked/known (`isKnown()`), must have supporting entries (`hasData()`), about the same Patient (`sameSubject()`). One check on its own is the rule (`Bundle.section(...).isKnown()`); more than one, or any with entries, go in a `where()`. `isKnown()`: no emptyReason, or a nil known one; `hasData()`: an emptyReason, or else entries; `sameSubject()` on a section: no focus, or the focus is the Composition's subject - in `ips/fhirpath-ips.js` (with `sameSubject([other])` on resources too), as in the Java `DocumentFunctions`
- IPS: clinical profiles' section choices include the Patient Story (LOINC 81338-6), and the editor lists the sections alphabetically, with "Another code..." last
- tx: the `profile` parameter of `$expand` and `$validate-code` is read only as an inline Parameters resource. Anything else - an ExpansionProfile, another resource, or a uri, canonical or string (the R3 form) - is refused, 400 not-supported (`TX_PARAM_PROFILE_*`): an ExpansionProfile was a 500, and the other forms were ignored, so the answer left out what the client asked for. A `profile` in a ValueSet's embedded expansion parameters is still ignored. `exclude-system` is refused with a translated message too (`TX_PARAM_NOT_SUPPORTED`) (PR #414, Josh Mandel)
- tx: a supplement in a request with the url of the code system it supplements gets a warning (`CODESYSTEM_CS_SUPP_SAME_URL`) when an operation looks up that code system: in `$expand`, an expansion-issue (or an issue in the OperationOutcome when the expansion fails); in `$validate-code`, an issue in the issues. Published packages have such supplements, so the request isn't failed (PR #410, Josh Mandel)
- tx: LOINC `$lookup` gives a property whose value is a LOINC code (COMPONENT and the other axes, parent, child, AnswerList, Answer, answers-for) the display of that code as its `description`
- tx: the HTML view of a `$lookup` response puts its properties and designations in tables of their own, Properties and Designations, below the other parameters, with a column for each part (code, value, description, language, use and so on) instead of a bulleted list in each row. Its `name` parameter is shown as Code System name; a designation's use is shown as its display (Synonym, Fully specified name...), linked to `$lookup` on its code where the server has it, with the system and code in its title; and a Coding's code (a designation's use, say) is linked to `$lookup` on it in whatever code system it is from, if the server has that code system and the code is in it - not only in the code system the response is about
- Home page and dashboard graphs: in a cluster, requests per minute, turnaround time, client cache and node blocking are one line for the cluster instead of one per process: requests and client concepts summed (the shared cache counted once), turnaround averaged over the requests, node blocking the worst process's. Private memory is still drawn per process
- ETags: a stored resource that is read (a CodeSystem, ValueSet or ConceptMap by id) has an ETag worked out from where it came from - the package (id#version) and the resource's type and id, or the hash VSAC's database keeps - with the server's version, the format and the FHIR version: nothing is hashed, and it's the same in every process, across restarts, and on every server running the same release with the same packages. Resources from a folder or file the server loads still have a hash of their content. Clients that keep ETags get each resource once more. Nothing else gets an ETag from Express any more (it hashed every response body, POSTs included, and no client revalidates an operation or a search); static files keep theirs

### Fixed

- tx: RxNorm held the event loop for seconds at a time when validating codes against value sets with RxNorm filters (`tty = SCD` and so on) that the client sends with each request (`tx-resource`), as old versions of the core validator do: checking one code ran the whole filter (40,000 rows for `tty = SCD`), turned every row into an object on the event loop, and threw it away at the end of the request. An old validator sending about a thousand such requests a minute to tx.fhir.org made it block for 2-3 s, 20-40 times a minute, for hours. A filter that hasn't been run now asks the database about the one code (a few ms, off the event loop)
- tx: OMOP domain filters never found a code in `$validate-code`: the filter isn't run for a check, and the code was looked for in its (empty) results. It is now asked about directly
- tx: a text filter on a code system with no text search (BCP-47, say) is a 422 (not-supported, `TEXT_SEARCH_NOT_SUPPORTED`), not a 500 (PR #416, Josh Mandel)
- tx: when a request carried a supplement with the url of the code system it supplements, an unknown version error listed the supplement's version as a valid version of the code system (`Valid versions: 1.0.0, 11.0.2 and 4.0.1`, naming the one it couldn't find): only code systems are listed now (PR #410, Josh Mandel)
- VSAC: a sync that fails before writing anything no longer moves the database's generation, so the tx-workers don't catch up - dropping their recently used value sets - for nothing. On tx.fhir.org VSAC refused (401) every sync for an hour, every 1-30 minutes. And a failed request to VSAC is logged with what VSAC said: the URL, the status, its WWW-Authenticate header and the start of the response body; the log said only `HTTP 401:`
- IPS: the analysis view's "Only show problems" no longer shows a section just because it says why it is empty (its emptyReason)
- Search: the `url` parameter is an exact match again for ValueSets and ConceptMaps, as it is for CodeSystems and as FHIR says it is (1.0.0 made it a left match). A url that is a prefix of another found both: `ValueSet?url=http://cts.nlm.nih.gov/fhir/ValueSet/2.16.840.1.113762.1.4.1267.3` also found `...1267.39`, and the IG publisher rendered the binding with a link to the wrong value set. A left match is `url:below`
- tx: a large code system a client sends (`tx-resource`) is checked, indexed and hashed (for the expansion cache key) letting other requests run, instead of in one go. The IG publisher sending the full ICD-10-CM (98,505 concepts, 28 MB) held tx.fhir.org's event loop for 2 s; other clients send code systems of 50-100,000 concepts. Parsing the request body is still done in one go (about 250 ms for 28 MB)
- tx: large XML responses (the full ICD-10-CM CodeSystem, 64 MB) still held the event loop when several came together - for 2-4 s on tx.fhir.org - in joining, counting and encoding the whole text to send it. The XML kept for large arrays (`xmlCacheMB`) is now kept encoded, and a large response is written in its parts, as the socket takes them, never joined; `xmlCacheMB` counts the bytes of XML kept, not its characters

### Tx Conformance Statement

FHIRsmith v1.0.7 passed all 5602 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.6)

## [1.0.6] - 2026-11-19

**Upgrading**: logins have changed - every server with a module that has logins or passwords (ips, publisher, testing, registry, packages, shl, folder) needs the new `auth` block. See [Upgrading to the single login](CONFIGURATION.md#upgrading-to-the-single-login).

### Added

- tx: the caches page lists, for the server's administrators, what some caches hold - what the ecosystem registry and servers said, and the parsed language tags - from every process (`/{path}/caches?show=ecosystem`, `?show=language-tags`, linked from their names); and it says how many entries each of the ecosystem's caches holds, and how many different language tags there are
- One login system for the whole server ([library/auth](library/security/auth/README.md)), at `/auth`: a single user database, sessions and roles shared by every module, and API tokens for software. Users log in with a password or with GitHub (`auth.github`, an OAuth app); anyone can make an account with GitHub, which has no roles until an administrator gives it some, and a user can link GitHub to a password account. The administrator makes password accounts, and the password is set from an emailed one-time link (`linkMinutes`, 60), which is also how a forgotten password is reset: the administrator never chooses or sees a password. Passwords are at least 15 characters, stored as bcrypt hashes (cost 12); changing a password, or disabling the account, ends its sessions everywhere
- Roles: administrator, server wide (named in `auth.administrators` - email addresses, or `github:{name}`, tied to the GitHub user id - or given on the users page), and the modules' own, some of them for one thing: ips manager (a project) and project-admin (IPS Project Admin: the users the IPS projects page offers as managers), publisher queue and approve (a website), testing submit, edit-links and delete-reports, registry member, packages crawl, shl create, folder upload (a folder). The administrator gives them on `/auth/admin/users`
- API tokens (`fhs_...`, stored as SHA-256 hashes, shown once, with an optional expiry and a use count), made by a user on their account page or by the administrator for software accounts, sent as `Authorization: Bearer` (or `Api-Key`, `X-API-Key`, or Basic with the token as the password). A token can do what its user's roles allow
- The account is the right-most item of the top menu on every page, in every module: *Login*, or the user's name, linked to their own page, which says who they are and what they can do (their roles, linked to the modules; for an administrator, the users and the modules' administration pages), and where they change their name and password, link GitHub, manage their API tokens and log out
- The daily report has a paragraph on users and logins, when there are any accounts: logins (with a password, with GitHub), failed logins (altogether, for names that aren't accounts, and for each account that exists), the user accounts (how many disabled, how many new) and the sessions logged in now. Logins and failed logins are kept in the auth database for 90 days
- Requests that bring a login or an API token are rate limited, by IP address, on every route that looks up who is asking (`auth.requestsPerMinute`, 1000 a minute). Anonymous requests aren't counted, and the terminology API isn't behind it
- ips: a project can take documents from users as well as, or instead of, with its submission token: any logged in user, or approved users (the ips *Submit documents* role for the project, which the administrator gives; managers count too). On the pages they log in; on the API they send their own API token. The document records who submitted it. Logged in users' submissions carry the CSRF token
- Logging in with Google (`auth.google`, an OAuth client in a Google Cloud project), as with GitHub: anyone can make an account with it, with no roles; it is tied to Google's id for the account, needs a verified email address, and can be linked to an existing account. `google:{email}` in `auth.administrators` names a Google account. The login page offers GitHub and Google first, then the password form for accounts the administrator has made
- shl: `"users": "any"` in `modules.shl` lets any logged in account make, sign and validate links (`/shl/create`, `/upload`, `/sign`, `/validate`), not only the shl "create" role - for a public demo page on the same site, which calls them with the login's session. Making a link and signing a VHL are logged with who did it
- auth: `GET /auth/me` says who is logged in (`{login, name, administrator}`), or answers 401 with the login page to send them to - for a page's script
- `node server.js --password-link {login or email}`: prints a link that sets the account's password, for when there is no email or the administrator can't log in
- registry: `/tx-reg/usage`, the API requests each client (user or OIDC client) made, for the administrators
- tx: text filters (`$expand` `filter`) on currencies (ISO 4217), countries (ISO 3166, in English, or in French for a French request), UN M49 area codes and US states, matched and ranked as for any other code system (the codes too, by a left match, and the codes a supplement in use matches); they had no text search, and answered a text filter with an error. Countries now also say they have French names, which they do for nearly every code

### Changed

- Everything that took a password or shared token from the configuration is now for a user with a role (an API token, for software), or for the server's administrators logged in: IPS projects, profiles and reports; the publisher's websites and permissions (now the publisher roles); the testing module's named links, deletes and (with `requireToken`) submissions; a secured registry's API (`security.required`, members) and its private documents; `POST /packages/crawl`; `POST /shl/create`; folder uploads (a `.users.json` is now a list of logins); emptying the tx caches; resyncing a VSAC value set. The ips module shares through this server's shl module as the server itself, and through another server's with `modules.ips.shl.token`
- The old settings - `adminPassword`, `adminUsername`, `sessionSecret`, `cookieSecure` and `loginAttemptsPerWindow` of ips, publisher and testing; `modules.testing.token` and `adminToken`; `modules.registry.security.apiToken` and `users`; `modules.packages.crawlToken`; `modules.shl.password`; `modules.tx.adminPassword`; VSAC's `resyncPassword` - are no longer used, and are warnings in the log and `--check`. A registry with `apiToken` or `users`, and a testing module with `token`, stay closed while those are set. Users are not carried over from the modules' databases
- The ips module's `sessionSecret`, if set, is still used to read the AI keys projects stored before (`aiKeySecret` is the setting for them)
- packages: download counts are counted in memory and written every 30 seconds (and when the server stops), in one transaction, through a connection of their own, so the counts shown can be 30 seconds behind. Each download was two UPDATEs as it happened, on the connection the crawler writes through: when downloads came together while the database was waiting on another writer's lock, the main thread waited too - node-sqlite3 runs one statement at a time on a connection, and finishes each on the main thread. npm.fhir.org's event loop stalled for 3-4 s at a time, with no request in flight (the counts are written after the response) and the main thread waiting on a futex
- tx: client errors are no longer logged with a stack: a `$validate-code` whose Issue becomes its result (a coding with no system, say) isn't logged at all, and what can't be done with a code system on another server (an `$expand` of a value set that includes one) is a 422 OperationOutcome, not a 500
- tx: an include filter `concept in <codes>` (or `code in`) with a code the code system doesn't have is treated as the other filters that select by concept are (1.0.3): the include adds no codes, and the expansion says so with an `expansion-issue` warning - or, with `errorsForInvalidCodes`, the value set can't be expanded (422) - and `$validate-code` says the value set is not valid. SNOMED CT failed on it (500, logged with a stack)

### Security

- A login cookie on a request that another site made (its `Origin` names another host) is ignored: the request is nobody. Browsers attach the cookie to requests that scripts on the same site make (`build.fhir.org` and `tx.fhir.org` are both `fhir.org`), and with `server.cors` `credentials: true` - which the template had - such a script could read what the logged in user sees, and use the APIs that take a login as well as a token (`/shl/create`, `/packages/crawl`, deleting test reports, folder uploads, the registry API). The template no longer sets `credentials`, and `--check` warns when it is set. Pages that need someone logged in, and the `/auth` pages, can't be put in another site's frame
- `github:{name}` and `google:{email}` in `auth.administrators` are tied to the provider's id for the first account they match, and from then on match that id: whoever later takes a renamed GitHub account's old name doesn't become an administrator (the name was matched on every login). `github:#{id}` and `google:#{id}` name an account by id
- Password links are made only from `auth.publicUrl` or `hostName`, never from the request's Host header; with neither, there are none (`--check` warns). *Forgotten your password?* answers without waiting for the email to be sent, so the time it takes doesn't say whether there is such an account
- Changing an account's email ends its sessions, and a password link sent to the old address stops working
- A login can't have an `@`, so it can't be mistaken for another account's email address: a name with an `@` on the login and forgotten password pages is looked up by email first. A configured administrator's account gets the part of its address before the `@` as its login
- registry: the FHIR version a crawled server's CapabilityStatement gave was shown on the authoritative code systems and value sets tables without escaping, so a listed server could put script on the registry's pages. It is escaped, and the crawler keeps only a `fhirVersion` that looks like a FHIR version (else it assumes the default, with a warning in the crawl log)
- shl: `POST /shl/validate/loadig`, which downloads a package and loads it into the validator, is for users with the new shl "load-ig" role (an API token), and administrators; it was open to anyone
- shl: everything but reading a link (`/shl/access`, `/shl/file`, which its recipients use with no account) is for users with the shl "create" role, sending an API token, and this server's ips module: `/shl/upload`, `/shl/sign` (which signed a VHL for any URL with the server's key, for anyone) and `/shl/validate` (and its status) as well as `/shl/create`
- xig: a resource's narrative - written by whoever published its package - was put into the resource's page as it was, script and all. A narrative with active content (script, event handlers, forms, javascript: links...) is no longer shown, and the rest are shown as their parsed tree written out again; the package's web address the links are rebased to is escaped
- registry: the registry and server codes, server descriptions and FHIR versions in the registry tree and the matches table (`RegistryAPI.renderInfoToHtml`, `renderJsonToHtml`) were not escaped, and their links took any scheme; they are escaped, and links are http(s) only
- tx: an expansion's error message on a value set's page was not escaped
- The page templates no longer load `jtip.js` and `fhir-gw.js`, and they and `xml.js` are gone: nothing used them, and `fhir-gw.js` built HTML from data without escaping it
- publisher: a build's own pages (*View IG*) are served sandboxed (`Content-Security-Policy: sandbox`), so the IG's scripts run in an origin of their own, not with the login of whoever looks at them
- registry: the crawler drops a server's credentials (`Api-Key`) from a redirect to another host; they went with it (axios drops only `Authorization`)
- tx: a resource's *Original Narrative* is shown as its parsed tree written out again, not the string as it is, so that an unterminated tag or attribute can't swallow the rest of the page (as the ips pages do)
- ips: the editors' PDF has the narratives sanitised by the same rules as the patient editor's page (one copy of them, in doc-actions.js); its own were weaker (no `svg`, `math` or `base`, and `xlink:href` unchecked)
- ips: the submission form and the editors say that everyone can see a project's documents, and not to use them for real patients' documents
- xig: `POST /xig/update` is for the server's administrators - logged in, from the form on `/xig/stats`, or with an administrator's API token. `modules.xig.updateToken` is no longer used (a warning)

### Fixed

- ips: the patient editor's script declared `makeCareTeamResources` twice (the same function)
- auth: *Remove the password* (and any other confirmation with an apostrophe in its question) posted without asking: the question's escaped apostrophe broke the script that asks it
- ips: an `ips.shl.server` given as this server's own URL (`https://{hostName}/shl`) is called in process, with no token, as `"/shl"` is. With the single login it was treated as another server, which needs a token, so documents had no QR codes
- publisher: a database made before websites had their history and web templates folders couldn't add or change a website ("Failed to create website": the columns were never added to an existing table). They are now added when the module starts, and the page says why when saving a website fails

### Removed

- The token module (`modules.token`), and with it logging in with Google and Facebook, and the passport packages

### Tx Conformance Statement

FHIRsmith v1.0.6 passed all 5545 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.6)

## [1.0.5] - 2026-11-18

### Added

- tx: a caches page, `/{path}/caches`: every cache the tx module keeps, with how many entries each holds and its limit, and the process's memory. With `modules.tx.adminPassword`, it empties all but the client caches, or all of them (back to what the server held when it had started), then runs a full GC and `malloc_trim`, and shows RSS before and after. Under the cluster launcher it is server wide: it shows every process, with a column for each and the total, and empties the caches of every process. Listed are the endpoint and process caches (expansions, the XML of large arrays, recently read VSAC value sets, LOINC filter lookups, what the ecosystem said, language tags, regular expressions), what is kept with loaded content (the SNOMED CT history and MRCM range indexes), and the client caches
- tx: the text indexes of the code systems and supplements loaded at startup (from packages and folders) are kept in SQLite (`terminology-cache/text-indexes/text-indexes.db`), not in the heap, and from one run to the next: each is keyed on a hash of what it indexes, so only new or changed content is indexed. The server waits for them as it starts (the first start with a big library takes a while); then the indexes nothing loads any more are deleted. In a cluster the master builds them and the tx-workers use them. Code systems and supplements from a request are indexed in memory, as before
- XIG: a sitemap, `/xig/sitemap.xml`: an index of files of 50,000 resource pages each (`sitemap-1.xml.gz`, ...), built when first asked for and kept until the database is next updated. Crawlers that follow the lists' filter links ask for every combination of version, authority, realm and type - tens of thousands of pages, each a dozen database queries; with the sitemap they can find every resource page without them, and robots.txt can keep them off the lists (`Disallow: /xig?`: see xig/readme.md, "Crawlers"). `modules.xig.baseUrl` is the public address the sitemap's URLs start with (default: the request's own)
- IPS: reports - a table of data drawn from every document by a [SQL on FHIR](https://sql-on-fhir.org) ViewDefinition, and SQL statements that summarise it. The administrator defines them (`/ips/reports`); each project shows them for its own documents (`/ips/{code}/reports`), with a CSV download of the table. A report runs over the documents as submitted, as processed, or their validation outcomes; the ViewDefinition is checked by the FHIR validator against the SQL on FHIR IG. Settings: `modules.ips.reports` (see the configuration template, and ips/readme.md, "Reports")
- SQL on FHIR: a ViewDefinition runner, `library/sql`, with SQLite, CSV and JSON output; the IPS reports use it

### Changed

- The event loop watchdog's stall files say, on Linux, what the kernel says about the main thread for each second of a stall, and over it (in the log too): its state and what it waits in, the CPU time it used, the major page faults it took, RSS and swap, and the machine's pressure (PSI) and free memory. On npm.fhir.org eight of nine stalls in a day had an empty stack and no garbage collection - the main thread wasn't running JavaScript at all - and a stack can't say why
- packages: the crawler parses the feeds (XML) in a worker thread when they are bigger than 256 KB: the hl7.org package feed held npm.fhir.org's event loop for 2-3 seconds each time it was read
- tx: what providers remember on the filters of value sets (a resolved ECL expression, the concepts a full scan or a SNOMED CT display regex found, for each code system version and language) had no limit on the value sets of packages, which are held for the life of the server: one result for each version a filter was resolved against, forever. They are now kept least recently used first within `filterMemoMaxConcepts` (default 10,000,000 concepts, about 80 MB), and the memory guard can let them go. On the value sets a client cache holds they now count as concepts the cache holds, under `cacheMaxConcepts` and `cacheMaxTotalConcepts` (a result that would take a cache over its limit isn't kept), and go with it
- SNOMED CT: **import your SNOMED CT editions again** with this version's importer: the server now only reads cache format 21, and refuses to start with a cache in any other format (1.0.4 asked for format 20, but still read older ones). Format 21 adds:
  - the license the edition is distributed under: the importer has a new, required parameter, `--license <file>`, and puts the file in the cache, near the start, so that the license goes wherever the cache goes. The server doesn't read it. For the tx-ecosystem test subset, use its `license.txt` (in `tx/data/snomed` here)
  - the text indexes that `$expand` filters and ECL term filters search - one for all the edition's languages and, when it has descriptions in more than one, one for each - built at import. The server reads them where they are in the cache file (memory-mapped, or read in with the rest), so nothing is built when a cache loads or is first searched (it took seconds for a full edition, and memory beside the cache), and the caches page no longer lists SNOMED CT text indexes
  - and drops the old words and stems sections, which nothing read (they took most of an import's word processing, and space in every cache)

  The server no longer reports caches in older formats in its log and daily report (it doesn't load them). The committed test cache, `tx/data/snomed-testing.cache`, is rebuilt from the RF2 subset in `tx/data/snomed`, and the tests that relied on its older content (no concrete values, module ids or MRCM) now use what the subset has
- tx: the usage tracker (the `usage-count` expansion property) is off for now: nothing uses its counts yet, so the server no longer scans every value set at startup for it, nor counts the codes `$validate-code` sees, and `usage-count` is 0. An `$expand` asking for `usage-count` on a code system the tracker had no counts for failed; it now gives 0
- tx: the memory guard empties every endpoint and process cache while it refuses requests for memory (it emptied the XML cache only), and the client caches too, but last: only at a later look, if emptying the rest wasn't enough
- SNOMED CT: ECL evaluation no longer holds the event loop. On tx.fhir.org (2026-11-18) a script sending ECL expansions three at a time held each tx-worker for 20 s - the operation time limit - at a time. Evaluation is now asynchronous, and gives the event loop a turn every few hundred steps (`checkAndYield`), so an expensive expression uses its compute time while the process goes on answering other requests. And it is faster:
  - a refinement (`A : attribute = X`) tests only the concepts with a relationship to a value in X, when there are fewer of them than in A, and gathers only the relationships it looks at (a concept's inbound relationships only for a reversed attribute, `R`)
  - a chain of ORs is gathered into one set (each OR copied everything before it)

  On the US edition, ten finding-site refinements joined by OR went from 2.9 s to 0.13 s, and 220 `<<` subtrees joined by OR from 970 ms to 16 ms. `checkExpression` and `parseExpression` (SNOMED CT expressions, `tx/sct/expressions.js`) are asynchronous too: the MRCM range check runs ECL
- tx: the slow request log line (`slowRequestSeconds`) gives the filters of the value sets in the request - an ECL constraint, say - so that an expensive expansion can be repeated: the value set was only `ValueSet (1 include)`
- ICD-11: `$validate-code` warns when a code - on its own, or a stem in a postcoordinated expression - has no value on an axis WHO marks as required (`ICD11_PC_REQUIRED_AXIS_EMPTY`). WHO's "required" means strongly encouraged: the code is valid without it, just not complete
- packages: the crawler lists the mirror folder asynchronously when it removes what an interrupted crawl left: listing tens of thousands of files with `readdirSync`, on a server just started, held npm.fhir.org's event loop for 2.3 s

### Fixed

- tx: CodeSystem `$validate-code` with `useSupplement` and no version: a supplement the server holds, pinned to the version of the code system it has (`supplements = url|version`), was reported as missing (`VALUESET_SUPPLEMENT_MISSING`), and a supplement passed in `tx-resource` pinned to another version was used. Which supplements apply now depends on the version the code system turns out to be, as it already did for value sets (#387)
- SNOMED CT: an ECL expression that ran out of time (or memory, or whose client went away) was reported as `UNSUPPORTED_ECL` (400); it is now too-costly (422), like any other operation that does

## [1.0.4] - 2026-11-17

### Changed

- SNOMED CT: **import your SNOMED CT editions again** with this version's importer. It writes cache format 20, and the server now says, when it loads a cache in an older format and in the daily report every day, that the cache should be imported again, and why. Older caches still load and are served as before, but, depending on the importer that wrote them:
  - effective dates are a day early, if the cache was built in a time zone ahead of UTC (fixed in 1.0.0, but the cache format didn't change, so the server couldn't tell)
  - descriptions in any language other than English, French, Dutch, Spanish, Swedish, Danish, German, Italian and Czech are labelled English: Norwegian, Finnish, Estonian, Korean, Portuguese... The importer now records every ISO 639-1 language (`tx/sct/languages.js`), and any other code as English with a warning
  - a text or display regex filter with no request language searches English, not the edition's own language: the importer now records the edition's language (from its editions table, or `--language`)
  - caches older than format 19 have no concrete values (ECL concrete value refinements are reported as unsupported)

  A format 20 cache can't be read by an older server
- SNOMED CT: a request in Norwegian finds descriptions under either `no` or `nb`/`nn`
- SQLite connection pools: the XIG (`modules.xig.connections`), the packages module's reads (`modules.packages.readConnections`) and LOINC (`modules.tx.loincConnections`; 0, a connection per request, as before) read their databases through several connections, 4 by default, and a connection is given one query at a time: a query waits for one that is free (`library/sqlite-pool.js`). node-sqlite3 runs one query at a time on a connection, and finishes each on the main thread, so on npm.fhir.org a quick XIG query ending while a slow one ran on the same connection held the event loop for 2-6 s at a time
- SNOMED CT: an ECL description filter (`{{ term = "..." }}`) uses the text index to find the concepts that can match, rather than reading every description of every concept in the set
- packages: downloads redirected to the mirror are counted, as the ones served are
- The event loop block warnings say how much of a block was garbage collection

### Fixed

- tx: a code system on another server (`cs-virtual`) whose server won't answer `$lookup` (401, 403, 405, 429, or not a FHIR response) is checked with `$validate-code` instead: every code was reported as unknown
- extension tracker: the usage page honours its `url` filter (it built the page for every extension, each time), and shows what was submitted since it was last built
- publisher: a publication that failed its package check left the go-publish output uncommitted in the web folder, for the next publication to commit with its own; and for a working-mode publication (a ballot) the check looked at the root `package.tgz`, which only milestone and technical correction runs replace

## [1.0.3] - 2026-11-16

### Added

- IPS: a Patient endpoint for each project, `{project}/Patient`: read and search (`_id`, `identifier`, `name`, `family`, `given`, `birthdate`, `gender`) the patients of the documents received, and IPS `$summary` (`Patient/[id]/$summary`, or `Patient/$summary?identifier=`) for a patient's latest document - the modified copy, unless `modules.ips.summarySource` is `"original"`. Each document's Patient is matched to one seen before in the project - the same identifier, or the same name and birth date, unless the birth date or gender conflicts - or is a new one; the patient's resource has this server's id and gathers what all their documents say. Documents already stored are matched when the server starts

- IPS: a page for the processing queue, `/ips/queue` (linked from the top menu; JSON for other clients): the document being processed and the step it is up to, and the documents waiting, in the order they will be processed. `queue` can no longer be a project's code. It also shows how long each processing step takes - on average, and per KB of document - over each step's last 100 runs that did their work (recorded from now on, in `step_timings`)
- IPS: an SHL viewer, `/ips/view`: other systems can name it as the viewer in their SMART Health Links (`{server}/ips/view#shlink:/...`), and SHLs and VHLs (`HC1:...`) can be pasted into it. It retrieves the document on the server and shows every step it took - the payload, key included, each request and response with headers and body, redirects, the decryption, the decrypted content - to help debug SHL servers; asks for a passcode when the link needs one; checks a VHL's signature against the certificates it trusts (`modules.ips.viewer.trust`, and this server's own shl module's); shows the document's narrative; and offers to add an IPS document to a project, saying that this makes it visible to everyone, and warning when the same document is already here. The module's own SHL QR codes now open this viewer unless `modules.ips.shl.viewer` says otherwise. The IPS home page says how a system that generates SHLs or VHLs names this server as the viewer. Settings: `modules.ips.viewer` (see the configuration template)
- IPS: "Compose a document" (from a project, or `/ips/compose`, also in the top menu and on the home page, for no project) lists the document creators: the general IPS editor (the editor that was there) and the patient IPS editor - the Patient Document Generator that was on healthintersections.com.au, moved here (its old page now redirects), with its scripts and libraries served by the module rather than from CDNs. Both work the same way: load an IPS document or a test patient at the top; the document is made as the form changes; and they end with the same choices: submit to the project (or the one the user picks), download as JSON, ZIP or PDF, or get a QR code - an SHL that opens in this server's SHL viewer, or a WHO (GDHCN) QR code (a VHL) - made on the server. The choices are offered once the document is a minimal IPS (a named patient, an author, and the allergies, problems and medications sections, each with entries or an empty reason); until then the page says what is missing. The general editor can now load an IPS document, or one of five test patients - the same people as the patient editor's, as their GP would summarise them, with functional status in ICF. `compose` can no longer be a project's code
- IPS: the analysis draws attention to a primitive that has an extension instead of a value (a data-absent-reason, say - legal almost everywhere in IPS): "There is no value at {path} - instead, the extension {url} is found. Check that this is truly necessary - such values are often misinterpreted"
- IPS: the Source view switches between the original document and the modified one (what the processing ended up with: the translations, the generated narrative, the terminology check), and the Share as SHL / VHL buttons have moved there, to share whichever is shown
- tx: `$expand` of a value set whose include lists a code that isn't in the code system: the code was silently left out; now the expansion says so, with an `expansion-issue` (a contained OperationOutcome with a warning for each such code). A new setting, `modules.tx.errorsForInvalidCodes` (false), makes it an error instead: the value set can't be expanded (422)
- tx: `$expand` of a value set with an include filter that selects by concept (`is-a`, `descendent-of`, `child-of`, `descendent-leaf`, `generalizes`, `=` on `concept` or `code`) on a code the code system doesn't have: what happened depended on the code system - nothing (most), or an error (SNOMED CT, for an id with a wrong check digit; ICD-11). Now every code system does the same: the include adds no codes, and the expansion says so with an `expansion-issue` warning - or, with `errorsForInvalidCodes`, the value set can't be expanded (422)
- tx: `$validate-code` against a value set that names codes its code systems don't have (listed, or in an `is-a`-style filter): when the code isn't valid, the OperationOutcome has an error saying the value set is not valid, and why (`VALUESET_INVALID_FOR_VALIDATION`; `errorsForInvalidCodes` doesn't apply). Such a filter matches nothing: SNOMED CT used to fail on it (500), and a filter other than `is-a` / `descendent-of` on an unknown concept was refused as not understood (422)
- libuv's thread pool (`UV_THREADPOOL_SIZE`) is 16 threads unless the environment says otherwise, not Node's 4: the sqlite3 queries run there (LOINC, RxNorm, ICD-11, VSAC, the packages and XIG databases), and on npm.fhir.org a few slow XIG queries held all 4, so package requests waited up to 30 s with the event loop idle
- The event loop held for 2 seconds or more (synchronous work during which the process answers nothing) is logged as a warning - "Event loop blocked for 12.3s; in flight when it began: ..." - with the requests that were in flight when it began, the one that finished as it ended first (most likely the one that held it); and counted, so the daily report's stability paragraph says how many times it happened (for 2, 5 and 10 seconds or more). The node blocking graph only showed the longest in each 10 minutes, and not what caused it (`library/block-monitor.js`)
- XIG: each request is logged when it finishes, with its status, how long it took and the size of the response (`GET /xig?type=cs 200 42ms 5120b`), and "(client gone)" when the client hung up first. The XIG is most of npm.fhir.org's traffic (about a million requests a day) and logged nothing, so what held the server up couldn't be found
- XIG: a resource is available as JSON (`_fmt=json`, or `Accept: application/json`), as stored - sent gzipped as it is held when the client takes that, so nothing is parsed or decompressed
- OCL in cluster mode (PR #373): the master alone discovers the OCL sources and collections, and writes what it found to discovery snapshots (`data/terminology-cache/ocl/discovery-snapshot.json`, `vs-discovery-snapshot.json`: each source's metadata and CodeSystem, without its concepts); after each discovery or refresh it downloads every source's concepts into the cold cache files. The workers build the same code systems and value sets from the snapshots, load the concepts from the cold cache files, and pick up a snapshot or cache file the master rewrites - they never run the discovery or the downloads themselves. On a public OCL server the master's downloads take in every public organisation-owned source. See cluster.md
- Tagalog (`tl`): the server's messages and the rendering phrases

### Changed

- IPS: a document's page is titled `IPS #{id}: {what it is}` - the document's title, with the patient's name when the title doesn't have it (or the patient and date, when there is no title) - rather than the project and the document's number

- tx: a text filter (`$expand` with `filter`) matches by the same rules in every code system - SNOMED CT, LOINC, RxNorm, ICD-11, code systems from packages, and supplements - where each had its own (`tx/library/text-match.js`): a code whose name (its display, or one designation) in the search language has every word of the filter, in any order, each as the start of a word or with the same stem, without regard to case or accents; or whose code starts with the filter, a straight left match (only without regard to case: not split into words, stemmed or folded). Matches are ranked the same way everywhere too: the code itself, then a name that is the filter, then names with the filter's words in its order - at the start, together, with words between - above names with them in another order (`ac ap` lists Acute appendicitis before Applied action); shorter names first. LOINC, RxNorm and ICD-11 listed their matches in display or hierarchy order. Words are Unicode (letters, marks and digits; numbers are words too); the stemmer is the best there is for the language (English, French, German, Spanish, Italian, Portuguese, Dutch, Swedish, Norwegian, Russian, Ukrainian, Persian, Indonesian), and a language without one isn't stemmed; a, an, and, as, at, by, for, from, in, into, of, on, or, the, to are left out of a filter of other words; a single letter or digit is a whole word (`hepatitis b` doesn't find hepatitis C). What changes: LOINC searched for the whole filter text in the display (`calcium urine` now finds "Calcium [Mass or Moles/volume] in 24 hour Urine", and in English every English name is searched - display, long common name, short name, consumer name, display name - never the RELATEDNAMES2 keywords); RxNorm, every word, as before, but numbers too, and in one name; ICD-11, the whole filter text; SNOMED CT matched the last word only as the start of a word, and the words anywhere in the concept's descriptions, not in one; code systems from packages looked for the filter inside the code, display and definition (a definition is not a name, and is no longer searched); other code systems' displays matched on any one word. The database code systems answer it from a text index, which their importers build: `tx-import loinc upgrade-text-index -d <file>`, `tx-import rxnorm upgrade-text-index -d <file>` and `node tx/importers/import-icd11.js --text-index-only --dest <file>` build it in an existing database without importing again; a database without it is searched as before, and the server says so at startup
- tx: a supplement's text that only repeats the code's own display (as a language pack that copies the English names alongside its own does) takes no part in a text filter: it says nothing the code system's own search doesn't. For LOINC and SNOMED CT
- tx: a code system's HTML page shows the first 1,000 concepts, then says how many there are, with a link to the whole code system as JSON; the JSON and XML tabs show the same 1,000 codes (of a CodeSystem's concepts, a ValueSet's include and exclude lists, an expansion), with a link to the whole resource in that format. ICD-10-CM's page (98,000 concepts, 24 MB) and MDC's (21-45 MB) were built in one go, holding the event loop for 4-6 s each time on tx.fhir.org. Building a table also lets other work run every 25 ms
- tx: the JSON of large resources is kept for next time, as the XML is, in the same cache (`modules.tx.xmlCacheMB` now covers both): MDC as JSON (20 MB) took a second each time
- Ecosystem resolution: a server registered as `http://` is asked over `https://` first, and over `http://` only if it doesn't answer on `https://` at all; which one works is remembered for an hour. Redirects are followed (up to 5) under the SSRF guard - a request with credentials only to the same host. A server registered as `http://` that redirects to `https://` (tx.hl7europe.eu) couldn't be used
- tx: a text filter searches the supplements in use (a global language pack, say) through an index of each one, built once (for the global supplements, in the background as the server starts), letting other work run while it is built, rather than stemming every display and designation of the supplement for each search: with the Uzbek LOINC language pack in use on tx.fhir.org, every LOINC text search (`$expand` with `filter`) took about a second, all of it holding the event loop. Text languages are compared at the primary language subtag without parsing the tag, and without regard to case
- Ecosystem resolution: only a code system that is a URI is looked for; `1`, `PRESCRIPTION_TYPE`, or a url with its version glued on, are no longer sent to the registry (which answered 400, and each made a warning in the log)
- IPS: "nationality" is now "jurisdiction" on the pages (IPS specifications exist for provinces and for regions like the EU, not just nations); nothing else changes
- tx: the search pages (CodeSystem, ValueSet and ConceptMap, in a browser, or with `_format=html`) match `url` anywhere in the url, without regard to case, and ignore spaces around it: an OID, or a fragment of a url, finds the resources (`url=2.16.840.1.113883.3.464.1003.103.12.1001` finds the VSAC value set). A search from any other client is unchanged - a ValueSet or ConceptMap url that starts with the value, a CodeSystem url that is the value - since clients look resources up by url and count on what comes back
- IPS: the AI assessment replaces attachments (Attachment and Binary data, base64Binary values, images in the narrative) with a placeholder before the document is sent, and the model is told to ignore them: most of a document that was too big to send was its attachments

- tx: ISO 3166 country codes: EU (exceptionally reserved by ISO for the European Union, but used, in health exchange too) is an active code; the alpha-2 codes formerly used and not assigned again (AN, BU, CS, DD, FX, NT, SU, TP, YU, ZR and the rest, 25 in all) are known, as inactive codes, with a definition saying what they were and their ISO 3166-3 code. The other reserved codes (UK - use GB - EZ, UN, IC and so on) are still not codes; the user-assigned and XX / XZ / ZZ arrangements are unchanged
- XIG: no list has more than 200 rows. The JSON and CSV of the resource list (`_fmt=json` / `_fmt=csv`, or an `Accept` header) were every resource the filter matched - with no filter, all 280,000, 115 MB of JSON, built in one go - and are now a page, by `offset` as the HTML is, with `X-Total-Count` and a `Link` header (first, prev, next, last) for the other pages; the JSON is still an array. A resource page's lists (the resources that use it, that it uses, and an extension's examples) are paged the same way (`usedByOffset`, `usesOffset`, `examplesOffset`)
- XIG: a resource bigger than 1 MB (as JSON) has no narrative or source on its page, which says how big it is and links to it as JSON. The biggest (VSAC value sets, a WHO Library) are 20-27 MB, and their pages were read and parsed twice, pretty-printed and escaped, holding the event loop. Smaller resources are read and parsed once
- XIG: the counts of packages and resources at the foot of each page are counted once for each database, not on every request
- tx: a ConceptMap at the R4 and R3 endpoints is converted copy-on-write, as code systems and value sets are: it was deep-copied (a JSON round trip of the whole map) on every request, and as a new object each time, so its XML and JSON were never served from the cache. Parameters (the answers of $translate, $validate-code, batch validation) likewise. A ConceptMap's HTML page shows the first 1,000 elements, as a code system's does, with a link to the whole map as JSON; its Translate tab takes a typed code when the map has more than 1,000 codes, rather than listing them all
- Publisher: the check for files too big for GitHub, before a publication is pushed, walks the web folder without holding the event loop (hl7.org/fhir's has hundreds of thousands of files), and asks git which are ignored, and moves them, the same way. The task page reads the build and publication logs the same way
- packages: /npm-check works out the tarball's digests in slices, letting other work run between them, and reads its package.json from a streaming unzip that stops once it is found: the whole tarball (VSAC's are ~100 MB) was unzipped into memory and hashed in one go
- tx: a designation with no language of its own is in its code system's language (`CodeSystem.language`), and `$lookup` and `$expand` say so (`"language": "en"`); a supplement's designation is in the supplement's language, and if the supplement has none either, its language is unknown, as before. The tx-ecosystem tests require this (fhir-tx-ecosystem-ig PR #104)
- tx: `$validate-code`'s message for a display that isn't valid, when the code has displays in the requested language, is in the request's language (`Accept-Language`), as every other message is; it was in the display language

### Fixed

- IPS: the SHL viewer inflated compressed content (an SHL's zip DEF content, a VHL's COSE) without a limit, so a small link could be made to inflate to gigabytes, holding the server and its memory (a zip bomb). Inflating stops at the viewer's size limit (`modules.ips.viewer.maxMB`, 10 MB for a VHL), and the viewer says why
- IPS: the analysis view's "Only show problems" showed resources and sections whose only findings were extensions the validator knows (with their narrative): those aren't problems. An unknown extension, or a modifier extension, still is

- IPS: the general editor put wrong displays on its codes: each section's LOINC code had the section title as its display ("Problem List" for 11450-4, which is "Problem list - Reported"), and some choices had displays that aren't the code system's (85354-9, 2708-6, 9843-4, 11778-8, 11636-8, 449868002, 428041000124106); the form still shows the friendlier labels, which go in the text. "Alcoholic drinks per week" was 74013-4, which is per day; and "History of alcohol use" was 11331-4, which isn't a LOINC code (11331-6). A coded value can now carry the code system version (ICF needs one)

- The page templates (IPS, packages, publisher, registry, testing, token, XIG, extension tracker) loaded jQuery UI 1.14 and then the old jquery.ui.core/widget/mouse/resizable/draggable scripts over it, which broke jQuery UI widgets such as autocomplete ($.widget.extend is not a function); and statuspage.js had a node `require` in it, so it failed in the browser

- tx: a supplement in use (a global language pack, say) that gives a text filter codes the code system's own search doesn't is reported as used (`used-supplement`): it decided what the expansion has, even when the displays shown aren't its own
- tx: the "(n ms)" at the foot of a tx page always said 0 ms: it now says how long the request took
- ICD-11: a text filter searched the language of the request's `displayLanguage` header only, never `displayLanguage` or `Accept-Language` given as the request's language list: the provider dropped it
- SHL: a VHL's signed claims (`/shl/sign`) had text keys (`"1"`, `"-260"`, `"5"`) where CWT and the GDHCN use integers (1, -260, 5): they are integers now
- SHL: the Bundle a VHL link's manifest request returns is valid FHIR: type `searchset` (was `searchSet`), each DocumentReference has a status (`current`), and its file is `content.attachment.url` (was `content.url`, which isn't an element)
- The translations of the server's messages and of the rendering phrases were never used, since 0.10.0: each file was loaded under the wrong name (`Messages-de`, not `de`), so a request in German, say, got English. A request's `Accept-Language` now gets them, in Arabic, Chinese, Dutch, French, German, Japanese, Portuguese, Russian, Spanish, Tagalog and Uzbek - tx.fhir.org's messages for a client that asks for another language will change accordingly

### Tx Conformance Statement

FHIRsmith v1.0.3 passed all 5362 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.6)

## [1.0.2] - 2026-11-15

### Security

- XML: a JSON key that isn't an element name (every FHIR element name is a simple token: letters, digits and `_`), from a resource that came in from outside, is refused - the response falls back to JSON - instead of being written into the XML as markup (`{"a><x/><b": ...}` became `<a><x/><b .../>`). The same check covers a resource's type in a Bundle or Parameters
- Configuration check: a setting whose value is wrong was reported (by `--check`, and in the server's log at startup) with its value, so a misconfigured secret - a password, token, key or client secret given as a number, say - was written to the log. A secret's value is no longer shown, nor what is inside an object or a list
- LOINC: a relationship `in` filter looks each part name up on its own (PR #386); a long list of names now answers to the operation's time limit, and to the client hanging up, as it goes

### Added

- `node server.js --check` (or `-t`; `npm run check`): checks the configuration and exits 0 or 1, without starting anything, as `nginx -t` does - `config.json`, unknown settings (warnings, with the setting that may have been meant), replaced settings, types and ranges, the files the configuration names (the tx library, parsed and its sources checked), the folders the server writes to, the Node.js version and the native SQLite modules. With `--role`, what the role makes of it; `node cluster.js --check`, the launcher's settings and each process's configuration. The server logs the same errors and warnings as it starts. See CONFIGURATION.md, "Checking the configuration"
- tx: a warning at startup when the library's order makes a partial version (`http://loinc.org|2`, say) mean an older version than one loaded before it: the version the library lists last wins, deliberately, so the order says which one a partial version means - the warning catches an order that says it by mistake
- Registry: a registry (in the master registration file) or a server (in a registry file) marked `"disabled": true` is taken out of the ecosystem without deleting its registration: it isn't read or scanned, and isn't discovered or resolved to (see the tx ecosystem IG's ecosystem page)
- tx: the XML of large resources is kept for next time, so a resource asked for again isn't serialised again. An array (a CodeSystem's concepts, an expansion's contains...) that took 50 ms or more to serialise is kept the second time it does; at most `modules.tx.xmlCacheMB` (default 256 MB per process, counted in characters, so text outside Latin-1 can take up to twice that; 0: none), the least recently used dropped first, and all of it while the memory guard is refusing requests. An R4 search for an ICD-10-CM-sized code system, as XML: about 350 ms, then 25 ms
- tx: a request whose response took 10 ms or more to serialise says so in its log line: `5+6120ms` is 5 ms for the operation and 6,120 ms to serialise. The time was taken before serialising, so a request that held the process for seconds was logged as taking a few ms

### Changed

- Requests to other servers have a deadline for the whole request, response included: a server that sends its response headers and then a byte now and then no longer holds the request for as long as it likes (axios's `timeout` only covers the wait for the response to start). Ecosystem resolution: 30 s and 10 MB (PR #382, Josh Mandel). Registry crawler: `maxRequestSeconds` (default 120), also for the OAuth token request. Package crawler: `crawler.maxRequestSeconds` (default 300) for feeds and packages, and feeds are limited to `crawler.maxFeedMB` (default 50; they had no limit, and the largest, Simplifier's, is 5 MB). `/packages/npm-check`: its `requestTimeout` now covers the whole request. A request that hits a limit says which in the log ("no complete response within 30 s", "the response is more than 10 MB"), not "canceled" or "maxContentLength size of 10485760 exceeded"
- tx: XML responses are serialised a part at a time, letting other requests run every 25 ms. The full ICD-10-CM CodeSystem as XML (64 MB, `CodeSystem?url=http://hl7.org/fhir/sid/icd-10-cm`, fetched 50-200 times a day) held a tx.fhir.org process for 9 s on average and up to 17 s, 204 times on 2026-11-13 - the long spikes in the Node Blocking graph. The XML serialiser is also about 3 times faster, with about 7 times less garbage collection
- tx: converting a CodeSystem or ValueSet from R5 for an R4 or R3 endpoint no longer copies the whole resource first: what changes is copied, and the rest shared (for ICD-10-CM, 110-190 ms of copying a response, now none). The same stored code system or cached expansion converted again gives the same result, so its XML can come from the cache
- ETags: a stored resource that is read (a CodeSystem, ValueSet or ConceptMap by id, as JSON or XML) has an ETag from a hash of its content, worked out once, and a matching `If-None-Match` gets a 304 before anything is serialised; it was serialised in full and then hashed. These ETags aren't the old ones, so a client that keeps them gets each resource once more. Other responses over 1 MB no longer get an ETag: Express hashed every response, POSTs included
- Ecosystem resolution: a server the registry lists as a candidate for a code system is used only if it has the content (complete or fragment) - as its TerminologyCapabilities says (for R4 and R3, in the cross-version extension), or else as a search of its CodeSystems finds - and the next candidate is tried if it doesn't, or doesn't have the version. A server the registry says is authoritative is used whatever it says about the content. If this server is authoritative for the code system, no other server is asked
- tx: a response isn't serialised once the client has hung up - before it starts, or (XML) at the next point it lets other work run - and the request is logged with 499
- Ecosystem resolution: the caches of what the registry and the other servers say keep the 1,000 most recently used entries each. They are keyed by the code systems (and versions) requests name, so they grew without limit
- Provider contracts (PR #368, Josh Mandel): what a code system or value set provider that keeps its content in a database (rather than in memory) is told, so it needn't load everything:
  - `fetchValueSet(url, version, opContext)`: the request comes too, so a provider can share work between the lookups of one request
  - an include's (or exclude's) concept list can stay in the store, with a handle `{ count, lookup(code) }` on the include (`tx/library/stored-concepts.js`): `$validate-code` asks it about the one code it checks instead of reading the list. An include whose listed concepts carry a `modifierExtension` stays an ordinary list, and is refused as before (422)
  - `prefetchCodes` is told when the response shows each code's display and nothing else of its designations (`hints.displayOnly`), so the rest needn't be read
  - THO precedence asks hl7.terminology's providers for their versions with `fetchValueSet` / `fetchConceptMap`, instead of reading their in-memory maps
  - the scans of every value set (`scanAllValueSets`) read only each value set's url, version and compose, and a provider may hand them just those
  - the ECL `wild:` term matcher is in the ECL module, so every SNOMED CT provider matches the same way
- `$validate-code` against a value set that lists a code in another form (ICD-11's short code and entity id): the listed codes are located only when the code isn't listed as given, and ICD-11 reads them together (`prefetchCodes`, a query per 400 codes) instead of one at a time
- LOINC: a relationship filter that names its part (`SCALE_TYP = Doc`) found the part by reading every code (`Codes.Description` had no index), in every membership query: on LOINC 2.83, 18 ms for each `$validate-code`. The importer now indexes `Codes.Description` (`idx_codes_description`, 14 MB on 2.83), and the lookup takes 0.04 ms. A database imported before this doesn't need re-importing: add the index once (about 2 s on 2.83) with the sqlite3 command line, while the server isn't using the file:

  ```
  sqlite3 /path/to/loinc.db "CREATE INDEX IF NOT EXISTS idx_codes_description ON Codes(Description COLLATE NOCASE)"
  ```

  The server says so once at startup, with that command, when it loads a LOINC database without the index (not in a tx-worker: the master says it)
- LOINC: the parts a filter names, and the values a `regex` filter matches, are looked up once and kept by the code system (the most recently used 256, at most 1,000,000 keys in all). A regex re-read all the property's values on every request; the name lookup is kept too, for databases without the index (PR #384, PR #392, Josh Mandel)
- `$batch-validate-code` (PR #378, Josh Mandel): the codes the entries name are collected by code system before any entry runs, and a code system whose provider reads codes together (`prefetchCodes`: ICD-11) is asked once per version for all of them, instead of each entry looking its code up on its own. The answers are the same (see `tx/cs/cs-api.md`, Batches)
- `$closure` (PR #388, Josh Mandel): LOINC, SNOMED CT, ICD-11, CodeSystem resources, CPT, OMOP and RxNorm give a concept's ancestors (`ancestorsOf`), so a concept is related to the others with one lookup instead of a `subsumesTest` for each pair
- tx: an expansion that imports value sets kept, for each imported code, how to read its details if the code is returned, in a module-level `WeakMap`. A heavy import (condition-code and procedure-code on SNOMED CT US: about 180,000 codes) made the next major garbage collection pause for about half a second; the record is now kept on the code itself, and that pause is about 30 ms (PR #394, Josh Mandel)

### Fixed

- Stall watchdog: the stack of a blocked event loop is read with a `Runtime.evaluate` on the main thread instead of by pausing it in the debugger. Enabling the debugger first lists every script the process has loaded, which takes longer the more it has loaded: in a CI run of every test suite in one process, no stack came back within 15 s
- R4 and R3: `designation.additionalUse` (R5 only) was sent as it was; it now goes into the cross-version extension (CodeSystem concepts, ValueSet compose concepts and expansion contains)
- R3: CodeSystems had decimal properties, which R3 doesn't have; they are left out (the property definitions, and the concepts' values)
- tx: a value set filter that a code system doesn't support (a property or operator it doesn't have) is a 422 `not-supported` issue, `FILTER_NOT_UNDERSTOOD`, instead of a 500 with a stack trace from `$expand` (PR #383, Josh Mandel) - for every code system, including those with no filters at all (UNII, URIs, US states), and `$validate-code` now gives the same 422 (it gave 400). A filter value a code system can't use (an unknown concept, say) is unchanged, pending the discussion of what that should be
- LOINC: an `in` filter is the union of `=` each value. A property `in` took only values that were LOINC codes, so `ORDER_OBS in Order,Both` or `CLASSTYPE in 3,4` matched nothing; a relationship `in` took part codes only, so `SCALE_TYP in Doc,Nar` (part names, as `=` takes them) matched nothing, with no error; and `answers-for in` gave the answer lists for a term, not the answers (PR #386, Josh Mandel)
- LOINC `$lookup`: the properties come in a fixed order. They came in the order their queries finished, so `$lookup`, and the properties in `$expand`, could change order from one request to the next (PR #385, Josh Mandel)

### Tx Conformance Statement

FHIRsmith v1.0.2 passed all 5293 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.6)

## [1.0.1] - 2026-11-12

### Security

- SNOMED CT expressions: a term with no closing `|` (e.g. `86290005 |Atemfrequenz`) read on past the end of the input, adding NULs to a string until it reached V8's limit - minutes, and about 17 GB, with the event loop held. This was the 321 s stall of tx.fhir.org's worker tx2 on 2026-11-11 (a `$validate-code`). Any operation that takes a SNOMED CT code could trigger it
- SNOMED CT expressions are limited: at most 100,000 characters, 500 concept references, and 18 digits in a concept id. Checking, normalising and testing subsumption are synchronous, so a large expression held the process (5,000 attributes, a 95 KB body: over 15 s)

### Added

- A watchdog for the event loop: when it hasn't run for `logging.stallReportSeconds` (default 30) - a request holding the process with code that never yields - a worker thread reads the main thread's stack (through the inspector), and again while the stall lasts. The stacks go to `logs/stall-<instance code or pid>-<time>.txt`, and to the log once the loop runs again. On 11 Nov a `$validate-code` held tx.fhir.org's worker tx2 for 321 s and 17 GB, and nothing said what it was doing
- tx: a request that takes `modules.tx.slowRequestSeconds` (default 30) or longer gets a warning in the log saying what it asked: the url, `Accept-Language` and the body's parameters, enough to repeat it

### Changed

- SNOMED CT subsumption (and so is-a, ECL, and checking an expression against the concept model) reads the stored closure by binary search instead of copying it first: checking an expression's attributes is about 200 times faster, and normalising and subsumption of expressions 5-10 times
- Client errors (4xx: an unknown code, code system, version or cache-id...) are no longer logged as errors: the request's log line has its status. They are logged, with their stack, at `debug`. A module's logger lost an error's status, so these were logged with a stack trace
- LOINC `$validate-code` against a value set filter no longer reads every code the filter selects: each code is checked with one indexed query (`CLASSTYPE = 1`, 69,651 codes: 244 ms to read them, 1.2 ms to check one)

### Fixed

- SNOMED CT expression grammar: a value (`#5`, `"x"`) is no longer accepted as a focus concept; a number must be one (`#`, `#.`, `#1.2.3` were accepted, `#-1` was not); a string value can't be empty, and takes `\"` and `\\` escapes; a NUL in an expression was taken as its end (`64572001\u0000junk` was 64572001)
- SNOMED CT: `$subsumes` of a concept and a postcoordinated expression failed with a 500 when a defined concept's stored normal form was empty or malformed (the committed test subset has 1,125); it is built from the relationships instead. A warning from the expression services was a TypeError (they had no logger)
- An `Accept-Language` header that isn't valid (e.g. `zh-cn`'s region, checked strictly) is a 400 OperationOutcome; it was a 500
- `$validate-code` with an unknown version of a known code system was a 500 internally (the 422 went to the message, not the issue), and a code system with no version was listed as 'Valid versions: null'
- LOINC `answers-for`: an answer in the list could be reported as not in the value set, though `$expand` listed it. The answers come in the list's order, and membership binary-searched them as if they were in key order; on LOINC 2.83 that missed 7,135 answers of 2,367 lists (`$text` `<`/`>` filters, in display order, had the same problem)
- LOINC: a `regex` filter that matches no value is an empty filter; it failed as "not supported"
- LOINC importer: a quote at the start or end of a display was lost (the field's quotes were removed twice), e.g. LA15800-8 `Minimal hypomimia, could be normal "Poker Face` lost its last quote; 15 displays in 2.83 show it. LOINC needs re-importing to fix them

### Tx Conformance Statement

FHIRsmith v1.0.1 passed all 5251 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.5)

## [1.0.0] - 2026-11-12

**Upgrading**: a big upgrade - every operator should check their settings, though some might not need to change any. See [Upgrading to 1.0.0](CONFIGURATION.md#upgrading-to-100) for what to check.

Major new features:

- Cluster mode: a master and several tx-workers on one machine and data directory, so terminology can use more than one CPU core (`node cluster.js`, see [cluster.md](cluster.md))
- Memory protection: a memory guard that refuses new requests (503) when memory is short and aborts running operations near the limit, caps on the caches that could grow without bound, VSAC value sets read on demand, and SNOMED CT caches optionally memory-mapped
- Lots of performance improvements, particularly in `$expand` paging, `$validate-code` and `$batch-validate-code`
- Lots of bug fixes around terminology handling (SNOMED CT, LOINC, RxNorm, supplements, filters, limits)
- Ecosystem resolution: `$validate-code` for code systems this server doesn't have, by asking other servers in the terminology ecosystem
- Package signatures: npm registry signatures, and publishers' signatures checked by the crawler
- IPS module

### Security

- Publisher: the administrator (`admin`) was created with a fixed password, `admin123`, and there is no page to change a password. Its password is now the module's `adminPassword` setting, set at every start; without one, the administrator gets a random password (a UUID), which is logged. An administrator that still has `admin123` is given a random one at startup
- Parsers have depth and size limits: ECL, VCL, SNOMED CT expressions and UCUM units nested past the limit were a stack overflow (RangeError) rather than a parse error, and an unterminated VCL filter list looped until memory ran out
- SNOMED CT ECL `wild:` terms are matched with re2js: as native regular expressions, a term with many `*`s took exponential time
- Token module: the session cookie is `Secure` when the request came over https (`req.secure`, which follows nginx's `X-Forwarded-Proto` with `server.trustProxy`; `cookieSecure` overrides). It depended on `NODE_ENV`, which nothing set, so it was never Secure

### Added

- `config.json` may have comments: `//` to the end of the line, and `/* ... */` (`library/config-reader.js`). A syntax error is reported at its line and column in the file
- A LICENSE file (BSD 3-Clause); the package's licence is now the SPDX id `BSD-3-Clause` (was `BSD-3`)
- Memory guard (`server.memory`): above `rejectFraction` (0.85) of the memory limit (the cgroup's - systemd `MemoryMax` - or else the machine's RAM) new requests get 503 + `Retry-After`; above `abortFraction` (0.92) running operations are aborted (422 too-costly). While it refuses, it forces a GC (so start node with `--expose-gc`, as `npm start` and the Docker image now do), and, with `trimAllocator` (on by default only with a role), returns the C allocator's free memory. A client that disconnects, or a memory abort, now stops the whole operation, `$batch` and `$batch-validate-code` included
- Accessibility: [ACCESSIBILITY.md](ACCESSIBILITY.md) (the target is WCAG 2.0 Level AA, at least), and `accessibility.checkPanel`, a button at the bottom of every page that checks the page against WCAG 2.0 A/AA (axe-core, loaded only when pressed) and its heading structure
- The largest request body the server accepts is a setting, `server.maxBodyMB` (default 50, as before; about 36x the largest IG Publisher request seen on build.fhir.org, 1.39 MB)
- Packages
  - `/packages/feed-check` - enter a package feed's URL, and it is read the way the crawler reads it, with nothing stored: for each item, the package (downloaded and checked as the crawler checks it), whether the registry's package-restrictions allow it from that feed, its signature, and whether the registry already holds it (and if it's the same bytes); or what's wrong with the feed itself. The feed's signing keys can be given as JSON (its package-feeds.json `signing` block), to test a feed before its keys are registered. Runs in the background (the report page reloads until done), one at a time, SSRF-guarded, http(s) only (`feedCheck` settings)
  - publishers' signatures. A package can be signed by its publisher (the IG Publisher does, with a key configured in `fhir-settings.json`): a partner file, `{package}.tgz.sigstore.json`, linked from the feed item by `fhir:signature`, checked against the keys `package-feeds.json` lists for the feed (`feeds[].signing`). `crawler.signatures`: `ignore`, `check` (the default: a signature that fails is logged and the package stored anyway, unless the feed says `signing.required`) or `require` (unsigned or badly signed packages are refused, and feeds that list no keys aren't read). Packages already held are checked against their stored bytes when their feed first carries a signature. Each signature file is kept, as checked, in a new `PackageSignatures` table, and the HTML package lists show each version's signature as confirmed, rejected or absent. The package document has `dist.fhir-signature` (`url`, `status`, `keyid`) for each version with a signature, and `/packages/-/fhir/v1/signatures/{name}@{version}` serves the signature as fetched. Not `dist.attestations`, which npm would fail to verify (see the packages readme)
  - npm registry signatures, so `npm audit signatures` can check packages installed from the package server. Each version in a package document now has `dist.integrity` (sha512 SRI) and `dist.signatures` (ECDSA P-256 over `{id}@{version}:{integrity}`, as the npm registry signs), and `/packages/-/npm/v1/keys` lists the key. The signature is the registry's, so every version is signed, wherever it was crawled from. On by default (`npmSigning.enabled`); the key is `npmSigning.keyFile`, default `npm-signing-key.pem` next to the database, made at startup if it isn't there. Versions are signed when stored; existing ones are signed in the background at startup (progress in `/packages/status`), and the keys endpoint is a 404 until they all are. Integrity and signatures are in a new `PackageDist` table. `/packages/npm-check` checks signatures too, when the registry lists keys
- Terminology Ecosystem
  - OAuth2 client credentials (`oauth`, by server code) for servers that need a token to be scanned (NZHTS); such endpoints are reported as `security: oauth`
- Terminology
  - A `fhirsmith-cluster` command (`cluster.js`), alongside `fhirsmith` (`server.js`), for a global npm install
  - Cluster: the daily report has a Cluster paragraph: when the launcher started; for each process that exited or was recycled, how many times and why, how long it was unavailable, and the requests lost to it (504, 502, cache-ids that came while it restarted); and the requests the launcher refused itself (503) and the connections it closed for write timeouts. The launcher sends the master what it saw over IPC, and the master keeps it in `stats.db` (`cluster_events`)
  - Cluster: `server.js --role=master|tx-worker` (`--instance-code`, `--port`), and a launcher, `cluster.js`, that starts a master and tx-workers (by default, as many as the CPU cores and the memory limit allow) and sends each request to the right process. The master runs every module; the tx-workers answer terminology requests, opening the master's databases and caches read-only, and never building or downloading them. Settings are in `server.cluster` (see [cluster.md](cluster.md)): with a role a process listens on 127.0.0.1 (`bindAddress`); options `sharedCache` (the `$cache-control` caches in one SQLite file, `databases/resource-cache.db`, at most `sharedCacheMaxMB`, default 256, so any process can answer any cache-id) and `sharedClosure` (every process answers `$closure`), both off by default. The home page and dashboard graph every process, and count every process's requests. With no role, nothing changes
  - SNOMED CT: how each edition's cache file is loaded is set in `modules.tx.snomed`: `load` = `read` (the default, as before) or `mmap` (memory-mapped, so pages are only resident when used and can be dropped under memory pressure; needs the optional dependency koffi, and falls back to read where mapping isn't available), `prewarm` (editions mapped and read through once at startup, in the background) and `read` (editions always read into memory). The memory guard leaves out the file-backed pages of mapped editions
  - LOINC: the `answer-list` filter (`answer-list = [LA code]`: the answer lists the answer is in), as agreed with LOINC (UP-645) and tested by the tx-ecosystem `loinc-*-filter-answer-list` tests. `answers-for` is the defined filter for the answers in a list; `LIST` is still accepted, for backwards compatibility only
  - Extension-codes supplements: a code in a code space the code system reserves for users (`codesystem-reservedCodeSpace`, a regular expression) is a valid code, whether or not anything defines it; with nothing defining it, its display is the code space's `default-display`, or 'User-assigned', and (as a placeholder) another display only gets an information issue. An `extension-codes` supplement in scope defines such codes, with their displays: a global one as if the code system defined them (a different display is an error, or a warning with lenient display validation), one that is referenced as a display that isn't the only correct one (a different display is a warning). Codes from supplements are only in an expansion when the value set lists them. ISO 3166's user-assigned codes work the same way: an extension-codes supplement's display replaces the 'User-assigned' placeholder. So do ICF's qualified (post-coordinated) codes and SNOMED CT post-coordinated expressions (matched as written, or in their minimal rendering): an extension-codes supplement's display is the code's display, and the generated one stays valid
  - Reserved code spaces: an expansion of all of a code system that reserves code spaces (`codesystem-reservedCodeSpace`) is marked unclosed (`valueset-unclosed`, with the reason), since `$validate-code` accepts codes in those spaces that the expansion can't list
  - Terminology: `$cache-control` mode=start also returns the issued cache-id in the `X-Cache-Id` response header (the body is unchanged), so a request log taken at the proxy (nginx `$sent_http_x_cache_id`) can tie each cache-id to the request that created it, for replay
  - Terminology: `$validate-code` (CodeSystem and ValueSet) warns when a coding has no version but its code system says `versionNeeded = true` (`CODESYSTEM_VERSION_NEEDED`); a version pinned by the value set or by the parameters doesn't count, since it's specific to that context and doesn't travel with the coding
  - Ecosystem resolution (`modules.tx.ecosystem`, off by default): for a code system (or version) this server doesn't have, `$validate-code` against a value set asks the ecosystem registry which server has it, and asks that server (a `$lookup` per code, a `$validate-code` per filter). Servers can be excluded, as can code system patterns; API keys and OAuth client credentials can be given per server; requests are SSRF-guarded; answers are cached for an hour. Requests that had to ask another server are counted and graphed separately (External requests). See tx/README.md
  - `$translate`: `targetScope` - with a `targetSystem`, a code system's own targets are held to the value set; without one, the maps into the code systems the value set draws on are used (how a national SNOMED CT edition is translated to the International Edition a value set is built on), and what they give is held to the value set. A source version that is a SNOMED CT edition with no date is the release it resolves to
  - TerminologyCapabilities marks the version of each code system that a request naming no version gets (`isDefault`)
  - Terminology: Resource pages link codes to their code system's browser: SNOMED CT (to the edition, when the browser has it), LOINC (codes, parts and answers), RxNorm (RxNav), the NCI Thesaurus (EVS Explore) and ICD-11 (the WHO browser; a postcoordinated expression links to its stem)
  - SNOMED CT: the `display` `regex` filter (VSAC uses it): every concept with an active description (not only the preferred term) that the pattern matches, whole and case-sensitively, in one language - the request's, else the edition's default. The scan is cached as for ECL
  - SNOMED CT: `concept` filters `descendent-leaf` and `is-not-a`, and `code` is accepted as the same property as `concept` (value sets in production use it)
  - SNOMED CT `$lookup`: `sufficientlyDefined`, `semanticTag` and concrete values (typed by the MRCM range); the module is `moduleId` (`module` still works); the normal forms are returned when asked for by name
  - CodeSystem resources: the `descendent-leaf` filter
  - `modules.tx.pruneTerminologyCache` (default false): once the library and the endpoints' core packages have loaded, what in `terminology-cache` wasn't used is deleted - the `.db` and `.cache` files (with their SQLite side files) and the package folders (old versions, packages no longer in the library, core packages of FHIR versions no endpoint has, failed downloads) - and what was freed is logged. Not other files or folders, not anything changed in the last day, and in a cluster only the master
- IPS
  - a Structure view (after Narrative) showing a document's logical structure as an expandable tree: what the Composition refers to, then its sections, each with its entries and what else it refers to, and each resource referred to expanding into its own references. A reference that doesn't resolve in the document is `not-in-document`; a resource already shown isn't expanded again
  - a nationality step (the first), which decides the document's nation from what it claims (US and AU so far), shown as a flag on the document page and a Nation column on the project page
  - an analysis step and view - for each resource and section: its extensions (with their definitions, found through the validator), modifier extensions and `implicitRules`, inactive, entered-in-error and unknown statuses, a subject that isn't the document's, dates in the future where one isn't expected, and negation patterns (no known allergies and the like, US Core and IPS styles)
  - the Narrative view switches between the narrative as provided and the one the server generates; the daily report has an IPS section
  - `modules.ips.validator.autoLoadPackages` (default true): the validator finds and loads the package that defines an extension it doesn't have
- READMEs for the publisher, xig and vcl modules, from their settings

### Changed

- The server keeps idle connections open for 65 s (`keepAliveTimeout`; `headersTimeout` 66 s), longer than nginx's 60 s upstream keep-alive: Node's 5 s meant nginx sometimes reused a connection as Node closed it, and a POST then got a 502
- `node server.js` with `--port` or `--instance-code` but no `--role` stops with an error (they were ignored)
- `NODE_ENV` defaults to `production` when it isn't set (`npm run dev`: `development`), so Express's error pages no longer include stack traces on a server where nobody set it
- `npm start` (and the Docker image) run `node --expose-gc server.js`, for the memory guard
- Dependencies: re2js, koffi (optional, for memory-mapped SNOMED CT), fhir-validator-wrapper 1.7.0, mongoose 9.12.1; rimraf is gone
- Dashboard: the FHIRsmith release and npm audit's result are one line above "More", with low disk space (under 10% free, still also a problem) in red on the same line (on the home page too, which has no npm audit line); the graphs' key is under "More"
- Status page (`/` and `/dashboard`): one line (requests, uptime, heap, and problems only when there are any), with the detail - a panel of tiles, a memory meter against the memory guard's thresholds, the caches - under "More"; the graphs are one component for every server, with a line per process in a cluster
- `config-template.json` has every module turned off: set `"enabled": true` on the ones you run
- The npm package for FHIRsmith leaves out the release scripts and test reports, and what git ignores (npm doesn't read `.gitignore` when there is a `.npmignore`, so a local `npm publish` included, for one, `private/`)
- Terminology
  - `$expand` limits: the defaults are now 10000 codes returned (`externalLimit`, was 3000) and 100000 built (`internalLimit`, was 10000). The three expansion limits (`externalLimit`, `internalLimit`, `walkLimit`) are checked at startup - whole numbers above 0, external <= internal <= walk - and logged. The tx-ecosystem test runner (User-Agent `Tools/Java`) is no longer held to the old defaults: it gets the same limits as any client, and the tests that depend on a limit set `X-TOO-COSTLY-THRESHOLD`
  - `$expand`: a page (`count` and `offset`) can lie past the expansion limit. Only the page is built; the codes before it are passed keeping only their keys, so `offset + count` is limited by a new, larger `walkLimit` (default 10 x `internalLimit`), and `count` by the expansion limit as before. Over the walk limit: 422 too-costly, `VALUESET_TOO_COSTLY_PAGE`. Value sets with an exclude are paged too (see below); a request with a text filter is as before. Any page, the first too, builds only its own codes: the rest are counted, by key, for the total (reported, as before, only when the whole expansion is within the limit), so a `count=20` first page of a large value set no longer builds codes up to the limit
  - `$expand` of a code system that caps how many of its codes an expansion may list (`expandLimitation`: CPT, 1000, by agreement with the AMA): no page has codes past the cap, but the total is all the codes (as for `count=0`), and the walk stops at the cap. When the cap keeps codes off the page asked for (e.g. `count=1100`), the expansion says why: a new `expansion-issue` extension refers to a contained OperationOutcome with a business-rule warning (`VALUESET_EXPANSION_CODESYSTEM_LIMITED`). (`addExpansionIssue` is the general mechanism, for other things users of an expansion should know)
  - `$expand`: every expansion is held to the limits. A value set with an exclude was exempt from the response limit, and an imported value set's codes didn't count against it, so a value set with an exclude or an import came back whole whatever its size (and an imported value set with an exclude escaped the internal limit). Now they are limited, and paged, like any other: an expansion that used to succeed may now be a 422 too-costly, and should be paged (`count` and `offset`). `count=0` still only counts
  - Global supplements: a code system supplement is used without being referenced when it is a `lang-pack` or `extension-codes` supplement (`codesystem-supplement-type`) marked with `codesystem-supplement-global` = `true`. The `global-lang-pack` code (0.18.1) is gone, and a `lang-pack` supplement that isn't marked global is only used when it is referenced, like any other supplement
  - VSAC value sets are read from the database when asked for, with the recently used ones kept parsed (`vsacCfg.valueSetCacheMB`, default 64), instead of all ~40,000 being held in memory (about 1 GB); a search reads only the value sets on the page returned
  - SNOMED CT: a loaded edition uses its cache file's sections in place, rather than copies, so it takes its file size in memory, not twice that
  - `$expand` builds only what it returns: a page's codes (the codes before it are only walked, the codes after it counted, or totalled by the provider), and only the codes it returns from an imported value set
  - Performance: supplements are indexed by the code system they supplement (scanning every CodeSystem was 18-24% of CPU under IG Publisher traffic); a code system provider is built once per operation, not once per include or code; a code not in an enumerated include is located once; a response is serialised once; each cache-id's resources are hashed once; long operations give other requests a turn every 10 ms of compute (was 25), as do `$batch-validate-code` between entries and the usage tracker's startup scan; `$batch-validate-code` releases each entry as it is answered; RxNorm has an index on `RXNATOMARCHIVE(RXCUI, SAB)`, added to an existing database at load (an unknown code scanned ~372k rows); `$closure` can use a provider's ancestor sets (`ancestorsOf`)
  - `x-too-costly-threshold` can't be more than `internalLimit` (a bigger value is cut down to it), and a value that isn't a positive whole number is ignored: there is always a limit (`0` meant no limit)
  - `$cache-control`: caches are never carried over a restart. With an `instanceCode`, a cache-id carries the process's start, so a request with a cache-id from before a restart is told the cache was lost to a restart (404 `cache-id-unknown`)
  - ValueSet pages list the first 500 codes of an include or exclude, with "Show all" (`_showAll=true`); VSAC's Medication Brand Name was 33,341 rows, each looked up
  - The code system provider API (`tx/cs/cs-api.js`) has optional hooks for providers: `handlesSelecting`/`processSelection` (now called, with the value set as context, and may refuse as too costly), `prefetchCodes`, and `ancestorsOf`
  - LOINC importer: every linguistic variant's language is loaded, and the variants' axis columns become `PartName` designations on the Parts (for some languages, e.g. ko-KR, the only translations LOINC has); relationships the source files repeat are stored once; the import runs as one transaction (much faster)
  - `$expand` `designation` parameter: a bare code (or `|code`) matches a language, or a use code from any system; `system|code` works as before
- IPS
  - on a document's page the actions (Edit, Share, Process again, Delete) are on their own line below the processing pipeline, and Edit is a button like the others
  - `fhir-validator-wrapper` 1.7.0; the validator is no longer passed `checkIpsCodes` (validator 7.0.4 refuses it, failing every validation)

### Fixed

- A `config.json` with no `server` block failed at startup; every setting in it has a default
- The home page's folder module entry wasn't closed (`</li>`)
- Lint: the errors in the project's own code are fixed, and the vendored jQuery files are no longer linted, so `npm run lint` has no errors
- The release workflow's test job has the heap size that `ci.yml` gives the tests (the suites outgrow Node's default)
- Terminology
  - SNOMED CT importer: effectiveTimes were stored a day early when a cache was built in a time zone ahead of UTC (the day count to the 1899 epoch used local dates), so `$lookup` reported e.g. 2002-01-30 for 20020131. Caches built in such a zone need rebuilding
  - `CodeSystem/$batch-validate-code`: a top-level `url` (and `version`) is the code system for every entry, as for `CodeSystem/$validate-code`, and every entry is validated against a code system - an entry with its own `url` was validated as a value set
  - `regex` filters match the whole value, for every code system: the pattern is `^(?:pattern)$`. Code systems from CodeSystem resources, ISO 3166 and filters on supplement properties anchored it as `^pattern$`, so an alternation went wrong (`code2|code3` matched every code starting with code2); LOINC matched anywhere in the value (a CLASS regex of `CYTO` matched PANEL.HL7.CYTOGEN). LOINC regex filters may now select fewer codes
  - ValueSet `$validate-code` with `activeOnly=true`: an inactive code was only rejected when the value set includes all of its code system; when the value set lists the code, or selects it with a filter, it was valid (with an inactive warning). It is now not in the value set whatever the include, for every code system
  - Only one version of a supplement applies: when the server has one version and the request passes another in `tx-resource` (or a value set names one and the request another), the version the request asks for by version (`useSupplement url|version`, or the value set's `valueset-supplement`) is used - else the request's own, else the latest - and `used-supplement` reports that exact version. Both were applied before, and the server's version was the one reported (and whose displays won)
  - ValueSet `$validate-code`: a code found through a value set filter didn't report a status the code has while active (`deprecated`: no `status` parameter and no `DEPRECATED_CONCEPT_FOUND` warning), as it does when the value set lists the code
  - `$expand` text filters (`filter`) now search one language: the first language the request asks for (`displayLanguage`, else `Accept-Language`) that the code system has text in, else the code system's own language - the same rule as the SNOMED CT display filter. All the displays and designations in that language take part, including those from supplements in use; designations in other languages no longer match. LOINC searches its names in other languages (`filter=Volumen&displayLanguage=de` finds Glucose [Masse/Volumen] in Serum oder Plasma) and supplement designations (Uzbek); in English it still searches the displays. SNOMED CT builds a text index per language on editions with more than one (the first search in a language takes a second or two), and a national edition with no language asked for searches its default language
  - A value set filter on a property that a supplement in use defines (`catalog-group = renal-diabetes` on LOINC or SNOMED CT, with a supplement giving codes a `catalog-group`) failed (500 for LOINC and SNOMED CT, 'not understood' for code systems from CodeSystem resources). Such filters are now evaluated from the supplement, for any code system, in `$expand` (includes and excludes) and `$validate-code`, alone or with the code system's own filters (=, in, regex and exists = true can select codes on their own; not-in and exists = false only narrow other filters). A filter the code system does itself still goes to the code system
  - Supplements pinned to a version of their code system (`supplements` = `http://loinc.org|2.80`) were applied to whichever version a request without a version resolved to (LOINC 2.83), and reported as used; a value set requiring one didn't fail. Which supplements apply is now decided by the version actually used: one pinned to another version is not applied (so requiring it fails with `VALUESET_SUPPLEMENT_MISSING`), and one from the server's own content pinned to that version now applies when the request doesn't name a version
  - `$expand` returned no properties for codes from LOINC, SNOMED CT, RxNorm, UCUM, OMOP, CPT or NDC, whether asked for with `property`, `ValueSet.compose.property` or `*` (`$lookup` returned them): these code systems now report the requested properties on each code, as `$lookup` does, and only compute them when some are asked for. UCUM's `canonical` property is returned when asked for (`$lookup` never returned it). An R4 expansion declared a property with no uri with an empty uri extension. OMOP codes from a filter were JSON numbers in an expansion
  - LOINC: `$lookup` of a claims attachment term (CLASSTYPE 3: 18719-5, 19005-8, 26436-6... - 1,161 of them) failed with a 500 ('valueString must be a string, not a undefined'), and a `CLASSTYPE = 3` filter selected nothing: the importer stores the class type as 'Claims attachment', and the provider only knew 'Claims attachments'. CLASSTYPE is now reported as 3 with the description 'Claims attachment', and the filter selects those terms
  - The too-costly error (`VALUESET_TOO_COSTLY`) for a value set passed in the request with no url named it 'undefined' or '??'; it now names it by its id, or says it's the value set in the request
  - A value set with a modifier extension the server doesn't know (on the value set, its compose, an include or exclude, a filter or a listed concept - e.g. VSAC's `vsacOpModifier` on a filter) was refused with a 500. It's a problem with the value set, not the server: `$expand` and `$validate-code` now refuse it with a 422 (`VALUESET_MODIFIER_EXTENSION_UNKNOWN`, `vs-invalid`) naming the extension. A resource with implicit rules is refused with a 422 too
  - `$expand`: a value set that carries an expansion (one sent as a `tx-resource`, or from a package), whether expanded itself or imported by another, was answered from that expansion, even when it was made from other code system versions than the request asks for (`force-system-version` etc.) or the server has - the opioid-cds IG's value sets got 1,733 codes from stale LOINC 2.82 expansions instead of 2,221 from 2.83. A value set with a compose is now expanded from its compose, as the Java expander does. Its stored expansion is only used when it has no compose, or when a code system the compose includes isn't available here (not loaded, or not the version the include names), so the compose can't be expanded
  - Search (`CodeSystem?`, `ValueSet?`, `ConceptMap?`): the `version` parameter matched any version containing it (`version=0` found 3.0.0). It is now matched version-aware: exactly, or with wildcards for a semver version (`3.0.x`, `3.x.x`), or as a prefix for others (`2024-01` finds 2024-01-15), using the resource's versionAlgorithm when it has one
  - Search: the `url` parameter is a left match (the url starts with the value, case-sensitive) for ValueSets and ConceptMaps. A ValueSet url had to match exactly, and a ConceptMap url matched anywhere in the url
  - VSAC: a value set asked for at a version VSAC doesn't have (`valueSetVersion=19990101`) was answered from its latest version; it is now not found, as a value set from a package is (#94). `VSACValueSetProvider.VERSION_FALLBACK_TO_LATEST` brings the old behaviour back
  - The expansion caches could fill the heap under steady load (a replay of IG Publisher traffic ran a server with node's default heap out of memory in 7 minutes: 1,000-code pages of whole-SNOMED CT expansions, about 0.8 MB each). The memory threshold (`expansionCacheMemoryThreshold`) was only checked every 5 minutes. The caches of all the endpoints now share a budget of codes (`expansionCacheMaxCodes`; default a quarter of the heap limit at 1 KB a code, about a million codes with a 4 GB heap): each expansion is counted as it's cached, and the least recently used ones are dropped, from whichever endpoint, to stay under it. An expansion bigger than the whole budget isn't cached. The caches also drop entries in least recently used order without sorting
  - ValueSet `$validate-code` with `inferSystem`: when the value set includes a code system that isn't known, the request failed with a 500 ('Exception expanding value set in order to infer system') if the value set also imports a value set, and otherwise reported that the system couldn't be inferred. The system can't be inferred when the code might be in a code system that isn't known, so it is now a 422 naming that code system (`UNABLE_TO_INFER_CODESYSTEM_UNKNOWN_SYSTEM`). The same applies to the value sets it imports
  - ValueSet `$validate-code` with `inferSystem`: a value set that imports another value set was expanded to find the code's system, which failed with a 500 when the expansion was too big (an import of all of UCUM: 'too many codes to produce (>10000)'), and cost as much as the value set was big when it wasn't. The system is now found by checking the code against each include, and each include of the value sets it imports, less the value set's excludes, without expanding anything
  - `$expand` of a value set that lists its codes (as VSAC value sets do), when the codes are more than the expansion limit: `count=0` (the total only) was refused as too costly (422), and a full expansion was refused only after the codes up to the limit had been built (displays, properties) - 0.1 to 3 s for some VSAC value sets. With `count=0` the listed codes are now counted without being built, when every include lists its codes, so the total is returned whatever the limit; otherwise the listed codes are counted first, and an expansion they would take over the limit is refused before any is built (a page that fits within the limit is still served)
  - Client side caches (`$cache-control`) had no size limit: only idle ones were dropped, so a cache in use could grow without bound, and 500 caches of a 20,000-concept code system ran the server out of memory. A cache may now hold at most `cacheMaxConcepts` concepts (default 250,000, about 10x the largest IG Publisher session measured on build.fhir.org, 24,048): a request that would take it over is not performed: the cache is dropped and the request gets a 404 with one issue coded `cache-id-unknown` (`CACHE_ID_DISCARDED_TOO_BIG`: the cache grew too large and was dropped; start a new cache), as for any cache that is gone, so the client starts a new cache and sends the request again (a later request with that cache-id gets the same 404, saying why it was dropped). A request whose own resources hold more than `cacheMaxConcepts`, which no cache could take, is refused (422 too-costly) and the cache is kept. An endpoint's caches hold at most `cacheMaxTotalConcepts` between them (default 1,000,000, 4 full caches), and the least recently used caches are dropped to stay under it; a request with a dropped cache-id is told so (404 `cache-id-unknown`). 0 = no limit, for either
  - The usage tracker (behind the `usage-count` expansion property) kept every system and code a `$validate-code` was asked about, forever: validating unique made-up codes grew the heap by 10 MB a second. It now records only valid codes, at most `usageTrackerMaxCodes` of them (default 1,000,000, 2x the about 500,000 a full library's value sets list), none longer than `usageTrackerMaxCodeLength` characters (default 100, 2.5x the longest of those, 40). 0 = no limit
  - The cache of parsed language tags kept every valid tag forever, and private use tags (`en-x-...`) of any length are valid: unique 8 KB tags in requests grew the heap by 46 KB each. It now keeps the `languageTagCacheSize` tags used most recently (default 1,000: at most about 46 MB of 8 KB tags). 0 = no limit
  - The tx module logs its memory limits at startup, on one line (`Limits: operationTimeLimit=20s, cacheTimeout=30min, cacheMaxConcepts=250000, ...`)
  - VSAC: a sync cut short when the server stopped left the cache partly filled until the next scheduled refresh (24 h), since a sync only ran at startup when the cache was empty. At startup the server now carries on with a sync that was interrupted or failed: a sync keeps its work list and how far it has got, and the next one does the value sets that weren't finished first (including one that was part way through its versions, which a fresh listing wouldn't find), then whatever else has changed. A run left marked running is recorded as interrupted. A failed startup sync no longer stops the refresh timer from starting
  - A tx endpoint answered a request body over the size limit with Express's HTML error page; it now answers with a 413 OperationOutcome (too-costly), in the format the client asked for
  - SNOMED CT: inactive relationship rows are ignored (agreed with the SNOMED leads; they are still imported) - property filters, ECL refinements, is-a and subsumption, and `$lookup`'s properties, parents and children used them
  - SNOMED CT: `concept in` a list of plain concepts selected nothing (only reference sets in the list worked); spaces after commas and concepts named twice are handled too
  - SNOMED CT implicit value sets: the generic form (`http://snomed.info/sct?fhir_vs...`) is resolved against the edition the request asks for (`system-version` and the like), checking the named concept or reference set there, not the default edition; an edition or version named in the url still wins
  - SNOMED CT `$lookup` `property=*`: every property but the normal forms (and ancestors and descendants), which have to be asked for by name
  - RxNorm: filters in one include are ANDed (two of the same kind both apply); results and totals count concepts, not atoms; the display is the concept's main atom; `concept in` lists codes, and `code` is accepted as `concept`; relationship filters with `in`; a concept whose display atom is obsolete (`SUPPRESS = O`) is inactive; `$lookup` returns TTY, STY and SAB by default, and RxNorm's own relationships (SAB = RXNORM) with `*` or by name, valued with the bare RXCUI
  - `$expand` of a value set that includes one version of a code system and excludes another whole version of it: an included code is excluded when the excluded version has it (the excluded version's codes aren't listed, since most providers can't list theirs)
  - `$expand` from a code system with no content (`not-present`, e.g. THO's time-period-ranges) is a 422, not a 500
  - A cached expansion made under one request's `x-too-costly-threshold` could be served to a request with another: the limit is now part of the cache key
  - `CodeSystem/$validate-code` never answered (the connection was held until the client gave up) when an issue was raised before validation started, such as an unknown cache-id
  - `$validate-code` of a CodeableConcept: the display reported is the reported coding's own, not one from a coding before it; when the code is in no include, the code systems' reasons (an error from another server, say) are reported
  - An exception in a SQLite callback left the request hanging with no response; now it fails the request, in every module
  - SQLite connections leaked: `CodeSystem/$validate-code` (and batch entries with no value set) never closed its provider, nor did a request that failed `check-system-version`
  - A supplement's designations matched a text filter when they had any of its words; they need every word, as the code system's own do
  - LOINC importer: each externally defined answer list (65 in 2.83) added an Answer with a blank code, shared by all of them
  - VSAC: a failed sync stopped the refresh timer for good (it now retries after 1, 5 and 30 minutes); after a restart the next sync is due an interval after the last one, not after the restart (a server restarted more than daily never synced); a `refreshIntervalHours` too big for a timer ran syncs back to back
  - Packages crawler: mirror files are written to a temporary name and renamed into place (nginx could serve a half-written file), before the registry advertises the package; each package is stored in one transaction
- Statistics: requests per minute is divided by the real time since the last sample (a late timer showed a higher rate), and only responses the static file handlers send count as static hits
- Startup: logging starts before `config.json` is read, so a server that fails to start says why in the log as well as on stderr

### Tx Conformance Statement

FHIRsmith v1.0.0 passed all 5230 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.11.1-snapshot, runner v7.0.5)

## [0.18.2] - 2026-10-29

### Added

- IPS: national profiles - the profile on Bundle that a national IG defines for an IPS document: its jurisdiction (an ISO 3166 country code, or a UN M49 region), the IG's package id and version, and the profile's url. They are shared across all projects at `/ips/national-profiles`, where everyone can see them and only the administrator adds, edits and deletes them (also as JSON). A new processing step, after validation, validates each document against each national profile - loading the IG's package into the validator, once - and keeps the outcome and whether the document passed (no errors). The document's new National Profiles view lists them, and shows each one's validation as the Validation view does
- IPS: `modules.ips.validator.jar` - a validator jar of the module's own (a local build of org.hl7.fhir.core, say), used as it is, never downloaded or updated. Don't put such a jar at `bin/validator_cli.jar`: the wrapper takes that jar's version from the `.version` file it wrote when it downloaded the release, so a different jar there is started as if it were that release, and is replaced by the next one
- Registry: `GET /tx-reg/choose-server` - given the code systems a request involves and the client's default server, which one server to send it to, and a log of why. The same choice the Java tooling makes, for clients that aren't Java
- SNOMED CT ECL: member filters (`^ refset {{ M ... }}`) - `effectiveTime` (with a time value or set), `active`, `moduleId` (any sub expression) and the reference set's own fields (`targetComponentId = << X`, `mapTarget = "..."`, `mapGroup >= #2`, ...), comma-separated and repeatable. A member filter anywhere other than directly after a memberOf constraint is a syntax error (`INVALID_ECL`)
- SNOMED CT ECL: concept filters (`{{ C ... }}`) - `active`, `definitionStatus` (primitive/defined), `definitionStatusId`, `moduleId` (a concept, a bracketed concept list or any sub expression) and `effectiveTime`
- SNOMED CT ECL: description filters (`{{ D ... }}`) - `term` (match and `wild:` search terms, single or a set), `language`, `typeId` and `type` (syn/fsn/def), `dialectId` and `dialect` (en-us, en-gb and the other aliases in the ECL specification) with acceptability sets, `moduleId`, `effectiveTime`, `active` and `id`. The filters in one block apply to the same description; only active descriptions are considered unless `active` is given
- SNOMED CT ECL: history supplements (`{{ + HISTORY }}`, `HISTORY-MIN` / `-MOD` / `-MAX`, `HISTORY (*)`, `HISTORY (refset expression)`) - the inactive concepts that the selected historical association reference sets associate with the result are added to it
- SNOMED CT ECL: `AND` and `OR` between refinements - between attributes (`: A = x AND B = y`, `: A = x OR B = y`, with brackets for nesting), within an attribute group (`{ A = x OR B = y }`) and between groups (`{ ... } OR { ... }`). Mixing AND and OR without brackets is rejected, as it is for compound expressions. Previously only `,` (conjunction) was accepted
- SNOMED CT ECL: concrete values in refinements (`= #500`, `>= #1.5`, `!= #-1`, `= "text"`, `= true`). The importer now reads `sct2_RelationshipConcreteValues_*` into a new cache section (cache version 19, after 18's alternate identifiers); editions imported before this report a concrete-value refinement as unsupported. The test edition cache is now `sct_test_20250909e.cache`
- SNOMED CT ECL: `!=` in refinements (`: A != X` - at least one A whose value is not in X; `[0..0] A != X` - every A is in X), reversed attributes (`: R A = X` - the concepts that are the value of A on a concept in X), and `,` as a conjunction between expressions as well as between refinements
- SNOMED CT ECL: comments (`/* ... */`), top and bottom of set (`!!> (...)`, `!!< (...)`), and attribute names that are expressions rather than a single concept (`: << 762705008 = ...`, `: (A OR B) = ...`, `: ^ refset = ...`, `: * = ...`, and the same after `.` in dotted expressions)
- SNOMED CT ECL: alternate identifiers (`LOINC#14394-1`, `"LOINC#14394-1"`): the scheme alias names an identifier scheme (LOINC = 30051010000102 |LOINC code ID|, as imported from the LOINC Extension) and the code resolves to the concept(s) carrying it, which then take hierarchy operators like any set. An unknown scheme, or a code that no concept carries, is `INVALID_ECL`, as an unknown concept is
- SNOMED CT ECL: reference set field selection on member-of (`^ [targetComponentId] refset`) is parsed, and reported as `UNSUPPORTED_ECL` (the selected fields, and many of the referenced components, are descriptions) rather than as a syntax error

### Changed

- IPS: a clinical profile's page is the same for everyone. The required sections and entries are a table of Expectation, Section and Entry (`Code is system|code`, or `Code is in` a value set, with `[m..n]` when the cardinality isn't 1..1). The rules about resources are a table of Expectation, Resource Set (`Conditions where Code is ...`) and Rule, in words for `.exists()`, `.x.exists()` and `.x.y.exists()`, `.all(sameSubject())`, `.conformsTo(url)` and `.category.hasCoding(system, code)`. The administrator adds, edits and deletes the rules on that page one at a time, in a dialog, each saved by itself; the full editor is still there as Edit all
- IPS: `fhir-validator-wrapper` 1.6.1 (was 1.5.0) - it sends `/loadIG` the package in the request body (1.5.0 sent it in the query, which the validator ignored, so no national profile's package loaded), and starts validator 7.0.4 and later with `-txTests`, which the tx tests need
- Terminology server: code systems, value sets and concept maps that both hl7.terminology and an endpoint's FHIR core package provide. THO's is still always the default for the url, but the core versions are no longer dropped: a reference that names a core version (`url|5.0.0`) gets it, where THO doesn't have that version. Previously they weren't available at all, so a reference to one failed - including THO's own value sets that pin a core version (`ValueSet/concept-property-type` 6.0.1 includes `concept-property-type` 5.0.0) - and `valueSetVersion=5.0.0` found nothing
- Registry: the "Register your own server" and "Documentation" links on the main page come from the master registration file (`registration` and `ecosystem-documentation`), so each ecosystem has its own, and a link the file doesn't give is left out. They were hard-coded to the HL7 ecosystem's
- Tx tests: the `loinc` mode (the LOINC suite) is run

### Fixed

- VSAC: the cache folder `terminology-cache/vsac` is created if it doesn't exist. Only its parent was being created (the folder name was passed as if it were a file name), so on a fresh install the VSAC database could not be created (`SQLITE_CANTOPEN`) and every VSAC value set failed
- CodeSystem resources: the `notSelectable` property is recognised as the tx-ecosystem requirements say - by the `concept-properties#notSelectable` uri, whatever local code the code system gives it, and by the code `notSelectable` only where the code system doesn't declare that code with a different uri. A code system that used `notSelectable` for a property of its own had its concepts marked `abstract` in expansions and treated as not selectable (`notSelectable-unprop-all`, `notSelectable-unprop-true`). A filter on that code is still a filter on the code system's own property
- LOINC: `$lookup` returns `CLASS` as a string, the class name (e.g. `CHEM`), with the Part code for the class as `partCode`; it returned the Part code as a code
- SNOMED CT ECL: a hierarchy operator on a bracketed expression was silently dropped - `< (A OR B)` returned A and B themselves rather than their descendants. It now applies to every member of the set, as do operators on `*` and on `^ refset`, which were previously rejected as unsupported
- SNOMED CT ECL: `^` on a reference set whose members are descriptions (a language reference set) returned an empty expansion. It is now reported as `UNSUPPORTED_ECL` when the reference set is named, and skipped when it merely falls inside a computed operand such as `^ *`
- SNOMED CT ECL: an attribute name with no comparison (`: 363698007` with nothing after it) was accepted by the parser and failed later as unsupported; it is a syntax error
- SNOMED CT ECL: an evaluation error is now `UNSUPPORTED_ECL` unless it is about a concept that does not exist (`INVALID_ECL`). It was classified by matching the error text, which filed `= true` as a syntax error. A concept id that is not 6-18 digits is rejected by the parser
- IPS: the pages link the module's browser scripts with their version (`?v=`), so a browser picks up a changed script as soon as the server is restarted with it, instead of using its cached copy for up to an hour

### Tx Conformance Statement

FHIRsmith v0.18.2 passed all 4565 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure+loinc, tests v1.10.1-snapshot, runner v7.0.3)

## [0.18.1] - 2026-10-25


### Added

- ICF (`http://hl7.org/fhir/sid/icf`): qualified codes now cover environmental factors (`e`) - a barrier after `.`, or a facilitator after `+` in place of the `.` (no `+9`), on the new `q5` (barrier) and `q6` (facilitator) scales. As a whole: A category may be followed by `.` and one qualifier digit per position, the positions depending on the component: extent for body functions (`b`); extent, nature and localization for body structures (`s`); performance, capacity, and optionally capacity with assistance and performance without assistance for activities and participation (`d`); one for environmental factors (`e`), a barrier after `.` or a facilitator after `+` in place of the `.`. Each digit is checked against its scale in the code system (`q1`-`q6`, added to the ICF code systems in fhir.tx.support with a `kind` property). A qualified code gets a generated display (8, not specified, is left out of it; `d` qualifiers are labelled `performance`, `capacity`, ...), its qualifiers as properties in `$lookup` (`extent`, `nature`, `localization`, `performance`, `capacity`, `capacity-with-assistance`, `performance-without-assistance`, `barrier`, `facilitator`), and sits under its category for subsumption and `is-a` filters. Value sets can control qualifiers with an `exists` `true`/`false` filter on any of those properties (8 counts as absent) and `qualified` `=` `false`. ICF is now marked as not closed. The behaviour is in `tx/cs/cs-icf.js`, a subclass of the CodeSystem provider that `FhirCodeSystemProvider.create()` picks by url - the way to give any code system loaded from a package behaviour of its own
- SNOMED CT alternate identifiers (`sct2_Identifier`, e.g. the LOINC Extension's LOINC codes): the importer reads them into the cache (cache format 18, written only when there are identifiers, so other caches stay 17). `$lookup` returns them as Coding properties named for the scheme (`loinc` = `http://loinc.org#...`), by default and when asked for. `$expand`: the filter `mapped:<scheme>` `exists` `true`/`false` (e.g. `mapped:30051010000102`) for concepts that do or don't have one. `$translate`: each module with identifiers defines an implicit map `<edition>/version/<date>?fhir_cm=<module>` (e.g. `?fhir_cm=11010000107`), `equivalent` in both directions, nominated by url or found from the systems (`targetSystem` `http://loinc.org` from a SNOMED CT coding, or `http://snomed.info/sct|<edition>` from a LOINC one)
- SNOMED CT test edition: a subset of the LOINC Extension (LOINC ontology, module `11010000107`) - twelve LOINC-coded concepts with their LOINC identifiers (`sct2_Identifier`), plus the module and identifier scheme concepts - generated from the LOINC Extension release by `utilities/make-sct-loinc-subset.js`. The test cache is now `sct_test_20250909d.cache` (2280 concepts)
- LOINC importer: mappings from LOINC codes, parts and answers to other code systems, in two new tables - `ExternalCodes` (system, version, code, display; one row per target) and `ExternalMappings` (LOINC code to target, with an equivalence). Read from `PartFile/PartRelatedCodeMapping.csv` (the file's own equivalence; the RadLex rows are left out for now), `LoincIeeeMedicalDeviceCodeMappingTable` (MDC, `urn:iso:std:iso:11073:10101`, the CF_CODE10 as the code and the REFID as display; IEEE's `broader`/`narrower` are from the LOINC side, so they become `narrower`/`wider`) and the `ExtCode*` columns of `AnswerList.csv` (`equivalent`; LOINC's `CMS/HCPCS` and `https://www.cdc.gov/phin` systems become `http://www.cms.gov/Medicare/Coding/HCPCSReleaseCodeSets` and `urn:oid:2.16.840.1.113883.6.238`). Both mapping files are optional. LOINC caches need rebuilding to get them; nothing uses them yet
- LOINC: the mappings to other code systems are used. `$lookup` returns them as Coding properties named for the map (`sct`, `chebi`, `mdc`, `race`...), with the equivalence as a subproperty, by default and when asked for. `$translate`: each target system has an implicit map `http://loinc.org/cm/<name>` - `loinc`, `ncbi` (PubChem), `sct`, `hcpcs`, `gene-names`, `rxnorm`, `chebi`, `ncbi-clinvar`, `ncbi-gene`, `ncbi-taxo`, `mdc`, `race` - that works in both directions (LOINC to the system, and the system to LOINC), found from the target system or nominated by url. Found from the systems, a map is only offered for a code it has a mapping for, so translations that a SNOMED CT edition answers (the LOINC Extension) are unchanged. Targets in other systems (`CMS LCDS`, `Unicode`) are not used yet. Code system providers' `findImplicitConceptMaps` now also gets the code being translated
- `$closure`: `dispose` - a request with `name` and `dispose` = `true` says the client has finished with the closure table, and the server deletes it (not in the specification; disposing of a table that doesn't exist is fine - it may already have been pruned). It can't be combined with concepts, a version, `reset` or configuration (`CLOSURE_DISPOSE_NOT_ALONE`, 400). Documented in the OpenAPI

### Changed

- Global language packs: the `codesystem-supplement-type` code is now `global-lang-pack` (`lang-pack` is still accepted)
- `$lookup` on SNOMED CT: when the request names properties, only those are returned - effectiveTime, module, parent, child and the defining relationships are no longer added regardless
- Daily report: the title is now "{server} daily report for {date} covering the last {24 hours | n days}", and the summary is one line per item - `Versions:` (FHIRsmith and Node), `Uptime:` (this run, and the percentage over all recorded runs), `Space:` (the log files and the disk) and `Audit:`
- Tx test generator (`tx/tests/testcases-generator.js`): disabled suites and tests are left out, and `version` gates (including negated ones, `!4.0`) and `modes` lists are read as the Java runner reads them, so tests gated `!4.0` now run at R5. The rules are in `tx/tests/test-case-gates.js`

### Fixed

- Implicit ConceptMaps nominated by url are looked for in every version of a code system, not just the first loaded (a SNOMED CT edition's maps are named by its edition URI)
- LOINC importer (and subsetter): CSV files are read by record, not by line, so a quoted field with a line break in it is one record. LOINC 2.83's `ComponentHierarchyBySystem.csv` has one (the text of `LP409416-7`), and the import failed with `UNIQUE constraint failed: Config.ConfigKey` - the second half of the record looked like a second root
- `$expand`: a supplement that only supplied the chosen display or a designation - a global language pack, typically - was never reported as a `used-supplement`. Designations from a supplement carry it as `.supplement`, but the reporting looked for `.source`, which is never set
- `CodeSystem/$validate-code` with `useSupplement`: the supplement was always reported as missing (`VALUESET_SUPPLEMENT_MISSING`, 422), even when it was passed in `tx-resource`, because the supplements were only checked off while preparing a value set, and validating against a code system doesn't prepare one
- `$lookup` on a CodeSystem resource: a property asked for by its own code (`property=prop`) was not returned - only `property=property`, `*` or no `property` parameter returned the code system's properties. A property the server doesn't know is still ignored

### Tx Conformance Statement

FHIRsmith v0.18.1 passed all 4337 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure, tests v1.10.0, runner v7.0.3)

## [0.18.0] - 2026-10-23

A big release: a new IPS module (prototype), a secured and documented registry with uptime reporting, a syndication feed for the terminology server, a daily email report, ICF qualified codes, SNOMED CT edition to edition translation and much more ECL, and the ICD-11 representation agreed at the October 2026 test-case review meetings. Plus the outcome of security reviews of the registry, IPS and token modules. The README now says what state each module is in.

Note: We are heading towards a 1.0.0 release.

- **Upgrading** - check these before deploying:
  - ICD-11 (MMS and ICF): the code is now the bare entity id, not the short code (see Changed). Clients that send or store short codes still work, but get `CODE_NOT_IN_NORMAL_FORM`; full entity URIs as codes are no longer accepted
  - Token: the JSON API key moves from the URL path to a header (see Security)
  - LOINC: `exists` filters now mean what they say, so value sets that relied on the old behaviour expand differently (see Fixed)
  - VSAC: the default base URL is now https; a configured http `baseUrl` is logged as a warning
  - The SNOMED CT test edition cache is now `sct_test_20250909c` (extension concepts added in module TEST1000003) and needs rebuilding for the tx tests

### Security

- Page templates (`library/html-server.js`, every module): placeholders are now substituted in one pass, so a `[%...%]` in a page's content (a submitted IPS narrative, say) stays as it is. Before, `[%context-link%]`, `[%about%]` and the like inside content were replaced with their raw HTML, which inside an attribute let a stranger's narrative become a live element (stored XSS)
- IPS: the generated narrative escapes dosage timing values (`frequency`, `period` and their maxima) that a document puts where numbers belong, and generated narrative is checked for active content before it is stored or shown
- IPS: a project's stored AI key is dropped when the provider or base URL changes, so it can't be sent to a host other than the one it was given for. The terminology check no longer sends a coding's display to `$validate-code`: answers are cached by code, so one document with a wrong display could decide the answer for every document after it. Delete confirmations are an escaped attribute, not inline script with a name in it. `setPath`/`getPath` refuse paths that would reach a prototype. Document submissions are read by the module itself (the server's body parsers leave `/ips` alone): the submission token is checked before the body is read, and the body is read no bigger than `maxSize`
- Registry: markdown documents are rendered without raw HTML (commonmark's safe mode), and a past version of a document keeps the visibility it had then, so a version from when it was private stays private after the document is made public. `/resolve` no longer answers a page request with JSON when the page fails to render. JWTs without `exp` are refused. Changing or removing a user's password ends the user's other sessions. The failed-authentication limit checks the token first, so a valid token is never held back
- VSAC: the default base URL is now `https://cts.nlm.nih.gov/fhir`. It was http, and VSAC only redirects to https after the request (which carries the API key) has been sent. A configured `baseUrl` that is http is logged as a warning
- VSAC: a search bundle's `next` link is only followed on the VSAC server (the same host, under `baseUrl`), and always over `baseUrl`'s scheme, so a link can't send the API key elsewhere or over http
- Token: the JSON API takes the API key in a header - `Authorization: Bearer {key}` or `X-API-Key: {key}` - instead of the URL path (`/token/api/validate`, `/token/api/usage`, `/token/api/stats`), so keys don't end up in access logs. The usage statistics no longer include the IP address of the last request, and the key list's delete button no longer puts the key's name into an inline script
- Narrative check (`library/narrative-check.js`): the regex that stripped CSS comments from a `style` attribute was quadratic in the attribute's length - a few hundred KB of `/* ` held the event loop for seconds, and a resource with such a narrative could be sent to any module that checks narratives. Comments are now stripped in one pass
- IPS: narratives are shown as parsed, never as the string submitted, so an unterminated tag at the end of one narrative can't swallow the start of the next on the page and turn its text into attributes of a live element (the active-content check parses each narrative on its own, so it didn't see this). Reference resolution within a document is indexed rather than scanned (a document with tens of thousands of entries took a minute of CPU per page view); index rows per search parameter, sort keys per search, the JSON a search page carries, the terminology-server questions per document and the remembered answers are all bounded; an in-process terminology request has a timeout; error responses and the public document pages no longer carry internal detail (the reason a document's processing failed is shown to its project's managers); the submission form no longer gives every visitor a session; an unknown login takes as long as a known one; verdicts in a submitted document's own extensions are never shown as analysis

### Added

- Terminology server: a syndication feed (`modules.tx.syndication.enabled`, off by default) - the content the library loads, published at `{endpoint}/syndication` as a [Terminology Syndication Feed](https://build.fhir.org/ig/FHIR/fhir-syndication-ig/en/) (Atom, NCTS ASF profile) for Ontoserver, other FHIRsmith servers and people. As the library loads, each source is recorded in a store in `terminology-cache/syndication`, from the time syndication is turned on: npm, url and core packages (linked at npm.fhir.org, `FHIR_Package`), the versioned resources in file and folder sources (copied into the store), and the binaries (SNOMED caches, LOINC databases etc, linked at `base.url`, in a FHIRsmith category scheme, with `<rights>`) that are published there - not internal sources, OCL, `#current` packages or the full CPT database. Every link has a SHA-256. The store only grows: no retracts, and a later update to the same content is a new entry (so `contentItemVersion` is not unique, deliberately). The feed is paged as RFC 5005 archived feeds of 30 entries; a browser gets it as a page, and the tx pages have a Syndication nav item and feed autodiscovery link
- Registry: the software page shows one row per server rather than one per endpoint - the endpoints of a server (its FHIR versions) that run the same software and version are collapsed under their common base URL, with the FHIR versions listed and any unreachable endpoint named. Endpoints running different software keep their own rows
- Registry: the API can be secured (`modules.registry.security`), in any combination of three ways: a single `apiToken` every client sends; `users` the administrator manages on `/tx-reg/admin/users`, each with their own tokens (256 random bits, stored as a SHA-256 hash, shown once, labelled, optionally expiring, revocable; usage counted per token) and optionally a password to manage their own tokens on `/tx-reg/account`; and `oidc`, JWTs from an OpenID Connect provider verified against its published keys for issuer, audience, expiry and a required scope or role. Only the JSON API is closed - the HTML pages, the OpenAPI description and the login page stay open - and a request without a valid token gets 401 with `WWW-Authenticate: Bearer`. Failed authentications are limited per address (`security.failedAuthPerWindow`, default 60 in 15 minutes, then 429; successful requests aren't counted). Tokens are sent as `Authorization: Bearer {token}` or `Api-Key: {token}`, the headers the HL7 Java tooling already sends for a server in fhir-settings.json. Without `security` the registry is open, as before. New dependency: `jose`
- Registry: documents (`/tx-reg/docs`, when `security.users` is configured) - markdown or JSON documents the registry stores and serves, each with a name (its address), a type, whether it is public, and when and by whom it was last edited. Public documents are readable by anyone, the others by any logged in user (a browser session, never an API token); administrators create, edit, rename and delete them in a plain text editor. A browser gets the document rendered (markdown as written, raw HTML included - the authors are the administrators; JSON pretty-printed), anything else the raw file with its media type. Every change is logged with the full content, and the history page shows each past version
- Registry: users can be administrators (a flag the administrator sets): an administrator user manages users and documents as the configured administrator does, and keeps its own account page
- Registry: uptime. Each scan records whether every endpoint answered (`[data]/registry/registry-uptime.json`, kept for `uptimeRetentionDays`, default 90), and the software page reports each server's uptime over the last `uptimeWindowDays` (default 30) as the share of its endpoint probes that answered. Scans the registry itself missed count against no one
- IPS module (`/ips`): collections ("projects") of International Patient Summary documents, each with its own FHIR endpoint (`POST`/`GET {project}/Bundle`, `Bundle/{id}`, `metadata`) and web pages - a filterable list, the document's assembled narrative, and a submission form. The administrator (login in the configuration) creates projects and users and assigns managers; managers set a project's submission token and delete documents. Searches support Bundle's parameters and chain to the Composition's and Patient's (`composition.date`, `composition.patient.name`, ...), indexed with fhirpath.js. A document's page has narrative, terminology (every CodeableConcept, with code systems linked to the configured terminology server or, for SNOMED CT, LOINC etc., to their browsers), validation and JSON views. Received documents are queued for a background processing pipeline, of which six steps exist: translation of every CodeableConcept that fails the terminology check, by `ConceptMap/$translate` into the element's value set, the matches added as codings (in the analysed copy) with an extension saying which server, concept map and relationship they came from; generation of the document's narrative with an IPS presenter (the Composition's header and patient, then the sections in the IPS order, each a table of its entries with the columns that suit the resource type and the nested parts as bullets beneath, coded values looked up on the terminology server when they have no display), written into the analysed copy; validation with the FHIR validator (as the shl module runs it) against the IPS Bundle profile, the outcome kept with the document; a terminology check of every CodeableConcept for international exchange: against the module's own value sets for its element (`ips/valuesets/`, on SNOMED CT International, LOINC, EDQM routes and HL7 codes), falling back to any SNOMED CT International, LOINC or HL7 code, by `$validate-code` on the configured terminology server, the verdicts written as extensions into a second, analysed copy of the document and shown in the terminology view; a check against each clinical profile (whether the document conforms, and the constraints it doesn't meet, shown in a Clinical Profiles view); and, when a project turns it on, an AI assessment of the document's consistency, completeness and terminology by an OpenAI-compatible or Anthropic service (the project's own account, its key encrypted at rest, or the server's default; capped per project per day). A document can be shared as a QR code - a SMART Health Link, or a Verifiable Health Link signed as the GDHCN does it - through the shl module (`modules.ips.shl`). An editor (`/ips/{code}/compose`) composes a document in the browser - the patient and header, then each IPS section as entries with code lookups, a narrative, or a reason it is empty - and submits it to the project or hands it back; an existing document can be opened in it. Two FHIRPath functions for IPS documents, `section(system, code [, min, max])` and `entry(system, code [, min, max])`, find sections (nested too) and their resolved entries by code, within cardinality bounds, and `resources(system, code [, type])` finds the document's resources with a code, with `entryIn()` and `resourcesIn()` doing the same by value set, asking the terminology server as they go, with each answer cached (`ips/fhirpath-ips.js`, `ips/membership.js`). Clinical profiles (`/ips/StructureDefinition`), across all projects: what a kind of clinical document is expected to contain, as a profile on Bundle (the document) whose root element's constraints are the expectations - edited in three parts: required sections and entries (a section that must be there, or a section with entries with a code, or a code in a value set) and rules about resources (`Bundle.resources(system, code, type)` and the rest of the rule), each as a table with code lookups, and other rules as FHIRPath; the administrator makes, edits, downloads and uploads them (an upload gets a new id and url, and anything more than such a profile is rejected), and everyone can see them. See `ips/readme.md`
- Daily report: a markdown report on the server, emailed at midnight (local time) - or as soon as the server is up again if it was down then - to `dailyReport.to`, titled "{hostName} daily report". A paragraph on the server's stability since the last report (uptime, restarts, the longest outage, any upgrade - from the run history in the statistics database, which now records each run's version), a paragraph from each running module that has one (a module implements `dailyReport({since, now})` to take part; by default none do), a paragraph on the system (version, Node.js and OS, how long this run has been up, the log files and the free disk space, and anything the npm audit found - vulnerable packages and the upgrade advice, or a newer release), and, when any background task's last run failed, a list of them. Nothing is sent without the new top-level `email` block (SMTP: `host`, `port`, `user`, `password`, `from`), which is the server's outbound email for anything else that needs it (`library/mailer.js`). New dependency: `nodemailer`. The terminology server, registry, packages, xig, testing, shl, ips and publisher modules each report (see the README for what); the counts come from the statistics database, which now answers per-operation counts over a period (`stats.countsSince`)
- Home page and dashboard: the uptime box now also reports the server's overall uptime - `Uptime: 38m 16s (99.3% overall)` - the proportion of the time since the first recorded run that the server has been running. Each run is recorded in the statistics database (`server_runs` in `stats.db`) with a heartbeat every minute, so a crash loses at most a minute. Not shown when statistics are turned off
- `library/fhir-search-values.js`: the date range, prefix and comma-splitting parts of FHIR search, moved out of the testing module for sharing
- `library/package-manager.js`: a cached package folder with no `package/package.json` (a download that failed after the folder was made) is fetched again instead of being used
- `$translate`: SNOMED CT edition to edition translation with no map - from an edition to one it depends on (per the module dependency reference set), using the implicit map `<edition>/version/<date>?fhir_cm=edition/<target module>` (the url agreed with the SNOMED committee), found from `targetSystem` or nominated by url. A concept in the target edition's modules is its own translation; an inactive concept translates through its historical associations; a fully defined extension concept translates to its normal form (or the target concept with that normal form), when that uses only target edition content; anything else translates to its proximal target-edition ancestors as `source-is-narrower-than-target`, unless those are only top-level hierarchies, which is reported as the reason there is no translation. The source concept in a match carries its version, as given
- `$translate`: when the target code a map directs to is not in its code system's normal form, the match has a `normalized-concept`. A source code that has a normal form is looked up both as given and in its normal form (a map entry written in the normal form matches any code with that normal form; the map's own entries are not normalised). A target in a code system the server doesn't know gets a `note` saying it was not validated, and a target code that is not valid gives an `error`
- `$lookup`: a warning when the `displayLanguage` asked for has no display for the code, and the display is in the default language (`LOOKUP_DISPLAY_LANGUAGE_FALLBACK`)
- ICD-11: the `classificationCode` extension (provisional url `http://id.who.int/icd/schema/extension/classificationCode`) on a Coding carries the short code for an entity id, saving a lookup. When present it is checked in `$validate-code` (CodeSystem and ValueSet): a wrong value, or the extension on a code with no short code, on a short code, or on a system other than MMS, is an error
- ICD-11 `$lookup`: postcoordination is reported as one `postcoordination` property per axis (subproperties `axis` and `value` Codings, a `/` member's value with its own nested postcoordination), replacing the WHO `postcoordinationScale` shape. With the new parameter `post-coordination-metadata=true` every declared axis is listed with `required`, `allowMultipleValues` and its value set; otherwise only the valued axes. `source` (the Foundation entity) is a Coding, and asking for `source.details` adds what a `$lookup` on it would return, designations included. A single-valued axis with several values gets a message in `$validate-code`
- SNOMED CT: `tx/sct/documentation.md` - what the server supports for SNOMED CT: editions, ECL, expressions and the MRCM, implicit concept maps and translation
- `utilities/make-sct-test-extension.js`: builds the extension concepts (module TEST1000003) in the SNOMED CT test edition used by the tx tests - one of each shape (fully defined ungrouped, fully defined role-grouped, equivalent to an International concept, primitive), plus inactive ones with and without historical associations
- README: each module's status - in production; in production but still under development; under development / prototyping; or on the back-burner

### Changed

- SNOMED CT expressions: validation now follows the MRCM the way Ontoserver does (from a comparison over every post-coordinated expression in the published FHIR packages). An attribute must be a concept model attribute (a descendant of 410662002) - linkage concepts such as 20401003 |With| and 280452008 |Interpretation| were allowed before - and an attribute the MRCM attribute domain reference set says nothing about (|Has definitional manifestation|, |Subject of information|, ...) is rejected rather than left unchecked. An attribute the MRCM marks as grouped that is written ungrouped (`40468003:363698007=10200004`) is now accepted and put in a relationship group of its own (the "self-grouped attribute" transformation from Close To User Form to Classifiable Form), as Ontoserver and Snowstorm do; it was rejected. The grouped form is what is rendered and used for the normal form
- ICD-11 (MMS and ICF): following the October 2026 test-case review meetings, the code is the bare entity id (`257068234`; the full uri is the system url + `/` + the id), and that is the normal form. The short code (`1A00`) is still accepted, with `CODE_NOT_IN_NORMAL_FORM` and the normalized code; the full uri is no longer accepted as a code. The short code is reported as `classificationCode`: a `$lookup` property (the old `code` property; the old `id` property is now `code`), a property on every `$expand` contains entry, and a `$validate-code` output when the request used the id. Parent, child, stem and postcoordination value references are all entity ids, and postcoordinated expressions are written without spaces. The Foundation is unchanged
- `$lookup`: `name` is the code system's title, translated where possible, falling back to `CodeSystem.name` (a new `lookupName()` on code system providers, so other operations are unaffected). SNOMED CT gives the edition (`SNOMED CT International Edition`), LOINC, UCUM and OMOP their titles; OMOP's `name()` is now `OMOP_Concepts`
- `$lookup`: a code that is not selectable always returns `abstract` (true) and the `notSelectable` property (true), whatever properties were asked for; a selectable code returns neither unless asked (as agreed for the tx-ecosystem tests)
- Dependencies: new `jose`, `nodemailer` and `qrcode-generator`; `fhir-validator-wrapper` 1.4.0 to 1.5.0
- tx.fhir.org configuration: the Swiss and Danish SNOMED CT editions are no longer loaded, and `hl7.fhir.uv.ips` is

### Fixed

- IPS: two runs of the processing queue could overlap at start-up while the terminology server was being looked for, and a run could start before it had answered; the queue now claims itself before it waits, and any answer but a CapabilityStatement (a 5xx while the tx module loads, say) counts as "not there yet". Requeueing a document while it is being processed is refused (it lost the requeue and the results), and a pipeline only finishes a document that is still being processed. A clinical profile rule over a value set the terminology server couldn't answer for is "could not be checked" whatever it evaluates to, and a profile deleted while a document is checked is passed over. The migration of profiles from Composition to Bundle rewrites every `Composition.` in a rule, not just a leading one. FHIRPath string escapes (`\uXXXX`, `\f`, ...) are read in the profile editor's shapes. A display lookup the server couldn't answer isn't cached. The editor refuses two fields for one `value[x]`, reads each `value[x]` field back from its own type, and keeps paragraphs on a round trip. A huge `_offset` is a 400, not a 500
- Registry: sessions are kept in the auth database (logins survive a restart), and pages a visitor only reads start no session. Documents up to the 2 MB limit can be saved (the form parser stopped at 64 KB). An endpoint missing from one crawl (a sub-registry that failed to fetch, a crawl cut short at shutdown) keeps its uptime history; history only ages out, and a scan cut short isn't recorded as a failure. Usage counts survive a failed write. The main pages' navigation shows who is logged in
- Server: SIGTERM (systemd, docker stop) shuts the server down as SIGINT does, so modules save what they hold
- ValueSet `$validate-code`: an include with more than one filter only checked the first. The other filters' checks return a message when the code fails them, and a message was taken as a pass
- LOINC: the `exists` filter ignored its value. On a relationship property (`METHOD_TYP`, `COMPONENT`, `document-kind`, ...) the value was looked up as a code or display, so `exists true` and `exists false` both returned every code with the relationship (because a code displayed as "True" and one as "False" exist), and on a property (`CLASSTYPE`, `ORDER_OBS`, ...) `exists false` meant `exists true`. `true` now returns the codes that have the property, `false` every other code in the code system - Parts, AnswerLists and Answers included, so add `CLASSTYPE exists true` to restrict to LOINC terms (e.g. LOINC terms with no method: `METHOD_TYP exists false` + `CLASSTYPE exists true`). Any other value is not supported
- Packages: a package download or page request was counted twice in the statistics (once by the validation step, once by the handler), and tarball downloads were not told from requests for a version's JSON document; downloads are now counted as `download`, version documents as `version`, each once
- SNOMED CT expressions: the MRCM content type taken as "postcoordinated" was 723594008, which is *all precoordinated content* (postcoordinated is 723595009). So the body-structure part-of attributes (|Regional part of| etc., precoordinated only) were allowed in expressions, |Has ingredient| (postcoordinated only) was not checked, and for the attributes with a precoordinated-specific range that range was used in place of the general one

- SHL: every access to a live link (`/shl/access/{uuid}`) hung without a response - the access-logging callback was a plain `function`, so `this.db` was undefined in it and the request was never answered (since 0.3.0). A `GET` on a link is now the U flag (direct file) access the SMART Health Links spec defines: a link with one file returns it as a JWE (`application/jose`), and `recipient` is read from the query and logged (it was always `anonymous`); a link with more than one file, or a VHL, still gets the manifest / VHL bundle. The manifest now has `status` (`finalized`), file `location`s are always https (they followed `req.secure`, so http behind a proxy without trust proxy), and `embedded` is the JWE itself (it was the base64 of it, as stored)
- IPS: a VHL share no longer puts the U flag in its link payload - a VHL's link answers with the VHL bundle, not the file

### Tx Conformance Statement

FHIRsmith v0.18.0 passed all 3860 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+icf+closure, tests v1.9.6, runner v7.0.3)

## [0.17.0] - 2026-10-17

An extensive security review, which hardened many things, but no actual securty notifications needed. Plus improvemnts to text search in terminology filters

### Security

- HTML pages (all modules using the shared page template): content containing `` $` `` or `$'` - which HTML escaping leaves alone - made the template insert a copy of part of itself into the page, garbling it. No way to inject script through it was found, but the page is now built without that substitution
- Packages: a tarball whose package.json version was not entirely semver (e.g. `1.0.0/../../x`) was accepted, and its mirror file written outside the mirror folder. The version must now be whole semver, and the mirror file must be in the mirror folder
- Rendered resources: links to `javascript:`, `data:` or `vbscript:` URLs taken from resource content are neutralised
- tx: values from loaded packages are escaped (and URL-encoded in links) on the problems page, the resource tabs, and the operations form's list of value sets
- tx: CodeSystems, ValueSets and ConceptMaps whose narrative (or a contained resource's) has active content - script, event handler attributes, `javascript:` URLs, frames, objects, forms, svg and the like - are not loaded, and a warning says what was found. The Original Narrative tab also refuses such a narrative. The check is in `library/narrative-check.js` for other uses. The package value set and concept map caches are renamed so that they are rebuilt and re-checked once
- xig: the database is downloaded over https (it was http, so it could theoretically have been replaced in transit, and its narratives are shown as they are), and a redirect off https is refused
- Extension tracker: the profiles page put the resource types from submissions into a script without escaping, so anyone could submit data that ran script on that page. They are now escaped
- Extension tracker: submissions must carry the token the IG Publisher sends (`token` in the ext-tracker config; without it, no token is needed), and must look like what the IG Publisher sends - the expected properties only, codes, URLs, resource types and element paths where those belong, and limited sizes. Anything else is refused, and the refusal logged
- Registry: server and registry URLs from registry lists (which other people host) were put into links without escaping, so a listed URL could add script to the registry's pages; and links were made from any URL, including `javascript:`. Links are now escaped, and made only from http(s) URLs
- Registry: the crawler limits each server's response to `maxResponseMB` (default 100) once unzipped, so a server can't exhaust the registry's memory
- xig: POST /xig/update, which re-downloads the database (about 3 GB), needed no authentication. It now needs the `updateToken` from the xig config in an `x-update-token` header (or the form now on /xig/stats, which starts an update and returns straight away), and is disabled when no updateToken is configured
- xig: a search parameter given more than once, or a very long one, is handled (the first is used, and each is capped at 200 characters) instead of failing the page
- OCL: the configured token can see the private repos of its account, and what it finds is served to anyone through the terminology server. Sources and collections are now served only when they are public (`public_access` View or Edit), whether they are found by discovery or by `$resolveReference`; anything that can't be confirmed public is left out. The token's account should still be one that can see only public repos
- OCL: a repo path returned by OCL is only used if it is a relative path on the OCL server, so a request carrying the token can't be sent to another host
- Packages: the crawler limits what a package can cost it: the download (`maxDownloadMB`, default 250), the total unzipped (`maxUnpackedMB`, 4096), the files it reads (`maxFileMB`, 50) and the number of files (`maxFiles`, 250000), all in the packages `crawler` config. Packages are now unpacked as a stream, keeping only package.json, .index.json, ig.ini and one .json file at a time, so a decompression bomb can't exhaust memory

### Added

- `TerminologyCapabilities.expansion.textFilter` describes how text filters match
- OCL: with a `token=` on the `ocl:` source line, canonical URLs are resolved through OCL's `$resolveReference` (ConceptMap source systems, ValueSet collections and their compose sources), rather than by searching the listings. Without a token nothing changes
- OCL: a source's latest released version is served as its default version, as OCL itself does; HEAD is still available as version `HEAD` (needs the token)
- README: what to do after upgrading Node.js (`npm rebuild`, or reinstall)

### Changed

- Text filters on code systems loaded from files and packages ignore case, and accents on Latin, Greek and Cyrillic letters (`colera` finds `Cólera`), and a search of several words matches when each word starts a word of the display or of one designation, in any order (`diabetes tipo 2` finds `Diabetes mellitus tipo 2`). These matches rank below matches of the whole text, shorter displays first.
- `$expand` with a text filter returns the best matches first on code systems loaded from files and packages, and on OCL code systems, as it already did on SNOMED CT
- OCL: sources and collections are discovered from the global `/sources/` and `/collections/` listings (falling back to each organisation's), and only organisation-owned ones are served - repos owned by a user are not
- OCL: a source's mappings are fetched from `{source}/mappings/` instead of walking every concept

### Fixed

- LOINC: text filter matches came in reverse description order (Z to A) when the expansion asked for them sorted. They now come in description order either way
- LOINC: an `is-a` filter left out the concept itself, so it gave the same codes as `descendent-of`. It now includes the concept, as FHIR defines `is-a`
- OCL: `$translate` never returned anything from OCL concept maps. The maps declared OCL repo paths as their source and target scopes, which aren't value sets, so every translation failed with not-found; and `NARROWER-THAN` / `BROADER-THAN` mappings had relationship codes that aren't FHIR codes. The scopes are gone, the map types become `source-is-narrower-than-target` / `source-is-broader-than-target` (and `NOT-SAME-AS` becomes `not-related-to`), and `Q-AND-A` and `CONCEPT-SET` mappings, which aren't translations, are left out
- tx: a package value set or concept map cache whose build was cut short (the server stopped part way through) was used as it was, missing whatever hadn't been written. A cache is now marked complete when it's built, and one without the mark is rebuilt - so existing caches are rebuilt once, on the first start of this version

### Tx Conformance Statement

FHIRsmith v0.17.0 passed all 3630 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+closure, tests v1.9.6, runner v7.0.2)

## [0.16.1] - 2026-10-16

### Added

- The dashboard always says which FHIRsmith release the server runs, and whether a newer one is available (looked up once a day with the npm audit check; before, the latest release was only looked up, and only mentioned, when the audit found something)
- README: how to follow releases (GitHub release emails, the releases Atom feed, and the dashboard)

### Fixed

- Packages: SUSHI (and anything else using fhir-package-loader) couldn't download packages from this server: `GET /packages/{id}/{version}` returned the version's JSON document instead of the tarball (since 0.16.0). The rule was "JSON when Accept includes `application/json`", but fhir-package-loader downloads with axios's default `Accept: application/json, text/plain, */*`, and plenty of other HTTP clients send JSON alongside `*/*` by default without wanting it. The version document is now returned only when the request prefers JSON: a JSON type ranked above any `*/*`, `application/*` or tarball type by q-value (`application/json` alone, or `application/json, */*;q=0.1`). Everything else gets the tarball, and `FHIR-Package-Download` still forces it
- A POST with no Content-Type now says so (it gave "Unsupported Media Type: " with nothing after it)
- A form post whose Content-Type has a charset (`application/x-www-form-urlencoded; charset=UTF-8`) was refused as an unsupported media type
- Links in published IGs to a resource by the id it had in its source (`ValueSet/2.16.840.1.113762.1.4.1`, from before ids were prefixed, as in `ValueSet/vsac-2.16.840.1.113762.1.4.1`) work again in a browser: a read of an id nothing has redirects to the one resource that had that id in its source, or lists them when there are several. Other requests still get a 404

### Tx Conformance Statement

FHIRsmith v0.16.1 passed all 3630 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+closure, tests v1.9.6, runner v7.0.2)

## [0.16.0] - 2026-10-15

### Security
- 
- Token: the login session store is now FHIRsmith's own (`library/sqlite-session-store.js`), in place of connect-sqlite3. connect-sqlite3 depends on sqlite3 5, which brought node-gyp 8, tar 6 and @tootallnate/once into every npm install of FHIRsmith (12 advisories, one critical). The `overrides` in package.json kept them out of a clone + `npm ci` (and so out of the Docker image and the repo's own `npm audit`), but npm ignores overrides when installing the published package, so `npm install -g fhirsmith` still got them. Sessions are kept in the same `sessions` table of the token database, in the same layout, so existing logins carry over
- Dependencies: fhirpath 5 (its ucum-lhc no longer brings csv-parse 4) and node-cron 4 (no longer depends on uuid), for the same reason: the csv-parse and uuid overrides didn't reach npm installs. The csv-parse override is gone
- Dependencies: natural 8 (uuid 13). Its stemmers are unchanged - every stemmer we use gives the same stem as natural 6 on ~1.6M words (RxNorm, LOINC's translations, and English, French, Spanish, Italian and Portuguese word lists), so existing SNOMED caches and RxNorm databases don't need rebuilding. FHIRsmith now loads only `natural/lib/natural/stemmers`: the package index also loads natural's storage backends, which run dotenv (reading any `.env` in the working directory into the environment, and in natural 8 printing a banner to stdout)
- Development: jest 30 and jest-junit 17, and `npm run dev` uses Node's own `node --watch` in place of nodemon. With these, `npm audit` is clean for the dev tooling too (jest 29 and nodemon brought braces, and jest's coverage tooling sprintf-js, neither of which has a fixed version). The package.json overrides are down to one, js-yaml 4 for @istanbuljs/load-nyc-config, which only affects the dev install; the rest were no longer doing anything
- The PR pipeline fails on high/critical advisories anywhere in the dependency tree, on moderate ones in what ships, and audits a fresh install of the packed package (installed the way users install it, so the repo's overrides don't apply)

### Changed

- The npm audit self-check looks up the latest FHIRsmith release, and only tells the administrator to upgrade when there is a newer release to upgrade to; a server already on the latest release says so instead

### Tx Conformance Statement

FHIRsmith v0.16.0 passed all 3630 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+closure, tests v1.9.6, runner v7.0.1)

## [0.15.1] - 2026-10-15

### Security

- Packages: the SSRF guard on the crawler's outbound requests could be bypassed with an IP address in the URL (`http://127.0.0.1/`, `http://169.254.169.254/`, `http://[::1]/`), because Node makes no DNS lookup for an IP address and the guard only ran there. IP addresses are now checked too

### Added

- Packages: `/packages/npm-check` checks any registry against the npm registry protocol, the way npm clients use it (search by name, package document, version document, tarball), and reports each check with the reason for any failure. In a browser it is a form; otherwise it returns the report as JSON. The checks also run once a day against registry.npmjs.org, and the page says if any fail there. Requests are limited in time and size, may not go to non-public addresses other than loopback (so a server can check itself), and are rate limited per client. `npmCheck` in the packages config sets the limits; `"enabled": false` turns it off
- Packages: npm-protocol test suites that run the same checks against registry.npmjs.org (the control: if npm changes its behaviour, this is where it shows), and against the packages module with known content
- Packages: the package document has npm's `time` (each version's publication date, plus `created` and `modified`)
- Packages: `latest` can be used in place of a version (`/packages/{id}/latest`)
- Packages: `packages/dedupe-versions.js`, a one-off repair for an existing database: removes duplicate id#version rows, rewrites mirror files that don't match the database, and adds the unique index. It needs nothing but Node 24; see Repairing an older database in packages/readme.md

### Changed

- Packages: `GET /packages/{id}/{version}` returns npm's version document (JSON) when the request's `Accept` asks for `application/json` (or `application/vnd.npm.install-v1+json`), and the tarball otherwise. On the npm registry this URL is always the version document, and npm clients and tools that treat this server as an npm registry (including the HL7 Java tools, when they are configured with a server of npm type) ask for it with `Accept: application/json` and then download from `dist.tarball`. But FHIR clients have always downloaded the tarball from this URL - the Java tools without sending an `Accept` header at all, browsers and curl with ones that don't ask for JSON - so the tarball stays the default, and only a request that explicitly asks for JSON gets the document. The risk is a client that downloads the tarball from here while asking for JSON (typically a generic HTTP wrapper that sets `Accept: application/json` on every request). For those, and as a guarantee for the Java tools, a request with a `FHIR-Package-Download` header (any value; the Java PackageClient sends `tarball`) always gets the tarball, whatever its `Accept`. The response carries `Vary: Accept, FHIR-Package-Download` so caches keep the two apart
- Packages: `/packages/-/v1/search` puts the package whose id is the whole search text first, as npm does. `/packages/catalog` is unchanged
- Packages: each id#version is stored once. Simplifier republishes packages that other feeds publish directly, so its copy is a secondary echo: a version already held is not fetched from Simplifier, and a version held only from Simplifier is replaced when it arrives directly from its publisher's feed. A second direct copy from a different GUID is logged as an error and ignored. The database enforces this with a unique index on (Id, Version); on an existing database the server logs a warning until `dedupe-versions.js` has been run
- Packages: package downloads keep the bytes the server sent: a `.tgz` labelled `Content-Encoding: gzip` is no longer unzipped by the HTTP client

### Fixed

- Packages: the tarball served for some versions didn't match the shasum in the package document (46 of 6961 versions on packages2.fhir.org), so npm clients would reject them. Two causes: the same id#version stored twice from different feeds (the document showed one copy's hash, the mirror held the other), and a tarball that failed validation (e.g. a draft flagged `notForPublication`) overwriting the mirror file before it was rejected. The mirror file is now written only after the package has been validated and stored
- Packages: packages from feeds that label `.tgz` files `Content-Encoding: x-gzip` (e.g. doc.mednet.swiss) failed with "incorrect header check"
- Packages: the search, catalog and updates log lines showed `[object Object]` instead of the query
- Packages: the crawler log showed `??` for an item skipped because another feed had it in the same crawl

### Tx Conformance Statement

FHIRsmith v0.15.1 passed all 3630 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+closure, tests v1.9.6, runner v7.0.1)

## [0.15.0] - 2026-10-08

### Added

- Library YAML: a source can give the id prefix for the resources it loads (`npm:hl7.terminology=tho`), so their ids stay the same when sources are added, removed or reordered. Sources without one are numbered, as before. See Resource Ids in tx/README.md
- `CapabilityStatement.software.releaseDate` (and the TerminologyCapabilities equivalent) is the date the running version was released, taken from its heading in CHANGELOG.md, which is now included in the Docker image. A snapshot reports the time the server started
- Registry: the crawler records each server's `software.releaseDate`. The Software page uses it to date software other than FHIRsmith, and FHIRsmith releases (including development builds) that the release list doesn't know about yet

### Changed

- **Breaking - resource ids:** every CodeSystem, ValueSet and ConceptMap is served with an id in the id space of its source - `prefix-id`, e.g. `CodeSystem/tho-v3-ActCode` - and the FHIR core package each endpoint loads uses `core` (`CodeSystem/core-administrative-gender`). An unprefixed id is not found by read or by any `[type]/[id]/$operation`. Library CodeSystems used to keep the ids they had in their packages (ValueSets and ConceptMaps were already numbered), and so could clash with the endpoint's core CodeSystems
- THO overrides the FHIR core packages the same way the Java validator does: where hl7.terminology has a url, the core package's CodeSystems, ValueSets and ConceptMaps with that url are not loaded at all. Older core versions used to stay available by `url|version`, so the server reported versions the validator doesn't know (e.g. v3-MaritalStatus `2018-08-12`). The exception is the R4 v2 tables 0006, 0360 and 0391, which R4 core has in two versions each with the version in the url: those versions stay available, and THO's is the default
- `software.releaseDate` is no longer the time of the request

### Fixed

- Search: two CodeSystems with the same id from different packages (e.g. v3-MaritalStatus from hl7.fhir.r4.core and hl7.terminology) linked to the same resource, and a read of that id always returned the core one
- On the R4 endpoint, a ValueSet asked for without a version (e.g. `http://terminology.hl7.org/ValueSet/v3-MaritalStatus`) was the core package's copy rather than hl7.terminology's

### Tx Conformance Statement

FHIRsmith v0.15.0 passed all 3585 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+closure, tests v1.9.6, runner v7.0.0)

## [0.14.2] - 2026-10-06

### Security

- Dependency updates for published advisories, including axios (several high severity), brace-expansion (denial of service), and http-cache-semantics and @tootallnate/once (removed with the old sqlite3 build chain)

### Added

- OpenAPI descriptions for the package server (/packages), the terminology registry (/tx-reg), the TestReport module (/testing) and the R5 terminology endpoints: each serves `openapi.json`, `openapi.yaml` and an HTML reference at `openapi` (JSON for non-browser clients), linked from the module's pages and advertised in an RFC 8631 `Link` header on every response. The FHIR resource schemas are generated from the FHIR definitions, constrained to what each module accepts
- npm audit self-check: once a day the server checks its installed packages (and FHIRsmith itself) against the npm advisory database - report only, nothing is changed. Findings show as a banner on the home page, in full on the dashboard, and in the log. `npmAudit.enabled` = false turns it off (e.g. for servers with no internet access)
- Registry: new Software page (/tx-reg/software) listing each registered server's software and version, and for FHIRsmith servers, the release date, its age, and how many releases behind it is. The crawler now records `CapabilityStatement.software.version`

### Changed

- Terminology server: contained resources are supported only for ValueSets that contain ValueSets (which `compose.include.valueSet` can import by `#id`). Any other contained resource is rejected (CONTAINED_RESOURCE_NOT_SUPPORTED) wherever the resource comes from; when loading a package, the offending resource is skipped rather than stopping the load
- $validate-code: the `inactive` and `status` output parameters describe the code being returned. In a CodeableConcept where a different coding is inactive, that coding still gets its warning, but the parameters are not set for the returned code
- Registry discovery API follows the tx ecosystem IG: rows carry `fhirVersion` and the IG's security flags (`open`, `token`, ...) alongside the existing security string; candidate lists are only given when `url` is supplied; R-codes (R4, R4B, R5, ...) map to their release versions; and the resolve fallback that returned servers authoritative for a code system but not hosting it has been removed
- The TerminologyCapabilities statement no longer lists expansion parameters the server doesn't act on (`limitedExpansion`, `_incomplete`, `incomplete-ok` and others); `limitedExpansion`/`incomplete-ok` are no longer read, and no longer part of the expansion cache key (they never had any effect)
- TestReport module: a TestReport with contained resources is refused
- Packages and registry page footers say when the crawler last updated the data ("last updated 35 minutes ago"), or "not yet updated" before the first crawl - they used to show a raw `[%crawler-date%]` placeholder
- Packages crawler log: the start time is shown relative ("35 minutes ago") and the duration in seconds; the end time is dropped
- Dependencies: sqlite3 6 (connect-sqlite3 now uses the same sqlite3, which drops the old node-gyp/make-fetch-happen chain), and updates for axios, brace-expansion, moment, ip-address, csv-parse and uuid. The PR build now fails only on high/critical advisories in what ships (`npm audit --omit=dev`)

### Fixed

- $expand: RxNorm expansions that asked for a concept's children failed with `SQLITE_MISUSE`; an over-limit expansion of the whole of RxNorm is now refused before it is built
- $expand: a value set with neither a compose nor an expansion gets a clear error (VALUESET_NO_COMPOSE)
- $validate-code: in a CodeableConcept, the inactive warning names the coding that is actually inactive (it used to name the first coding), and a later active coding no longer hides the warning from an earlier inactive one
- Packages: `/status`, `/stats` and `/search` hung instead of answering (the `/:id` route swallowed them)
- Packages: dependency searches accept `id#version` and `id|version` (as sent by the Java PackageClient) as well as `id@version`; npm search (`/-/v1/search`) honours `text`, `size` and `from`, and accepts the other npm and PackageClient parameters
- XIG: the version shown on the pages

### Tx Conformance Statement

FHIRsmith passed all 3585 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+closure, tests v1.9.6, runner v6.10.4)

## [0.14.1] - 2026-09-29

### Added

- TestReport module: user administration - the administrator (`adminPassword`) manages users at /testing/admin/users, with rights to edit named links and/or delete reports
- TestReport module: named links - test script and participant URLs shown by name, maintained at /testing/admin/links
- TestReport module: the report list shows the test engine, client and server, the number of tests and the run length; a report page shows setup, each test with its operations and assertions, and teardown
- Test reports from the FHIRsmith build name the test modes they ran with

### Changed

- Security: the publisher and testing web pages require a CSRF token on every form post (lusca), a SameSite=Lax session cookie, and a same-origin `Origin` on posts; the session id is regenerated on login
- Security: the publisher rate limits task actions (create, approve, delete, retry) and task output reads, as well as logins
- `server.trustProxy` now defaults to trusting only loopback, link-local and private-network proxies (was `true`, which let anyone reaching the port directly set their own client address and get round the rate limits). See nginx.md - a proxy elsewhere needs to be configured, and the proxy must pass on `Host` or `X-Forwarded-Host`, or form posts are refused
- $expand: the `displayLanguage` expansion parameter is written without spaces (`en,*;q=0`, not `en, *; q=0`)
- $translate: `result` is only true if at least one match is a translation - a `not-related-to` (R4: `disjoint`/`unmatched`) or `noMap` match is still returned, but `result` is false
- SNOMED CT edition names are held in one table (tx/sct/editions.js), used by the provider and the unknown code messages

### Fixed

- $validate-code: when the code is not in the value set, it is looked up in the code system version the value set selects (`compose.include.version`), not the server's default version - so the version and display reported come from the right edition
- $validate-code: the unknown code message named the SNOMED CT test edition as "unknown"; it is now "Test Edition"
- Registry: the SNOMED CT test edition (`http://snomed.info/xsct/31000003106`) is labelled, rather than shown as `??`

### Tx Conformance Statement

FHIRsmith passed all 3585 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+closure, tests v1.9.6, runner v6.10.4)

## [0.14.0] - 2026-09-27

### Added

- New Module: TestReport repository 
- Initial Implementation of $closure
- add support for caching across multiple servers
- better support for web invocation of operations 
- add ECL control panel

### Changed

- improve home page graphs and cache information
- better memory management - prevent an operation running the server out of memory 
- $validate-code: inferSystem is only applied to the code parameter, per its definition - it is ignored for coding and codeableConcept
- $validate-code: a Coding with neither a system nor a code is reported as one problem, not two (Coding_has_no_system_or_code__cannot_validate)
- $subsumes: a missing system (codeA/codeB with no system parameter, or a codingA/codingB with no system) is now 400 with issue code invalid and tx-issue-type invalid-data (was 404/422 not-found), with message id SUBSUMPTION_NO_SYSTEM (shared with the Java terminology service); mismatched codingA/codingB systems use SUBSUMPTION_SYSTEM_MISMATCH
- SNOMED expressions: a refined or conjoined attribute value must be bracketed, per the compositional grammar (405813007=(85562004:272741003=24028007)); the unbracketed form is now rejected, and the renderer emits the brackets (it used to produce expressions other parsers reject)

### Fixed

- Fix processing of sourceScope during $translate operation
- Fix broken links in HTML references (#256)
- Fix bug in concept map conversion 
- Fix issue processing MRCM rules (#287)
- Fix message about depending on a draft resource (add source info)

### Tx Conformance Statement

FHIRsmith passed all 3516 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11+closure, tests v1.9.5

## [v0.13.4] - 2026-09-17

### Changed 

- Clean up TxCaps expansion parameter list

### Fixed 

- Fix performance issue with snomed text search
- clean up release process to avoid version mismatch, and to clean out old dockers

### Tx Conformance Statement

FHIRsmith passed all 3507 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11, tests v1.9.4, runner v6.10.4)

## [v0.13.3] - 2026-09-10

### Fixed

- Fix SNOMED CT display selection on national editions. `_displayRefsetOrder()` knew a display
  language reference set for only six editions (International, US, UK and the test edition);
  every other edition fell through to "the first description marked Preferred in any language
  reference set", which on a multi-language edition means whichever description happened to be
  stored first. The Belgian edition (11000172109) marks a Preferred synonym in Belgian French
  (21000172104) and Belgian Dutch (31000172101) as well as in English, so a request that named
  no `displayLanguage` got French for one concept, Dutch for the next and English for a third.
  Editions not in the table now default to US then GB English, and the $lookup designation
  order ranks the edition's display reference set ahead of "preferred anywhere", so the choice
  no longer depends on import order. An edition with no English language reference set at all
  still falls back to its own preferred synonym. This changes one tx-ecosystem expectation:
  `bugs/sct-display-2` recorded "Counselling" for 409063005 on the International edition, which
  is the GB English preferred term picked only because it is stored before the US one - the same
  concept already expanded as "Counseling". The expectation is now "Counseling".
- Fix the language tag on the display designation in $expand. It was hard-coded to `en-US`
  while its value came from the edition display, so on a multi-language edition a French or
  Dutch term was published as English - which put it in an implementation guide's English
  display column and made the real French designation read as a duplicate of it.

### Tx Conformance Statement

FHIRsmith passed all 3507 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11, tests v1.9.5-SNAPSHOT, runner v6.10.4

## [v0.13.2] - 2026-09-05

### Added

- Add support for publishLibrarySource
- 
### Fixed

- Fix error in Snomed CT and ICD-11 where normal form difference and case difference being conflated 
- Fix error in mime-type subsumption analysis 
- adjust mime type validation to not be case sensitive

### Tx Conformance Statement

FHIRsmith passed all 3507 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11, tests v1.9.5-SNAPSHOT, runner v6.10.4)

## [v0.13.1] - 2026-09-05

### Fixed 

- Error in ICD-11 provider that made the version page not show 

### Tx Conformance Statement

FHIRsmith passed all 3489 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11, tests v1.9.4, runner v6.10.4)

## [v0.13.0] - 2026-09-04

### Added

- ICD-11 support, in three parts. `tx/importers/import-icd11.js` builds a SQLite database from
  the WHO ICD-API - 110,441 concepts across MMS, ICF and the Foundation for the 2026-01 release,
  in every language the API advertises. The native API is the content source because it is the
  only one that can enumerate the classification: the FHIR endpoint exposes no all-codes value
  set, accepts no client-supplied value sets, and its 28 top-level entities report no parent, so
  nothing there tells a client what the roots are. `tx/importers/export-icd11-codesystem.js`
  writes the content back out as FHIR CodeSystems, language supplements and the 25,354
  postcoordination scale ValueSets, optionally as a FHIR NPM package. `tx/cs/cs-icd11.js` is the
  provider; it is a skeleton at this point - metadata, code location, displays and definitions
  work, while designations, properties, extendLookup, filters, iteration, subsumption and
  postcoordinated expressions are still to come. The `icd-11` suite from the tx-ecosystem IG is
  the specification for the rest of it. Postcoordinated expressions now work:
  `tx/cs/icd11-expressions.js` parses the short-code, entity-uri and ICF dotted forms,
  binds each value to the axis it belongs on, and renders the expression back. The binding
  rule is that an axis not yet carrying a value is preferred over one that is, and required
  axes come before WHO's declaration order - which is what keeps the two values of
  1D01.0Y/1G41/1G40 on the two axes a coder meant them for instead of coalescing them onto
  the first, and what stops a repeated value being silently dropped. `&` asserts that what
  follows is a value on an axis of the stem, so a value on none of them is an error that
  names the axes; `/` asserts only cluster membership, so a member that fits an unfilled
  axis is taken as a value and one that does not starts a new stem. The provider also now
  answers `concept is-a` / `descendent-of` filters and text search, iterates children and
  roots, tests subsumption, and builds the 25,354 postcoordination scale value sets on
  demand from the database rather than shipping them

### Changed

- The tx test runner now names its own output folder (`fhirsmith`) and labels each pass (`r4`,
  `r5`, `r5-cached`), so the three passes stop writing over each other's expected/actual files.
  It also passes its mode set to the validator, which was previously falling back to its own
  default - one that does not include `icd-11`, so every icd-11 test came back "n/a" and was
  counted as a failure. Needs validator 6.10.5 and validator-wrapper 1.4
- The R5 -> R4 cross-version conversion dropped `ValueSet.compose.property` - the element a
  client uses to say which properties it wants back in an expansion. R4 and R3 have nowhere to
  put it, so it now travels as
  `http://hl7.org/fhir/5.0/StructureDefinition/extension-ValueSet.compose.property` (the same
  extension the Java convertors use) and is read back on the way up, with the extension removed
  so it does not show up twice. Before this, an R4 client that asked for properties got an
  expansion without them
- Every OperationOutcome the server emits now carries `details.text` and a tx-issue-type
  coding in `details.coding`. `diagnostics` is stripped outright by the test harness, so
  anything a client needs had to stop living *only* there -- it is still sent, and is still
  the right place for server-specific detail: the four (in fact nine) private
  `operationOutcome()` helpers that built `{severity, code, diagnostics}` by hand now all
  delegate to `buildOperationOutcome()` in `tx/library/operation-outcome.js`, and
  `Issue.asIssue()` falls back to a tx-issue-type derived from the FHIR issue type when an
  Issue does not name one, so the guarantee holds without revisiting all ~170 Issue
  construction sites. An informational issue that is not about a code or a value set -- the
  server banner -- gets text but no coding, since it is not a tx issue

### Fixed

- The exclude branch of `$expand` called `searchFilter(filter, prep, true)` -- the first two
  arguments the wrong way round, so a provider that implements a text search would have been
  handed the filter where it expected its own filter context. The other three call sites,
  and the declared signature, are `(filterContext, filter, sort)`
- `$lookup` reported a code that is not in the code system as `not-found`; the code system
  was found, so it is `invalid-code`, which is what the other 62 unknown-code expectations
  in the tx-ecosystem suite assert
- `$lookup`'s two top-level catch blocks put `Issue.issueCode` -- a tx-issue-type -- into
  `OperationOutcome.issue.code`, which takes a FHIR issue type. Two conventions were in use:
  an `Issue` carries the FHIR issue type in `cause` and the tx-issue-type in `issueCode`,
  while a plain Error tagged by its thrower carries the FHIR issue type in `issueCode` and
  the tx-issue-type in `txIssueType`. Every catch block now goes through
  `outcomeFromError()`, which is the one place that knows about both

### Tx Conformance Statement

FHIRsmith passed all 3489 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed+mimetypes+icd-11, tests v1.9.4, runner v6.10.4)

## [v0.12.0] - 2026-08-27

### Added

- `$cache-control?mode=check`: ask the server whether a cache-id is still alive. The check is
  also a keepalive - it resets the cache's idle clock - because a client whose own local cache is
  absorbing the work is invisible to the server, and its cache would otherwise time out mid-job.
  An unknown id answers 200 with `valid` = false (not 404), so a client can tell "the server says
  my cache is gone" from "I could not reach the server"; a live cache also reports `sealed`,
  `resource-count`, `idle` and the server's idle timeout, so a client can work out how often to
  check instead of guessing
- Cache tombstones: the server now records why a cache-id it issued stopped existing - closed by
  the client, expired after N minutes idle, or cleared with everything else - and says which in
  the error, with the timings. New `CACHE_ID_CLOSED`, `CACHE_ID_EXPIRED` and `CACHE_ID_CLEARED`
  messages; `CACHE_ID_UNKNOWN` now means "never issued here", and says that a cache-id is only
  valid on the server instance and endpoint that issued it (#279)
- SNOMED CT: MRCM validation of postcoordinated expressions - attribute domain (including the
  lateralizable body structure rule), range (evaluated as ECL, or as a concrete-value range such
  as `dec(>#0..)`), cardinality and grouping. A constraint that cannot be resolved leaves the
  value unchecked rather than rejecting it. The MRCM and lateralizable reference sets are now
  included in the test SNOMED distribution
- `$translate`: R4 parameter names are accepted as aliases for the R5 ones (`source`/`target` for
  the scopes, `targetsystem`, `targetcode`), and R4's `reverse` parameter now does literally what
  it says - swaps the source and target sides once the parameters are read - while remaining an
  error in R5+, which names the target concept directly instead
- `$translate`: reverse translation by naming the target concept (`targetCode`, `targetCoding`,
  `targetCodeableConcept`), with the source system saying which system the answers come from
- `$translate`: `ConceptMap.group.element.comment` is read from R6 resources and from the
  cross-version extension on R5 ones, so a preadopted R5 map and a native R6 map behave the same
- `$translate`: `originMap` names where a chain of maps started, with every other map consulted
  along the way reported as a `used-conceptmap`; `group.unmapped` is applied per group, so a
  mapping in one group no longer suppresses another group's fallback
- Persistent usage statistics: request counts per module, endpoint and operation are written to a
  SQLite database every `intervalMinutes`, with both the interval count and the all-time total, so
  they survive restarts and upgrades. New optional `stats` config block (#255)
- Support for `ValueSet.compose.property` (R6): a value set can name the properties to return in
  its own expansion, rather than leaving it to the request
- Publisher: input validation for GitHub owner and repository, git branch, package id and version -
  enforced on the server, with matching patterns on the form so the browser objects first
- Publisher: `large-file-archive` config setting - files the IG Publisher leaves in the web output
  that are too big for GitHub (>100MB) are moved aside for GitHub-hosted websites, instead of
  leaving the push to fail

### Changed

- `tx/params.js`: parameter names are now interpreted in exactly one place (`seeParameter`), used
  by both the request `Parameters` resource and the `valueset-expansion-parameter` extension. A
  parameter from the request always wins over one embedded in a ValueSet's expansion parameters;
  accumulating parameters (version rules, designations, properties, supplements) still add
- An inactive display is now governed by `lenient-display-validation` like every other display
  check - a warning (and `result` = true) when lenient, an error when not - rather than always
  being a warning. The display is a designation of the concept, just not a current one
- tx.fhir.org now loads `fhir.tx.support` rather than `fhir.tx.support.r4`

### Fixed

- The XML parser could be made to loop forever, which on a single-threaded server means the
  process stops answering anything at all - not just the request that carried the input. Several
  scans used `indexOf` without checking for -1 and assigned the result to the cursor, sending it
  backwards; `<ValueSet><x bare></x></ValueSet>` was enough, as was any `<!DOCTYPE` or an
  unterminated comment. The parser has been rewritten to be total: every delimiter search fails
  loudly, every loop asserts that it consumed input, nesting past 1000 elements is an error rather
  than a stack overflow, and a document type declaration is refused outright (FHIR XML has no DTD,
  and accepting one is how a parser ends up expanding entities on someone else's behalf).
  Malformed documents now produce a positioned parse error
- SNOMED CT: normalising an expression discarded a primitive concept's defining attributes, so
  real subsumption answers were lost. A primitive's definition is necessary but not sufficient, so
  the concept itself must not be replaced by it - but its attributes are still entailed:
  `4846001 |Anicteric viral hepatitis|` is primitive and carries an inferred
  `363698007 |Finding site| = 10200004 |Liver structure|`, so `64572001:{363698007=10200004}`
  really does subsume it, and the server said not-subsumed. The attributes are now added
  alongside the concept, which keeps the other direction sound - the primitive stays in the focus
  as an atom nothing else can match, so its conditions never become sufficient and nothing is
  reported equivalent to it. Read from the concept's relationships at query time rather than from
  the stored normal form, so existing caches need no rebuild
- IETF language codes (`urn:ietf:bcp:47`) are validated properly. Four things were wrong, all
  visible only through the code system: the registry writes private-use allocations as ranges
  (`QM..QZ`, `Qaaa..Qabx`, `qaa..qtz`, `XA..XZ`) and those were stored as literal keys nobody
  could ever look up, so every code inside them read as unregistered while singly-allocated `AA`
  worked; the 26 grandfathered tags were skipped at load, so registered tags like `i-klingon`
  were rejected; a variant was never checked against the registry at all, so `en-abcdef` parsed
  happily; and the registry's `Prefix` field - its only statement about which subtags may go
  together - was ignored, so `en-cmn` passed even though `cmn` may only follow `zh`. Tags are
  also matched case-insensitively now, per BCP 47 §2.1.1, so `en-us` is accepted as a way of
  writing `en-US`. The stricter checks are options on the parser, applied by the code system;
  Accept-Language parsing is deliberately left as it was. Redundant registry entries such as
  `zh-Hans` still decompose into language plus script rather than being matched whole
- Language codes gained `=` filters on `language`, `script` and `region`, and three of the
  combinations can now be expanded. The BCP 47 grammar is unbounded, so an expansion is only
  possible where fixing part of a tag leaves a finite list of registry entries to vary: a fixed
  language gives every region plus the bare language (344 codes), a fixed region gives every
  language with it (8787, so too-costly unless paged), and language and region together give
  every script plus the tag with none (275). Anything else - a script on its own, a language with
  a script, an `exists` filter - answers 422 rather than pretending, and `filterMore` throws
  rather than returning false so a mistake cannot surface as an empty expansion that reads like
  "there are none". Every one of these is marked unclosed, since a variant, extension or
  private-use subtag can always be added. A filter value that is not a registered subtag of the
  right kind is refused when the filter is built, rather than silently selecting nothing
- `$subsumes` works for language codes, where it used to answer `not-subsumed` for everything
  behind a comment reading "No subsumption in language codes". A tag is a set of named
  components rather than an ordered path, so one tag subsumes another when it states a subset of
  what the other states and the languages match: `en` subsumes `en-US`, `zh` subsumes
  `zh-Hans-CN`, `de` subsumes `de-1901`. `en-US` subsumes `en-Latn-US` too, even though the added
  script sits between the two subtags `en-US` names - that is RFC 4647's extended filtering
  rather than basic filtering, and it is what keeps the relation transitive. Comparison is
  case-insensitive, and a grandfathered tag relates only to itself, having no components to
  compare. Suppress-Script is deliberately not consulted, so `en` subsumes `en-Latn` rather than
  being equivalent to it
- A language code written in the wrong case now comes back with a `normalized-code` and an
  information issue saying so, the way any other case-insensitive code system already behaved -
  `en-us` validates, and the server answers with `en-US`. BCP 47 recommends lower case for the
  language, Titlecase for the script and UPPER CASE for the region; the whole mechanism was
  already in the validator, waiting on the code system to report the canonical spelling of a code
  rather than echoing what the caller wrote
- Validating a language code now says which subtag is wrong and why - "the extLanguage 'cmn' in
  the code 'en-cmn' may only be used with 'zh'" - instead of only "unknown code". The mechanism
  for this already existed in the validator; the language provider had been discarding the reason
- `$subsumes` can now report that it cannot determine the relationship, as a 422 carrying
  `cannot-determine` from the tx-issue-type code system (FHIR-58748). There is no outcome code
  meaning "unknown", so a server that cannot decide has no honest answer to give and must report
  an error; answering `not-subsumed` asserts something it has not established. The condition is
  real in more than one code system, so the error is raised through one shared helper
  (`cannotDetermineSubsumption`)
- Media types: subsumption is only decided on parameters the server understands - `charset`,
  `format`, `delsp` and `version`. Reasoning that a parameter narrows the type, and that two of
  its values exclude one another, are properties of that parameter's definition, and neither can
  be asserted for one the server has never seen: `text/plain` vs `text/plain; foo=bar` might be
  subsumption or might be the same thing. Where an unknown parameter is what the two codes differ
  in, the answer is now cannot-determine. A parameter carried identically by both codes cannot
  affect the relationship and is ignored, so it does not trigger a decline, and a type or subtype
  mismatch stays decidable whatever parameters are present. `boundary` and `profile` are
  deliberately excluded from the understood list: a differing boundary does not narrow anything
  (two multipart bodies with different boundaries are the same media type) and profile values can
  be hierarchical, so neither can be judged by comparing values

- SNOMED CT: `$subsumes` no longer answers `not-subsumed` when it has not established it. Comparing
  normal forms is sound when it succeeds and not when it fails: SNOMED's OWL axiom reference set
  carries general concept inclusions and property chains whose entailments are baked into the
  distributed inferred relationships for precoordinated concepts, but a postcoordinated expression
  is one the classifier never saw, so they are not available for it. Where either code is an
  expression and no relationship follows structurally, the server now returns a 422 rather than
  claiming there is none - the claim would be the one that wrongly drops a code out of a cohort,
  and `$subsumes` has no outcome code meaning "unknown". Two plain concepts are unaffected: there
  the transitive closure comes from the classifier's own output and all four outcomes are sound

- SNOMED CT: the MRCM `grouped` flag was parsed into the attribute domain rules and then never
  read, so an attribute the concept model requires to be in a relationship group could be written
  outside one and pass validation - `40468003:363698007=10200004` was accepted even though
  `363698007 |Finding site|` is grouped and the expression is not classifiable. It is now
  enforced, for expressions wherever they appear ($validate-code, $lookup and $subsumes all
  validate through the same path), and the message names the attribute and shows the corrected
  form. Attributes the MRCM marks as ungrouped, such as `272741003 |Laterality|`, are unaffected:
  the flag is read from the concept model rather than every brace-less refinement being rejected.
  SNOMED's postcoordination guide treats the ungrouped form as Close To User Form and defines a
  transformation to the classifiable form; that transformation is not implemented, so the
  expression is rejected rather than silently repaired
- Publisher: with no `sessionSecret` configured, the session middleware fell back to a constant
  written into the source. In an open-source project that is a published signing key - anyone
  could mint themselves an admin session on any deployment that had missed the setting, and
  nothing about the server would look wrong. The fallback is now a random secret plus a warning,
  which fails safe: logins simply do not survive a restart. Session cookies are also marked
  `Secure` by default now (set `modules.publisher.cookieSecure` false to run over plain HTTP),
  and `POST /login` is rate limited - it is the one unauthenticated route that runs bcrypt, and
  bcrypt holds a libuv threadpool thread for ~100ms, so unlimited attempts stall the server's
  file I/O as well as inviting guessing
- Publisher: twenty more values reached the task, history and admin pages unescaped -
  `npm_package_id`, `version`, `status`, `user_name`, `website_name`, `local_folder`,
  `failure_reason`, the task log messages, and the user and website names on the admin pages.
  Most are constrained elsewhere, but `failure_reason` and the log messages carry build output
  from the IG being published, which is not. The earlier fix covered `github_org`, `github_repo`
  and `git_branch` only; output escaping is the boundary that has to be complete to be worth
  anything
- The static file handler for `server.webBase` built its filename with `path.join(webBase, req.path)`
  and no containment check, so a literal `..` in the request path walked straight out of the
  directory: `GET /../../etc/passwd` read any file the server user could read. (The encoded forms
  never worked - Express does not decode `req.path` - and a proxy in front normalises `..` away,
  which is why this survived.) Paths are now resolved and required to stay inside the configured
  directory, in `library/path-safety.js` so the rule is testable and reusable; a request that
  escapes falls through to the next handler instead of being served
- `POST /packages/crawl` triggered a full registry crawl for anyone who asked. It now requires a
  shared secret, `modules.packages.crawlToken`, in an `x-crawl-token` header, compared in constant
  time. With no token configured the endpoint is disabled rather than open: an administrative
  trigger that silently defaults to unauthenticated is how a deployment ends up exposed with
  nothing about it looking wrong. The scheduled crawler is unaffected

- `CodeSystem.concept` and `ValueSet.expansion.contains` nest without limit in FHIR, and both are
  walked recursively in a dozen places - the expansion map, the concept counts, the renderer, the
  expander's index, the R5-to-R4 converter. A resource of a couple of hundred KB could nest deeply
  enough to exhaust the JS stack, and hardening those walkers one at a time would not have been
  enough anyway: `JSON.stringify` itself, which we do not control, overflows at a nesting depth of
  about 1800 on node 22, so a deep enough resource could not be serialised even if every walker
  were iterative. Nesting is now bounded once, at construction, at 100 levels - far past SNOMED
  CT's ~30 or LOINC's ~10, and well clear of anything that breaks - which makes every walker safe
  by construction, including ones not yet written. The bounding walk is iterative and doubles as
  the concept count, so the tree is still traversed only once, and an over-nested resource comes
  back as a 400 rather than a 500

- Publisher: the task output page wrote `github_org`, `github_repo` and `git_branch` into the HTML
  without escaping. The first two are constrained to letters, digits and punctuation, but a branch
  name was only checked against git's own rules, which say nothing about markup - so a branch
  called `<script>...</script>` was stored XSS on a page that needs no login to read. The fields
  are escaped now, and a branch name carrying `< > " ' &` is refused at the boundary as well

- `$expand`: `status` was lost from imported property declarations, and a concept carrying the
  same property more than once had the repeats collapsed to a single value
- Expansion properties are de-duplicated when they arrive from more than one place (the request,
  an expansion parameter extension, `compose.property`) - a repeat emitted the property twice and
  changed the cache key
- `no-cache=true` never busted the cache: the parameter wrote `uid`, which nothing read, instead of
  the field the cache key hashes
- Boolean parameters passed as strings (as they always are on a GET) are now accepted, which
  revives five parameters that were dead on GET requests
- `$subsumes`: an unknown `codeA`/`codeB` returned a bare OperationOutcome - no
  `operationoutcome-message-id` extension and no `tx-issue-type#invalid-code` detail code - so
  clients could not tell what kind of failure it was. It now reports the same issue that
  `$validate-code` does for an unknown code
- SNOMED CT import did not record definition status, so every concept looked fully defined. A
  normal form was then generated for concepts that have no definition to expand, and the result
  was stored unparseable - which made `$subsumes` fail with a 500 for any post-coordinated
  expression. **Caches built by the affected importer have to be rebuilt**
- SNOMED CT `isPrimitive` tested bit 0 of the concept flags, which is part of the status, instead
  of the primitive bit
- A concept's own stored normal form was run through the MRCM postcoordination checks when it was
  read back. Those rules are about expressions a client sends, not about precoordinated content,
  and they rejected the normal form of any concept defined with a precoordinated-only attribute
- The expression parser did not resolve attribute names to concept references, so refinements were
  compared by reference in one direction and by code in the other. Subsumption between two refined
  expressions could come out true one way and false the other
- Subsumption checked each refinement group against only the first group whose attribute names
  lined up. Where several groups share attribute names, the answer depended on the order the
  groups happened to be in after normalisation
- `$subsumes` reported an unexpected error in `diagnostics`, which the test runner strips from
  every issue it compares, so a failing test showed nothing but `severity`/`code`. The message now
  goes in `details.text` (the same helper elsewhere in the server has the same problem)
- `$subsumes` ignored a front-loaded cache on a GET: it only looked for `tx-resource` and the
  cache-id when the request had a Parameters body, so a client that put its code systems in a
  server-side cache and sent the id in `X-Cache-Id` got "could not be found" for every one of
  them
- `$subsumes` reported an unknown code against `codeA`/`codeB` in `expression` even when the code
  came in as `codingA`/`codingB`

### Changed

- `$subsumes` on UCUM now answers `equivalent` for two different codes that mean the same unit -
  `1/min` and `min-1`, `N` and `kg.m/s2`, `mg{total}` and `mg`. UCUM still has no hierarchy, so
  nothing ever subsumes anything; this compares the canonical *form* (which carries the conversion
  factor), not the canonical units, so `m` and `cm` remain distinct rather than collapsing onto
  their shared canonical unit
- `$subsumes` on LOINC is implemented against the multiaxial hierarchy. The importer already
  builds a full transitive closure from `PATH_TO_ROOT` in ComponentHierarchyBySystem - the same
  table the `is-a` / `descendent-of` filters use - so subsumption and expansion now agree.
  Relationships run Part-to-Part and Part-to-code, so two LOINC codes still never subsume each
  other
- Mime types support a `base` filter, taking either `type` or `type/subtype`, which selects the
  codes consistent with it - parameters on the code are ignored, so `text/plain; charset=utf-8`
  matches a base of `text` and of `text/plain`. Media types cannot be enumerated, so the filter
  validates a code rather than expanding; a value carrying parameters, a wildcard, or anything
  that is not a type or type/subtype is rejected
- A `registered = true` mime type filter can be expanded: the IANA registry is a finite list, so
  the expander walks it, and the expansion is marked `valueset-unclosed` because every registered
  type also has unboundedly many parameterised forms that belong to the value set. A second filter
  in the same include still narrows it, so `registered = true` + `base = text/plain` expands to
  one code
- Everything else that cannot be enumerated - the whole code system, a `base` filter on its own,
  `registered = false` - answers 422 `not-supported` with `CODESYSTEM_NOT_ENUMERABLE`, the same as
  HGVS, instead of the 500 exception a filter used to raise. Expanding every registered media type
  at once is a couple of thousand codes, so without a `count` it answers `too-costly` like any
  other oversized expansion
- Mime types support a `registered` filter (`true`/`false`), testing whether a media type is in
  the IANA registry. The provider downloads
  https://www.iana.org/assignments/media-types/media-types.xml into the terminology cache at
  startup and keeps only the names; a failed download falls back to the cached copy, and if there
  is no copy at all, using the filter reports that rather than answering. The download is written
  to a temporary file and only replaces the cached copy once it has parsed, so a truncated
  transfer cannot leave behind a registry that looks valid but is short
- `$subsumes` on mime types understands parameters. A parameter narrows the media type, so
  `text/plain` subsumes `text/plain; charset=utf-8`, and two spellings of the same type are
  equivalent - type, subtype and parameter names are matched case-insensitively, as are charset
  values, and quoted values are unquoted. Type and subtype themselves still have no hierarchy,
  so a structured syntax suffix does not make `application/fhir+xml` a kind of `application/xml`
- **Breaking (LOINC import):** the accessory files are now required, not optional. An import
  missing ComponentHierarchyBySystem previously succeeded and produced a cache with an empty
  closure, so the server answered `not-subsumed` to everything with no way to tell that apart
  from a real answer; the same argument applies to the part links and answer lists. Only the
  linguistic variants stay optional, since a main-only import is a reasonable thing to want and
  their absence costs designations rather than correctness

- The mime type tests are their own test mode (`mimetypes`) rather than part of `general`, and
  FHIRsmith's test run declares it. fhir-core gains it in all four places the mode set is
  declared: the runner default (`TxTestHTTPHandler`) and the local and external terminology
  service test runs, which will be red until tx-dev implements the filters

### Removed

- `POST /packages/update-package`, along with `forceUpdatePackage` and
  `deleteVersionsByIdVersion`. Its authentication was conditional on `updateToken`, which was set
  in no configuration file and not even mentioned in the template, so in practice the endpoint let
  anyone hand the server a URL to fetch and store - server-side request forgery against anything
  the host can reach, and a write into the package registry. It existed to push out a corrected
  package after a bad publish; that is rare enough to do by hand

### Tx Conformance Statement

FHIRsmith passed all 2822 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.3, runner v6.10.3)

## [v0.11.2] - 2026-08-12

### Fixed

- Update snomed test content

### Fixed

- Fix snomed designation handling for languages
- Fix for SSRF protection in the validator- 

### Tx Conformance Statement

FHIRsmith passed all 2729 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.3, runner v6.10.1)

## [v0.11.1] - 2026-07-30

### Added

- Cooperative yielding for long terminology operations: after every 25ms of continuous compute the
  operation yields the event loop (`checkAndYield`), so a heavy $expand can no longer stall every
  other request on the server. Operations whose client has disconnected are aborted at their next
  yield point instead of computing a response nobody will read
- The operation time limit is now configurable (`operationTimeLimit`, seconds) and defaults to 20s
  (below common client timeouts, so clients see the too-costly OperationOutcome rather than a
  socket timeout), and is measured against compute time consumed rather than wall-clock, so
  concurrent operations time-sharing the event loop don't abort each other
- The Node Blocking chart on the status page now shows the worst single event-loop stall per
  window as well as the mean

### Fixed

- fix whole-code-system SNOMED CT expansions blocking the server for 30 seconds and then failing:
  the hierarchy walk read a non-existent `.code` property, so every concept was treated as a
  duplicate of the first and no expansion size guard could ever stop the walk. This is what caused
  the rash of client timeouts on tx.fhir.org after the 0.11.0 upgrade
- the hierarchy walk now visits each concept once rather than once per path to it (SNOMED CT is a
  poly-hierarchy: the old walk made ~15.8M visits for ~520k concepts)
- restore the up-front too-costly refusal for expansions that cannot fit the expansion limit (the
  totalCount size guard was silently dead - method read as a property); expansions with a
  count/offset window inside the limit still succeed as partial, unclosed expansions
- re-enable the CPT 1000-code expansion cap (same method-read-as-property bug)
- fix parameter misalignment in the no-details expansion path (19 arguments passed to a
  20-parameter function)

### Tx Conformance Statement

FHIRsmith passed all 2729 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.2, runner v6.9.12)

## [v0.11.0] - 2026-07-30

### Added

- Upgrade the tx registry module to support exclusions and languages
- Add support for sealed caches 

### Changed

- rework caching
- Remember filter analysis on cached value sets 
- Improved Rendering for CodeSystem and ValueSets
- Update ECL & tests given ECL functionality confirmations
- Update snomed subset from test IG
- improved error when multiple cache-id headers passed to the server
- fix slow crawling for FHIRsmith servers by the tx registry
- make tx search page size default to 1000 for json/xml and leave it at 20 for html
- rework batch processing for caches

### Fixed

- Report the FIRST matching coding, not the last, and only one message about status
- rework how expansions on complex codesystems are handled
- better handling of expansions on grammar based systems
- (SNOMED CT) consistent use of designations
- give preferredForLanguage a display in expansions
- fix various ECL processing bugs
- fix precedence order problem loading THO content after core content
- fix links in metadata statements 
- fix unhandled promises 
- fix handling of properties in R4 expansions
- fix bug validating codes from erroneously coded R4 v2 tables
 
### Tx Conformance Statement

FHIRsmith passed all 2729 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.2, runner v6.9.12

## [v0.10.1] - 2026-06-27

### Fixed

- Terminology: the version-less value set lookup now resolves to the latest version when several versions of the same value set are present (e.g. VSAC date versions), instead of an arbitrary one determined by database row order
- Rendering: fixed value set links in `renderLinkComma` (read the resolver's `description`/`link` fields and fall back to the raw URI)

### Tx Conformance Statement

FHIRsmith passed all 2503 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.11)

## [v0.10.0] - 2026-06-27

### Added

- Publisher: track the IG Publisher version used for each task, and show it on the tasks list and task detail pages
- Packages: new `POST /packages/update-package` endpoint to force-refresh specific packages in the registry, bypassing the feed crawler's de-duplication (used to push out a corrected package after a bad publish)
- Publisher: automatically update SUSHI to the latest release before each draft build and publication run, installed into a FHIRsmith-owned prefix so it needs no root privileges

### Changed

- Rebuilt how caching works (see the tools IG for documentation)
- Renamed the compare worker/operation

### Fixed

- Publisher: the publication run now verifies that the package about to be published is a real publication build (not a draft) before committing it to the web tree, so a failed publication build can no longer silently ship a `notForPublication` draft package
- Packages: the crawler now rejects any package flagged `notForPublication` at ingest, instead of only checking the feed entry
- Registry: better handling of versions on manual queries against the external registry
- Fixed handling of the cache-control header
- Corrections to generated test cases

### Security

- SSRF protection: outbound fetches in the packages and registry crawlers now reject any host that resolves to a non-public address (private, loopback, link-local including cloud-metadata, CGNAT, unique-local, etc.). Enforced at connection time, so it also covers redirect targets and DNS rebinding, and prevents leaking registry API keys to a redirected host
- Path-injection hardening: local-file feed reads in the packages crawler are confined to explicitly-allowed directories; the `update-package` endpoint only accepts http(s) URLs
- Dependency updates (npm audit)

### Tx Conformance Statement

FHIRsmith passed all 2503 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.11)

## [v0.9.7] - 2026-06-12

### Added

- Support for tx modele to load resources directly 
- Missing overwork protection processing ECL

### Fixed

- Fix bug validating secondary displays across languages
- Fix CORS issue (double headers)
- Fix czech code in snomed import
- Many minor validation fixes
- ECL processing bugs
- Publishing: better logging, and fix timeout & restart error

### Tx Conformance Statement

FHIRsmith passed all 2503 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.10)

## [v0.9.6] - 2026-05-21

### Added

- increase timeout when publishing IGs (for US Core)

### Fixed

- Replace re2-wasm with re2js in library/regex-utilities.js to eliminate the underlying WASM-heap leak
- Fix async problem loading OMOP
- Fix memory leaks
- Don't leak database connections

### Tx Conformance Statement

FHIRsmith passed all 1649 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.7)

## [v0.9.5] - 2026-05-16

### Fixed

- Workaround for memory leak in re2-wasm library that reduces it's severity
- Replace re2-wasm with re2js in library/regex-utilities.js to eliminate the underlying WASM-heap leak

### Tx Conformance Statement

FHIRsmith passed all 1649 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.7)

## [v0.9.4] - 2026-05-01

### Added

- Draft MCP specification from Ontoserver

### Changed

- Update Danish SNOMED CT Extension to 2026-03-31 version.

### Fixed

- fix problem with version specific code system resolution
- fix hgvs handling of error response
- update NPM dependencies

### Tx Conformance Statement

FHIRsmith passed all 1649 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.7)

## [v0.9.3] - 2026-04-10

### Added

- Add support for handling contained value sets
- Add beta support for ECL

### Changed

- Bump vsac fetch to 1000 and improve history presentation

### Fixed

- Fix count on empty value set

### Tx Conformance Statement

FHIRsmith passed all 1651 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.6)

## [v0.9.2] - 2026-04-14

### Fixed

- Improve VSAC logging
- Fix SCT import to handle SCT DK

### Tx Conformance Statement

FHIRsmith passed all 1578 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.6)

## [v0.9.1] - 2026-04-10

### Added

- TX: Add support for child-of filters

### Changed

- TX: increase vsac timeout

### Fixed

- Tidy up dashboard
- TX: fix bug listing versions when validating
- Fix support for child-of in R4/R3

### Tx Conformance Statement

FHIRsmith passed all 1578 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.5)

## [v0.9.0] - 2026-04-09

### Added

- TX: VSAC upgrade to pick up more changes
- TX: add definition of $related operation to CapabilityStatement

### Changed

- TX: Deal with regex Denial of Service Issue
- TX: improve fragment handling in extensions per TI decision 
- TX: Reduce snomed loaded versions - have already moved to affiliate managed servers
- TX: fix bug handling excluded concepts using a filter
- improve dashboard template
 
### Fixed

- Update dependencies for security fixes
- TX: fix error in SNOMED translate for implicit concept maps
- TX: Fix OCL cache invalidation and case-insensitive concept lookups
- Publisher: fix handling of web templates folder
- Publisher: fix webtemplates table headings

### Tx Conformance Statement

FHIRsmith passed all 1578 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.5)

## [v0.8.6] - 2026-04-06

### Added

- TX: Full support for $related operation
- Add sponsor message to footer on all pages

### Changed

- TX: Improve $expand efficiency slightly
- Rework logging for efficiency and configurability
- TX: Try to make the server more resistant to running out of memory and dying
- Improve memory reporting on dashboard and home pages
- improve metadata display for resources

### Fixed

- Fix up tx test version to be correct in capabilities statement
- Fix security warning

### Tx Conformance Statement

FHIRsmith passed all 1497 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.4)

## [v0.8.5] - 2026-04-02

### Added

- Add support for webSource extension
- Add support for SCT filter in (codes)

### Changed

- Upgrade LOINC to 2.82
- Improve resource rendering -copy button + link

### Fixed

- Add missing code systems from search

### Tx Conformance Statement

FHIRsmith passed all 1497 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.4)

## [v0.8.4] - 2026-04-01

### Added

- add .npmrc to defend against supply chain attacks

### Changed

- Rework extension handling to make sure uzbek loinc works - load supplements from store

### Fixed

- tx/expand: fix for bug where filter array is present but empty
- tx/SCT: support filters generalizes and child-of
- tx/SCT: fix bug evaluating property filters
- Fix version conversion issues

### Tx Conformance Statement

FHIRsmith passed all 1497 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.4)

## [v0.8.3] - 2026-03-31

### Changed

- More dashboard improvements
- Packages: Allow javascript in the pubpack
- Publisher: Show username on publisher page
- Publisher: Allow non-admin users to delete non-approved tasks

### Fixed

- Publisher: fix task logging
- SHL: path fixes

### Tx Conformance Statement

FHIRsmith passed all 1497 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.4)

## [v0.8.2] - 2026-03-29

### Added

- Support for implicit snomed concept maps

### Changed

- Reverse the [interpretation of RxNorm [rel] and [rela] value sets](https://chat.fhir.org/#narrow/channel/179202-terminology/topic/Inverted.20query.20for.20RELA.20in.20using.20RxNorm.20page/with/582270767)
- Improve modifier extension message
- 
### Fixed

- fix missing files from npm package
- Add missing styles to dashboard
- $translate fixes: don't return duplicate matches, handle R4/R5 issues properly, fix missed comments and products
- fix handling force-value-set version parameter

### Tx Conformance Statement

FHIRsmith passed all 1498 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.4

## [v0.8.0] - 2026-03-27

### Added

- XIG: add JSON and CSV downloads
- TX: Add snomed filter support for inactive, moduleId, and properties

### Changed

- Improve Dashboard Presentation
- Make docker image platform compatible with apple silicon (arm)
- TX: update rxnorm version for tx.fhir.org
- TX: Improve VSAC information page

### Fixed

- XIG: fix valueset source filter
- TX: Fix bug in language processing looking up country codes
- TX: Fix up terminology search for LOINC and generally 
- TX: fix rxnorm property support and search performance
- Publisher: fix status display when building draft IG

### Tx Conformance Statement

FHIRsmith passed all 1498 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.4)

## [v0.7.6] - 2026-03-25

### Added

- Dashboard endpoint (see dashboard.html)
- Initial cs-api documentation

### Changed

- Update package crawler to support archived feed entries

### Fixed

- OCL improvements:
   - Improve multilingual support and caching for non-OCL expansions
   - cache compose instead of pre-built expansions
- Fix ConceptMap rendering
- Ongoing on work on publishing module
- Tidy up tx-reg to prevent hanging

### Tx Conformance Statement

FHIRsmith passed all 1464 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1, runner v6.9.3)

## [v0.7.5] - 2026-03-19

### Changed

- Support ignoring code systems when loading, and ban urn:iso:std:iso:3166#20210120 for tx.fhir.org

### Fixed

- Fix handling of user defined codes for country codes
- Fix version bug when loading supplements
- FHIRsmith passed all 1460 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1-SNAPSHOT, runner v6.9.0)

### Tx Conformance Statement

FHIRsmith passed all 1452 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1-SNAPSHOT, runner v6.9.0)

## [v0.7.4] - 2026-03-19

### Changed

- XIG: show using resource package explicitly
- TX: Check conformance statement production at start up

### Fixed
- TX: Load URI provider on tx.fhir.org
- TX: fix error getting SCT version for html format

### Tx Conformance Statement

FHIRsmith passed all 1452 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1-SNAPSHOT, runner v6.9.0)

## [v0.7.3] - 2026-03-19

### Changed

- Show total memory on home page
- OCL improvements
- Publisher: Allow editing websites
- Publisher: separate out target folder and git folder
- Publisher: use trusted git repo for ig_registry
- Extend XIG for phinvads analysis

### Fixed
- Don't exempt tx/data from npm project
- SNOMED CT fix: align getLanguageCode with mapLanguageCode byte mapping

### Tx Conformance Statement

FHIRsmith passed all 1452 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1-SNAPSHOT, runner v6.9.0)

## [v0.7.2] - 2026-03-16

### Added
- Folders module to support kindling 
- Extension Tracker to support IG Usage Stats

### Changed
- Return valueset-unclosed as valueString instead of valueBoolean

### Fixed
- Imported include excludes were ignored
- expansion.total inconsistent fixed
- $expand filter for SNOMED
- high-severity npm audit vulnerabilities (flatted, liquidjs, minimatch, underscore, fast-xml-parser)
- Showing hostname in all circumstances
- OCL issue: robust hash-based cold cache loading for ValueSet expansions. Ensure cacheKey and fingerprint are used for reliable retrieval and integrity.

### Tx Conformance Statement

FHIRsmith passed all 1452 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1-SNAPSHOT, runner v6.8.2)

## [v0.7.1] - 2026-03-14

### Added
- Add web interface for ConceptMap

### Changed
- Change status out parameter on $validate-code from string -> code

### Fixed
- Fix handling of markdown in release process
- OCL cache fixes
-
### Tx Conformance Statement

FHIRsmith passed all 1452 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1-SNAPSHOT, runner v6.8.2)

## [v0.7.0] - 2026-03-13

### Added
- Add support for serving for OCL TX content (h/t Italo Macêdo from the OCL team)
- Add default configurations (wip)

### Changed
- Make web-crawlers more robust after tx.fhir.org crash
- Don't accept NPM packages that have .js code or install scripts

### Fixed 
- Fix many bugs in expansion and validation for value sets that include two different versions of the same code system
- Fix CodeSystem search on system parameter to reduce user confusion
- Fix CodeSystem search such that default search is without any specified source
- Fix headers sent multiple times error

### Tx Conformance Statement

FHIRsmith passed all 1452 HL7 terminology service tests (modes tx.fhir.org+omop+general+snomed, tests v1.9.1-SNAPSHOT, runner v6.8.2)

## [v0.6.0] - 2026-03-06

### Added
- Add support to packages server for scoped packages
- Add support for exclusions and content tracking in tx-registry
- Add support for serving a host

### Changed
- fix error in SCT expression validation
- fix null error in search
- fix search for code systems with uppercase letters in their name
- rework html interface for CodeSystem and ValueSet
- further work on publisehr

### Tx Conformance Statement

FHIRsmith passed all 1382 HL7 terminology service tests (modes tx.fhir.org,omop,general,snomed, tests v1.9.0, runner v6.8.2)

## [v0.5.6] - 2026-02-26

### Changed
- Added content to TerminologyCapabilities.codeSystem
- fix LOINC list filter handling
- Improve Diagnostic Logging
- Add icd-9-cm parser

### Tx Conformance Statement

FHIRsmith 0.5.5 passed all 1382 HL7 terminology service tests (modes tx.fhir.org,omop,general,snomed, tests v1.9.0, runner v6.8.1)

## [v0.5.5] - 2026-02-26

### Changed
- Fix loading problem for multiple versions of the same code system
- Fix url matching in search to be precise

### Tx Conformance Statement

FHIRsmith 0.5.5 passed all 1382 HL7 terminology service tests (modes tx.fhir.org,omop,general,snomed, tests v1.9.0, runner v6.8.1)

## [v0.5.4] - 2026-02-25

This version requires that you delete all package content from the terminology-cache directly
by hand before running this version.

### Changed
- Improved Problem page
- Ignore system version in VSAC value sets
- Improve value set search
- better handling of code systems without a content property

### Tx Conformance Statement

FHIRsmith 0.5.4 passed all 1382 HL7 terminology service tests (modes tx.fhir.org,omop,general,snomed, tests v1.9.0, runner v6.8.1)

## [v0.5.3] - 2026-02-24

### Added
- Page listing logical problems in terminology definitions

### Changed
- Fixed many bugs identified by usage

### Tx Conformance Statement

FHIRsmith 0.5.1 passed all 1382 HL7 terminology service tests (modes tx.fhir.org,omop,general,snomed, tests v1.9.0, runner v6.8.1)

## [v0.5.1] - 2026-02-20

### Added
- Improved logging of startup conditions and failure

### Changed
- Fixed bad cron scheduled processing in XIG module

### Tx Conformance Statement

FHIRsmith 0.5.1 passed all 1288 HL7 terminology service tests (modes tx.fhir.org,omop,general,snomed, tests v1.9.1-SNAPSHOT, runner v6.8.0)

## [v0.5.2] - 2026-02-20

### Changed
- Fixed bad count reference in XIG

### Tx Conformance Statement

FHIRsmith 0.5.2 passed all 1288 HL7 terminology service tests (modes tx.fhir.org,omop,general,snomed, tests v1.9.1-SNAPSHOT, runner v6.8.0)

## [v0.5.0] - 2026-02-19

### Added
- Prototype Implementation of $related operation

### Changed
- A great deal of QA work preparing the server to run tx.fhir.org, which led to 100s of fixes

### Tx Conformance Statement

FHIRsmith passed all 1288 HL7 terminology service tests (modes tx.fhir.org,omop,general,snomed, tests v1.9.1-SNAPSHOT, runner v6.8.0)

## [v0.4.2] - 2026-02-05
### Changed
- Even More testing the release process; some tidy up to testing data

## [v0.4.1] - 2026-02-05
### Changed
- More testing the release process; some tidy up to testing data

## [v0.4.0] - 2026-02-05
### Changed
- Just testing the release process; some tidy up to testing data

## [v0.3.0] - 2026-02-05
### Added
- Add first draft of publishing engine

### Changed
- Move all runtime files to a data directory, where an environment variable says. Existing configurations MUST change
- Finish porting the terminology server
- Lots of QA related changes, and consistency.

## [v0.2.0] - 2026-01-13
### Added
- port tx.fhir.org to FHIRsmith, and pass all the tests

### Changed
- rework logging, testing, etc infrastructure

## [v0.1.1] - 2025-08-21
### Added
- set up ci and release workflows with Docker
- Add tx-reg implementation

### Changed

- rework logging from scratch 

## [v0.1.0] - 2025-08-20

First Documented Release 

### Added
- SHL Module: Support services for SHL and VHL implementations
- VCL Module: Support services for ValueSet Compose Language 
- XIG Module: The Cross-IG Resource server 
- Packages Modules: The server for packages2.fhir.org/packages 
- Testing Infrastructure
