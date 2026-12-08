//
// Search Worker - Handles resource search operations
//
// GET /{type}?{params}
// POST /{type}/_search
//

const { TerminologyWorker } = require('./worker');
const { Utilities, getValuePrimitive } = require("../../library/utils/utilities");
const { VersionUtilities } = require("../../library/fhir/version-utilities");
const {debugLog} = require("../operation-context");
const {acceptsHtml} = require("../tx-html");

const { Issue, OperationOutcome, buildOperationOutcome } = require('../library/operation-outcome');
class SearchWorker extends TerminologyWorker {
  /**
   * @param {OperationContext} opContext - Operation context
   * @param {Logger} log - Logger instance
   * @param {Provider} provider - Provider for code systems and resources
   * @param {LanguageDefinitions} languages - Language definitions
   * @param {I18nSupport} i18n - Internationalization support
   */
  constructor(opContext, log, provider, languages, i18n) {
    super(opContext, log, provider, languages, i18n);
  }

  /**
   * Get operation name
   * @returns {string}
   */
  opName() {
    return 'search';
  }


  // Allowed search parameters
  static ALLOWED_PARAMS = [
    '_offset', '_count', '_elements', '_sort', '_summary', '_total', '_format',
    'url', 'url:below', 'url:contains', 'version', 'content-mode', 'date', 'description',
    'supplements', 'identifier', 'jurisdiction', 'name',
    'publisher', 'status', 'system', 'title', 'text',
    'source-system', 'target-system'
  ];

  // Summary elements for _summary=true (marked elements per resource type)
  // a page of search results in the web pages (an API client gets 1000 at a time); someone not
  // logged in sees only the first, of this size, when auth.loginForExpensive is on
  static HTML_PAGE_SIZE = 20;

  static SUMMARY_ELEMENTS = {
    CodeSystem: ['meta', 'url', 'version', 'name', 'title', 'status', 'experimental', 'date', 'publisher', 'description', 'jurisdiction', 'content'],
    ValueSet: ['meta', 'url', 'version', 'name', 'title', 'status', 'experimental', 'date', 'publisher', 'description', 'jurisdiction'],
    ConceptMap: ['meta', 'url', 'version', 'name', 'title', 'status', 'experimental', 'date', 'publisher', 'description', 'jurisdiction']
  };

  // Sortable fields
  static SORT_FIELDS = ['id', 'url', 'version', 'date', 'name', 'vurl'];

  /**
   * Extract flat search parameters from GET query or POST body (form-urlencoded,
   * FHIR Parameters resource in XML/JSON, or flat JSON object).
   * @param {express.Request} req
   * @returns {Object}
   */
  extractParams(req) {
    if (req.method !== 'POST') {
      return req.query || {};
    }
    const base = { ...(req.query || {}) };
    const body = req.body;
    if (body === undefined || body === null) {
      return base;
    }
    if (typeof body !== 'object' || Array.isArray(body)) {
      throw new Issue('error', 'invalid', null, 'TX_SEARCH_PARAMS_NOT_OBJECT',
        this.i18n.translate('TX_SEARCH_PARAMS_NOT_OBJECT', this.opContext.langs), 'invalid-data', 400);
    }
    if (body.resourceType) {
      if (body.resourceType !== 'Parameters') {
        throw new Issue('error', 'invalid', null, 'Wrong_type_for_resource_expected',
          this.i18n.translate('Wrong_type_for_resource_expected', this.opContext.langs,
            ['Parameters', body.resourceType]), 'invalid-data', 400);
      }
      for (const p of (Array.isArray(body.parameter) ? body.parameter : [])) {
        if (!p || typeof p.name !== 'string' || !p.name) {
          continue;
        }
        const v = getValuePrimitive(p);
        if (v === null || v === undefined) {
          // a search parameter has a primitive value (as a flat body must, in searchParamsFor)
          if (p.resource !== undefined || p.part !== undefined || Object.keys(p).some(k => k.startsWith('value'))) {
            throw new Issue('error', 'invalid', null, 'TX_SEARCH_PARAM_NOT_PRIMITIVE',
              this.i18n.translate('TX_SEARCH_PARAM_NOT_PRIMITIVE', this.opContext.langs, [p.name]), 'invalid-data', 400);
          }
          continue;
        }
        const strVal = String(v);
        if (Object.prototype.hasOwnProperty.call(base, p.name)) {
          if (Array.isArray(base[p.name])) {
            base[p.name].push(strVal);
          } else {
            base[p.name] = [base[p.name], strVal];
          }
        } else {
          base[p.name] = strVal;
        }
      }
      return base;
    }
    return { ...base, ...body };
  }

