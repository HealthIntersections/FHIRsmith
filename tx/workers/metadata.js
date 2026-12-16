//
// Metadata Handler - Handles /metadata endpoint and $versions operation
//
// GET /metadata - Returns CapabilityStatement
// GET /metadata?mode=terminology - Returns TerminologyCapabilities
// GET /$versions - Returns supported FHIR versions
//

const {CapabilityStatement} = require("../library/capabilitystatement");
const {TerminologyCapabilities} = require("../library/terminologycapabilities");

/**
 * Metadata handler for FHIR terminology server
 * Used by TXModule to handle /metadata requests
 */
class MetadataHandler {
  /** the CodeSystem.content values for which a CodeSystem resource is listed in TerminologyCapabilities */
  static LISTED_CONTENT = ['complete', 'fragment'];

  static contentRank(content) {
    return content === 'complete' ? 2 : content === 'fragment' ? 1 : 0;
  }

  publicHost;

  /**
   * @param {Object} config - Server configuration
   */
  constructor(config = {}) {
    this.config = config;
    this.publicHost = config.publicHost || null;
    // Exactly one CapabilityStatement and one TerminologyCapabilities per endpoint:
    // baseUrl comes strictly from server hostName (publicHost) + endpoint path (never from client headers),
    // so clients cannot vary the cached objects and no LRU eviction is needed.
    // Nothing in CapabilityStatement changes while the server is running (every field is derived
    // from startup config and endpoint metadata; date reflects server startup / first build),
    // so it is built once per endpoint and cleared only on shutdown. TerminologyCapabilities
    // invalidates whenever the provider's CodeSystemMap revision or factory count changes.
    this._capabilityCache = new Map(); // endpointKey -> { jsonObj, rendered: Map<formatKey, { buf, etag }> }
    this._terminologyCache = new Map(); // endpointKey -> { stamp, jsonObj, rendered: Map<formatKey, { buf, etag }> }
    this._csEntriesCache = new WeakMap(); // provider -> { stamp, entries }
  }

  /**
   * Clear cached CapabilityStatement / TerminologyCapabilities objects and rendered Buffers.
   */
  clearCache() {
    this._capabilityCache.clear();
    this._terminologyCache.clear();
    this._csEntriesCache = new WeakMap();
  }

  /**
   * What is kept (for the caches page): the statements, and the bytes of the responses made
   * from them (one for each endpoint, kind of statement and format that has been asked for)
   * @returns {{statements: number, responses: number, bytes: number}}
   */
  cacheStats() {
    let responses = 0;
    let bytes = 0;
    for (const cache of [this._capabilityCache, this._terminologyCache]) {
      for (const entry of cache.values()) {
        for (const rendered of entry.rendered.values()) {
          responses++;
          bytes += rendered.buf.length;
        }
      }
    }
    return { statements: this._capabilityCache.size + this._terminologyCache.size, responses, bytes };
  }

  /**
   * Build an invalidation stamp for a provider's codeSystem / factory sets, or null
   * when the provider does not expose a revisioned CodeSystemMap (e.g. plain test mocks).
   * @param {Object} provider
   * @returns {string|null}
   */
  _providerStamp(provider) {
    if (!provider || !provider.codeSystems || typeof provider.codeSystems.revision !== 'number') {
      return null;
    }
    const fSize = provider.codeSystemFactories ? provider.codeSystemFactories.size : 0;
    return `${provider.codeSystems.revision}|${provider.codeSystems.size}|${fSize}`;
  }

  _endpointKey(endpoint) {
    return `${(endpoint && endpoint.path) || ''}|${(endpoint && endpoint.fhirVersion) || ''}`;
  }

