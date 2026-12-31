'use strict';
// The providers' limits. Nothing in the server configuration sets them: these are the values
// every sqlite-v2 provider runs with (a test may change one for its run).
//
//   maxScanRows       planner estimate of fact rows a request may read (text/regex scans,
//                     relation images, per-candidate probes); beyond it the request is
//                     too-costly before any work is done. 5,000,000.
//
// Response sizes are upstream's (expand.js limitCount): a provider-selected page is added
// through the same includeCode as every other code. Totals come from set cardinalities and
// pages are by position (cs-api processSelection). The providers keep two caches: of built
// supplement layers (supplementLayerCacheMB), and of the stored sets read (setCacheMB); otherwise
// every request plans and evaluates, reading from SQLite (SQLite's page cache and the OS page
// cache under mmap).
//
//   supplementLayerCacheMB  memory for built supplement layers kept between requests (layers.js
//                     LayerCache, one per process): their SQLite pages, about 120 bytes per
//                     concept with one designation, 360 with five. 64: about 530k such
//                     concepts, two layers the size of all of LOINC (257k) or hundreds of the IG
//                     corpus's (99% have 1,001 concepts or fewer). Least recently used layers are
//                     dropped to stay under it; a layer bigger than the whole bound is built per
//                     request and not kept. 0 = keep none.
//   setCacheMB        memory for the stored sets read from the files, kept between requests
//                     (set-cache.js, one per process): their serialized size. 256. A request
//                     that reads a set another has read (an attribute's values, a hierarchy's
//                     descendants, the active concepts) takes it from there rather than SQLite.
//                     Least recently used sets are dropped to stay under it. 0 = keep none.
//   propInChunk       an attribute's value sets read and merged per statement, with a pause (the
//                     request's checkAndYield) between: 500. A SNOMED CT refinement over thousands
//                     of values was one step of 2 s.
//   prefetchChunk     listed codes read (rows, designations) per statement by prefetchCodes, with
//                     a pause between: 500. A value set listing thousands was one step of 2.7 s.
//   eclTimeLimitMs    compute time one request may spend on SNOMED CT ECL, compiling and evaluating
//                     (ecl-budget.js): 10,000 (10 s); over it, the request is too-costly. The one
//                     setting the server configuration sets: modules.tx.eclTimeLimit (seconds; 0 =
//                     no limit). One expression compiled for 175 s on tx.fhir.org, with nothing else
//                     running (2026-12).
//   memberRangeChunk  a member filter (^ R {{ M ... }}) reads R's rows about this many concept ids per
//                     statement, with a pause between: 5,000. At 25,000, a filter matching most of the
//                     ICD-10 map (^ 447562003 {{ M correlationId = 447561005 }}) decoded tens of
//                     thousands of rows at a time: blocks of 105 ms here, 1 s on tx.fhir.org (2026-12);
//                     at 5,000, 25 ms, and faster in all. Compiling reads none (engine/compile.js eclMemberFilter).
//   memberSubjectsChunk  and, for given concepts (a probe's candidates), this many per statement: 500.
//   descNarrowMin     an ECL description filter on more candidates than this (a refinement:
//                     (<< 404684003) {{ term = wild:"..." }}) first cuts them to the concepts with a
//                     designation its term's text is in (the trigram index): 1,000. Every
//                     candidate's designations were read instead: 2-30 s a request (tx.fhir.org, 2026-12)
//   descScanShare,    an ECL description filter whose term has no text the index can look for
//   descScanChunk     (wild:"*a*"), on more candidates than this share of the concepts (and
//                     descNarrowMin), is worked out by SQL over every designation, descScanChunk
//                     item ids at a time: 15% and 50,000. Every candidate's designations were read
//                     and tested instead: 2.0-2.3 s when the candidates were all the concepts (a
//                     refinement of more than 20,000, as << 404684003), where the scan is
//                     300-450 ms (the International edition). The scan costs about what reading a
//                     sixth of the concepts' designations does: reading 20,000 or fewer is 70 ms or less
//   lookupChunk       a concept's property values worked on (the links to it read, their targets'
//                     rows, the values emitted) this many at a time, with a pause between: 2,000
//                     (properties.js collectPropertyValuesG). LOINC's LP248770-2 has 31,000
//                     children; its $lookup was one step of 0.3-4 s on tx.fhir.org (2026-12).
//   orderBlocksChunk  a code system's stored order arrays (rank, ids, walk: ix_order, 4 KiB blocks)
//                     are read this many blocks at a time on first use, with a pause between, by one
//                     load the requests that need them wait for: 256 (1 MiB). OMOP's are 29 MB each
//                     (7,061 blocks), and the first $expand in each process read them in one
//                     statement, 1.5-2.7 s on tx.fhir.org (2026-12)
//   sqliteCacheKB     SQLite page cache per connection. 2,048 (2 MiB): reads use mmap.
//   mmapMB            SQLite mmap window per file. 2047: the whole file (SQLite maps no more
//                     than the file, and at most 2 GiB). File-backed: the pages are the OS page cache,
//                     shared by every process that reads the file, and reclaimable. A smaller window
//                     sends reads beyond it through pread() into the 2 MiB page cache, which a
//                     SNOMED CT file (700+ MiB) misses on most requests.

const settings = { maxScanRows: 5000000, eclTimeLimitMs: 10000, memberRangeChunk: 5000, memberSubjectsChunk: 500, lookupChunk: 2000, descNarrowMin: 1000, descScanShare: 0.15, descScanChunk: 50000, supplementLayerCacheMB: 64, setCacheMB: 256, propInChunk: 500, prefetchChunk: 500, orderBlocksChunk: 256, sqliteCacheKB: 2048, mmapMB: 2047 };

class TooCostly extends Error {
  constructor(message) {
    super(message);
    this.tooCostly = true;
  }
}

module.exports = { settings, TooCostly };