  /**
   * Handle a search request
   * @param {express.Request} req - Express request (with txProvider attached)
   * @param {express.Response} res - Express response
   * @param {string} resourceType - The resource type (CodeSystem, ValueSet, ConceptMap)
   * @param {Object} log - Logger instance
   */
  async handle(req, res, resourceType) {
    try {
      const params = this.extractParams(req);

      this.log.debug(`Search ${resourceType} with params:`, params);

      if (!params || typeof params !== 'object' || Array.isArray(params)) {
        return res.status(400).json(buildOperationOutcome('error', 'invalid',
          this.i18n.translate('TX_SEARCH_PARAMS_NOT_OBJECT', this.opContext.langs), 'invalid-data'));
      }

      // Parse pagination parameters
      const firstVal = (v) => (Array.isArray(v) ? v[0] : v);
      const offsetRaw = firstVal(params._offset);
      const offset = Math.max(0, parseInt(offsetRaw) || 0);
      const summary = firstVal(params._summary) || 'false';
      const totalMode = firstVal(params._total) || 'accurate';

      // Determine elements based on _summary parameter
      let elements;
      switch (summary) {
        case 'true':
          elements = SearchWorker.SUMMARY_ELEMENTS[resourceType] || [];
          break;
        case 'text':
          elements = ['resourceType', 'id', 'meta', 'text'];
          break;
        case 'data':
          elements = null; // no filter for terminology
          break;
        default: {
          const rawElements = Array.isArray(params._elements) ? params._elements.join(',') : params._elements;
          elements = rawElements ? decodeURIComponent(String(rawElements)).split(',').map(e => e.trim()) : null;
          break;
        }
      }

      // Default page size depends on the return format: browsers get small pages
      // (20), while API clients (json/xml) get big ones (1000) - they just want
      // the data, and small pages make crawlers (e.g. the tx registry) painfully
      // slow. An explicit _count always wins, subject to the caps.
      const defaultCount = acceptsHtml(req) ? SearchWorker.HTML_PAGE_SIZE : 1000;
      const countRaw = firstVal(params._count);
      const count = summary === 'count' ? 0 : Math.min(elements ? 2000 : 200, countRaw !== undefined && countRaw !== null && Utilities.isInteger(String(countRaw)) ? parseInt(countRaw) : defaultCount);
      const sort = firstVal(params._sort) || "id";

      // A person using the HTML search form gets a partial match on url (e.g. an OID); an API
      // client gets the match it always has, because clients look resources up by url and
      // count on what comes back
      const partialUrl = acceptsHtml(req);

      // Get matching resources
      let matches = [];
      switch (resourceType) {
        case 'CodeSystem':
          matches = this.searchCodeSystems(params, partialUrl);
          break;

        case 'ValueSet':
          matches = await this.searchValueSets(params, elements, partialUrl);
          break;

        case 'ConceptMap':
          // Not implemented yet - return empty set
          matches = await this.searchConceptMaps(params, elements, partialUrl);
          break;

        default:
          matches = [];
      }

      // _id: the resource with that logical id (an exact match; a list separated by commas
      // matches any of them)
      if (params._id) {
        const idLists = [].concat(params._id).map(v => String(v).split(','));
        matches = matches.filter(m => idLists.every(ids => ids.includes(m.id)));
      }

      // Sort results
      matches = this.sortResults(matches, sort);
      if (summary !== 'count') {
        matches = await this.loadPage(matches, offset, count);
      }

      // Build and return the bundle
      const bundle = this.buildSearchBundle(
        req, resourceType, matches, offset, count, elements, summary, totalMode, params
      );
      req.logInfo = `${bundle.entry ? bundle.entry.length : 0} matches`;
      return res.json(bundle);

    } catch (error) {
      this.log.error(error);
      debugLog(error);
      req.logInfo = "error "+(error.msgId || error.className);
      if (error instanceof Issue) {
        const oo = new OperationOutcome();
        oo.addIssue(error);
        return res.status(error.statusCode || 500).json(oo.jsonObj);
      }
      return res.status(500).json(buildOperationOutcome('error', 'exception', error.message));
    }
  }