  /**
   * Handle GET /metadata request
   * @param {express.Request} req - Express request (with txEndpoint and txProvider attached)
   * @param {express.Response} res - Express response
   */
  async handle(req, res) {
    const mode = req.query.mode;
    const endpoint = req.txEndpoint;
    const provider = req.txProvider;
    const endpointKey = this._endpointKey(endpoint);

    if (mode === 'terminology') {
      this.logInfo = 'termcaps';
      const stamp = this._providerStamp(provider);
      if (stamp !== null) {
        let entry = this._terminologyCache.get(endpointKey);
        if (!entry || entry.stamp !== stamp) {
          const tc = new TerminologyCapabilities(await this.buildTerminologyCapabilities(endpoint, provider));
          entry = { stamp, jsonObj: tc.jsonObj, rendered: new Map() };
          this._terminologyCache.set(endpointKey, entry);
        }
        req.txImmutableMetadataEntry = entry;
        return res.json(entry.jsonObj);
      }
      const tc = new TerminologyCapabilities(await this.buildTerminologyCapabilities(endpoint, provider));
      return res.json(tc.jsonObj);
    }
    this.logInfo = 'metadata';

    // Default: return CapabilityStatement (static for the lifetime of the process)
    let entry = this._capabilityCache.get(endpointKey);
    if (!entry) {
      const cs = new CapabilityStatement(this.buildCapabilityStatement(endpoint, provider));
      entry = { jsonObj: cs.jsonObj, rendered: new Map() };
      this._capabilityCache.set(endpointKey, entry);
    }
    req.txImmutableMetadataEntry = entry;
    return res.json(entry.jsonObj);
  }

  /**
   * Resolve the public base URL for an endpoint.
   * Always derived from the server's configured hostName (this.publicHost,
   * matching the syndication feed) plus the endpoint path — never from the
   * client's Host header or legacy modules.tx.baseUrl/host — so
   * CapabilityStatement and TerminologyCapabilities URLs are canonical and
   * cannot be varied by request headers.
   * @param {Object} endpoint - Endpoint info {path, ...} (or (req, endpoint) for legacy callers)
   * @param {Object} [maybeEndpoint] - Endpoint info when called as (req, endpoint)
   * @returns {string} Base URL, e.g. https://tx.fhir.org/r4
   */
  resolveBaseUrl(endpoint, maybeEndpoint) {
    const ep = maybeEndpoint !== undefined ? maybeEndpoint : endpoint;
    const host = this.publicHost || 'localhost';
    const epPath = (ep && ep.path) || '';
    return `https://${host}${epPath}`;
  }

  /**
   * Handle GET /$versions request
   * @param {express.Request} req - Express request (with txEndpoint attached)
   * @param {express.Response} res - Express response
   */
  handleVersions(req, res) {
    const endpoint = req.txEndpoint;
    const fhirVersion = this.getShortFhirVersion(endpoint.fhirVersion);

    // Check Accept header to determine response format
    const accept = req.get('Accept') || '';
    const isFhirJson = accept.includes('application/fhir+json') ||
      accept.includes('application/fhir+xml');

    if (isFhirJson) {
      // Return FHIR Parameters resource
      return res.json({
        resourceType: 'Parameters',
        parameter: [
          {
            name: 'version',
            valueCode: fhirVersion
          },
          {
            name: 'default',
            valueCode: fhirVersion
          }
        ]
      });
    } else {
      // Return simple JSON
      return res.json({
        versions: [fhirVersion],
        default: fhirVersion
      });
    }
  }

  /**
   * Get short FHIR version (e.g., "4.0" from "4.0.1" or "4.0")
   * @param {string} version - FHIR version string
   * @returns {string} Short version (X.0 format)
   */
  getShortFhirVersion(version) {
    if (!version) return '4.0';

    // If already short format (e.g., "4.0"), return as-is
    const parts = String(version).split('.');
    if (parts.length >= 2) {
      return `${parts[0]}.${parts[1]}`;
    }
    return version;
  }

