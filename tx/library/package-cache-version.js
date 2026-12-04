'use strict';

/**
 * The version of what a package's resource caches hold (the concept maps in .conceptmaps-2.db,
 * the value sets in .valuesets-2.db, in the package's folder): the resources as the server reads
 * and converts them (to R5, tx/xversion; ConceptMap, ValueSet). A cache is written with this
 * version, and one with another version - or none, one made before there was a version - is
 * rebuilt when the package is loaded, so a server upgraded in place doesn't go on serving what
 * the old code made.
 *
 * Bump it whenever a change to that reading or conversion changes what is cached.
 *
 * 1: 2026-12 (triage A3, the R4 -> R5 ConceptMap conversion; xv-valueset expansion conversion)
 */
const PACKAGE_CACHE_VERSION = '1';

module.exports = { PACKAGE_CACHE_VERSION };