  /**
   * Search CodeSystems
   */
  searchCodeSystems(params, partialUrl = false) {
    const matches = [];

    // Extract search parameters (excluding special params), preserving repeated params as AND criteria
    const searchParams = this.searchParamsFor(params, partialUrl).map(({ name, value }) => ({
      name,
      value: name == 'url' || name == 'url:below' || name == 'version' ? value : value.toLowerCase()
    }));

    // If no search params, return all
    const hasSearchParams = searchParams.length > 0;

    this.searchCodeSystemResources(searchParams, hasSearchParams, matches);
    this.searchCodeSystemProviders(searchParams, hasSearchParams, matches);

    return matches;
  }

  /**
   * The search parameters to hand to the providers: the allowed ones that have a value. url is
   * an exact match, url:below a left match (the url starts with the value, case-sensitive) and
   * url:contains the url contains the value, without regard to case. With partialUrl (the HTML
   * search form), url becomes url:contains, and the value is trimmed (a form value often picks
   * up a space). Repeated query parameters expand into separate AND-ed criteria; non-primitive
   * values in POST /_search JSON are rejected with 400.
   * @param {Object} params - the request parameters
   * @param {boolean} partialUrl
   * @returns {Array<{name: string, value: string}>}
   */
  searchParamsFor(params, partialUrl) {
    const searchParams = [];
    for (const [key, rawValue] of Object.entries(params || {})) {
      if (!key.startsWith('_') && rawValue !== undefined && rawValue !== null && rawValue !== '' && SearchWorker.ALLOWED_PARAMS.includes(key)) {
        const values = Array.isArray(rawValue) ? rawValue : [rawValue];
        for (const v of values) {
          if (v === undefined || v === null || v === '') {
            continue;
          }
          if (typeof v !== 'string' && typeof v !== 'number' && typeof v !== 'boolean') {
            throw new Issue('error', 'invalid', null, 'TX_SEARCH_PARAM_NOT_PRIMITIVE',
              this.i18n.translate('TX_SEARCH_PARAM_NOT_PRIMITIVE', this.opContext.langs, [key]), 'invalid-data', 400);
          }
          const strVal = String(v);
          if (key === 'url' && partialUrl) {
            if (strVal.trim()) {
              searchParams.push({ name: 'url:contains', value: strVal.trim() });
            }
          } else {
            searchParams.push({ name: key, value: strVal });
          }
        }
      }
    }
    return searchParams;
  }

  /**
   * Search ValueSets by delegating to providers
   */
  async searchValueSets(params, elements, partialUrl = false) {
    const allMatches = [];

    // Convert params object to array format expected by ValueSet providers
    // Exclude control params (_offset, _count, _elements, _sort)
    const searchParams = this.searchParamsFor(params, partialUrl);
    const source = params.source || null;

    for (const vsp of this.provider.valueSetProviders) {
      if (!source || source == vsp.sourcePackage()) {
        this.deadCheck('searchValueSets-providers');
        const results = await vsp.searchValueSets(searchParams, elements);
        if (results && Array.isArray(results)) {
          for (const vs of results) {
            this.deadCheck('searchValueSets-results');
            allMatches.push(vs.jsonObj || vs);
          }
        }
      }
    }

    return allMatches;
  }

