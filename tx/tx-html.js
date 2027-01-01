//
// TX HTML Rendering Module
//
// Renders FHIR resources as HTML for browser clients
//

const path = require('path');
const htmlServer = require('../library/html/html-server');
const Logger = require('../library/server/logger');
const packageJson = require("../package.json");
const escape = require('escape-html');
const { checkResourceNarratives } = require('../library/fhir/narrative-check');
const parse5 = require('parse5');
const {ExpandWorker} = require("./workers/expand");
const ValueSet = require("./library/valueset");
const {CodeSystemXML} = require("./xml/codesystem-xml");
const {ValueSetXML} = require("./xml/valueset-xml");
const {BundleXML} = require("./xml/bundle-xml");
const {CapabilityStatementXML} = require("./xml/capabilitystatement-xml");
const {TerminologyCapabilitiesXML} = require("./xml/terminologycapabilities-xml");
const {ParametersXML} = require("./xml/parameters-xml");
const {OperationOutcomeXML} = require("./xml/operationoutcome-xml");
const {debugLog} = require("./operation-context");
const {InvalidError} = require("./library/errors");
const {VALID_FILTER_OPS, MAX_RENDERED_INCLUDE_CODES, MAX_RENDERED_CONCEPTS} = require("./library/renderer");
const { negotiateFormat } = require("./library/accept");
const txOpenApi = require("./openapi");

const txHtmlLog = Logger.getInstance().child({ module: 'tx-html' });

const TEMPLATE_PATH = path.join(__dirname, 'html', 'tx-template.html');

// A resource shown in a list of search results shows at most this many of its codes (a code
// system's concepts, a value set's codes on each include, a concept map's elements), with a link
// to its own page: a search for "icd-10" listed six whole code systems, a thousand concepts each,
// a 2 MB page (tx-dev.fhir.org, 2026-11)
const MAX_CODES_IN_BUNDLE = 20;
// how many properties, and how many designations, a Parameters page ($lookup) lists: a LOINC
// hierarchy node has a child property for each of tens of thousands of children, and its page
// (25 MB, a display looked up for each) held the event loop for 2-4 s on tx.fhir.org (2026-12)
const MAX_RENDERED_PARTS_ROWS = 1000;
// Yield to the event loop and check cancellation/deadlines every N rows when rendering $lookup tables
const RENDER_PARTS_YIELD_STRIDE = 32;

// Search parameters for the search form
const SEARCH_PARAMS = [
  { name: 'url', type: 'text', label: 'URL' },
  { name: 'version', type: 'text', label: 'Version' },
  { name: 'name', type: 'text', label: 'Name' },
  { name: 'title', type: 'text', label: 'Title' },
  { name: 'status', type: 'select', label: 'Status', options: ['', 'draft', 'active', 'retired', 'unknown'] },
  { name: 'publisher', type: 'text', label: 'Publisher' },
  { name: 'description', type: 'text', label: 'Description' },
  { name: 'identifier', type: 'text', label: 'Identifier' },
  { name: 'jurisdiction', type: 'text', label: 'Jurisdiction' },
  { name: 'date', type: 'text', label: 'Date' }
];

const CODESYSTEM_PARAMS = [
  ...SEARCH_PARAMS,
  { name: 'content-mode', type: 'select', label: 'Content Mode', options: ['', 'not-present', 'example', 'fragment', 'complete', 'supplement'] },
  { name: 'supplements', type: 'text', label: 'Supplements' },
  { name: 'system', type: 'text', label: 'System' }
];

const SORT_OPTIONS = ['', 'id', 'url', 'version', 'date', 'name', 'vurl'];

const ELEMENT_OPTIONS = ['id', 'url', 'version', 'name', 'title', 'status', 'date', 'publisher', 'description'];

// Marks a value set that exists only for the request that carried it - the ones the
// operations tab on a CodeSystem builds and posts to $expand. Nobody else ever sees it,
// so rendering its uuid url and its status tells the user nothing; what they want is the
// expansion, and the filters it came from. This is FHIRsmith's own extension, in
// FHIRsmith's own namespace: it says something about how this server was asked to do
// something, not about terminology, so it does not belong in the FHIR tools namespace.
const SNOMED_URI = 'http://snomed.info/sct';

// A value set page lists the first MAX_RENDERED_INCLUDE_CODES codes of each include;
// ?_showAll=true lists them all. Underscored, as the other parameters that control how a
// result is presented are (_format, _summary, _elements), which also keeps it apart from
// the $expand parameters: the page's query string is passed to the expansion it shows.
const SHOW_ALL_PARAM = '_showAll';

const TRANSIENT_VALUESET = 'http://healthintersections.com.au/fhirsmith/StructureDefinition/valueset-transient';

const SEVERITY_ALERT_CLASS = {
  fatal: 'alert-danger',
  error: 'alert-danger',
  warning: 'alert-warning',
  information: 'alert-info',
  success: 'alert-info'
};

const SEVERITY_LABEL = {
  fatal: 'Fatal',
  error: 'Error',
  warning: 'Warning',
  information: 'Information',
  success: 'Success'
};

// ValueSet.compose.include.filter.op, in R5 spec order - the operations offered
// by the $filter form on the CodeSystem operations tab
const FILTER_OPS = [...VALID_FILTER_OPS];

// Filter/property names defined by the base specification, valid for any code system
const BASE_FILTER_PROPERTIES = ['code', 'designation', 'concept', 'status', 'inactive', 'regex'];

// Filter/property names defined by particular code systems. Any property or filter
// declared in the CodeSystem resource itself is added to these at render time
const SYSTEM_FILTER_PROPERTIES = {
  'http://www.ama-assn.org/go/cpt': ['kind', 'mod-cat-I-and-III', 'mod-cat-II', 'mod-aps', 'mod-hou', 'code', 'modifier', 'modified', 'orthopox', 'telemedicine'],
  'http://loinc.org': ['STATUS', 'COMPONENT', 'PROPERTY', 'TIME_ASPCT', 'SYSTEM', 'SCALE_TYP', 'METHOD_TYP',
    'CLASS', 'CONSUMER_NAME', 'CLASSTYPE', 'ORDER_OBS', 'DOCUMENT_SECTION', 'copyright'],
  'http://www.nlm.nih.gov/research/umls/rxnorm': ['STY', 'SAB', 'TTY'],
  'http://snomed.info/sct': ['constraint', 'expressions', 'effectiveTime', 'inactive', 'moduleId',
    'normalForm', 'normalFormTerse', 'semanticTag', 'sufficientlyDefined'],
  'http://unitsofmeasure.org': ['property', 'canonical']
};

/**
 * Load the TX HTML template
 */
function loadTemplate() {
  try {
    const templateLoaded = htmlServer.loadTemplate('tx', TEMPLATE_PATH);
    if (!templateLoaded) {
      txHtmlLog.error('Failed to load TX HTML template');
    }
  } catch (error) {
    txHtmlLog.error(`Failed to load TX HTML template: ${error.message}`);
  }
}

/**
 * Check if a request wants HTML back (by _format/format param, else Accept header).
 * Module-level so non-rendering code (e.g. the search worker choosing a default
 * page size) can make the same call the response renderer will make.
 */
function acceptsHtml(req) {
  return negotiateFormat(req).kind === 'html';
}

/** Whether this resource is one of the throwaway value sets described at TRANSIENT_VALUESET. */
function isTransientValueSet(json) {
  if (!json || json.resourceType !== 'ValueSet') {
    return false;
  }
  return (json.extension || []).some((e) => e.url === TRANSIENT_VALUESET && e.valueBoolean !== false);
}

// Whether this server publishes its library source YAML. Off unless the operator turns
// modules.tx.publishLibrarySource on, and it gates both the route and the nav item, so a
// server that does not publish it has no link to a 404.
let publishLibrarySource = false;

function setPublishLibrarySource(enabled) {
  publishLibrarySource = enabled === true;
}

function publishesLibrarySource() {
  return publishLibrarySource;
}

// Whether this server has a syndication feed (modules.tx.syndication.enabled): gates the nav
// item and the feed autodiscovery link, as publishLibrarySource does for the library
let syndicationFeed = false;

function setSyndicationFeed(enabled) {
  syndicationFeed = enabled === true;
}

// Where the view of the content is (modules.tx.view: <its endpoint>/browse), or null: the nav's
// Browse item, on every endpoint's pages (they serve the same library)
let browsePath = null;

function setBrowsePath(path) {
  browsePath = typeof path === 'string' && path ? path : null;
}

/**
 * JSON, XML or YAML source on a page, as a <pre><code class="language-..."> block: the browser
 * highlights it (static/assets/js/prism.js), and without JavaScript it is the same text, plain.
 *
 * @param {string} language 'json', 'markup' (Prism's name for XML) or 'yaml'
 * @param {string} text the source, unescaped
 */
function codeBlock(language, text) {
  return `<pre class="language-${language}"><code class="language-${language}">${escape(text)}</code></pre>`;
}

/**
 * The page body for the library source: what the file is, where to get the raw bytes, and
 * the file itself.
 */
function buildLibrarySourcePage(source, filename, endpointPath) {
  return '<p>This is the library source this server loads its content from - the code system files, '
    + 'the packages, and the terminology sources it makes available. It is shown here as it is on '
    + 'disk.</p>'
    + '<p>The same URL returns the file itself to anything that does not ask for HTML: '
    + '<code>curl -H "Accept: application/yaml" ' + escape(endpointPath) + '/library</code>, or '
    + '<a href="library?_format=yaml">' + escape(endpointPath) + '/library?_format=yaml</a>.</p>'
    + '<p>Source file: <code>' + escape(filename) + '</code></p>'
    + codeBlock('yaml', source);
}


// the most of a resource's codes, in JSON characters, that the JSON and XML tabs show (as well
// as no more than MAX_RENDERED_CONCEPTS of them): see capResourceCodes
const MAX_RENDERED_SOURCE_CHARS = 256 * 1024;

/**
 * A copy of a resource with no more than `limit` of its codes - a CodeSystem's concepts, a
 * ValueSet's include and exclude concept lists, its expansion's contains, a ConceptMap's group
 * elements - counting nested ones, depth first. What the JSON and XML tabs show: the whole resource is a link away, and a
 * page with all of ICD-10-CM in it held the event loop for seconds and helped no one. Only
 * what's cut is copied; the resource itself is not changed.
 *
 * With maxChars, the codes shown also stop once their JSON (each code's own, without the codes
 * under it) comes to that many characters, at least one code shown: a thousand ICPC-2 concepts,
 * with their translations and inclusion and exclusion texts, are a 3.4 MB XML page, which held
 * tx.fhir.org's event loop for 1.2 s and is more than the browser can highlight.
 *
 * @returns {{resource: Object, shown: number, total: number}}
 */
