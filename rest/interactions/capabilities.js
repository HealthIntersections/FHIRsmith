//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The CapabilityStatement: built from Types, the search parameters, the endpoint's settings
 * and the operations available.
 *
 * @module rest/interactions/capabilities
 */

const packageJson = require('../../package.json');
const { typeAllows } = require('../endpoint/settings');
const { OPERATIONS } = require('../operations/operations');
const { operationsFor: terminologyOperations } = require('../operations/terminology');

// R5's CapabilityStatement.rest.resource.conditionalPatch, in an earlier version: the
// cross-version extension (hl7.fhir.uv.xver-r5.*)
const XVER_CONDITIONAL_PATCH = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-CapabilityStatement.rest.resource.conditionalPatch';

const COMMON = [
  { name: '_id', type: 'token' }, { name: '_lastUpdated', type: 'date' }, { name: '_tag', type: 'token' },
  { name: '_security', type: 'token' }, { name: '_profile', type: 'uri' }, { name: '_has', type: 'string' },
  { name: '_filter', type: 'string' }, { name: '_list', type: 'string' },
  { name: '_text', type: 'string', documentation: 'Words in the narrative: words match as prefixes, "phrases" as they are; AND, OR, NOT (or -), brackets' },
  { name: '_content', type: 'string', documentation: 'Words anywhere in the resource: as for _text' }
];

function capabilities(ep, freq) {
  const s = ep.settings;
  const resources = [];
  for (const type of [...ep.typeKeys.keys()].sort()) {
    const ts = ep.typeSettings(type);
    if (!ts.supported) {
      continue;
    }
    const interaction = [];
    for (const code of ['read', 'vread', 'update', 'patch', 'delete', 'history-instance', 'history-type', 'create', 'search-type']) {
      if (typeAllows(ts, code)) {
        interaction.push({ code });
      }
    }
    const searchParam = [...COMMON.map(c => ({ ...c })),
      ...[...ep.definitions.forType(type).values()].filter(d => d.key !== null && d.key !== undefined).map(d => ({ name: d.code, definition: d.url, type: d.type }))];
    const r = {
      type,
      interaction,
      versioning: 'versioned-update',
      readHistory: true,
      updateCreate: !!s.createOnUpdate,
      conditionalCreate: !!ts.conditionalCreate,
      // If-None-Match and If-Modified-Since on a read (crud.js: notModified)
      conditionalRead: 'full-support',
      conditionalUpdate: !!ts.conditionalUpdate,
      conditionalDelete: ts.conditionalDelete ? ((s.conditionalDeleteMax || 1) > 1 ? 'multiple' : 'single') : 'not-supported',
      referencePolicy: ['literal', 'logical', 'local'],
      searchInclude: ['*'],
      searchRevInclude: ['*'],
      searchParam
    };
    if (ts.versionAware) {
      r.versioning = 'versioned-update';
    }
    if (ts.conditionalUpdate && typeAllows(ts, 'patch')) {
      // allowed where conditional update is (crud.js: conditionalPatch): R5's element, and
      // before R5, its cross-version extension
      if (Number(String(ep.definitions.fhirVersion || '').split('.')[0]) >= 5) {
        r.conditionalPatch = true;
      } else {
        r.extension = [...(r.extension || []), { url: XVER_CONDITIONAL_PATCH, valueBoolean: true }];
      }
    }
    const ops = OPERATIONS.filter(o => o.types === null || o.types.includes(type)).filter(o => o.instance || o.type)
      .map(o => ({ name: o.name, definition: o.definition }));
    // and those the terminology server does (operations/terminology.js)
    if (ep.terminology) {
      ops.push(...terminologyOperations(type).map(name => ({ name, definition: definitionOf(type, name) })).filter(o => o.definition));
    }
    if (ops.length) {
      r.operation = ops;
    }
    resources.push(r);
  }
  const cs = {
    resourceType: 'CapabilityStatement',
    status: 'active',
    date: new Date(ep.startedAt).toISOString(),
    name: 'FHIRsmithRestServer',
    title: s.name,
    kind: 'instance',
    software: { name: 'FHIRsmith', version: packageJson.version },
    implementation: { description: s.description || s.name, url: freq.base },
    fhirVersion: ep.definitions.fhirVersion,
    format: ep.xmlModel() ? ['json', 'xml'] : ['json'],
    patchFormat: ['application/json-patch+json', 'application/fhir+json', ...(ep.xmlModel() ? ['application/fhir+xml'] : [])],
    rest: [{
      mode: 'server',
      security: { cors: true, description: s.anonymous === 'none' ? 'Log in, or send an API token (Authorization: Bearer)' : `Anonymous ${s.anonymous} is allowed` },
      resource: resources,
      interaction: [{ code: 'transaction' }, { code: 'batch' }, { code: 'search-system' }, { code: 'history-system' }],
      searchParam: COMMON,
      operation: [...OPERATIONS.filter(o => o.system).map(o => ({ name: o.name, definition: o.definition })),
        ...(ep.terminology ? terminologyOperations(null).map(name => ({ name, definition: definitionOf(null, name) })) : [])]
    }]
  };
  if (s.description) {
    cs.description = s.description;
  }
  if (Array.isArray(s.instantiates) && s.instantiates.length) {
    cs.instantiates = s.instantiates.filter(u => typeof u === 'string' && u);
  }
  return { status: 200, resource: cs };
}

// the core OperationDefinitions of the terminology operations
function definitionOf(type, name) {
  if (!type) {
    return `http://hl7.org/fhir/OperationDefinition/ConceptMap-${name}`;
  }
  // ($batch-validate-code has no core definition: it isn't listed)
  return name === 'batch-validate-code' ? null : `http://hl7.org/fhir/OperationDefinition/${type}-${name}`;
}

module.exports = { capabilities, XVER_CONDITIONAL_PATCH };