  /**
   * Search ConceptMaps by delegating to providers
   */
  async searchConceptMaps(params, elements, partialUrl = false) {
    const allMatches = [];

    // Convert params object to array format expected by ValueSet providers
    // Exclude control params (_offset, _count, _elements, _sort)
    const searchParams = this.searchParamsFor(params, partialUrl);
    const source = params.source || null;

    for (const cmsp of this.provider.conceptMapProviders) {
      if (!source || source == cmsp.sourcePackage()) {
        this.deadCheck('searchConceptMaps-providers');
        const results = await cmsp.searchConceptMaps(searchParams, elements);
        if (results && Array.isArray(results)) {
          for (const vs of results) {
            this.deadCheck('searchConceptMaps-results');
            allMatches.push(vs.jsonObj || vs);
          }
        }
      }
    }

    return allMatches;
  }

  /**
   * Check if a value matches the search term (partial, case-insensitive)
   */
  matchValue(propValue, searchValue) {
    if (propValue === undefined || propValue === null) {
      return false;
    }

    const strValue = String(propValue).toLowerCase();
    return strValue.includes(searchValue);
  }

  /**
   * Check if jurisdiction matches - jurisdiction is an array of CodeableConcept
   */
  matchJurisdiction(jurisdictions, searchValue) {
    if (!jurisdictions || !Array.isArray(jurisdictions)) {
      return false;
    }

    for (const cc of jurisdictions) {
      // Check coding array
      if (cc.coding && Array.isArray(cc.coding)) {
        for (const coding of cc.coding) {
          if (coding.code && coding.code.toLowerCase().includes(searchValue)) {
            return true;
          }
          if (coding.display && coding.display.toLowerCase().includes(searchValue)) {
            return true;
          }
        }
      }
      // Check text
      if (cc.text && cc.text.toLowerCase().includes(searchValue)) {
        return true;
      }
    }

    return false;
  }

  /**
   * A provider that doesn't hold its resources in memory can return matches that only carry
   * what a search is sorted by, and a load() that reads the resource (see VSACValueSetProvider):
   * read the ones on this page. One that can't be read (it was rejected when it was parsed) is
   * dropped, and the next match moves up onto the page; the total counts the dropped ones less.
   * A rejected match on a page not asked for is still counted: rejected rows are rare, and
   * finding out exactly which matches are good would mean reading all of them
   */
  async loadPage(matches, offset, count) {
    let start = offset;
    let end = Math.min(matches.length, offset + count);
    while (start < end) {
      this.deadCheck('search-load');
      const page = [];
      for (let i = start; i < end; i++) {
        if (matches[i].load) {
          page.push(i);
        }
      }
      const loaded = await Promise.all(page.map(i => matches[i].load()));
      let dropped = 0;
      page.forEach((i, n) => {
        matches[i] = loaded[n] || null;
        if (!loaded[n]) {
          dropped++;
        }
      });
      if (dropped === 0) {
        break;
      }
      // the matches after the page move up to fill it: read those
      matches = matches.filter(m => m !== null);
      start = end - dropped;
      end = Math.min(matches.length, offset + count);
    }
    return matches;
  }

  /**
   * Sort results by the specified field
   */
  sortResults(results, sortField) {
    if (!SearchWorker.SORT_FIELDS.includes(sortField)) {
      return results;
    }

    return results.sort((a, b) => {
      if (sortField === 'vurl') {
        // Sort by url then version
        const urlCompare = (a.url || '').localeCompare(b.url || '');
        if (urlCompare !== 0) return urlCompare;
        return (a.version || '').localeCompare(b.version || '');
      }

      const aVal = a[sortField] || '';
      const bVal = b[sortField] || '';
      return String(aVal).localeCompare(String(bVal));
    });
  }

