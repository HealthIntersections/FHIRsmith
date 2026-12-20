#!/usr/bin/env node
//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * IPA test data from IPS documents (rest/library/ips-to-ipa.js): each document's patient record
 * as a transaction, written as a file, or sent to an endpoint.
 *
 *   node utilities/ips-to-ipa.js [-out folder] [-server url] [-token token] document.json...
 *
 * -out: write each transaction to [folder]/[name].transaction.json
 * -server: POST each transaction to the endpoint (its base), with the token if given (or
 *   FHIRSMITH_IPA_SEED_TOKEN)
 *
 * Only use documents that are test data (the IPS IG's examples, say), never a real patient's.
 */

const fs = require('fs');
const path = require('path');
const { ipsToIpa } = require('../rest/library/ips-to-ipa');

async function main(argv) {
  let out = null;
  let server = null;
  let token = process.env.FHIRSMITH_IPA_SEED_TOKEN || null;
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '-out') {
      out = argv[++i];
    } else if (argv[i] === '-server') {
      server = String(argv[++i] || '').replace(/\/+$/, '');
    } else if (argv[i] === '-token') {
      token = argv[++i];
    } else {
      files.push(argv[i]);
    }
  }
  if (!files.length || (!out && !server)) {
    process.stderr.write('Usage: node utilities/ips-to-ipa.js [-out folder] [-server url] [-token token] document.json...\n');
    return 2;
  }
  let failed = 0;
  for (const f of files) {
    try {
      const doc = JSON.parse(fs.readFileSync(f, 'utf8'));
      const { bundle, patient, counts } = ipsToIpa(doc, { prefix: path.basename(f, '.json').substring(0, 20) });
      const what = Object.entries(counts).map(([t, n]) => `${n} ${t}`).join(', ');
      if (out) {
        const file = path.join(out, `${path.basename(f, '.json')}.transaction.json`);
        fs.writeFileSync(file, JSON.stringify(bundle, null, 2));
        process.stdout.write(`${f}: Patient/${patient} (${what}) -> ${file}\n`);
      }
      if (server) {
        const res = await fetch(server, {
          method: 'POST',
          headers: { 'Content-Type': 'application/fhir+json', Accept: 'application/fhir+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify(bundle)
        });
        if (!res.ok) {
          throw new Error(`${server} answered ${res.status}: ${(await res.text()).substring(0, 500)}`);
        }
        process.stdout.write(`${f}: Patient/${patient} (${what}) -> ${server}\n`);
      }
    } catch (e) {
      failed++;
      process.stderr.write(`${f}: ${e.message}\n`);
    }
  }
  return failed ? 1 : 0;
}

if (require.main === module) {
  main(process.argv.slice(2)).then(code => {
    process.exitCode = code;
  }, e => {
    process.stderr.write(`${e.message}\n`);
    process.exitCode = 1;
  });
}

module.exports = { main };