  /**
   * Build CapabilityStatement for an endpoint
   * @param {Object} endpoint - Endpoint info {path, fhirVersion, context}
   * @param {Object} provider - Provider for code systems and resources
   * @returns {Object} CapabilityStatement resource
   */
  buildCapabilityStatement(endpoint) {

    const now = new Date().toISOString();
    const fhirVersion = this.mapFhirVersion(endpoint.fhirVersion);
    const baseUrl = this.resolveBaseUrl(endpoint);
    const serverVersion = this.config.serverVersion;

    return {
      resourceType: 'CapabilityStatement',
      id: this.config.id || 'FhirServer',
      'extension' : [
        {
          'extension' : [
            {
              'url' : 'definition',
              'valueCanonical' : 'http://hl7.org/fhir/uv/tx-tests/FeatureDefinition/test-version'
            },
            {
              'url' : 'value',
              'valueCode' : this.config.txVersion
            },
            {
              'extension' : [
                {
                  'url' : 'name',
                  'valueCode' : 'mode'
                },
                {
                  'url' : 'value',
                  'valueCode' : 'tx.fhir.org'
                }
              ],
              'url' : 'qualifier'
            }
          ],
          'url' : 'http://hl7.org/fhir/uv/application-feature/StructureDefinition/feature'
        },
        {
          'extension' : [
            {
              'url' : 'definition',
              'valueCanonical' : 'http://hl7.org/fhir/uv/tx-ecosystem/FeatureDefinition/CodeSystemAsParameter'
            },
            {
              'url' : 'value',
              'valueBoolean' : true
            }
          ],
          'url' : 'http://hl7.org/fhir/uv/application-feature/StructureDefinition/feature'
        }
      ],
      url: `${baseUrl}/CapabilityStatement/tx`,
      version: `${fhirVersion}-${serverVersion}`,
      name: this.config.name || 'FHIRTerminologyServer',
      title: this.config.title || 'FHIR Terminology Server Conformance Statement',
      status: 'active',
      date: now,
      contact: this.config.contact || [
        {
          telecom: [
            {
              system: 'other',
              value: this.config.contactUrl || 'http://example.org/'
            }
          ]
        }
      ],
      description: this.config.description || 'FHIR Terminology Server',
      kind: 'instance',
      instantiates: [
        'http://hl7.org/fhir/CapabilityStatement/terminology-server'
      ],
      software: {
        name: this.config.softwareName || 'FHIR Terminology Server',
        version: serverVersion,
        // only when it's known - this used to fall back to the time of the request
        ...(this.config.releaseDate ? { releaseDate: this.config.releaseDate } : {})
      },
      implementation: {
        description: `FHIR Server running at ${baseUrl}`,
        url: baseUrl
      },
      fhirVersion: fhirVersion,
      format: ['application/fhir+xml', 'application/fhir+json'],
      rest: [
        {
          mode: 'server',
          security: {
            cors: true
          },
          resource: [
            {
              type: 'CodeSystem',
              interaction: [
                { code: 'read', documentation: 'Read a code system' },
                { code: 'search-type', documentation: 'Search the code systems' }
              ],
              searchParam: [
                { name: 'url', type: 'uri' },
                { name: 'version', type: 'token' },
                { name: 'name', type: 'string' },
                { name: 'title', type: 'string' },
                { name: 'status', type: 'token' },
                { name: '_id', type: 'token' }
              ],
              operation: [
                { name: 'lookup', definition: 'http://hl7.org/fhir/OperationDefinition/CodeSystem-lookup' },
                { name: 'validate-code', definition: 'http://hl7.org/fhir/OperationDefinition/CodeSystem-validate-code' },
                { name: 'subsumes', definition: 'http://hl7.org/fhir/OperationDefinition/CodeSystem-subsumes' }
              ]
            },
            {
              type: 'ValueSet',
              interaction: [
                { code: 'read', documentation: 'Read a ValueSet' },
                { code: 'search-type', documentation: 'Search the value sets' }
              ],
              searchParam: [
                { name: 'url', type: 'uri' },
                { name: 'version', type: 'token' },
                { name: 'name', type: 'string' },
                { name: 'title', type: 'string' },
                { name: 'status', type: 'token' },
                { name: '_id', type: 'token' }
              ],
              operation: [
                { name: 'expand', definition: 'http://hl7.org/fhir/OperationDefinition/ValueSet-expand' },
                { name: 'validate-code', definition: 'http://hl7.org/fhir/OperationDefinition/ValueSet-validate-code' },
                { name: 'compare', definition: 'http://hl7.org/fhir/tools/OperationDefinition/ValueSet-compare' }
              ]
            },
            {
              type: 'ConceptMap',
              interaction: [
                { code: 'read', documentation: 'Read a ConceptMap' },
                { code: 'search-type', documentation: 'Search the concept maps' }
              ],
              searchParam: [
                { name: 'url', type: 'uri' },
                { name: 'version', type: 'token' },
                { name: 'name', type: 'string' },
                { name: 'title', type: 'string' },
                { name: 'status', type: 'token' },
                { name: '_id', type: 'token' }
              ],
              operation: [
                { name: 'translate', definition: 'http://hl7.org/fhir/OperationDefinition/ConceptMap-translate' }
                // closure is system level, not ConceptMap level - see rest.operation below
              ]
            }
          ],
          interaction: [
            { code: 'transaction' }
          ],
          operation: [
            { name: 'expand', definition: 'http://hl7.org/fhir/OperationDefinition/ValueSet-expand' },
            { name: 'lookup', definition: 'http://hl7.org/fhir/OperationDefinition/CodeSystem-lookup' },
            { name: 'subsumes', definition: 'http://hl7.org/fhir/OperationDefinition/CodeSystem-subsumes' },
            { name: 'validate-code', definition: 'http://hl7.org/fhir/OperationDefinition/Resource-validate-code' },
            { name: 'translate', definition: 'http://hl7.org/fhir/OperationDefinition/ConceptMap-translate' },
            // only when the administrator has turned it on (modules.tx.closure)
            ...(this.config.closure ? [{ name: 'closure', definition: 'http://hl7.org/fhir/OperationDefinition/ConceptMap-closure' }] : []),
            { name: 'compare', definition: 'http://hl7.org/fhir/tools/OperationDefinition/ValueSet-compare' },
            { name: 'cache-control', definition: 'http://hl7.org/fhir/tools/OperationDefinition/cache-control' },
            { name: 'versions', definition: 'http://hl7.org/fhir/OperationDefinition/fhir-versions' }
          ]
        }
      ]
    };
  }