  /**
   * Build a FHIR search Bundle with pagination
   */
  buildSearchBundle(req, resourceType, allMatches, offset, count, elements, summary, totalParam, params = null) {
    const totalCount = allMatches.length;

    // Handle _summary=count - only return total, no entries
    if (summary === 'count') {
      return {
        resourceType: 'Bundle',
        type: 'searchset',
        total: totalCount
      };
    }

    // Get the slice for this page
    const pageResults = allMatches.slice(offset, offset + count);

    // Build base URL for pagination links
    const protocol = req.protocol;
    const host = req.get('host');
    const basePath = req.baseUrl + req.path;
    const baseUrl = `${protocol}://${host}${basePath}`;

    // Preserve search params for pagination links (excluding _offset)
    const searchParams = new URLSearchParams();
    const effectiveParams = params || this.extractParams(req);
    for (const [key, value] of Object.entries(effectiveParams)) {
      if (key !== '_offset' && value !== undefined && value !== null && value !== '') {
        if (Array.isArray(value)) {
          for (const v of value) {
            if (v !== undefined && v !== null && v !== '') {
              searchParams.append(key, String(v));
            }
          }
        } else {
          searchParams.append(key, String(value));
        }
      }
    }

    // Build pagination links
    const links = [];

    // Self link
    const selfParams = new URLSearchParams(searchParams);
    selfParams.set('_offset', offset);
    links.push({
      relation: 'self',
      url: `${baseUrl}?${selfParams.toString()}`
    });

    // First link
    const firstParams = new URLSearchParams(searchParams);
    firstParams.set('_offset', 0);
    links.push({
      relation: 'first',
      url: `${baseUrl}?${firstParams.toString()}`
    });

    // Previous link (if not on first page)
    if (offset > 0) {
      const prevParams = new URLSearchParams(searchParams);
      prevParams.set('_offset', Math.max(0, offset - count));
      links.push({
        relation: 'previous',
        url: `${baseUrl}?${prevParams.toString()}`
      });
    }

    // Next link (if more results)
    if (offset + count < totalCount) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('_offset', offset + count);
      links.push({
        relation: 'next',
        url: `${baseUrl}?${nextParams.toString()}`
      });
    }

    // Last link
    const lastOffset = Math.max(0, Math.floor((totalCount - 1) / count) * count);
    const lastParams = new URLSearchParams(searchParams);
    lastParams.set('_offset', lastOffset);
    links.push({
      relation: 'last',
      url: `${baseUrl}?${lastParams.toString()}`
    });

    // Build entries
    const entries = pageResults.map(resource => {
      // Apply _elements or _summary filter if specified
      let filteredResource = resource;
      if (elements) {
        filteredResource = this.filterElements(resource, elements);
      }

      return {
        fullUrl: `${protocol}://${host}${req.baseUrl}/${resourceType}/${resource.id}`,
        resource: filteredResource,
        search: {
          mode: 'match'
        }
      };
    });

