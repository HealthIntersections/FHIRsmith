#!/usr/bin/env node
// Checks FHIRsmith as installed from its published package (npm install -g fhirsmith), not as a
// clone: the published-install-check workflow packs the package, installs the tarball globally and
// runs this on the installed copy. An install from the registry differs from a clone in ways the
// other checks don't see:
//  - .npmignore decides which files are in the package. A pattern that matches more than meant drops
//    files the server loads (an unanchored vendor/ dropped ips/vendor/, and the server didn't start)
//  - npm doesn't apply the package's overrides or (it appears) its allowScripts when the package is
//    itself installed, so a native module can be left without its binary (roaring, with no error from
//    npm install)
//
// Usage: node check-installed-package.js <installed package folder>
//
// 1. every require() of a literal string in a .js file in the package has to resolve, from that file,
//    in the installed tree. A require of a devDependency is a warning, not a failure: devDependencies
//    aren't installed, but a file that only tests or tools load can name one
// 2. the native modules have to load, not just resolve
//
// Not checked: comments (examples and remarks name modules), minified bundles and browser assets
// (*.min.js, static/: their require()s are guarded, for when they run under a module loader), and the
// known exceptions below

'use strict';

const fs = require('fs');
const path = require('path');
const { createRequire, builtinModules } = require('module');

const pkgDir = path.resolve(process.argv[2] || '');
const manifestPath = path.join(pkgDir, 'package.json');
if (!process.argv[2] || !fs.existsSync(manifestPath)) {
  console.error('usage: node check-installed-package.js <installed package folder>');
  process.exit(2);
}
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const devDependencies = new Set(Object.keys(manifest.devDependencies || {}));
const optionalDependencies = new Set(Object.keys(manifest.optionalDependencies || {}));
const builtins = new Set(builtinModules);

// the package a bare specifier names: 'a/b' -> 'a', '@s/a/b' -> '@s/a'
function packageName(spec) {
  const parts = spec.split('/');
  return spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

function jsFiles(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      jsFiles(full, result);
    } else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.cjs'))) {
      result.push(full);
    }
  }
  return result;
}

// file (relative to the package, with /) -> the modules it may require that aren't installed, and why
const KNOWN = {
  'utilities/windows-install.js': { modules: ['node-windows'], why: 'run by hand on Windows, after npm install -g node-windows' }
};

function skipFile(rel) {
  return rel.endsWith('.min.js') || rel.startsWith('static/');
}

// comments out, so that examples and remarks in them aren't taken for code. Not a parser: a block
// comment, and a line that starts with // or *, which is how comments are written here
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((line) => {
    const t = line.trim();
    return !t.startsWith('//') && !t.startsWith('*');
  }).join('\n');
}

const REQUIRE = /\brequire\(\s*(['"])([^'"\n]+)\1\s*\)/g;
const failures = [];
const warnings = [];
let checked = 0;

// 1. the require graph
const files = jsFiles(pkgDir);
let scanned = 0;
for (const file of files) {
  const rel = path.relative(pkgDir, file).split(path.sep).join('/');
  if (skipFile(rel)) {
    continue;
  }
  scanned++;
  const source = stripComments(fs.readFileSync(file, 'utf8'));
  const req = createRequire(file);
  for (const match of source.matchAll(REQUIRE)) {
    const spec = match[2];
    if (KNOWN[rel] && KNOWN[rel].modules.includes(spec)) {
      continue;
    }
    if (spec.startsWith('node:') || builtins.has(spec) || builtins.has(spec.split('/')[0])) {
      continue;
    }
    checked++;
    try {
      req.resolve(spec);
    } catch (error) {
      const bare = !spec.startsWith('.') && !spec.startsWith('/');
      const name = bare ? packageName(spec) : null;
      if (bare && devDependencies.has(name)) {
        warnings.push(`${rel}: require('${spec}') - a devDependency, not installed`);
      } else if (bare && optionalDependencies.has(name)) {
        // checked below, where the native modules are loaded
        warnings.push(`${rel}: require('${spec}') - an optionalDependency that isn't installed`);
      } else {
        failures.push(`${rel}: require('${spec}') doesn't resolve`);
      }
    }
  }
}
console.log(`${scanned} files scanned, ${checked} requires checked`);

// 2. the core modules (roaring-js + native addons) load cleanly
const pkgRequire = createRequire(manifestPath);
const native = [
  ['roaring-js', (m) => new m.RoaringBitmap32([1, 2, 3]).size],
  ['./library/sql/better-sqlite3', (m) => { const d = new m(':memory:'); const v = d.prepare('select sqlite_version() v').get().v; d.close(); return v; }],
  ['./library/sql/node-sqlite', (m) => { const d = new m.SqliteDatabase(':memory:'); const v = d.get('select sqlite_version() v').v; d.close(); return v; }],
  ['bcrypt', (m) => (m.hashSync('x', 4) ? 'hashed' : '')]
];
for (const [name, use] of native) {
  try {
    console.log(`${name}: ${use(pkgRequire(name))}`);
  } catch (error) {
    failures.push(`${name} doesn't load: ${error.message.split('\n')[0]}`);
  }
}
// koffi is optional and the server runs without it
try {
  pkgRequire('koffi');
  console.log('koffi: loaded');
} catch (error) {
  warnings.push(`koffi (optional) doesn't load: ${error.message.split('\n')[0]}`);
}

for (const w of warnings) {
  console.log(`warning: ${w}`);
}
for (const f of failures) {
  console.log(`::error::${f}`);
}
if (failures.length > 0) {
  console.error(`${failures.length} problem(s) with the installed package`);
  process.exit(1);
}
console.log('the installed package is complete, and its native modules load');