  /**
   * Build TerminologyCapabilities resource
   * @param {Object} endpoint - Endpoint info
   * @param {Object} provider - Provider for code systems and resources
   * @returns {Object} TerminologyCapabilities resource
   */
  async buildTerminologyCapabilities(endpoint, provider) {
    const now = new Date().toISOString();
    const baseUrl = this.resolveBaseUrl(endpoint);
    const serverVersion = this.config.serverVersion || '1.0.0';

    const tc = {
      resourceType: 'TerminologyCapabilities',
      id: this.config.id || 'FhirServer',
      url: `${baseUrl}/TerminologyCapabilities/tx`,
      version: serverVersion,
      name: this.config.name || 'FHIRTerminologyServerCapabilities',
      title: this.config.title || 'FHIR Terminology Server Capability Statement',
      status: 'active',
      date: now,
      contact: this.config.contact || [
        {
          telecom: [
            {
              system: 'other',
              value: this.config.contactUrl || 'http://example.org/'
            }
          ]
        }
      ],
      description: this.config.description || 'Terminology Capability Statement for FHIR Terminology Server',
      kind: 'instance',
      codeSystem: await this.buildCodeSystemEntries(provider),
      expansion: this.buildExpansionCapabilities(),
      validateCode: this.buildValidateCodeCapabilities(),
      translation: this.buildTranslationCapabilities()
    };
    if (this.config.closure) {
      // closure tables relate concepts within one code system, never across them
      tc.closure = { translation: false };
    }

    return tc;
  }