    const bundle = {
      resourceType: 'Bundle',
      type: 'searchset',
      link: links,
      entry: entries
    };
    // Add total unless _total=none
    if (totalParam !== 'none') {
      bundle.total = totalCount;
    }
    return bundle;
  }

  /**
   * Filter resource to only include specified elements
   */
  filterElements(resource, elements) {
    // Always include resourceType and id
    const filtered = {
      resourceType: resource.resourceType,
      id: resource.id
    };

    for (const element of elements) {
      if (resource[element] !== undefined) {
        filtered[element] = resource[element];
      }
    }

    // Mark as SUBSETTED per FHIR spec
    filtered.meta = filtered.meta ? { ...filtered.meta } : {};
    filtered.meta.tag = [
      ...(filtered.meta.tag || []),
      { system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationValue', code: 'SUBSETTED' }
    ];

    return filtered;
  }

  searchCodeSystemResources(searchParams, hasSearchParams, matches) {
    for (const [key, cs] of this.provider.codeSystems) {
      this.deadCheck('searchCodeSystems');

      if (key == cs.vurl) {
        const json = cs.jsonObj;

        if (!hasSearchParams) {
          matches.push(json);
          continue;
        }

        // Check each search parameter for partial match
        let isMatch = true;
        for (const { name: param, value: searchValue } of searchParams) {

          // Map content-mode to content property
          const jsonProp = param === 'content-mode' ? 'content' : param;

          if (param === 'jurisdiction') {
            // Special handling for jurisdiction - array of CodeableConcept
            if (!this.matchJurisdiction(json.jurisdiction, searchValue)) {
              isMatch = false;
              break;
            }
          } else if (param === 'text') {
            const propValue = json.title + json.description;
            if (!this.matchValue(propValue, searchValue)) {
              isMatch = false;
              break;
            }
          } else if (param === 'version') { // version-aware matching
            if (!VersionUtilities.versionSearchMatches(searchValue, json.version, VersionUtilities.versionAlgorithmOf(json))) {
              isMatch = false;
              break;
            }
          } else if (param === 'url' || param === 'system') { // exact match
            const propValue = json.url;
            if (propValue !== searchValue) {
              isMatch = false;
              break;
            }
          } else if (param === 'url:below') { // a left match, case-sensitive
            if (!(json.url || '').startsWith(searchValue)) {
              isMatch = false;
              break;
            }
          } else if (param === 'url:contains') { // partial, without regard to case
            if (!(json.url || '').toLowerCase().includes(searchValue)) {
              isMatch = false;
              break;
            }
          } else {
            // Standard partial text match
            const propValue = json[jsonProp];
            if (!this.matchValue(propValue, searchValue)) {
              isMatch = false;
              break;
            }
          }
        }

        if (isMatch) {
          matches.push(json);
        }
      }
    }
  }

  searchCodeSystemProviders(searchParams, hasSearchParams, matches) {
    let seen = new Set();
    for (const csp of this.provider.codeSystemFactories.values()) {
      this.deadCheck('searchCodeSystems');

      if (seen.has(csp.id())) {
        continue;
      }
      seen.add(csp.id());

      let json = {
        resourceType: "CodeSystem",
        id: "x-" + csp.id(),
        url: csp.system(),
        version: csp.version(),
        name: csp.name(),
        status: "active",
        description: "This is a place holder for the code system which is fully supported through internal means (not by this code system)",
        content: "not-present"
      }
      if (!json.version) {
        // no version (the internal code systems without one): no element, rather than version: null
        delete json.version;
      }
      if (csp.webSource()) {
        json.extension = [{ url: "http://hl7.org/fhir/StructureDefinition/web-source", valueUrl : csp.webSource()}];
      }

      if (!hasSearchParams) {
        matches.push(json);
        continue;
      }

      // Check each search parameter for partial match
      let isMatch = true;
      for (const { name: param, value: searchValue } of searchParams) {

        // Map content-mode to content property
        const jsonProp = param === 'content-mode' ? 'content' : param;

        if (param === 'jurisdiction') {
          // Special handling for jurisdiction - array of CodeableConcept
          if (!this.matchJurisdiction(json.jurisdiction, searchValue)) {
            isMatch = false;
            break;
          }
        } else if (param === 'text') {
          const propValue = json.title + json.description;
          if (!this.matchValue(propValue, searchValue)) {
            isMatch = false;
            break;
          }
        } else if (param === 'version') { // version-aware matching
          if (!VersionUtilities.versionSearchMatches(searchValue, json.version)) {
            isMatch = false;
            break;
          }
        } else if (param === 'url' || param === 'system') { // exact match
          const propValue = json.url;
          if (propValue !== searchValue) {
            isMatch = false;
            break;
          }
        } else if (param === 'url:below') { // a left match, case-sensitive
          if (!(json.url || '').startsWith(searchValue)) {
            isMatch = false;
            break;
          }
        } else if (param === 'url:contains') { // partial, without regard to case
          if (!(json.url || '').toLowerCase().includes(searchValue)) {
            isMatch = false;
            break;
          }
        } else {
          // Standard partial text match
          const propValue = json[jsonProp];
          if (!this.matchValue(propValue, searchValue)) {
            isMatch = false;
            break;
          }
        }
      }

      if (isMatch) {
        matches.push(json);
      }
    }
  }
}

module.exports = SearchWorker;