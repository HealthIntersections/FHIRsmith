//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath engine's terminology service (claude/js-validator-design.md 3.6.1) over a
 * terminology server: memberOf(), and the %terminologies functions expand(), validateVS() and
 * translate(), are asked of the server ($validate-code, $expand, $translate).
 *
 * The server is reached through a client with post(path, body) giving { status, resource } (the
 * IPS module's TxClient: an http(s) server, or the tx module in process). The parameters are R4's
 * names, which R4 and R5 servers (and FHIRsmith) take.
 *
 * Value sets and concept maps are the server's: resolveValueSet() and resolveConceptMap() don't
 * fetch them, but give a stub (the url, and version) that the operations send by url. Value sets
 * the caller has of its own (options.valueSets: valueSet(url), referencedResources(url), as the
 * IPS module's IpsValueSets) are sent with the request instead, with what they draw on as
 * tx-resources, so any server can answer for them.
 *
 * Definite answers to $validate-code (in, not in) are kept, up to maxCached, so the same code
 * in the next resource isn't asked again; an answer the server couldn't give isn't kept.
 *
 * Each method is given the engine, the app context and the frame (as every host service), and
 * validateCode, expand and translate the options: the frame's settings.terminologyServiceOptions
 * (FHIRPathEngineSettings), with what the engine adds. The options this knows, and the parameter each
 * becomes (see OPTION_PARAMETERS): displayLanguage, activeOnly, membershipOnly, versionFlexible,
 * lenientDisplayValidation, and guessSystem (inferSystem, for a plain code).
 *
 * @module library/fhir/fhirpath/tx-server-terminology
 */

const DEFAULT_MAX_CACHED = 20000;

/** OperationOutcome issue codes, as the error classes the engine knows (Java's TerminologyServiceErrorClass) */
const ERROR_CLASSES = {
  'not-found': 'VALUESET_UNKNOWN',
  'too-costly': 'TOO_COSTLY',
  'not-supported': 'VALUESET_UNSUPPORTED'
};

/**
 * The terminology service options this knows: the parameter each becomes, its type, and the
 * operations that take it
 */
const OPTION_PARAMETERS = {
  displayLanguage: { name: 'displayLanguage', type: 'valueCode', operations: ['validate-code', 'expand'] },
  activeOnly: { name: 'activeOnly', type: 'valueBoolean', operations: ['validate-code', 'expand'] },
  membershipOnly: { name: 'valueset-membership-only', type: 'valueBoolean', operations: ['validate-code'] },
  versionFlexible: { name: 'default-to-latest-version', type: 'valueBoolean', operations: ['validate-code', 'expand'] },
  lenientDisplayValidation: { name: 'lenient-display-validation', type: 'valueBoolean', operations: ['validate-code'] }
};

/**
 * The parameters the options give for an operation. A boolean only when it's true, as Java's
 * BaseWorkerContext.setTerminologyOptions: false is each one's default. (activeOnly goes to
 * $validate-code as well, which Java leaves out: without it a server's answer would differ from
 * checking the value set here.)
 */
function optionParameters(options, operation) {
  const result = [];
  for (const [key, def] of Object.entries(OPTION_PARAMETERS)) {
    const v = options ? options[key] : undefined;
    if (v !== undefined && v !== null && (def.type !== 'valueBoolean' || v === true) && def.operations.includes(operation)) {
      result.push({ name: def.name, [def.type]: v });
    }
  }
  return result;
}

class TxServerTerminology {
  /**
   * @param {{post: function(string, Object): Promise<{status: number, resource: Object|null}>}} client
   * @param {Object} [options]
   * @param {Object} [options.valueSets] - the caller's own value sets: valueSet(url), referencedResources(url)
   * @param {number} [options.maxCached] - how many $validate-code answers are kept (default 20000)
   * @param {Object} [options.log] - for the server not being reached
   */
  constructor(client, options = {}) {
    if (!client || typeof client.post !== 'function') {
      throw new Error('A terminology server client is required');
    }
    this.client = client;
    this.valueSets = options.valueSets || null;
    this.maxCached = options.maxCached > 0 ? options.maxCached : DEFAULT_MAX_CACHED;
    this.log = options.log || null;
    this.stubs = new WeakSet(); // the stubs resolveValueSet and resolveConceptMap made
    this.answers = new Map(); // key -> a definite validateCode answer
  }

  resolveValueSet(engine, appContext, frame, url) {
    const [canonical, version] = splitVersion(url);
    const own = this.valueSets ? this.valueSets.valueSet(canonical) : null;
    if (own && (!version || own.version === version)) {
      return own;
    }
    return this.stub('ValueSet', canonical, version);
  }

  resolveConceptMap(engine, appContext, frame, url) {
    const [canonical, version] = splitVersion(url);
    return this.stub('ConceptMap', canonical, version);
  }

  stub(resourceType, url, version) {
    const r = { resourceType, url };
    if (version) {
      r.version = version;
    }
    this.stubs.add(r);
    return r;
  }

  /** The parameters that say which value set: by url (the server's), or the value set itself */
  valueSetParameters(vs) {
    if (this.stubs.has(vs)) {
      const p = [{ name: 'url', valueUri: vs.url }];
      if (vs.version) {
        p.push({ name: 'valueSetVersion', valueString: vs.version });
      }
      return p;
    }
    const p = [{ name: 'valueSet', resource: vs }];
    if (this.valueSets && vs.url && this.valueSets.valueSet(vs.url) === vs) {
      for (const r of this.valueSets.referencedResources(vs.url)) {
        p.push({ name: 'tx-resource', resource: r });
      }
    }
    return p;
  }

  async post(path, parameter) {
    try {
      return await this.client.post(path, { resourceType: 'Parameters', parameter });
    } catch (e) {
      if (this.log) {
        this.log.error(`The terminology server could not be reached: ${e.message}`);
      }
      return null;
    }
  }

  /**
   * @param {import('../element-model').Element} coded - a code (or string, uri), Coding or CodeableConcept
   * @param {Object} [options] - the terminology service options (see OPTION_PARAMETERS)
   */
  async validateCode(engine, appContext, frame, coded, vs, options = {}) {
    const parameter = this.valueSetParameters(vs);
    if (coded.isPrimitive()) {
      parameter.push({ name: 'code', valueCode: coded.primitiveValue() });
      if (options.guessSystem) {
        parameter.push({ name: 'inferSystem', valueBoolean: true });
      }
    } else if (coded.fhirType() === 'CodeableConcept') {
      parameter.push({ name: 'codeableConcept', valueCodeableConcept: coded.json });
    } else {
      parameter.push({ name: 'coding', valueCoding: coded.json });
    }
    parameter.push(...optionParameters(options, 'validate-code'));
    const key = JSON.stringify(parameter.filter(p => p.name !== 'tx-resource'));
    if (this.answers.has(key)) {
      return this.answers.get(key);
    }
    const r = await this.post('/ValueSet/$validate-code', parameter);
    const answer = validationResult(r);
    if (answer.errorClass == null && !(answer.unknownSystems && answer.unknownSystems.length > 0)) {
      if (this.answers.size >= this.maxCached) {
        this.answers.delete(this.answers.keys().next().value);
      }
      this.answers.set(key, answer);
    }
    return answer;
  }

  async expand(engine, appContext, frame, vs, options = {}) {
    const r = await this.post('/ValueSet/$expand', [...this.valueSetParameters(vs), ...optionParameters(options, 'expand')]);
    if (r && r.status < 300 && r.resource && r.resource.resourceType === 'ValueSet') {
      return { ok: true, valueSet: r.resource };
    }
    return { ok: false, ...failure(r) };
  }

  async translate(engine, appContext, frame, coded, cm, options = {}) { // eslint-disable-line no-unused-vars
    const parameter = this.stubs.has(cm) ? [{ name: 'url', valueUri: cm.url }] : [{ name: 'conceptMap', resource: cm }];
    if (this.stubs.has(cm) && cm.version) {
      parameter.push({ name: 'conceptMapVersion', valueString: cm.version });
    }
    if (coded.isPrimitive()) {
      parameter.push({ name: 'code', valueCode: coded.primitiveValue() });
    } else if (coded.fhirType() === 'CodeableConcept') {
      parameter.push({ name: 'codeableConcept', valueCodeableConcept: coded.json });
    } else {
      parameter.push({ name: 'coding', valueCoding: coded.json });
    }
    const r = await this.post('/ConceptMap/$translate', parameter);
    if (r && r.status < 300 && r.resource && r.resource.resourceType === 'Parameters') {
      return r.resource;
    }
    const f = failure(r);
    return { resourceType: 'Parameters', parameter: [{ name: 'result', valueBoolean: false }, { name: 'message', valueString: f.message }] };
  }
}

function splitVersion(url) {
  const bar = url.indexOf('|');
  return bar < 0 ? [url, null] : [url.substring(0, bar), url.substring(bar + 1)];
}

/** Why the server didn't answer: { errorClass, message } */
function failure(r) {
  if (!r) {
    return { errorClass: 'NOSERVICE', message: 'The terminology server could not be reached' };
  }
  const issues = r.resource && r.resource.resourceType === 'OperationOutcome' && Array.isArray(r.resource.issue) ? r.resource.issue : [];
  const message = issues.map(i => (i.details && i.details.text) || i.diagnostics).filter(Boolean).join('; ') ||
    `The terminology server answered ${r.status}`;
  const code = issues.map(i => i.code).find(c => ERROR_CLASSES[c]);
  return { errorClass: code ? ERROR_CLASSES[code] : 'SERVER_ERROR', message };
}

/** A $validate-code response, as the engine's validateCode result */
function validationResult(r) {
  if (!r || r.status >= 300 || !r.resource || r.resource.resourceType !== 'Parameters') {
    return { ok: false, ...failure(r) };
  }
  const params = Array.isArray(r.resource.parameter) ? r.resource.parameter : [];
  const value = (name) => {
    const p = params.find(x => x && x.name === name);
    if (!p) {
      return null;
    }
    const k = Object.keys(p).find(x => x.startsWith('value'));
    return k ? p[k] : null;
  };
  const unknownSystems = params.filter(p => p && p.name === 'x-caused-by-unknown-system')
    .map(p => p.valueCanonical || p.valueUri).filter(Boolean);
  return {
    ok: value('result') === true,
    errorClass: null,
    unknownSystems,
    message: value('message'),
    system: value('system'),
    code: value('code'),
    display: value('display'),
    version: value('version'),
    parameters: r.resource
  };
}

module.exports = { TxServerTerminology, OPTION_PARAMETERS };