  /**
   * Build codeSystem entries from provider
   * @param {Object} provider - Provider with codeSystems and codeSystemFactories
   * @returns {Object[]} Array of codeSystem entries
   */
  async buildCodeSystemEntries(provider) {
    const stamp = this._providerStamp(provider);
    if (stamp !== null) {
      const cached = this._csEntriesCache.get(provider);
      if (cached && cached.stamp === stamp) {
        return cached.entries;
      }
    }
    const seenSystems = new Map(); // url -> entry for deduplication

    // Listing a code system (version) here says this server supports it: $validate-code works
    // on it. That's how the tx ecosystem reads it (and what Ontoserver means), whatever the
    // content element says. So only CodeSystem resources with content complete or fragment are
    // listed; not-present stubs, examples and supplements aren't. A code system we hold a stub
    // for but support natively is listed by its factory below. This applies to each version
    // separately
    if (provider && provider.codeSystems) {
      for (const cs of provider.codeSystems.values()) {
        const url = cs.url || (cs.jsonObj && cs.jsonObj.url);
        const version = cs.version || (cs.jsonObj && cs.jsonObj.version);
        const content = cs.content || (cs.jsonObj && cs.jsonObj.content);

        if (url && MetadataHandler.LISTED_CONTENT.includes(content)) {
          this.addCodeSystemEntry(seenSystems, url, version, content);
        }
      }
    }

    // Process provider.codeSystemFactories (factory providers)
    if (provider && provider.codeSystemFactories) {
      for (const factory of provider.codeSystemFactories.values()) {
        const url = factory.system();
        const version = factory.version();

        if (url) {
          this.addCodeSystemEntry(seenSystems, url, version, factory.content());
        }
      }
    }

    this.markDefaultVersions(provider, seenSystems);

    // Convert map to array and sort by URI
    const entries = Array.from(seenSystems.values());
    entries.sort((a, b) => (a.uri || '').localeCompare(b.uri || ''));

    const result = entries.length > 0 ? entries : undefined;
    if (stamp !== null) {
      this._csEntriesCache.set(provider, { stamp, entries: result });
    }
    return result;
  }

  /**
   * Mark the version a request that names no version gets - the default - as isDefault. That's
   * what getCodeSystemProvider() finds under the url alone: a native code system (factory) first,
   * else the CodeSystem resource the provider keeps there (the most recent of the versions loaded,
   * see Provider.addCodeSystem). A code system with only one version has that as its default,
   * however it's held
   */
  markDefaultVersions(provider, seenSystems) {
    for (const [url, entry] of seenSystems) {
      if (!entry.version || entry.version.length === 0) {
        continue;
      }
      let def = null;
      const factory = provider && provider.codeSystemFactories ? provider.codeSystemFactories.get(url) : null;
      if (factory) {
        def = factory.version();
      } else {
        const cs = provider && provider.codeSystems ? provider.codeSystems.get(url) : null;
        if (cs) {
          def = cs.version || (cs.jsonObj && cs.jsonObj.version) || null;
        }
      }
      if (!def && entry.version.length === 1) {
        def = entry.version[0].code;
      }
      for (const v of entry.version) {
        if (v.code === def) {
          v.isDefault = true;
        }
      }
    }
  }

  /**
   * Add or update a code system entry
   * @param {Map} seenSystems - Map of URL to entry
   * @param {string} url - Code system URL
   * @param {string} version - Code system version (may be null)
   */
  addCodeSystemEntry(seenSystems, url, version, content) {
    if (!seenSystems.has(url)) {
      // Create new entry
      const entry = { uri: url };
      if (version) {
        entry.version = [{ code: version }];
      }
      if (content) {
        entry.content = content;
      }
      seenSystems.set(url, entry);
    } else if (version) {
      // Add version to existing entry
      const entry = seenSystems.get(url);
      if (!entry.version) {
        entry.version = [];
      }
      // content is per code system, not per version: report the best of the versions listed
      // (complete over fragment), so clients can prefer a server with the whole code system
      if (content && MetadataHandler.contentRank(content) > MetadataHandler.contentRank(entry.content)) {
        entry.content = content;
      }
      // Check if version already exists
      if (!entry.version.some(v => v.code === version)) {
        entry.version.push({ code: version });
      }
    }
  }