function capResourceCodes(resource, limit, maxChars = Infinity) {
  const budget = { left: limit, total: 0, chars: maxChars, stopped: false };
  const sizeOf = (item, child) => {
    if (maxChars === Infinity) {
      return 0;
    }
    if (child && item && typeof item === 'object' && child in item) {
      // eslint-disable-next-line no-unused-vars
      const { [child]: under, ...own } = item;
      return JSON.stringify(own).length;
    }
    return JSON.stringify(item)?.length ?? 0;
  };
  const count = (list, child) => {
    let n = 0;
    for (const item of list || []) {
      n += 1 + (Array.isArray(item?.[child]) ? count(item[child], child) : 0);
    }
    return n;
  };
  const cut = (list, child) => {
    const out = [];
    for (const item of list) {
      if (budget.left <= 0 || budget.stopped) {
        break;
      }
      const size = sizeOf(item, child);
      if (size > budget.chars && budget.left < limit) {
        budget.stopped = true;
        break;
      }
      budget.chars -= size;
      budget.left--;
      if (Array.isArray(item?.[child]) && item[child].length > 0) {
        out.push({ ...item, [child]: cut(item[child], child) });
      } else {
        out.push(item);
      }
    }
    return out;
  };
  // the lists, by where they are
  const lists = [];
  if (resource?.resourceType === 'CodeSystem' && Array.isArray(resource.concept)) {
    lists.push({ get: r => r.concept, set: (r, v) => ({ ...r, concept: v }), child: 'concept' });
  }
  if (resource?.resourceType === 'ValueSet') {
    for (const part of ['include', 'exclude']) {
      (resource.compose?.[part] || []).forEach((inc, i) => {
        if (Array.isArray(inc?.concept)) {
          lists.push({
            get: r => r.compose[part][i].concept,
            set: (r, v) => {
              const items = [...r.compose[part]];
              items[i] = { ...items[i], concept: v };
              return { ...r, compose: { ...r.compose, [part]: items } };
            },
            child: 'concept'
          });
        }
      });
    }
    if (Array.isArray(resource.expansion?.contains)) {
      lists.push({ get: r => r.expansion.contains, set: (r, v) => ({ ...r, expansion: { ...r.expansion, contains: v } }), child: 'contains' });
    }
  }
  if (resource?.resourceType === 'ConceptMap') {
    (resource.group || []).forEach((grp, i) => {
      if (Array.isArray(grp?.element)) {
        lists.push({
          get: r => r.group[i].element,
          set: (r, v) => {
            const groups = [...r.group];
            groups[i] = { ...groups[i], element: v };
            return { ...r, group: groups };
          },
          // elements don't nest
          child: null
        });
      }
    });
  }
  for (const l of lists) {
    budget.total += count(l.get(resource), l.child);
  }
  if (budget.total <= limit && maxChars === Infinity) {
    return { resource, shown: budget.total, total: budget.total };
  }
  let copy = resource;
  for (const l of lists) {
    copy = l.set(copy, cut(l.get(resource), l.child));
  }
  const shown = limit - budget.left;
  return { resource: shown === budget.total ? resource : copy, shown, total: budget.total };
}

class TxHtmlRenderer {
  renderer;
  liquid;
  languages;
  i18n;
  path;
  // for someone not logged in when auth.loginForExpensive is on: path -> the login page that
  // comes back to it, for the links past what they may see (tx.js sets it); else null
  loginUrlFor = null;

  constructor(renderer, liquid, languages, i18n, path) {
    this.renderer = renderer;
    this.liquid = liquid;
    this.languages = languages;
    this.i18n = i18n;
    this.path = path;
  }

  /**
   * Render a page with the TX template
   */
  renderPage(title, content, endpoint, startTime, { noindex = false } = {}) {
    const options = {
      version: packageJson.version,
      endpointpath: endpoint.path,
      fhirversion: endpoint.fhirVersion,
      // the template's [%ms%] (htmlServer.renderPage reads processingTime: under any other name the
      // page always said 0 ms)
      processingTime: Number.isFinite(startTime) ? Date.now() - startTime : 0,
      libraryLink: publishLibrarySource
        ? '<a href="' + escape(endpoint.path) + '/library" style="color: gold">Library</a>  &nbsp;|&nbsp;'
        : '',
      robotsMeta: noindex ? '<meta name="robots" content="noindex, nofollow"/>' : '',
      browseLink: browsePath ? '<a href="' + escape(browsePath) + '" style="color: gold">Browse</a>  &nbsp;|&nbsp;' : ''
    };
    // the OpenAPI description, on the endpoints it describes (R5)
    if (txOpenApi.describes(endpoint.fhirVersion)) {
      options.apiLink = '<a href="' + escape(endpoint.path) + '/openapi" style="color: gold">API</a>  &nbsp;|&nbsp;';
      options.apiHead = '<link rel="service-desc" type="application/json" href="' + escape(endpoint.path) + '/openapi.json"/>';
    }
    if (syndicationFeed) {
      options.libraryLink += '<a href="' + escape(endpoint.path) + '/syndication" style="color: gold">Syndication</a>  &nbsp;|&nbsp;';
      options.apiHead = (options.apiHead || '') + '<link rel="alternate" type="application/atom+xml" title="Syndication Feed" href="'
        + escape(endpoint.path) + '/syndication?_format=atom"/>';
    }

    return htmlServer.renderPage('tx', title, content, options);
  }

  /**
   * Check if request accepts HTML
   */
  acceptsHtml(req) {
    return acceptsHtml(req);
  }

  /**
   * Build page title from JSON response
   */
  buildTitle(json, req) {
    if (req.path == "/") {
      return "Server Home";
    } else {
      const resourceType = json.resourceType || 'Response';

      let pfx = resourceType;
      if (req.path.includes('$')) {
        let s = req.path.substring(req.path.indexOf('$') + 1).replace(/[^a-zA-Z].*$/, '');
        switch (s) {
          case 'expand': pfx = "Expansion for "+resourceType;
        }
      }

      if (resourceType === 'Bundle' && json.type === 'searchset') {
        // Extract the resource type being searched from self link or entries
        const selfLink = json.link?.find(l => l.relation === 'self')?.url || '';
        const typeMatch = selfLink.match(/\/(CodeSystem|ValueSet|ConceptMap)\?/);
        if (typeMatch) {
          return `Search: ${typeMatch[1]}`;
        }
        const firstEntry = json.entry?.[0]?.resource;
        const searchedType = firstEntry?.resourceType || 'Resources';
        return `Search: ${searchedType}`;
      }

      if (resourceType === 'OperationOutcome') {
        const severity = json.issue?.[0]?.severity || 'info';
        return `${severity.charAt(0).toUpperCase() + severity.slice(1)}`;
      }

      if (isTransientValueSet(json)) {
        return 'Expansion';
      }

      if (json.id) {
        return `${pfx} ${json.id}`;
      }

      if (json.name) {
        return `${pfx} ${json.name}`;
      }

      return resourceType;
    }
  }

// eslint-disable-next-line no-unused-vars
  async buildSearchForm(req, mode, params) {
    const html = await this.liquid.renderFile('search-form', { baseUrl: escape(req.baseUrl), sourceOptions : this.buildSourceOptions(req.txProvider) });
    return html;
  }

  async buildHomePage(req) {
    const provider = req.txProvider;

    let html = '';

    // ===== Summary Section =====

    // Calculate uptime
    const uptimeMs = Date.now() - provider.startTime;
    const uptimeSeconds = Math.floor(uptimeMs / 1000);
    const uptimeDays = Math.floor(uptimeSeconds / 86400);
    const uptimeHours = Math.floor((uptimeSeconds % 86400) / 3600);
    const uptimeMinutes = Math.floor((uptimeSeconds % 3600) / 60);
    const uptimeSecs = uptimeSeconds % 60;
    let uptimeStr = '';
    if (uptimeDays > 0) uptimeStr += `${uptimeDays}d `;
    if (uptimeHours > 0 || uptimeDays > 0) uptimeStr += `${uptimeHours}h `;
    if (uptimeMinutes > 0 || uptimeHours > 0 || uptimeDays > 0) uptimeStr += `${uptimeMinutes}m `;
    uptimeStr += `${uptimeSecs}s`;

    // Memory usage
    const memUsage = process.memoryUsage();
    const heapUsedMB = (memUsage.heapUsed / 1024 / 1024).toFixed(2);
    const heapTotalMB = (memUsage.heapTotal / 1024 / 1024).toFixed(2);
    const rssMB = (memUsage.rss / 1024 / 1024).toFixed(2);

    html += '<table class="grid">';
    html += '<tr>';
    html += `<td><strong>FHIR Version:</strong> ${escape(provider.getFhirVersion())}</td>`;
    html += `<td><strong>Uptime:</strong> ${escape(uptimeStr)}</td>`;
    html += `<td><strong>Request Count:</strong> ${provider.requestCount}</td>`;
    html += '</tr>';
    html += '<tr>';
    html += `<td><strong>Heap Used:</strong> ${heapUsedMB} MB</td>`;
    html += `<td><strong>Heap Total:</strong> ${heapTotalMB} MB</td>`;
    html += `<td><strong>Process Memory:</strong> ${rssMB} MB</td>`;
    html += '</tr>';

    // Count unique code systems
    const uniqueFactorySystems = new Set();
    for (const factory of provider.codeSystemFactories.values()) {
      uniqueFactorySystems.add(factory.system());
    }
    const uniqueCodeSystems = new Set();
    for (const cs of provider.codeSystems.values()) {
      uniqueCodeSystems.add(cs.url);
    }
    html += '<tr>';
    html += `<td><strong>CodeSystem #:</strong> ${new Set([...uniqueFactorySystems, ...uniqueCodeSystems]).size}</td>`;

    // Count value sets
    let totalValueSets = 0;
    for (const vsp of provider.valueSetProviders) {
      totalValueSets += vsp.vsCount();
    }
    html += `<td><strong>ValueSet #:</strong> ${totalValueSets || 'Unknown'}</td>`;

    let totalConceptMaps = 0;
    for (const cmp of provider.conceptMapProviders) {
      totalConceptMaps += cmp.cmCount();
    }
    html += `<td><strong>ConceptMap #:</strong> ${totalConceptMaps || 'Unknown'}</td>`;
    html += '</tr>';
    html += '</table>';

    html += '<hr/>';
    html += await this.buildSearchForm(req);

    // ===== Packages and Factories Section =====
    // What follows is the loaded content; the library YAML is where it came from, so when
    // the operator publishes it, link it from the heading over the list it produced.
    html += '<hr/><h3>Source Content';
    if (publishLibrarySource) {
      html += ` <a href="${escape(this.path)}/library" style="font-size: 60%; font-weight: normal;"` +
        ' title="The library source this server loaded this content from">source</a>';
    }
    html += '</h3>';

    // List Packages
    html += '<h4>FHIR Packages</h4>';
    if (provider.packageSources && provider.packageSources.length > 0) {
      const sorted = [...provider.packageSources].sort();
      html += '<ul>';
      for (const source of sorted) {
        html += `<li>${escape(source)}</li>`;
      }
      html += '</ul>';
    } else {
      html += '<p><em>No FHIR Packages Loaded</em></p>';
    }

    // List Packages
    html += '<h4>External Sources</h4>';
    if (provider.externalSources && provider.externalSources.length > 0) {
      const sorted = [...provider.externalSources].sort();
      html += '<ul>';
      for (const source of sorted) {
        let n = source.name();
        if (!n) {
          n = source.sourcePackage();
        }
        let ii = source.infoName();
        if (ii) {
          html += `<li>${escape(n)} (<a href="info/${source.id()}">${ii}</a>)</li>`;
        } else {
          html += `<li>${escape(n)}</li>`;
        }
      }
      html += '</ul>';
    } else {
      html += '<p><em>No External Sources Configured</em></p>';
    }

    html += '<h5 class="mt-4">Special CodeSystems</h5>';
    html += '<table class="grid">';
    html += '<thead><tr><th>Name</th><th>URI</th><th>Version</th><th>Use Count</th></tr></thead>';
    html += '<tbody>';

// Deduplicate factories and sort by system URL
    const seenFactories = new Set();
    const uniqueFactories = [];
    for (const factory of provider.codeSystemFactories.values()) {
      const key = factory.system() + '|' + (factory.version() || '');
      if (!seenFactories.has(key)) {
        seenFactories.add(key);
        uniqueFactories.push(factory);
      }
    }
    uniqueFactories.sort((a, b) => a.name().localeCompare(b.name()));

    // Where a system has more than one provider, mark the one an unversioned request gets:
    // the factory registered under the bare system URL (see registerProvider in library.js)
    const providersPerSystem = new Map();
    for (const factory of uniqueFactories) {
      providersPerSystem.set(factory.system(), (providersPerSystem.get(factory.system()) || 0) + 1);
    }

    for (const factory of uniqueFactories) {
      const isDefault = providersPerSystem.get(factory.system()) > 1 &&
        provider.codeSystemFactories.get(factory.system()) === factory;
      html += '<tr>';
      html += `<td>${this.factoryLink(factory)}</td>`;
      html += `<td>${escape(factory.system())}</td>`;
      html += `<td>${escape(factory.version() || '-')}${isDefault ? ' (default)' : ''}</td>`;
      html += `<td>${factory.useCount ? factory.useCount() : '-'}</td>`;
      html += '</tr>';
    }

    html += '</tbody></table>';
    html += '</div></div>';

    return html;
  }

