//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A port of org.hl7.fhir.services.conformance.profile.MappingAssistant (core 4f65eba80a): the
 * mappings of a profile's snapshot, from its own and its base's. See README.md for how the Java is
 * carried across.
 *
 * @module library/fhir/snapshot/mapping-assistant
 */

const M = require('./model-utils');
const { VersionUtilities } = require('../version-utilities');

const MappingMergeModeOption = Object.freeze({
  DUPLICATE: 'DUPLICATE', // if there's more than one mapping for the same URI, just keep them all
  IGNORE: 'IGNORE', // if there's more than one, keep the first
  OVERWRITE: 'OVERWRITE', // if there's more than one, keep the last
  APPEND: 'APPEND' // if there's more than one, append them with ';'
});

/**
 * Java CSVReader.splitString: the cells of the first line of the text, split at commas outside
 * double quotes ("" is a quote), each trimmed. Nothing for an empty text.
 */
function splitCsvLine(text) {
  if (text === null || text === undefined) {
    return [];
  }
  let s = String(text);
  if (s.startsWith('﻿')) {
    s = s.substring(1);
  }
  if (s.length === 0) {
    return [];
  }
  const res = [];
  let b = '';
  let inQuote = false;
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (!inQuote && (c === '\r' || c === '\n')) {
      break;
    }
    i++;
    if (c === '"') {
      if (i < s.length && s[i] === '"') {
        b += c;
        i++;
      } else {
        inQuote = !inQuote;
      }
    } else if (!inQuote && c === ',') {
      res.push(b.trim());
      b = '';
    } else {
      b += c;
    }
  }
  res.push(b.trim());
  return res;
}

/** Java String.split(regex) for a literal separator: trailing empty strings are left out */
function javaSplit(s, sep) {
  const parts = String(s).split(sep);
  while (parts.length > 1 && parts[parts.length - 1] === '') {
    parts.pop();
  }
  return parts;
}

class MappingAssistant {
  /**
   * @param {string} mappingMergeMode - a MappingMergeModeOption
   * @param {Object} base - the base StructureDefinition
   * @param {Object} derived - the StructureDefinition whose snapshot is being generated
   * @param {string} version - the FHIR version
   * @param {string[]|null} suppressedMappings - mapping uris to leave out
   */
  constructor(mappingMergeMode, base, derived, version, suppressedMappings) {
    this.mappingMergeMode = mappingMergeMode || MappingMergeModeOption.APPEND;
    this.base = base;
    this.derived = derived;
    this.version = version;
    this.masterList = [];
    this.renames = new Map();
    this.suppressedMappings = [];
    if (suppressedMappings !== null && suppressedMappings !== undefined) {
      this.suppressedMappings = suppressedMappings;
    }

    // figure out where we're going to be:
    // mappings declared in derived get priority; we do not change them either
    for (const m of M.items(derived, 'mapping')) {
      this.masterList.push(m);
      if (!this.isSuppressed(m)) {
        M.setUserData(m, M.UserDataNames.mappings_inherited, true);
      }
    }

    // now, look at the base profile. If mappings in there match one in the derived, then we use that, otherwise, we add it to the list
    for (const m of M.items(base, 'mapping')) {
      if (this.notExcluded(m)) {
        const md = this.findMatchInDerived(m);
        if (md === null) {
          if (this.nameExists(m.identity)) {
            let i = 1;
            let n = m.identity + i;
            while (this.nameExists(n)) {
              i++;
              n = m.identity + i;
            }
            this.renames.set(m.identity, n);
            const c = M.copy(m);
            c.identity = n;
            this.masterList.push(c);
          } else {
            this.masterList.push(M.copy(m));
          }
        } else {
          if (!M.has(md, 'name') && M.has(m, 'name')) {
            md.name = m.name;
          }
          if (!M.has(md, 'uri') && M.has(m, 'uri')) {
            md.uri = m.uri;
          }
          if (!M.has(md, 'comment') && M.has(m, 'comment')) {
            md.comment = m.comment;
          }
          if (M.has(m, 'identity') && m.identity !== md.identity) {
            this.renames.set(m.identity, md.identity ?? null);
          }
        }
      }
    }
  }

  notExcluded(m) {
    if (!M.has(m, 'uri')) {
      return true;
    }
    return !this.suppressedMappings.includes(m.uri);
  }

  nameExists(n) {
    for (const md of this.masterList) {
      if (n !== null && n !== undefined && n === md.identity) {
        return true;
      }
    }
    return false;
  }

  findMatchInDerived(m) {
    for (const md of M.items(this.derived, 'mapping')) {
      // if the URIs match, they match, irregardless of anything else
      if (M.has(md, 'uri') && M.has(m, 'uri') && md.uri === m.uri) {
        return md;
      }
      // if the codes match
      if (M.has(md, 'identity') && M.has(m, 'identity') && md.identity === m.identity) {
        // the names have to match if present
        if (!M.has(md, 'name') || !M.has(m, 'name') || md.name === m.name) {
          return md;
        }
      }

    }
    return null;
  }