  /**
   * Build expansion capabilities
   * @returns {Object} Expansion capabilities object
   */
  buildExpansionCapabilities() {
    return {
      parameter: [
        // NOTE: `cache-id` is deliberately not advertised as an expansion parameter.
        // Caching is now discovered via the $cache-control operation in the
        // CapabilityStatement, not by advertising a cache-id parameter here. The old
        // advertisement implied the implicit "auto-create on first sight" protocol,
        // which has been replaced: a cache must be created explicitly with
        // $cache-control?mode=start before its cache-id can be used. Clients that
        // only know the old mechanism will see no cache-id parameter and simply not
        // cache (inlining each request), which is correct, just not optimised.
        {
          name: 'tx-resource',
          documentation: 'Additional valuesets needed for evaluation e.g. value sets referred to from the import statement of the value set being expanded'
        },
        // Parameters the $expand handler reads - see handleTypeLevelExpand in
        // tx/workers/expand.js and TxParameters.seeParameter in tx/params.js.
        // Keep this list in step with those when adding a parameter.
        { name: 'abstract' },
        { name: 'activeOnly' },
        { name: 'check-system-version' },
        { name: 'check-valueset-version' },
        { name: 'count' },
        { name: 'default-to-latest-version' },
        { name: 'default-valueset-version' },
        { name: 'designation' },
        { name: 'displayLanguage' },
        { name: 'excludeNested' },
        { name: 'excludeNotForUI' },
        { name: 'excludePostCoordinated' },
        { name: 'filter' },
        { name: 'force-system-version' },
        { name: 'force-valueset-version' },
        { name: 'includeDefinition' },
        { name: 'includeDesignations' },
        {
          name: 'limit',
          documentation: 'Upper bound on the size of the expansion; the operation fails as too-costly beyond it'
        },
        { name: 'no-cache' },
        { name: 'offset' },
        { name: 'profile' },
        { name: 'property' },
        {
          name: 'sort',
          documentation: 'code | display | design | prop:{name}; prefix with - to reverse. Ignored for hierarchical expansions'
        },
        { name: 'system-version' },
        { name: 'url' },
        { name: 'useSupplement' },
        { name: 'valueSet' },
        { name: 'valueSetVersion' }
      ],
      textFilter: 'On code systems loaded from files and packages, a text filter ignores case, and accents on Latin, Greek and Cyrillic letters. ' +
        'It matches concepts whose code, display, definition or a designation contains the text. ' +
        'A filter of several words also matches a display or designation in which each word starts a word, ' +
        'in any order; for this, punctuation and spaces only separate words. The closest matches come first. ' +
        'Other code systems, such as SNOMED CT, LOINC and RxNorm, match text in their own way.'
    };
  }

  /**
   * Build validateCode capabilities
   * @returns {Object} ValidateCode capabilities object
   */
  buildValidateCodeCapabilities() {
    return {
      "translations" : true
    };
  }

  /**
   * Build translation capabilities
   * @returns {Object} Translation capabilities object
   */
  buildTranslationCapabilities() {
    return {
      needsMap : false
    };
  }

  /**
   * Map short FHIR version to full version string
   * @param {string} version - Short version (e.g., '4.0')
   * @returns {string} Full version (e.g., '4.0.1')
   */
  mapFhirVersion(version) {
    const versionMap = {
      '3.0': '3.0.2',
      '4.0': '4.0.1',
      '4.3': '4.3.0',
      '5.0': '5.0.0',
      '6.0': '6.0.0'
    };
    return versionMap[version] || version || '4.0.1';
  }
}

module.exports = { MetadataHandler };