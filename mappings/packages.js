//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * FHIR packages (NPM .tgz): uploaded, or fetched from the package servers by id, and unpacked
 * into a folder of the task's own (library/fhir/package-manager.js: its size limit and name
 * checks apply), for the CodeSystems and ConceptMaps in them (mappings/readme.md).
 *
 * @module mappings/packages
 */

const fs = require('fs');
const path = require('path');
const { PackageManager } = require('../library/fhir/package-manager');

// where packages come from when modules.tx.packageServers isn't set (as tx/library.js)
const DEFAULT_PACKAGE_SERVERS = ['https://packages2.fhir.org/packages'];
// a package id, and a version (or none: the latest)
const PACKAGE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/;
const PACKAGE_VERSION = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/;
const TYPES = ['CodeSystem', 'ConceptMap'];

/**
 * A package reference as typed: id, id#version or id@version
 * @param {string} text
 * @returns {{id: string, version: string|null}|null} null: not one
 */
function parsePackageRef(text) {
  const s = String(text || '').trim();
  const at = Math.max(s.indexOf('#'), s.indexOf('@'));
  const id = at < 0 ? s : s.substring(0, at);
  const version = at < 0 ? null : s.substring(at + 1) || null;
  if (!PACKAGE_ID.test(id) || (version !== null && version !== 'latest' && !PACKAGE_VERSION.test(version))) {
    return null;
  }
  return { id, version: version === 'latest' ? null : version };
}

/** Whether bytes are gzipped (a package, not a resource) */
function isGzip(buffer) {
  return buffer.length > 2 && buffer[0] === 0x1f && buffer[1] === 0x8b;
}

/** The module's FHIR version (cs-content.js FHIR_VERSIONS) for a package's (null: not one it reads) */
function fhirVersionOf(v) {
  const s = String(v || '');
  if (s.startsWith('3.0')) {
    return 'R3';
  }
  if (s.startsWith('4.0') || s.startsWith('4.3') || s.startsWith('4.1')) {
    return 'R4';
  }
  if (s.startsWith('5.')) {
    return 'R5';
  }
  return null;
}

/**
 * Unpack an uploaded package into a folder
 * @param {Buffer} data - the .tgz
 * @param {string} folder - made here; its package/ is the package's
 */
async function unpack(data, folder) {
  await fs.promises.mkdir(folder, { recursive: true });
  // (extractTgz uses nothing of the manager's own: its limits and name checks)
  await PackageManager.prototype.extractTgz.call(null, 'the upload', data, folder);
}

/**
 * Fetch a package from the package servers, unpacked into a folder
 * @param {string[]} servers
 * @param {{id: string, version: string|null}} ref
 * @param {string} folder - the cache folder for this fetch (the package's folder is made in it)
 * @returns {Promise<string>} the package's folder
 */
async function fetchPackage(servers, ref, folder) {
  await fs.promises.mkdir(folder, { recursive: true });
  const manager = new PackageManager(servers, folder, { lookupTimeoutMs: 60000 });
  return path.join(folder, await manager.fetch(ref.id, ref.version));
}

/**
 * What a package has for the module: its id, version and FHIR version, and the files of its
 * CodeSystems and ConceptMaps (from its .index.json, or, without one, by reading each file)
 * @param {string} folder - the unpacked package (with package/package.json)
 * @param {{maxFile?: number}} [options] - maxFile: the largest file read (bytes; each is read
 *   whole, then parsed), as the module's upload limit; none: no limit
 */
async function readPackage(folder, { maxFile = 0 } = {}) {
  const dir = path.join(folder, 'package');
  // a file's bytes, or null when it is bigger than maxFile
  const read = async (name) => {
    const file = path.join(dir, name);
    if (maxFile && (await fs.promises.stat(file)).size > maxFile) {
      return null;
    }
    return fs.promises.readFile(file);
  };
  let manifest;
  try {
    const bytes = await read('package.json');
    if (!bytes) {
      throw new Error('it is too big');
    }
    manifest = JSON.parse(bytes.toString('utf8'));
  } catch (e) {
    throw new Error(`Not a FHIR package (no package/package.json): ${e.message}`);
  }
  const versions = manifest.fhirVersions || manifest['fhir-version-list'] || (manifest.dependencies ? Object.keys(manifest.dependencies)
    .filter(d => /^hl7\.fhir\.r\d+b?\.core$/.test(d)).map(d => manifest.dependencies[d]) : []);
  const fhirVersion = fhirVersionOf(Array.isArray(versions) ? versions[0] : versions);
  const files = { CodeSystem: [], ConceptMap: [] };
  let index = null;
  try {
    const bytes = await read('.index.json');
    index = bytes ? JSON.parse(bytes.toString('utf8')) : null;
  } catch (e) {
    index = null;
  }
  if (index && Array.isArray(index.files)) {
    for (const f of index.files) {
      if (f && TYPES.includes(f.resourceType) && safeFile(f.filename)) {
        files[f.resourceType].push(f.filename);
      }
    }
  } else {
    for (const name of (await fs.promises.readdir(dir)).sort()) {
      if (!safeFile(name) || name === 'package.json') {
        continue;
      }
      try {
        const bytes = await read(name);
        const type = bytes ? JSON.parse(bytes.toString('utf8')).resourceType : null;
        if (TYPES.includes(type)) {
          files[type].push(name);
        }
      } catch (e) {
        // not a resource
      }
    }
  }
  return {
    id: typeof manifest.name === 'string' ? manifest.name : null,
    version: typeof manifest.version === 'string' ? manifest.version : null,
    fhirVersion,
    declared: Array.isArray(versions) ? versions[0] : versions,
    codeSystems: files.CodeSystem,
    conceptMaps: files.ConceptMap,
    load: async (name) => {
      if (!safeFile(name)) {
        throw new Error(`Not a file in the package: ${name}`);
      }
      const bytes = await read(name);
      if (!bytes) {
        throw new Error(`${name} is too big (at most ${Math.round(maxFile / 1048576)} MB)`);
      }
      return bytes;
    }
  };
}

/** a .json file directly in package/ */
function safeFile(name) {
  return typeof name === 'string' && name.endsWith('.json') && path.basename(name) === name && !name.startsWith('.') && !name.includes('\\');
}

module.exports = { parsePackageRef, isGzip, fhirVersionOf, unpack, fetchPackage, readPackage, DEFAULT_PACKAGE_SERVERS };