  /**
   * The name of a special code system, linked to its page where there is one.
   *
   * These are the code systems the server implements natively rather than loading as a
   * resource, so they have no id of their own in the resource space. They are still
   * readable: read.js serves them under the factory's id with an "x-" prefix, which is
   * also the id search.js puts on the placeholder it synthesises. A factory whose id() is
   * null - SNOMED, when its version is not one of the recognised edition URIs - has no
   * page to link to, so the name is left as text rather than pointing at a 404.
   *
   * @param {Object} factory a CodeSystemFactoryProvider
   * @returns {string} the cell content
   */
  factoryLink(factory) {
    const name = escape(factory.name());
    let id;
    try {
      id = factory.id();
    } catch {
      id = null;
    }
    if (!id) {
      return name;
    }
    return `<a href="${escape(this.path)}/CodeSystem/x-${encodeURIComponent(id)}">${name}</a>`;
  }

  /**
   * The SNOMED CT editions this endpoint has loaded: the default one first, because it is
   * what the rest of the server uses when no version is given, then the others by name.
   * The factory map is keyed several ways for the same factory - by system, by
   * system|version and by system|major.minor - so it has to be deduplicated.
   *
   * @param {Object} provider the endpoint's provider
   * @returns {{value: string, label: string, isDefault: boolean}[]}
   */
  snomedVersions(provider) {
    const byVersion = new Map();
    const dflt = provider.codeSystemFactories.get(SNOMED_URI);
    for (const factory of provider.codeSystemFactories.values()) {
      if (factory.system() !== SNOMED_URI) {
        continue;
      }
      const version = factory.version();
      if (!version || byVersion.has(version)) {
        continue;
      }
      byVersion.set(version, {
        value: version,
        label: factory.describeVersion(version),
        isDefault: factory === dflt
      });
    }
    const versions = [...byVersion.values()];
    versions.sort((a, b) => (a.isDefault === b.isDefault ? a.label.localeCompare(b.label) : (a.isDefault ? -1 : 1)));
    return versions;
  }

  /**
   * The ECL panel at <endpoint>/ecl.
   */
  async buildEclPage(req) {
    const versions = this.snomedVersions(req.txProvider);
    return await this.liquid.renderFile('ecl-panel', {
      eclId: this.generateResourceId(),
      system: escape(SNOMED_URI),
      transientExtension: escape(TRANSIENT_VALUESET),
      expandUrl: escape(this.path + '/ValueSet/$expand?_format=html/fragment&includeDefinition=true'),
      versionOptions: versions.map((v) =>
        `<option value="${escape(v.value)}">${escape(v.label)}${v.isDefault ? ' (default)' : ''}</option>`).join(''),
      hasVersions: versions.length > 0
    });
  }

  /**
   * Main render - determines what to render based on resource type
   */
  async render(json, req, inBundle = false) {
    if (req && req.path == "/") {
      return await this.buildHomePage(req);
    } else {
      try {
        if (json === null || json === undefined || typeof json !== 'object' || Array.isArray(json)) {
          throw new InvalidError(`Cannot render: expected a FHIR resource object but got ${json === null ? 'null' : (Array.isArray(json) ? 'an array' : typeof json)}`);
        }
        if (json.resourceType === undefined || json.resourceType === null || typeof json.resourceType !== 'string' || json.resourceType === '') {
          throw new InvalidError(`Cannot render: resource has no resourceType (got ${json.resourceType === undefined ? 'undefined' : JSON.stringify(json.resourceType)})`);
        }
        const _fmt = req?.query?._format || req?.query?.format || req?.body?._format;
        const op = req ? req.path.includes("$") : false;
        const resourceType = json.resourceType;

        switch (resourceType) {
          case 'Parameters':
            return await this.renderParameters(json, req);
          case 'CodeSystem':
            return await this.renderCodeSystem(json, inBundle, _fmt, op, req.sourcePackage);
          case 'ValueSet': {
            this.limitIncludeCodes(json, req, inBundle);
            let exp = undefined;
            if (!inBundle && !op && (!_fmt || _fmt == 'html')) {
              try {
                let worker = new ExpandWorker(req.txOpContext, this.log, req.txProvider, this.languages, this.i18n);
                exp = new ValueSet(await worker.handleInternalExpand(json, req));
              } catch (error) {
                exp = error;
              }
            }
            return await this.renderValueSet(json, inBundle, _fmt, op, exp, req.sourcePackage);
          }
          case 'ConceptMap':
            return await this.renderConceptMap(json, inBundle, _fmt, op, req.sourcePackage);
          case 'CapabilityStatement':
            return await this.renderCapabilityStatement(json, inBundle);
          case 'TerminologyCapabilities':
            return await this.renderTerminologyCapabilities(json, inBundle);
          case 'Bundle':
            return await this.renderBundle(json, req, inBundle);
          case 'OperationOutcome':
            return await this.renderOperationOutcome(json, req);
          case 'Operations':
            return await this.renderOperationsForm(json, req);
          default:
            return await this.renderGeneric(json, inBundle);
        }
      } catch (error) {
        // (thrown on: whoever asked for the page logs it - tx.js, "Error rendering response")
        debugLog(error);
        throw error;
      }
    }
  }

  /**
   * How many codes of each include the value set's page lists, and where its "Show all"
   * link goes: this page with ?_showAll=true, or, for a value set shown in a bundle, the
   * value set's own page. A page that came from a POST has no URL to ask again with, so
   * it says how many codes there are but has no link.
   *
   * @param {Object} json the value set
   * @param {express.Request|null} req
   * @param {boolean} inBundle
   */
  limitIncludeCodes(json, req, inBundle) {
    if (!inBundle && req?.query?.[SHOW_ALL_PARAM] === 'true') {
      this.renderer.includeCodeLimit = null;
      this.renderer.showAllCodesHref = null;
      return;
    }
    if (inBundle) {
      // a few, and the value set's own page (open to anyone) for more
      this.renderer.includeCodeLimit = MAX_CODES_IN_BUNDLE;
      this.renderer.showAllCodesHref = json.id ? `${this.path}/ValueSet/${encodeURIComponent(json.id)}?_format=html` : null;
      this.renderer.showAllLabel = 'See them on its page';
      return;
    }
    this.renderer.includeCodeLimit = MAX_RENDERED_INCLUDE_CODES;
    if (req?.method === 'GET' && req.originalUrl) {
      const url = new URL(req.originalUrl, 'http://localhost');
      url.searchParams.set(SHOW_ALL_PARAM, 'true');
      this.renderer.showAllCodesHref = url.pathname + url.search;
    } else {
      this.renderer.showAllCodesHref = null;
    }
    // someone not logged in (auth.loginForExpensive): Show all needs a login first
    if (this.loginUrlFor && this.renderer.showAllCodesHref) {
      this.renderer.showAllCodesHref = this.loginUrlFor(this.renderer.showAllCodesHref);
      this.renderer.showAllLabel = 'Show all (log in)';
    } else {
      this.renderer.showAllLabel = 'Show all';
    }
  }