  update() {
    const usedList = new Set();
    for (const ed of M.items(this.derived.snapshot, 'element')) {
      for (const m of M.items(ed, 'mapping')) {
        const def = this.findDefinition(m.identity);
        // Check the declaration we have already resolved, not the element's own
        // identity: a renamed identity is never in the base profile's declarations,
        // so looking it up there dropped the renamed mapping from the output.
        if (def !== null && this.notExcluded(def)) {
          usedList.add(def);
        } else {
          // not sure what to do?
        }
      }
    }

    const list = M.list(this.derived, 'mapping');
    list.length = 0;
    for (const t of this.masterList) {
      if (usedList.has(t) || M.hasUserData(t, M.UserDataNames.mappings_inherited)) {
        list.push(t);
      }
    }
  }

  /**
   * base is the differential's element and derived is the element inherited from the base profile (the caller
   * reverses them - see ProfileUtilities.updateFromDefinition).
   *
   * A differential mapping that carries the elementdefinition-suppress extension is not added to the snapshot,
   * and it removes the inherited mapping it matches: the same identity and map. If the inherited map is a list
   * that was appended to (see compareMaps), just that entry is removed from the list (#2669)
   */
  merge(base, derived) {
    const suppressed = [];
    for (const m of M.items(base, 'mapping')) {
      if (this.isSuppressed(m)) {
        suppressed.push(m);
      }
    }
    const list = [];
    this.addMappings(list, M.items(base, 'mapping'), this.renames);
    if (M.has(derived, 'mapping')) {
      this.addMappings(list, suppressed.length === 0 ? M.items(derived, 'mapping') : this.removeSuppressed(M.items(derived, 'mapping'), suppressed), null);
    }
    derived.mapping = list;

    // trim anything
    for (const m of M.items(base, 'mapping')) {
      if (M.has(m, 'map')) {
        m.map = m.map.trim();
      }
    }

  }

  removeSuppressed(inherited, suppressed) {
    const res = [];
    for (const m of inherited) {
      let r = m;
      for (const s of suppressed) {
        // s names a mapping the derived profile declares. r is the base's - compare it as the derived profile knows
        // it: renamed (to the derived profile's identity for the same mapping, or away from an identity the derived
        // profile uses for a different one), and only by its own identity if it isn't renamed
        const rIdentity = r === null ? null : (this.renames.has(r.identity) ? this.renames.get(r.identity) : (r.identity ?? null));
        if (r !== null && M.has(s, 'map') && M.has(r, 'map') && (s.identity ?? null) === rIdentity) {
          const sm = s.map.trim();
          if (sm === r.map.trim()) {
            r = null;
          } else {
            const parts = splitCsvLine(r.map);
            if (parts.length > 1 && parts.includes(sm)) {
              const b = [];
              for (const p of parts) {
                if (p !== sm) {
                  b.push(p);
                }
              }
              r = M.copy(r);
              r.map = b.join(',');
            }
          }
        }
      }
      if (r !== null) {
        res.push(r);
      }
    }
    return res;
  }

  addMappings(destination, source, renames2) {
    for (const s of source) {
      if (!this.isSuppressed(s)) {
        let name = s.identity ?? null;
        if (!this.isSuppressed(name)) {
          if (renames2 !== null && renames2.has(name)) {
            name = renames2.get(name);
          }

          let found = false;
          for (const d of destination) {
            if (this.compareMaps(name, s, d)) {
              found = true;
              M.setUserData(d, M.UserDataNames.SNAPSHOT_DERIVATION_EQUALS, true);
              break;
            }
          }
          if (!found) {
            if (name === null) {
              delete s.identity;
            } else {
              s.identity = name;
            }
            destination.push(s);
          }
        }
      }
    }
  }

  /**
   * Java isSuppressed(String name) and isSuppressed(Element s): a mapping identity (a string), or
   * an element with the elementdefinition-suppress extension
   */
  isSuppressed(s) {
    if (s === null || s === undefined || typeof s === 'string') {
      const m = this.findDefinition(s);
      return m !== null && this.isSuppressed(m);
    }
    return M.readBoolExtension(s, M.ExtensionDefinitions.EXT_ED_SUPPRESS);
  }

  findDefinition(name) {
    for (const t of this.masterList) {
      if (name !== null && name !== undefined && name === t.identity) { // identity is required, but may be missing in invalid content
        return t;
      }
    }
    return null;
  }

  compareMaps(name, s, d) {

    if ((d.identity ?? null) === (name ?? null) && (d.map ?? null) === (s.map ?? null)) {
      return true;
    }
    if (VersionUtilities.isR5Plus(this.version)) {
      if ((d.identity ?? null) === (name ?? null)) {
        switch (this.mappingMergeMode) {
          case MappingMergeModeOption.APPEND:
            if (!javaSplit(d.map ?? '', ',').includes(s.map)) {
              d.map = this.mergeMaps(d.map, s.map);
            }
            return true;
          case MappingMergeModeOption.DUPLICATE:
            return false;
          case MappingMergeModeOption.IGNORE:
            if (s.map === undefined || s.map === null) {
              delete d.map;
            } else {
              d.map = s.map;
            }
            return true;
          case MappingMergeModeOption.OVERWRITE:
            return true;
          default:
            return false;
        }
      } else {
        return false;
      }
    } else {
      return false;
    }
  }

  mergeMaps(map, map2) {
    const csv1 = splitCsvLine(map);
    const csv2 = splitCsvLine(map2);
    const b = [];
    for (const s of csv1) {
      b.push(s);
    }
    for (const s of csv2) {
      if (!csv1.includes(s)) {
        b.push(s);
      }
    }
    return b.join(',');
  }
}

module.exports = { MappingAssistant, MappingMergeModeOption, splitCsvLine };