  /**
   * Render Parameters resource. The properties and the designations ($lookup) are listed
   * MAX_RENDERED_PARTS_ROWS at most each, here and in the JSON source, with a note saying how
   * many there are and a link to the whole answer as JSON (a GET only: a POST can't be asked
   * again by a link)
   * @param {Object} json
   * @param {express.Request|null} [req]
   */
  async renderParameters(json, req = null) {
    const params = Array.isArray(json.parameter) ? json.parameter : [];
    // Properties and designations ($lookup) are pulled out of the main table into a
    // table each below it, where every part becomes a column.
    const tabled = { property: [], designation: [] };
    const counts = { property: 0, designation: 0 };
    const shown = [];
    for (const param of params) {
      if (Object.prototype.hasOwnProperty.call(tabled, param.name) && Array.isArray(param.part)) {
        counts[param.name]++;
        if (tabled[param.name].length >= MAX_RENDERED_PARTS_ROWS) {
          continue;
        }
        tabled[param.name].push(param);
      }
      shown.push(param);
    }
    const cut = shown.length < params.length;
    const page = cut ? { ...json, parameter: shown } : json;
    const codes = await this.parametersCodeContext(page);
    let html = '<table class="table grid">';
    html += '<thead><tr><th>Name</th><th>Value</th></tr></thead>';
    html += '<tbody>';

    // In a $lookup response, "name" is the name of the code system, not of the concept
    const isLookup = params.some((p) => p.name === 'name') && params.some((p) => p.name === 'display');
    for (const param of shown) {
      if (!(Object.prototype.hasOwnProperty.call(tabled, param.name) && Array.isArray(param.part))) {
        html += await this.renderParameter(param, codes, isLookup && param.name === 'name' ? 'Code System name' : null);
      }
    }

    html += '</tbody></table>';
    const fullHref = cut ? this.jsonHref(req) : null;
    html += await this.renderPartsTable('Properties', tabled.property, codes, counts.property, fullHref);
    html += await this.renderPartsTable('Designations', tabled.designation, codes, counts.designation, fullHref);
    html += this.renderJsonSource(page, cut ? 'Only the properties and designations listed above are in this JSON' : null, fullHref);

    return html;
  }

  /**
   * This page again, as JSON: for a GET, else null
   * @param {express.Request|null} req
   * @returns {string|null}
   */
  jsonHref(req) {
    if (req?.method !== 'GET' || !req.originalUrl) {
      return null;
    }
    const url = new URL(req.originalUrl, 'http://localhost');
    url.searchParams.delete('format');
    url.searchParams.set('_format', 'json');
    return url.pathname + url.search;
  }

  /**
   * A table of repeating parameters that each have parts (the properties or the
   * designations of a $lookup response): one row per parameter, one column per part
   * name, in the order the part names first appear. A part that repeats in a row (an
   * additionalUse, a subproperty) is listed in the one cell. Nothing is rendered when
   * there are no rows. When there are more than the rows given (total), a note says so, with a
   * link to the whole answer (fullHref) if there is one.
   */
  async renderPartsTable(title, rows, codes, total = rows.length, fullHref = null) {
    if (!rows.length) {
      return '';
    }
    const columns = [];
    for (const row of rows) {
      for (const part of row.part) {
        const name = part.name || '';
        if (!columns.includes(name)) {
          columns.push(name);
        }
      }
    }
    let html = `<h3>${escape(title)}</h3>`;
    html += '<table class="table grid">';
    html += '<thead><tr>';
    for (const col of columns) {
      html += `<th scope="col">${escape(col)}</th>`;
    }
    html += '</tr></thead><tbody>';
    const opContext = this.renderer?.opContext;
    const canYield = opContext && typeof opContext.checkAndYield === 'function';
    for (let i = 0; i < rows.length; i++) {
      if (canYield && ((i + 1) % RENDER_PARTS_YIELD_STRIDE === 0)) {
        await opContext.checkAndYield('tx-html:renderPartsTable');
      }
      const row = rows[i];
      html += '<tr>';
      for (const col of columns) {
        const values = [];
        for (const part of row.part) {
          if ((part.name || '') === col) {
            values.push(await this.renderParameterValue(part, codes, row.name));
          }
        }
        html += `<td>${values.join('<br/>')}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    if (total > rows.length) {
      html += `<p class="text-muted">The first ${rows.length.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} ${escape(title.toLowerCase())}`
        + (fullHref ? `: <a href="${escape(fullHref)}">all of them, as JSON</a></p>` : ' (all of them are in the JSON form of this answer)</p>');
    }
    return html;
  }

  /**
   * The "Show JSON Source" disclosure: the resource as it went on the wire, for
   * anything the HTML rendering summarises or leaves out; or, with a note, the part of it the
   * page lists (renderParameters).
   */
  renderJsonSource(json, note = null, fullHref = null) {
    const resourceId = this.generateResourceId();
    let html = '<div class="json-source">';
    html += `<button type="button" class="btn btn-sm btn-outline-secondary" onclick="toggleJsonSource('${resourceId}')">`;
    html += 'Show JSON Source</button>';
    html += `<div id="${resourceId}" class="json-content" style="display: none; margin-top: 10px;">`;
    if (note) {
      html += `<p class="text-muted">${escape(note)}` + (fullHref ? ` (<a href="${escape(fullHref)}">the whole answer</a>)` : '') + '</p>';
    }
    html += codeBlock('json', JSON.stringify(json, null, 2));
    html += '</div>';
    html += '</div>';
    return html;
  }

  /**
   * Render a single parameter row
   */
  async renderParameter(param, codes, label = null) {
    let html = '<tr>';
    html += `<td>${escape(label || param.name || '')}</td>`;
    html += '<td>';
    html += await this.renderParameterValue(param, codes, null);
    html += '</td>';
    html += '</tr>';
    return html;
  }

  /**
   * What a Parameters resource says about the code system its codes belong to.
   *
   * $lookup answers about one concept, and names the code system it is in - the system
   * and version parameters - so a property that came back as a code can be linked back
   * into it. Building a checker here means the code system is built once for the page
   * rather than once per property.
   *
   * Codings name their own code system, which may be another one (a designation's use,
   * say); checkers for those are built when first needed, once per code system for the
   * page (checkers).
   *
   * @param {Object} json a Parameters resource
   * @returns {Promise<{system: string|null, version: string|null, exists: function|null, checkers: Map}|null>}
   *   null when this page can't link codes at all; exists is null when the server does
   *   not have the code system the response is about
   */
  async parametersCodeContext(json) {
    if (!this.renderer?.linkResolver?.codeChecker || !this.renderer.opContext) {
      return null;
    }
    const value = (name) => (json.parameter || []).find((p) => p.name === name);
    const system = value('system')?.valueUri || value('system')?.valueString || null;
    const version = value('version')?.valueString || null;
    const codes = { system, version, exists: null, checkers: new Map() };
    if (system) {
      codes.exists = await this.codeCheckerFor(codes, system, version);
    }
    return codes;
  }

  /**
   * The checker for a code system, built once for the page however many codes from it
   * there are.
   *
   * @returns {Promise<function|null>} null if the server does not have the code system
   */
  codeCheckerFor(codes, system, version) {
    const key = system + '|' + (version || '');
    if (!codes.checkers.has(key)) {
      codes.checkers.set(key, (async () => {
        try {
          const checker = (await this.renderer.linkResolver.codeChecker(this.renderer.opContext, system, version)) || null;
          if (!checker) {
            return null;
          }
          // Memoize per-page code existence/display checks so repeated codes across
          // properties or designation uses only hit the provider once.
          const seen = new Map();
          return async (code) => {
            if (seen.has(code)) {
              return seen.get(code);
            }
            const res = await checker(code);
            seen.set(code, res);
            return res;
          };
        } catch (e) {
          // A link is a courtesy; failing to work out whether to offer one is not a reason
          // to fail the page.
          debugLog(e);
          return null;
        }
      })());
    }
    return codes.checkers.get(key);
  }

  /**
   * A code in a $lookup response, linked to $lookup on it where that will work.
   *
   * Which values are links follows from the output alone. A Coding says which code system
   * it is in. A code does not - but CodeSystem.property.type of 'code' is defined as a
   * concept in the same code system, so a property's value part that came back as a code
   * belongs to the system this response is about. Nothing else does: the code part of a
   * property is the property's name, and a designation's language and status are codes
   * from elsewhere entirely.
   *
   * Even then the code is checked before it is linked, because a provider can declare a
   * property as a code and put something else in it.
   */
  async renderPropertyCode(code, codes) {
    const plain = `<code>${escape(code)}</code>`;
    if (!codes || !codes.exists) {
      return plain;
    }
    let display;
    try {
      display = await codes.exists(code);
    } catch (e) {
      debugLog(e);
      return plain;
    }
    if (display === null || display === undefined) {
      return plain;
    }
    const link = this.renderer.linkResolver.lookupLink(codes.system, codes.version, code);
    if (!link) {
      return plain;
    }
    return `<a href="${escape(link)}" rel="nofollow"${display ? ` title="${escape(display)}"` : ''}>${plain}</a>`;
  }

  /**
   * Render the value portion of a parameter
   */
  async renderParameterValue(param, codes, parentName) {
    // Check for parts (nested parameters)
    if (param.part && Array.isArray(param.part)) {
      let html = '<ul>';
      for (const part of param.part) {
        html += '<li>';
        html += `<strong>${escape(part.name || '')}:</strong> `;
        html += await this.renderParameterValue(part, codes, param.name);
        html += '</li>';
      }
      html += '</ul>';
      return html;
    }

    // Check for resource
    if (param.resource) {
      return await this.render(param.resource, null, true);
    }

    // Check for complex datatypes
    if (param.valueCoding) {
      if (parentName === 'designation' && ['use', 'additionalUse'].includes(param.name)) {
        return await this.renderDesignationUse(param.valueCoding, codes);
      }
      return await this.renderCoding(param.valueCoding, codes);
    }
    if (param.valueCodeableConcept) {
      return await this.renderCodeableConcept(param.valueCodeableConcept, codes);
    }
    if (param.valueQuantity) {
      return this.renderQuantity(param.valueQuantity);
    }
    if (param.valueAttachment) {
      return this.renderAttachment(param.valueAttachment);
    }
    if (param.valueIdentifier) {
      return this.renderIdentifier(param.valueIdentifier);
    }
    if (param.valuePeriod) {
      return this.renderPeriod(param.valuePeriod);
    }

    // Primitive types
    if (param.valueString !== undefined) {
      return escape(param.valueString);
    }
    if (param.valueBoolean !== undefined) {
      return param.valueBoolean ? 'true' : 'false';
    }
    if (param.valueInteger !== undefined) {
      return escape(String(param.valueInteger));
    }
    if (param.valueDecimal !== undefined) {
      return escape(String(param.valueDecimal));
    }
    if (param.valueUri !== undefined) {
      return escape(param.valueUri);
    }
    if (param.valueUrl !== undefined) {
      return escape(param.valueUrl);
    }
    if (param.valueCanonical !== undefined) {
      return escape(param.valueCanonical);
    }
    if (param.valueCode !== undefined) {
      if (param.name === 'value' && ['property', 'subproperty'].includes(parentName)) {
        return await this.renderPropertyCode(param.valueCode, codes);
      }
      return `<code>${escape(param.valueCode)}</code>`;
    }
    if (param.valueId !== undefined) {
      return escape(String(param.valueId));
    }
    if (param.valueOid !== undefined) {
      return escape(String(param.valueOid));
    }
    if (param.valueUuid !== undefined) {
      return escape(String(param.valueUuid));
    }
    if (param.valueMarkdown !== undefined) {
      // Render markdown to HTML the same way the rest of the server does, using
      // commonmark in safe mode (raw HTML in the markdown is escaped, so this is
      // XSS-safe).
      const commonmark = require('commonmark');
      const reader = new commonmark.Parser();
      const writer = new commonmark.HtmlRenderer({ safe: true });
      return writer.render(reader.parse(String(param.valueMarkdown)));
    }
    if (param.valueInteger64 !== undefined) {
      return escape(String(param.valueInteger64));
    }
    if (param.valuePositiveInt !== undefined) {
      return escape(String(param.valuePositiveInt));
    }
    if (param.valueUnsignedInt !== undefined) {
      return escape(String(param.valueUnsignedInt));
    }
    if (param.valueDate !== undefined) {
      return escape(param.valueDate);
    }
    if (param.valueDateTime !== undefined) {
      return escape(param.valueDateTime);
    }
    if (param.valueTime !== undefined) {
      return escape(param.valueTime);
    }
    if (param.valueInstant !== undefined) {
      return escape(param.valueInstant);
    }

    return '<em>(empty)</em>';
  }

  /**
   * Render Coding datatype
   */
  async renderCoding(coding, codes) {
    if (!coding) return '';

    let parts = [];
    if (coding.system) {
      parts.push(escape(coding.system));
    }
    if (coding.code) {
      // A Coding says which code system it is in, so it can be linked to $lookup on it,
      // in whatever code system that is (a designation's use is often from another),
      // if the server has it - checked with that code system's checker, built once for
      // the page however many codings name it
      let target = null;
      if (codes && coding.system) {
        const sameSystem = coding.system === codes.system
          && (!coding.version || !codes.version || coding.version === codes.version);
        if (sameSystem) {
          target = codes;
        } else {
          const exists = await this.codeCheckerFor(codes, coding.system, coding.version || null);
          target = exists ? { system: coding.system, version: coding.version || null, exists } : null;
        }
      }
      parts.push(target
        ? await this.renderPropertyCode(coding.code, target)
        : `<code>${escape(coding.code)}</code>`);
    }
    if (coding.display) {
      parts.push(`"${escape(coding.display)}"`);
    }
    if (coding.version) {
      parts.push(`(version: ${escape(coding.version)})`);
    }

    return parts.join(' | ') || '<em>(empty coding)</em>';
  }

  /**
   * A designation's use: what the reader wants is what kind of designation it is
   * (Synonym, Fully specified name), so it is shown as its display, linked to $lookup on
   * the code where that will work, with the system and code in its title. With no display
   * in the coding, the code system's display for it is used; with neither, the code.
   */
  async renderDesignationUse(coding, codes) {
    if (!coding || !coding.code) {
      return coding ? await this.renderCoding(coding, codes) : '';
    }
    const id = (coding.system ? coding.system + '#' : '') + coding.code
      + (coding.version ? ' (version: ' + coding.version + ')' : '');
    let target = null;
    if (codes && coding.system) {
      const sameSystem = coding.system === codes.system
        && (!coding.version || !codes.version || coding.version === codes.version);
      if (sameSystem) {
        target = codes.exists ? codes : null;
      } else {
        const exists = await this.codeCheckerFor(codes, coding.system, coding.version || null);
        target = exists ? { system: coding.system, version: coding.version || null, exists } : null;
      }
    }
    let display = coding.display || null;
    let link = null;
    if (target) {
      try {
        const known = await target.exists(coding.code);
        if (known !== null && known !== undefined) {
          display = display || known || null;
          link = this.renderer.linkResolver.lookupLink(target.system, target.version, coding.code);
        }
      } catch (e) {
        debugLog(e);
      }
    }
    const text = display ? escape(display) : `<code>${escape(coding.code)}</code>`;
    return link
      ? `<a href="${escape(link)}" rel="nofollow" title="${escape(id)}">${text}</a>`
      : `<span title="${escape(id)}">${text}</span>`;
  }

  /**
   * Render CodeableConcept datatype
   */
  async renderCodeableConcept(cc, codes) {
    if (!cc) return '';

    let html = '';

    if (cc.text) {
      html += `<strong>${escape(cc.text)}</strong>`;
    }

    if (cc.coding && Array.isArray(cc.coding) && cc.coding.length > 0) {
      if (cc.text) html += '<br/>';
      html += '<ul style="margin: 0; padding-left: 20px;">';
      for (const coding of cc.coding) {
        html += `<li>${await this.renderCoding(coding, codes)}</li>`;
      }
      html += '</ul>';
    }

    return html || '<em>(empty CodeableConcept)</em>';
  }

  /**
   * Render Quantity datatype
   */
  async renderQuantity(qty) {
    if (!qty) return '';

    let html = '';

    if (qty.comparator) {
      html += escape(qty.comparator) + ' ';
    }
    if (qty.value !== undefined) {
      html += escape(String(qty.value));
    }
    if (qty.unit) {
      html += ' ' + escape(qty.unit);
    } else if (qty.code) {
      html += ' ' + escape(qty.code);
    }
    if (qty.system) {
      html += ` <small>(${escape(qty.system)})</small>`;
    }

    return html || '<em>(empty Quantity)</em>';
  }

  /**
   * Render Attachment datatype
   */
  async renderAttachment(att) {
    if (!att) return '';

    let html = '';

    if (att.title) {
      html += `<strong>${escape(att.title)}</strong><br/>`;
    }
    if (att.contentType) {
      html += `Content-Type: ${escape(att.contentType)}<br/>`;
    }
    if (att.url) {
      html += `URL: <a href="${escape(att.url)}">${escape(att.url)}</a><br/>`;
    }
    if (att.size !== undefined) {
      html += `Size: ${escape(String(att.size))} bytes<br/>`;
    }
    if (att.language) {
      html += `Language: ${escape(att.language)}<br/>`;
    }
    if (att.data) {
      html += `<small>(base64 data present, ${att.data.length} chars)</small>`;
    }

    return html || '<em>(empty Attachment)</em>';
  }

  /**
   * Render Identifier datatype
   */
  async renderIdentifier(id) {
    if (!id) return '';

    let parts = [];

    if (id.use) {
      parts.push(`[${escape(id.use)}]`);
    }
    if (id.type && id.type.text) {
      parts.push(escape(id.type.text));
    }
    if (id.system) {
      parts.push(escape(id.system));
    }
    if (id.value) {
      parts.push(`<strong>${escape(id.value)}</strong>`);
    }
    if (id.period) {
      parts.push(this.renderPeriod(id.period));
    }

    return parts.join(' | ') || '<em>(empty Identifier)</em>';
  }

  /**
   * Render Period datatype
   */
  async renderPeriod(period) {
    if (!period) return '';

    let html = '';

    if (period.start && period.end) {
      html = `${escape(period.start)} to ${escape(period.end)}`;
    } else if (period.start) {
      html = `from ${escape(period.start)}`;
    } else if (period.end) {
      html = `until ${escape(period.end)}`;
    }

    return html || '<em>(empty Period)</em>';
  }

  /**
   * Render CodeSystem resource
   */
  async renderCodeSystem(json, inBundle, _fmt, op, sourcePackage) {
    if (inBundle) {
      // in a list of search results: a few concepts, and its own page for more
      this.renderer.conceptLimit = MAX_CODES_IN_BUNDLE;
      this.renderer.fullContentHref = json.id ? `${this.path}/CodeSystem/${encodeURIComponent(json.id)}?_format=html` : null;
      this.renderer.fullContentLabel = 'on its page';
      return await this.renderResourceWithNarrative(json, await this.renderer.renderCodeSystem(json));
    } else {
      // the concept table stops at MAX_RENDERED_CONCEPTS: the whole code system is a link away, as
      // JSON (for someone not logged in, through the login page: see wholeResourceLink)
      this.renderer.conceptLimit = MAX_RENDERED_CONCEPTS;
      const whole = this.wholeResourceLink(json, 'json', 'as JSON');
      this.renderer.fullContentHref = whole ? whole.href : null;
      this.renderer.fullContentLabel = whole ? whole.label : 'as JSON';
      let html = `<ul class="nav nav-tabs">`;
      html += this.tab(!_fmt || _fmt == 'html', json.resourceType, json.resourceType, 'html', json.id);
      html += this.tab(_fmt && _fmt == 'html/json', 'JSON', json.resourceType, 'html/json', json.id);
      html += this.tab(_fmt && _fmt == 'html/xml', 'XML', json.resourceType, 'html/xml', json.id);
      html += this.tab(_fmt && _fmt == 'html/narrative', 'Original Narrative', json.resourceType, 'html/narrative', json.id);
      html += this.tab(_fmt && _fmt == 'html/ops', 'Operations', json.resourceType, 'html/ops', json.id);
      html += `</ul>`;

      if (!_fmt || _fmt == 'html') {
        html += await this.renderResourceWithNarrative(json, await this.renderer.renderCodeSystem(json, sourcePackage));
      } else if (_fmt == "html/json") {
        html += await this.renderResourceJson(json);
      } else if (_fmt == "html/xml") {
        html += await this.renderResourceXml(json);
      } else if (_fmt == "html/narrative") {
        html += await this.renderOriginalNarrative(json);
      } else if (_fmt == "html/ops") {
        html += await this.liquid.renderFile('codesystem-operations', {
          opsId: this.generateResourceId(),
          vcSystemId: this.generateResourceId(),
          inferSystemId: this.generateResourceId(),
          searchId: this.generateResourceId(),
          filterId: this.generateResourceId(),
          url: escape(json.url || ''),
          systemVersion: escape(json.version || ''),
          expandUrl: escape(this.path + '/ValueSet/$expand?_format=html'),
          filterOpOptions: FILTER_OPS.map((op) => `<option value="${escape(op)}">${escape(op)}</option>`).join(''),
          filterPropertyOptions: this.buildFilterPropertyNames(json).map((n) => `<option value="${escape(n)}"></option>`).join('')
        });
      }


      return html;
    }
  }

  tab(b, name, rtype, type, id) {
    if (b) {
      return `<li class="active"><a href="#">${escape(name)}</a></li>`;
    } else {
      const href = `${this.path}/${encodeURIComponent(rtype)}/${encodeURIComponent(id)}?_format=${encodeURIComponent(type)}`;
      return `<li><a href="${escape(href)}">${escape(name)}</a></li>`;
    }
  }
  /**
   * Render ValueSet resource
   */
  async renderValueSet(json, inBundle, _fmt, op, exp) {
    if (isTransientValueSet(json) && json.expansion) {
      return await this.renderTransientExpansion(json, _fmt === 'html/fragment');
    }
    if (inBundle || op) {
      return await this.renderResourceWithNarrative(json, await this.renderer.renderValueSet(json));
    } else {
      let html = `<ul class="nav nav-tabs">`;
      html += this.tab(!_fmt || _fmt == 'html', json.resourceType, json.resourceType, 'html', json.id);
      html += this.tab(_fmt && _fmt == 'html/json', 'JSON', json.resourceType, 'html/json', json.id);
      html += this.tab(_fmt && _fmt == 'html/xml', 'XML', json.resourceType, 'html/xml', json.id);
      html += this.tab(_fmt && _fmt == 'html/narrative', 'Original Narrative', json.resourceType, 'html/narrative', json.id);
      html += this.tab(_fmt && _fmt == 'html/ops', 'Expand / Validate', json.resourceType, 'html/ops', json.id);
      html += `</ul>`;

      if (!_fmt || _fmt == 'html') {
        html += await this.renderResourceWithNarrative(json, await this.renderer.renderValueSet(json));
        if (exp) {
          html += "<h2>Expansion</h2>";
          if (exp instanceof ValueSet) {
            html += await this.renderer.renderVSExpansion(exp.jsonObj, false)
          } else {
            html += `<p>Error: ${escape(String(exp.message))}</p>`;
          }
        }
      } else if (_fmt == "html/json") {
        html += await this.renderResourceJson(json);
      } else if (_fmt == "html/xml") {
        html += await this.renderResourceXml(json);
      } else if (_fmt == "html/narrative") {
        html += await this.renderOriginalNarrative(json);
      } else if (_fmt == "html/ops") {
        html += await this.liquid.renderFile('valueset-operations', {
          opsId: this.generateResourceId(),
          vcSystemId: this.generateResourceId(),
          inferSystemId: this.generateResourceId(),
          url: escape(json.url || '')
        });
      }
      return html;
    }
  }

  /**
   * Render the expansion of a value set that only ever existed for this request.
   *
   * The usual value set summary is all metadata - defining url, status, expansion
   * identifier - and every one of those is a uuid this server minted a moment ago and
   * will never use again, so it says nothing to anyone. What is worth saying is what was
   * expanded and how, so that is what leads: the code system, the text searched for if
   * there was one, and, when the expansion came from a filter, the compose that produced
   * it - as JSON, because a filter is read by people who work in JSON.
   *
   * None of that when the rendering is a fragment, though. A fragment goes inside a page
   * that has just been used to ask the question - the ECL panel still has the expression
   * and the edition on screen - so restating them, and warning that a SNOMED expansion is
   * not closed, is telling the user what they are looking at. There the expansion alone
   * is the answer.
   *
   * @param {Object} json the expanded value set
   * @param {boolean} embedded whether this is going inside a page that already has the context
   */
  async renderTransientExpansion(json, embedded) {
    const include = json.compose?.include?.[0] || {};
    const filter = (json.expansion.parameter || []).find((p) => p.name === 'filter')?.valueString;

    let html = '<div class="narrative">';

    if (!embedded) {
      html += '<p>An expansion of a value set built for this request alone - this server does '
        + 'not hold it, and it has no URL of its own.</p>';

      html += '<table class="grid">';
      if (include.system) {
        html += `<tr><td><b>Code System</b></td><td>${escape(include.system)}</td></tr>`;
      }
      if (include.version) {
        html += `<tr><td><b>Version</b></td><td>${escape(include.version)}</td></tr>`;
      }
      if (filter) {
        html += `<tr><td><b>Text Search</b></td><td>${escape(filter)}</td></tr>`;
      }
      html += '</table>';

      if ((include.filter || []).length > 0) {
        html += '<h3>Filters</h3>';
        html += codeBlock('json', JSON.stringify(json.compose, null, 2));
      }
    }

    // The expansion, without the two identifiers that are noise here: the value set's own
    // url and the expansion identifier. Everything else - timestamp, total, the
    // parameters the server echoed back - is real information about this request.
    // compose stays: renderVSExpansion never renders it, but it is where the version each
    // code system was expanded at can be read from, for the $lookup links on the codes.
    const shown = structuredClone(json);
    delete shown.url;
    delete shown.expansion.identifier;

    if (embedded) {
      // The unclosed warning and the list of code systems the expansion drew on say the
      // same thing the page already said. A too-costly warning is not in that class - it
      // means the answer on screen is not the whole answer - so it stays.
      shown.expansion.extension = (shown.expansion.extension || [])
        .filter((e) => !e.url.startsWith('http://hl7.org/fhir/StructureDefinition/valueset-unclosed'));
      shown.expansion.parameter = (shown.expansion.parameter || [])
        .filter((p) => !['used-codesystem', 'used-valueset', 'used-supplement'].includes(p.name));
    }

    if (embedded) {
      html += this.expansionCount(json.expansion);
    }

    html += await this.renderer.renderVSExpansion(shown, !embedded);
    html += '</div>';
    html += this.renderJsonSource(json);
    return html;
  }

  /**
   * How many concepts an expansion found, as one line.
   *
   * On a page of its own this is in the expansion properties table; in a fragment that
   * table is gone, and the count is the one thing there that the reader cannot work out by
   * looking - it is usually the answer they were after. total is the size of the whole
   * expansion, which is not what is on screen when a page was asked for, and some paths
   * report no total at all, so both are said when they differ.
   *
   * @param {Object} expansion the ValueSet.expansion
   * @returns {string} a paragraph, or nothing when the expansion is empty (the renderer
   *   says so itself in that case)
   */
  expansionCount(expansion) {
    const concepts = (list) => (list || []).reduce((n, c) => n + 1 + concepts(c.contains), 0);
    const plural = (n) => `${n} concept${n === 1 ? '' : 's'}`;

    const shown = concepts(expansion.contains);
    const total = typeof expansion.total === 'number' ? expansion.total : null;
    if (total === null && shown === 0) {
      return '';
    }
    if (total === null) {
      return `<p><b>${plural(shown)}</b></p>`;
    }
    if (total === 0) {
      return '';
    }
    return `<p><b>${plural(total)}</b>${total === shown ? '' : ` (${shown} shown)`}</p>`;
  }

  /**
   * Render ConceptMap resource
   */
  // eslint-disable-next-line no-unused-vars
  async renderConceptMap(json, inBundle, _fmt, op) {
    if (inBundle) {
      // in a list of search results: a few elements, and its own page for more
      const capped = capResourceCodes(json, MAX_CODES_IN_BUNDLE);
      const more = capped.shown === capped.total || !json.id ? '' :
        `<p><i>This shows the first ${capped.shown.toLocaleString('en-US')} of the ${capped.total.toLocaleString('en-US')} elements.</i> ` +
        `The whole concept map is <a href="${escape(`${this.path}/ConceptMap/${encodeURIComponent(json.id)}?_format=html`)}">on its page</a>.</p>`;
      return more + await this.renderResourceWithNarrative(json, await this.renderer.renderConceptMap(capped.resource));
    }
    if (op) {
      return await this.renderResourceWithNarrative(json, await this.renderer.renderConceptMap(json));
    } else {
      let html = `<ul class="nav nav-tabs">`;
      html += this.tab(!_fmt || _fmt == 'html', json.resourceType, json.resourceType, 'html', json.id);
      html += this.tab(_fmt && _fmt == 'html/json', 'JSON', json.resourceType, 'html/json', json.id);
      html += this.tab(_fmt && _fmt == 'html/narrative', 'Original Narrative', json.resourceType, 'html/narrative', json.id);
      html += this.tab(_fmt && _fmt == 'html/ops', 'Translate', json.resourceType, 'html/ops', json.id);
      html += `</ul>`;

      if (!_fmt || _fmt == 'html') {
        // no more than MAX_RENDERED_CONCEPTS elements, as for a code system's concepts
        const capped = capResourceCodes(json, MAX_RENDERED_CONCEPTS);
        html += this.cappedNote(json, capped, 'json', 'JSON');
        html += await this.renderResourceWithNarrative(json, await this.renderer.renderConceptMap(capped.resource));
      } else if (_fmt == "html/json") {
        html += await this.renderResourceJson(json);
      } else if (_fmt == "html/narrative") {
        html += await this.renderOriginalNarrative(json);
      } else if (_fmt == "html/ops") {
        const sourceSet = new Set();
        const codeSet = new Set();
        const targetSet = new Set();

        // the codes as a list to pick from, unless there are more than MAX_RENDERED_CONCEPTS:
        // then the code is typed (and the list isn't built)
        let tooManyCodes = false;
        for (const grp of json.group || []) {
          if (grp.source) sourceSet.add(`<option value="${escape(grp.source)}">${escape(grp.source)}</option>`);
          if (grp.target) targetSet.add(`<option value="${escape(grp.target)}">${escape(grp.target)}</option>`);
          for (const elem of tooManyCodes ? [] : grp.element || []) {
            if (elem.code) {
              codeSet.add(`<option value="${escape(elem.code)}">${escape(elem.code)}</option>`);
              if (codeSet.size > MAX_RENDERED_CONCEPTS) {
                tooManyCodes = true;
                break;
              }
            }
          }
        }
        const sources = [...sourceSet];
        const codes = tooManyCodes ? null : [...codeSet];
        const targets = [...targetSet];

        html += await this.liquid.renderFile('conceptmap-operations', {
          opsId: this.generateResourceId(),
          cmSystemId: this.generateResourceId(),
          inferSystemId: this.generateResourceId(),
          sources: sources,
          codes: codes,
          targets: targets,
          url: escape(json.url || '')
        });
      }
      return html;
    }
  }

  /**
   * Render CapabilityStatement resource
   */
  // eslint-disable-next-line no-unused-vars
  async renderCapabilityStatement(json, inBundle) {
    return await this.renderResourceWithNarrative(json, await this.renderer.renderCapabilityStatement(json));
  }

  // eslint-disable-next-line no-unused-vars
  async renderTerminologyCapabilities(json, inBundle) {
    return await this.renderResourceWithNarrative(json, await this.renderer.renderTerminologyCapabilities(json));
  }

  /**
   * Render OperationOutcome resource.
   *
   * details.text is the human account of the problem; diagnostics is server-specific
   * detail, most often the operation's timing trace. So the text leads, and the
   * diagnostics are kept but folded away - rendering diagnostics first (as this did)
   * turns a perfectly good error message into a row of milliseconds.
   */
  async renderOperationOutcome(json) {
    let html = '<div class="operation-outcome">';

    for (const issue of json.issue || []) {
      const severity = issue.severity || 'information';
      html += `<div class="alert ${SEVERITY_ALERT_CLASS[severity] || 'alert-secondary'}">`;
      html += `<strong>${escape(SEVERITY_LABEL[severity] || severity)}</strong>: `;

      const text = issue.details?.text || issue.diagnostics;
      html += text ? escape(text) : '<em>(this issue carries no message)</em>';

      // The issue-type and the tx-issue-type, which are usually - but not always - the
      // same word, plus the message id if the issue names one. Shown because they are
      // what a client actually branches on.
      const codes = [];
      if (issue.code) {
        codes.push(issue.code);
      }
      for (const coding of issue.details?.coding || []) {
        if (coding.code && !codes.includes(coding.code)) {
          codes.push(coding.code);
        }
      }
      const msgId = (issue.extension || []).find((e) =>
        e.url === 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id')?.valueString;
      if (msgId) {
        codes.push(msgId);
      }
      const where = [...(issue.expression || []), ...(issue.location || [])];
      if (codes.length > 0 || where.length > 0) {
        html += '<div style="margin-top: 6px; font-size: 90%;">';
        html += codes.map((c) => `<code>${escape(c)}</code>`).join(' ');
        if (where.length > 0) {
          html += (codes.length > 0 ? ' at ' : 'at ') + where.map((w) => `<code>${escape(w)}</code>`).join(', ');
        }
        html += '</div>';
      }

      // Not when it is already the message - an issue with nothing but diagnostics
      // should not say the same sentence twice.
      if (issue.diagnostics && issue.diagnostics !== text) {
        html += '<details style="margin-top: 6px; font-size: 90%;">';
        html += '<summary>Server diagnostics</summary>';
        html += `<pre style="margin-top: 6px;">${escape(issue.diagnostics)}</pre>`;
        html += '</details>';
      }

      html += '</div>';
    }

    if (!json.issue || json.issue.length === 0) {
      html += '<div class="alert alert-secondary"><em>(no issues)</em></div>';
    }

    html += this.renderJsonSource(json);
    html += '</div>';
    return html;
  }

  /**
   * The page for a read of an id that nothing has, but that several resources had in their
   * source (see ReadWorker.notFound): a list of them, to pick from.
   *
   * @param {string} resourceType
   * @param {string} id - the id that was asked for
   * @param {Array<{id, url, version, title, source}>} matches
   * @returns {string} html
   */
  renderIdChoices(resourceType, id, matches) {
    let html = `<p>There is no ${escape(resourceType)} with the id <code>${escape(id)}</code> on this server. ` +
      `Every resource here has an id that starts with a prefix for the source it came from, and ` +
      `${matches.length} ${escape(resourceType)} resources had the id <code>${escape(id)}</code> in their source:</p>`;
    html += '<table class="grid"><tr><th>Id</th><th>URL</th><th>Version</th><th>Title</th><th>Source</th></tr>';
    for (const m of matches) {
      // relative to /{type}/{id}, like the redirect when there is only one
      html += `<tr><td><a href="${escape(encodeURIComponent(m.id))}" rel="nofollow">${escape(m.id)}</a></td>` +
        `<td>${escape(m.url || '')}</td><td>${escape(m.version || '')}</td>` +
        `<td>${escape(m.title || '')}</td><td>${escape(m.source || '')}</td></tr>`;
    }
    html += '</table>';
    return html;
  }

  /**
   * Render Bundle resource
   */
  async renderBundle(json, req) {
    if (json.type === 'searchset') {
      return await this.renderSearchBundle(json, req);
    }

    // Generic bundle rendering
    return await this.renderGenericBundle(json, req);
  }

  /**
   * Render a search result Bundle
   */
  async renderSearchBundle(json, req) {

    // Check if there are any actual search parameters (not just pagination/control params)
    const selfLink = json.link?.find(l => l.relation === 'self')?.url || '';
    const hasSearchParams = this.checkForSearchParams(selfLink);

    // If no search params provided, show the search form
    if (!hasSearchParams) {
      return this.renderSearchForm(json, req);
    }

    // Check if _elements was specified (look in self link)
    const elementsMatch = selfLink.match(/[?&]_elements=([^&]*)/);
    const elements = elementsMatch ? decodeURIComponent(elementsMatch[1]).split(',').map(e => e.trim()) : null;

    if (elements && elements.length > 0) {
      return this.renderSearchTable(json, elements, req);
    }

    // Default: render as summary with individual resources
    return await this.renderSearchSummary(json, req);
  }

  /**
   * Check if URL has any actual search parameters (not just _offset, _count, _elements, _sort)
   */
  checkForSearchParams(url) {
    try {
      const urlObj = new URL(url);
      const controlParams = ['_offset', '_count', '_sort'];

      for (const [key, value] of urlObj.searchParams) {
        if (!controlParams.includes(key) && value) {
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Render search form (when no search params provided)
   */
  async renderSearchForm(json, req) {
    const resourceType = this.getSearchResourceType(json);
    const params = resourceType === 'CodeSystem' ? CODESYSTEM_PARAMS : SEARCH_PARAMS;

    let html = '<div class="alert alert-info">Enter search criteria:</div>';
    html += `<form method="get" action="${escape(req.baseUrl)}/${escape(resourceType)}">`;
    html += '<div class="row">';

    // Build form fields
    for (const param of params) {
      html += '<div class="col-md-4 mb-3">';
      html += `<label for="${param.name}" class="form-label">${escape(param.label)}</label>`;

      if (param.type === 'select') {
        html += `<select name="${param.name}" id="${param.name}" class="form-select">`;
        for (const opt of param.options) {
          html += `<option value="${escape(opt)}">${escape(opt || '(any)')}</option>`;
        }
        html += '</select>';
      } else {
        html += `<input type="text" name="${param.name}" id="${param.name}"/>`;
      }

      html += '</div>';
    }

    html += '</div>';

    // Sort dropdown
    html += '<div class="row">';
    html += '<div class="col-md-4 mb-3">';
    html += '<label for="_sort" class="form-label">Sort By</label>';
    html += '<select name="_sort" id="_sort" class="form-select">';
    for (const opt of SORT_OPTIONS) {
      html += `<option value="${escape(opt)}">${escape(opt || '(default)')}</option>`;
    }
    html += '</select>';
    html += '</div>';
    html += '</div>';

    // Elements checkboxes
    html += '<div class="mb-3">';
    html += '<label class="form-label">Elements to include:</label><br/>';
    for (const elem of ELEMENT_OPTIONS) {
      html += `<div class="form-check form-check-inline">`;
      html += `<input type="checkbox" name="_elements" value="${escape(elem)}" id="elem_${elem}" class="form-check-input"/>`;
      html += `<label for="elem_${elem}" class="form-check-label">${escape(elem)}</label>`;
      html += '</div>';
    }
    html += '</div>';

    html += '<button type="submit" class="btn btn-primary">Search</button>';
    html += '</form>';

    return html;
  }

  /**
   * Get resource type from search bundle (from self link or first entry)
   */
  getSearchResourceType(json) {
    // Try to get from self link first
    const selfLink = json.link?.find(l => l.relation === 'self')?.url || '';
    const typeMatch = selfLink.match(/\/(CodeSystem|ValueSet|ConceptMap)\?/);
    if (typeMatch) {
      return typeMatch[1];
    }

    // Fall back to first entry
    const firstEntry = json.entry?.[0]?.resource;
    return firstEntry?.resourceType || 'Resource';
  }

  /**
   * Build a human-readable description of what this search bundle represents,
   * by parsing the self link URL parameters.
   */
  describeSearchBundle(json) {
    const selfLink = json.link?.find(l => l.relation === 'self')?.url || '';
    if (!selfLink) return '';

    let urlObj;
    try {
      urlObj = new URL(selfLink);
    } catch {
      return '';
    }

    // Extract resource type from path
    const typeMatch = selfLink.match(/\/(CodeSystem|ValueSet|ConceptMap)\b/);
    const resourceType = typeMatch ? typeMatch[1] : 'Resource';

    // Human-friendly labels for search params
    const PARAM_LABELS = {
      'url': 'URL',
      'version': 'Version',
      'name': 'Name',
      'title': 'Title',
      'status': 'Status',
      'publisher': 'Publisher',
      'description': 'Description',
      'identifier': 'Identifier',
      'jurisdiction': 'Jurisdiction',
      'date': 'Date',
      'text': 'Text',
      'system': 'System',
      'supplements': 'Supplements',
      'content-mode': 'Content mode',
      'source': 'Source'
    };

    const WORDS = {
      'url': 'contains',
      'version': 'contains',
      'name': 'contains',
      'title': 'contains',
      'status': 'is',
      'publisher': 'contains',
      'description': 'contains',
      'identifier': 'matches',
      'jurisdiction': 'contains',
      'date': 'matches',
      'text': 'contains',
      'system': 'matches',
      'supplements': 'matches',
      'content-mode': 'is',
      'source': 'is'
    };

    const CONTROL_PARAMS = new Set(['_offset', '_count', '_sort', '_summary', '_elements', '_total']);

    // Collect filter criteria
    const criteria = [];
    for (const [key, value] of urlObj.searchParams) {
      if (key != 'mode') {
        if (CONTROL_PARAMS.has(key) || !value) continue;
        const label = PARAM_LABELS[key] || key;
        const word = WORDS[key] || "contains";
        criteria.push(`<strong>${escape(label)}</strong> ${word} &ldquo;${escape(value)}&rdquo;`);
      }
    }

    // Collect display/pagination context
    const total = json.total;
    const offset = parseInt(urlObj.searchParams.get('_offset') || '0');
    const count = parseInt(urlObj.searchParams.get('_count') || '20');
    const sort = urlObj.searchParams.get('_sort');
    const summary = urlObj.searchParams.get('_summary');
    const elementsParam = urlObj.searchParams.get('_elements');

    // Build the description sentence
    let desc = `Searching <strong>${escape(resourceType)}s</strong>`;

    if (criteria.length > 0) {
      desc += ' where ' + criteria.join(', ');
    } else {
      desc += ' (all)';
    }

    // Pagination context
    if (typeof total === 'number') {
      const from = Math.min(offset + 1, total);
      const to = Math.min(offset + count, total);
      if (total === 0) {
        desc += ' — <strong>no results found</strong>';
      } else {
        desc += ` — showing <strong>${from}–${to}</strong> of <strong>${total}</strong>`;
      }
    }

    // Sort
    if (sort) {
      desc += `, sorted by <strong>${escape(sort)}</strong>`;
    }

    // Summary mode
    if (summary && summary !== 'false') {
      desc += ` [summary: ${escape(summary)}]`;
    }

    // Elements
    if (elementsParam) {
      desc += ` [fields: ${escape(elementsParam)}]`;
    }

    return `<p class="search-description">${desc}</p>`;
  }

  /**
   * Render search results as a table (when _elements is specified)
   */
  async renderSearchTable(json, elements, req) {
    const entries = json.entry || [];

    let html = this.describeSearchBundle(json);

    // Pagination links
    html += this.renderPaginationLinks(json);

    // Build table
    html += '<table class="table table-striped grid">';
    html += '<thead><tr>';
    html += '<th>ID</th>';
    for (const elem of elements) {
      if (elem !== 'id') {
        html += `<th>${escape(elem)}</th>`;
      }
    }
    html += '</tr></thead>';
    html += '<tbody>';

    for (const entry of entries) {
      const resource = entry.resource;
      if (!resource) continue;

      html += '<tr>';

      // ID column with link
      const id = resource.id || '';
      const resourceType = resource.resourceType || '';
      html += `<td><a href="${escape(req.baseUrl)}/${escape(resourceType)}/${escape(id)}" rel="nofollow">${escape(id)}</a></td>`;

      // Other element columns
      for (const elem of elements) {
        if (elem !== 'id') {
          const value = resource[elem];
          html += `<td>${escape(this.formatValue(value))}</td>`;
        }
      }

      html += '</tr>';
    }

    html += '</tbody></table>';

    // Pagination links again at bottom
    html += this.renderPaginationLinks(json);

    return html;
  }

  /**
   * Render search results as summary with individual resources
   */
  async renderSearchSummary(json, req) {
    const entries = json.entry || [];

    let html = this.describeSearchBundle(json);

    // Pagination links
    html += this.renderPaginationLinks(json);

    // Each entry
    for (const entry of entries) {
      html += '<hr/>';

      if (entry.resource) {
        const resource = entry.resource;
        html += `<h3>${escape(resource.resourceType)}/${escape(resource.id || 'unknown')}</h3>`;

        if (entry.fullUrl) {
          html += `<p><small><a href="${escape(entry.fullUrl)}">${escape(entry.fullUrl)}</a></small></p>`;
        }

        // Render the resource
        html += await this.render(resource, req, true);
      }
    }

    // Pagination links again at bottom
    html += this.renderPaginationLinks(json);

    return html;
  }

  /**
   * Render pagination links
   */
  renderPaginationLinks(json) {
    const links = json.link || [];
    if (links.length === 0) return '';

    let html = '<nav><ul class="pagination">';

    const linkOrder = ['first', 'previous', 'self', 'next', 'last'];

    for (const rel of linkOrder) {
      const link = links.find(l => l.relation === rel);
      if (link) {
        const isDisabled = rel === 'self';
        let label = rel.charAt(0).toUpperCase() + rel.slice(1);
        let href = link.url;
        // someone not logged in sees only the first page (auth.loginForExpensive): the links
        // past it go to the login page, which comes back to them
        if (this.loginUrlFor && (rel === 'next' || rel === 'last' || rel === 'previous')) {
          const url = new URL(link.url, 'http://localhost');
          href = this.loginUrlFor(url.pathname + url.search);
          label += ' (log in)';
        }

        if (isDisabled) {
          html += `<li class="page-item active"><span class="page-link">${escape(label)}</span></li>`;
        } else {
          html += `<li class="page-item"><a class="page-link" rel="nofollow" href="${escape(href)}">${escape(label)}</a></li>`;
        }
      }
    }

    html += '</ul></nav>';
    return html;
  }

  /**
   * Render a generic bundle (non-search)
   */
  async renderGenericBundle(json, req) {
    let html = '<div class="card mb-3">';
    html += '<div class="card-header">Bundle</div>';
    html += '<div class="card-body">';
    html += `<p><strong>Type:</strong> ${escape(json.type)}</p>`;
    html += `<p><strong>Total:</strong> ${escape(String(json.total ?? 'N/A'))}</p>`;
    html += '</div>';
    html += '</div>';

    // Links
    if (json.link && json.link.length > 0) {
      html += '<h3>Links</h3>';
      html += '<ul>';
      for (const link of json.link) {
        html += `<li><strong>${escape(link.relation)}:</strong> <a href="${escape(link.url)}">${escape(link.url)}</a></li>`;
      }
      html += '</ul>';
    }

    // Entries
    if (json.entry && json.entry.length > 0) {
      for (const entry of json.entry) {
        html += '<hr/>';
        if (entry.resource) {
          html += await this.render(entry.resource, req, true);
        }
      }
    }

    return html;
  }

  /**
   * Render generic resource (fallback)
   */
  async renderGeneric(json, inBundle) {
    return this.renderResourceWithNarrative(json, inBundle);
  }

  /**
   * Format a value for display
   */
  formatValue(value) {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  }

  /**
   * Generate a unique ID for collapsible sections
   */
  let
  resourceIdCounter = 0;

  /**
   * The property/filter names offered by the $filter form for a code system: the names
   * the base specification defines for any code system, then any names known for this
   * particular code system, then anything the CodeSystem resource declares itself.
   * @param {Object} json the CodeSystem resource
   * @returns {string[]} names, in that order, without duplicates
   */
  buildFilterPropertyNames(json) {
    const names = new Set(BASE_FILTER_PROPERTIES);
    for (const name of SYSTEM_FILTER_PROPERTIES[json.url] || []) {
      names.add(name);
    }
    for (const prop of json.property || []) {
      if (prop.code) {
        names.add(prop.code);
      }
    }
    for (const filter of json.filter || []) {
      if (filter.code) {
        names.add(filter.code);
      }
    }
    return [...names];
  }

  generateResourceId() {
    return 'resource_' + (++this.resourceIdCounter);
  }


  /**
   * Render resource with text/div narrative and collapsible JSON source
   */
  async renderResourceWithNarrative(json, rendered) {
    let html = '';

    // Show text/div narrative if present
    if (rendered) {
      html += '<div class="narrative">';
      html += rendered;  // Already HTML, render as-is
      html += '</div>';
    } else {
      html += '<div class="narrative">(No Narrative)</div>';
    }

    return html;
  }

  /**
   * The resource's own narrative, as it is - unless it carries active content, which is
   * refused at load time but may reach here from a source that isn't loaded that way
   */
  async renderOriginalNarrative(json) {
    const found = checkResourceNarratives({ resourceType: json.resourceType, id: json.id, text: json.text });
    if (found) {
      return `<div class="alert alert-danger">This narrative is not shown: ${escape(found)}</div>`;
    }
    // the parsed tree written out again, never the string as it is: an unterminated tag or
    // attribute at the end would otherwise swallow the rest of the page
    const div = json.text?.div;
    return this.renderResourceWithNarrative(json, typeof div === 'string' && div ? parse5.serialize(parse5.parseFragment(div)) : null);
  }

  async renderResourceJson(json) {
    const capped = capResourceCodes(json, MAX_RENDERED_CONCEPTS, MAX_RENDERED_SOURCE_CHARS);
    let html = "";
    html += `<div class="json-content" style="margin-top: 10px;">`;
    html += this.cappedNote(json, capped, 'json', 'JSON');
    html += codeBlock('json', JSON.stringify(capped.resource, null, 2));
    html += '</div>';
    return html;
  }

  /**
   * The line above a JSON or XML tab that shows only some of the resource's codes: how many,
   * and a link to the whole resource in that format (served from the XML and JSON cache)
   */
  cappedNote(json, capped, format, name) {
    if (capped.shown === capped.total) {
      return '';
    }
    const whole = this.wholeResourceLink(json, format, `as ${name}`);
    return `<p><i>This shows the first ${capped.shown.toLocaleString('en-US')} of the ${capped.total.toLocaleString('en-US')} codes.</i> ` +
      (whole ? `The whole ${escape(json.resourceType)} can be had <a href="${escape(whole.href)}">${escape(whole.label)}</a>.` : `The whole resource can be had as ${name}.`) + '</p>';
  }

  /**
   * The link to the whole of a large resource, in JSON or XML, from the page that shows only
   * part of it: {href, label}, or null when it has no id. For someone not logged in when
   * auth.loginForExpensive is on, it goes through the login page ("(log in)"): the whole of a
   * large code system is what the page is cut short to keep from crawlers. (The API itself still
   * answers JSON to anyone; XML needs a login anyway)
   */
  wholeResourceLink(json, format, label) {
    if (!json.id || !json.resourceType) {
      return null;
    }
    const href = `${this.path}/${encodeURIComponent(json.resourceType)}/${encodeURIComponent(json.id)}?_format=${format}`;
    return this.loginUrlFor ? { href: this.loginUrlFor(href), label: `${label} (log in)` } : { href, label };
  }

  convertResourceToXml(res) {
    switch (res.resourceType) {
      case "CodeSystem" : return CodeSystemXML.toXml(res);
      case "ValueSet" : return ValueSetXML.toXml(res);
      case "Bundle" : return BundleXML.toXml(res, this.fhirVersion);
      case "CapabilityStatement" : return CapabilityStatementXML.toXml(res, "R5");
      case "TerminologyCapabilities" : return TerminologyCapabilitiesXML.toXml(res, "R5");
      case "Parameters": return ParametersXML.toXml(res, this.fhirVersion);
      case "OperationOutcome": return OperationOutcomeXML.toXml(res, this.fhirVersion);
    }
    throw new Error(`Resource type ${res.resourceType} not supported in XML`);
  }

  async renderResourceXml(json) {
    const capped = capResourceCodes(json, MAX_RENDERED_CONCEPTS, MAX_RENDERED_SOURCE_CHARS);
    let xml = this.convertResourceToXml(capped.resource);
    let html = "";
    html += `<div class="xml-content" style="margin-top: 10px;">`;
    html += this.cappedNote(json, capped, 'xml', 'XML');
    html += codeBlock('markup', xml);
    html += '</div>';
    return html;
  }

  // eslint-disable-next-line no-unused-vars
  async renderOperationsForm(json, req) {
    const vcSystemId = this.generateResourceId();
    const inferSystemId = this.generateResourceId();

    return await this.liquid.renderFile('operations-form', {
      vcSystemId,
      inferSystemId
    });
  }

  async buildInfoPage(source, req, res) {
    let html = '';
    const infoContent = await source.info(req, res);
    html += infoContent;
    return html;
  }

  buildSourceOptions(provider) {
    let result = '<option value=""></option>';
    result += `<option value="internal">internal</option>`;
    for (let sp of provider.listValueSetSourceCodes()) {
      result += `<option value="${sp}">${sp}</option>`;
    }
    return result;
  }
}

module.exports = {
  TxHtmlRenderer, capResourceCodes, loadTemplate, acceptsHtml,
  setPublishLibrarySource, publishesLibrarySource, buildLibrarySourcePage,
  setSyndicationFeed, setBrowsePath
};