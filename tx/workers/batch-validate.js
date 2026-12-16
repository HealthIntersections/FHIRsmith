//
// Batch Validate Worker - Handles $batch-validate-code operations
//
// GET/POST /ValueSet/$batch-validate-code    - batch of ValueSet  $validate-code
// GET/POST /CodeSystem/$batch-validate-code  - batch of CodeSystem $validate-code
//
// A batch is a Parameters whose `validation` entries each carry a single
// $validate-code request (as a nested Parameters). Shared inputs may be supplied
// once at the top level ("globals") and are applied to every entry. Entries are
// dispatched per-shape (a url/valueSet entry validates against a value set; a
// system/codeSystem entry validates against a code system), so both batch routes
// share one implementation and even a mixed batch is handled correctly.
//
// The exception is `url`, which names a value set to ValueSet/$validate-code but a
// code system to CodeSystem/$validate-code. So on the CodeSystem route `url` is a
// shared global (the code system), and every entry is a CodeSystem validation;
// only the ValueSet route dispatches by shape.
//

const { TerminologyWorker } = require('./worker');
const { OperationOutcome, Issue, buildOperationOutcome, outcomeFromError } = require('../library/operation-outcome');
const {ValidateWorker} = require("./validate");
const {debugLog} = require("../operation-context");
const {CodeSystemProvider} = require("../cs/cs-api");

class BatchValidateWorker extends TerminologyWorker {

  globalNames = new Set();

  /**
   * @param {OperationContext} opContext - Operation context
   * @param {Logger} log - Logger instance
   * @param {Provider} provider - Provider for code systems and resources
   * @param {LanguageDefinitions} languages - Language definitions
   * @param {I18nSupport} i18n - Internationalization support
   */
  constructor(opContext, log, provider, languages, i18n) {
    super(opContext, log, provider, languages, i18n);
    // "Global" parameters may be supplied once at the top level and are applied to
    // every entry that doesn't override them. tx-resource is always shared. The
    // primary differs by operation: a ValueSet batch shares url/valueSet (the value
    // set), a CodeSystem batch shares url/version/codeSystem (the code system), as
    // CodeSystem/$validate-code names them - and system, which it also accepts.
    this.valueSetGlobalNames = new Set([
      "tx-resource", "url", "valueSet", "lenient-display-validation",
      "__Accept-Language", "__Content-Language"
    ]);
    this.codeSystemGlobalNames = new Set([
      "tx-resource", "url", "version", "system", "codeSystem", "lenient-display-validation",
      "__Accept-Language", "__Content-Language"
    ]);
    // Back-compat: `globalNames` was the (ValueSet) set before CodeSystem batches.
    this.globalNames = this.valueSetGlobalNames;
  }

  /**
   * Get operation name
   * @returns {string}
   */
  opName() {
    return 'batch-validate-code';
  }

  /** ValueSet/$batch-validate-code: shared globals are url/valueSet. */
  async handleValueSet(req, res) {
    return this.processBatch(req, res, this.valueSetGlobalNames, false);
  }

  /** CodeSystem/$batch-validate-code: shared globals are url/version/system/codeSystem. */
  async handleCodeSystem(req, res) {
    return this.processBatch(req, res, this.codeSystemGlobalNames, true);
  }

  /**
   * Run a batch of $validate-code requests. Two passes: frontLoadBatch() pools all
   * supplied resources into an unsealed cache first (see that method); then each
   * `validation` entry is evaluated, inheriting the top-level globals it does not
   * override and dispatched by shape to the ValueSet or CodeSystem validator.
   *
   * @param {express.Request} req
   * @param {express.Response} res
   * @param {Set<string>} globalNames - which top-level params are shared globals
   * @param {boolean} codeSystemRoute - true for CodeSystem/$batch-validate-code: every
   *   entry is a CodeSystem validation (`url` there is the code system). On the
   *   ValueSet route, an entry with no url/valueSet is a CodeSystem validation
   */
  async processBatch(req, res, globalNames, codeSystemRoute = false) {
    try {
      let params = req.body;
      if (!params || typeof params !== 'object' || params.resourceType !== 'Parameters' ||
          (params.parameter !== undefined && !Array.isArray(params.parameter))) {
        return res.status(400).json(outcomeFromError(new Issue('error', 'invalid', null,
          'TX_BATCH_VALIDATE_PARAMETERS_REQUIRED',
          this.i18n.translate('TX_BATCH_VALIDATE_PARAMETERS_REQUIRED', this.opContext.langs), 'invalid-data', 400)));
      }
      if (!params.parameter) {
        params.parameter = [];
      }
      this.addHttpParams(req, params);

      let globalParams = [];
      for (const p of params.parameter) {
        if (globalNames.has(p.name)) {
          globalParams.push(p);
        }
      }

      // Pass 1: front-load every resource the batch supplies into the (unsealed)
      // session cache before any entry is evaluated. When this happens, pass 2
      // below drops per-entry tx-resource processing (they're already cached).
      const frontLoaded = await this.frontLoadBatch(params);
      // Before any entry runs: the codes the entries name, by code system. The first entry that
      // locates a code in a version of one has the batch prefetchCodes them all, once, and every
      // entry passes the handle to locate (BatchPrefetch; tx/cs/cs-api.md, Batches)
      this.opContext.batchPrefetch = new BatchPrefetch(this.provider, this.opContext,
        this.batchCodes(params, globalParams, codeSystemRoute));

      const effectiveGlobals = frontLoaded
        ? globalParams.filter(gp => gp.name !== 'tx-resource')
        : globalParams;

      let output = [];

      for (const p of params.parameter) {
        if (p.name == 'validation') {
          if (!p.resource || p.resource.resourceType !== 'Parameters' ||
              (p.resource.parameter !== undefined && !Array.isArray(p.resource.parameter))) {
            return res.status(400).json(outcomeFromError(new Issue('error', 'invalid', null,
              'TX_BATCH_VALIDATE_ENTRY_PARAMETERS_REQUIRED',
              this.i18n.translate('TX_BATCH_VALIDATE_ENTRY_PARAMETERS_REQUIRED', this.opContext.langs), 'invalid-data', 400)));
          }
          const validationParams = p.resource.parameter || [];
          let entryParams = validationParams;
          if (frontLoaded) {
            for (let i = 0; i < validationParams.length; i++) {
              if (validationParams[i].name === 'tx-resource') {
                entryParams = validationParams.filter(pp => pp.name !== 'tx-resource');
                break;
              }
            }
          }
          let mergedParams;
          if (effectiveGlobals.length === 0) {
            mergedParams = entryParams;
          } else {
            mergedParams = [];
            for (let i = 0; i < effectiveGlobals.length; i++) {
              const gp = effectiveGlobals[i];
              if (gp.name === 'tx-resource') {
                mergedParams.push(gp);
                continue;
              }
              let exists = false;
              for (let j = 0; j < validationParams.length; j++) {
                if (gp.name == validationParams[j].name) {
                  exists = true;
                  break;
                }
              }
              if (!exists) {
                mergedParams.push(gp);
              }
            }
            for (let i = 0; i < entryParams.length; i++) {
              mergedParams.push(entryParams[i]);
            }
          }
          const opJson = { resourceType: 'Parameters', parameter: mergedParams };

          // Each entry gets its own provider list, closed as soon as the entry is
          // answered. Sharing the batch's list would keep every entry's providers
          // (each with an open sqlite connection, and a reference to the entry's
          // context and its log) alive until the whole batch ends.
          const entryContext = this.opContext.copy({ ownProviders: true });
          entryContext.batch = this.opContext;
          let worker = new ValidateWorker(entryContext, this.log, this.provider, this.languages, this.i18n);
          worker.conceptMapValueSetMatching = this.conceptMapValueSetMatching;
          try {
            // Validating an entry never yields the event loop by itself, and IG builds send batches
            // of up to 1,000 entries (~1 s of compute): give other requests a turn between entries
            // (checkAndYield yields only after YIELD_INTERVAL ms of compute, so small batches don't),
            // and see a disconnect. Inside the try: the time limit tripping here is this entry's
            // too-costly, and the entries already answered keep their answers; a memory abort or
            // a disconnect is rethrown below and stops the whole batch.
            await this.opContext.checkAndYield('batch-validate');
            let p;
            if (!codeSystemRoute && this.hasValueSet(opJson.parameter)) {
              p = await worker.handleValueSetInner(opJson);
            } else {
              p = await worker.handleCodeSystemInner(opJson);
            }
            output.push({name: "validation", resource : p});
          } catch (error) {
            // the client has gone, or memory is short: the whole batch stops, not this entry
            if (error.abandoned || error.memoryAbort) {
              throw error;
            }
            this.log.error(error);
            debugLog(error);
            if (error instanceof Issue) {
              let op = new OperationOutcome();
              op.addIssue(error);
              output.push({name: "validation", resource : op.jsonObj});
            } else {
              output.push({name: "validation", resource : outcomeFromError(error) } );
            }
          } finally {
            await entryContext.closeProviders();
          }
        }
      }
      let result = { resourceType : "Parameters", parameter: output}
      req.logInfo = `${output.length} validations`;
      return res.json(result);
    } catch (error) {
      this.log.error(error);
      debugLog(error);
      // A batch-level failure (e.g. an unknown cache-id from pass 1) applies to the
      // whole batch. Preserve a coded Issue (like cache-id-unknown) so the client
      // gets the same coded OperationOutcome + status it would on a single op.
      if (error instanceof Issue) {
        const oo = new OperationOutcome();
        oo.addIssue(error);
        return res.status(error.statusCode || 500).json(oo.jsonObj);
      }
      return res.status(error.statusCode || 500).json(outcomeFromError(error));
    }
  }

  /**
   * Pass 1 of batch processing: front-load every resource the batch supplies
   * (each `tx-resource`, plus each entry's primary `valueSet`/`codeSystem`) into
   * the session cache before any entry is evaluated. This makes the batch
   * order-independent - an entry may refer by url to a resource another entry
   * supplied - and means a failing entry does not withhold the resources it
   * carried, because population happens up front and as one step.
   *
   * Front-loading is only relevant for an *unsealed* cache: that is what grows, so
   * that is how one entry's resources become visible to the others. A sealed cache
   * does not grow (each entry stays self-contained), and with no cache there is
   * nowhere to pool; in both cases this returns false and pass 2 keeps the original
   * per-entry tx-resource handling.
   *
   * The unknown-cache-id check is done here, once, for the whole batch.
   *
   * @param {Object} params - the batch Parameters (req.body)
   * @returns {Promise<boolean>} true if resources were front-loaded into an unsealed cache
   */
  async frontLoadBatch(params) {
    const cacheId = this.opContext ? this.opContext.cacheId : null;
    const cache = this.opContext ? this.opContext.resourceCache : null;
    if (!cacheId || !cache) {
      return false;
    }
    if (!cache.has(cacheId)) {
      // describeMissing names which fate the id met (never issued here / closed by
      // the client / idle-expired); the coding stays cache-id-unknown either way.
      const { messageId, params: msgParams } = cache.describeMissing(cacheId);
      throw new Issue('error', 'not-found', null, messageId,
        this.i18n.translate(messageId, this.opContext.langs, msgParams),
        'cache-id-unknown', 404);
    }
    if (cache.isSealed(cacheId)) {
      return false;
    }
    // Flatten the top-level params and every entry's params into one list, then let
    // collectSuppliedResources pick out the tx-resource + primary valueSet/codeSystem.
    const allParams = [];
    for (const p of params.parameter) {
      if (p.name === 'validation' && p.resource && Array.isArray(p.resource.parameter)) {
        allParams.push(...p.resource.parameter);
      } else {
        allParams.push(p);
      }
    }
    const { txResources, primaryResources } = await this.collectSuppliedResources({ parameter: allParams });
    this.refuseResent(cacheId, txResources, primaryResources);
    const pool = txResources.concat(primaryResources);
    if (pool.length > 0) {
      this.addToClientCache(cacheId, pool);
    }
    this.opContext._cachedResourcesId = cacheId;
    this.opContext._cachedResources = cache.get(cacheId);
    return true;
  }

  /**
   * Build an OperationOutcome
   */
  operationOutcome(severity, code, message, txIssueType = null) {
    // the shared builder, so that every outcome has details.text and a tx-issue-type coding
    return buildOperationOutcome(severity, code, message, txIssueType);
  }

  /**
   * The codes a batch's entries name, by code system: each coding, each coding of a
   * codeableConcept, and each code with its system (in a code system validation, its url, or its
   * codeSystem resource's), an entry's own parameters first, then the globals. Versions are not
   * separated: which version answers an entry is decided as it runs (system-version, say).
   *
   * @param {Object} params - the batch Parameters (req.body)
   * @param {Object[]} globalParams - its top-level shared parameters
   * @param {boolean} codeSystemRoute - see processBatch
   * @returns {Map<string, Set<string>>} code system url -> codes
   */
  batchCodes(params, globalParams, codeSystemRoute) {
    const bySystem = new Map();
    const hasDisplay = new Set();
    let anyUnknownDisplay = false;
    const add = (system, code, display) => {
      if (typeof system !== 'string' || !system || code == null || code === '') {
        if (display) {
          anyUnknownDisplay = true;
        }
        return;
      }
      const pipe = system.indexOf('|');
      if (pipe >= 0) {
        system = system.substring(0, pipe);
      }
      let codes = bySystem.get(system);
      if (!codes) {
        bySystem.set(system, codes = new Set());
      }
      codes.add(String(code));
      if (display) {
        hasDisplay.add(system);
      }
    };
    const value = (p) => p ? (p.valueUri ?? p.valueUrl ?? p.valueCanonical ?? p.valueString ?? null) : null;
    const topParams = params.parameter;
    for (let i = 0; i < topParams.length; i++) {
      const v = topParams[i];
      if (v.name != 'validation' || !Array.isArray(v.resource?.parameter)) {
        continue;
      }
      const own = v.resource.parameter;
      const named = (name) => own.find(pp => pp.name == name) || globalParams.find(gp => gp.name == name);
      let entryDisplayParam = false;
      let entryCodeSystem = null;
      for (let j = 0; j < own.length; j++) {
        const p = own[j];
        const name = p.name;
        if (name == 'coding' && p.valueCoding) {
          add(p.valueCoding.system, p.valueCoding.code, p.valueCoding.display);
        } else if (name == 'codeableConcept' && p.valueCodeableConcept) {
          const codings = p.valueCodeableConcept.coding;
          if (codings) {
            for (let k = 0; k < codings.length; k++) {
              const c = codings[k];
              add(c?.system, c?.code, c?.display);
            }
          }
        } else if (name == 'code') {
          // as ValidateWorker reads them: a value set validation (on the ValueSet route, an
          // entry with url or valueSet; see processBatch) names system; a code system
          // validation url (or system, or its codeSystem resource)
          const valueSetEntry = !codeSystemRoute && (named('url') || named('valueSet'));
          const system = valueSetEntry ? value(named('system'))
            : (value(named('url')) ?? value(named('system')) ?? named('codeSystem')?.resource?.url);
          entryCodeSystem = system;
          add(system, p.valueCode ?? p.valueString, false);
        } else if (name == 'display' && (p.valueString || p.valueCode)) {
          entryDisplayParam = true;
        }
      }
      if (entryDisplayParam) {
        if (typeof entryCodeSystem === 'string' && entryCodeSystem) {
          const pipe = entryCodeSystem.indexOf('|');
          hasDisplay.add(pipe >= 0 ? entryCodeSystem.substring(0, pipe) : entryCodeSystem);
        } else {
          anyUnknownDisplay = true;
        }
      }
    }
    return { bySystem, hasDisplay, anyUnknownDisplay };
  }

  hasValueSet(parameter) {
    return parameter.find(p => p.name == 'url' || p.name == 'valueSet');
  }
}

/**
 * A $batch-validate-code's prefetchCodes handles, on the batch's context (opContext.batchPrefetch).
 * Each entry builds its own providers, so the batch reads for them: the first time an entry
 * locates a code in a code system version this server holds (a factory: not a code system
 * resource, nor the ecosystem) and whose provider prefetches (overrides prefetchCodes), the
 * batch builds a provider of its own for that version, with no supplements and under the batch's
 * context, and calls prefetchCodes once, with every code the entries name in that system. Every
 * entry whose provider is that system|version is then passed the handle. It is done at the first need, not
 * before the entries run, because which version answers an entry is only decided as it runs
 * (system-version, a value set's pinned version).
 */
class BatchPrefetch {
  /**
   * @param {Provider} provider - the request's provider
   * @param {OperationContext} opContext - the batch's context (its providers last for the batch)
   * @param {{bySystem: Map<string, Set<string>>, hasDisplay: Set<string>, anyUnknownDisplay: boolean}|Map<string, Set<string>>} info
   */
  constructor(provider, opContext, info) {
    this.provider = provider;
    this.opContext = opContext;
    if (info instanceof Map) {
      this.codes = info;
      this.hasDisplay = new Set();
      this.anyUnknownDisplay = true;
    } else {
      this.codes = info.bySystem;
      this.hasDisplay = info.hasDisplay;
      this.anyUnknownDisplay = info.anyUnknownDisplay;
    }
    this.handles = new Map(); // system|version[|display] -> Promise of the handle (or null)
  }

  /**
   * @param {CodeSystemProvider} cs - an entry's provider
   * @param {Languages|null} [languages] - the entry's parsed working display languages
   * @returns {Promise<*>} the handle for cs's system and version, or null
   */
  handleFor(cs, languages = null) {
    // a provider that doesn't prefetch: no provider built to read for it
    if (cs.prefetchCodes === CodeSystemProvider.prototype.prefetchCodes) {
      return null;
    }
    const codes = this.codes.get(cs.system());
    if (!codes) {
      return null;
    }
    const langs = languages || this.opContext.langs;
    const displayOnly = !this.anyUnknownDisplay
      && !this.hasDisplay.has(cs.system())
      && cs.canUseDisplayOnly(langs);
    const fullKey = cs.system() + '|' + cs.version();
    if (displayOnly) {
      const full = this.handles.get(fullKey);
      if (full !== undefined) {
        return full;
      }
    }
    const key = displayOnly ? fullKey + '|display' : fullKey;
    let handle = this.handles.get(key);
    if (handle === undefined) {
      handle = this.read(cs.system(), cs.version(), codes, displayOnly);
      this.handles.set(key, handle);
      // a failure (the time limit, say) is the entry's; a later entry tries again
      handle.catch(() => this.handles.delete(key));
    }
    return handle;
  }

  async read(system, version, codes, displayOnly = false) {
    const factory = this.provider.codeSystemFactory(system, version);
    if (!factory) {
      return null;
    }
    const cs = await this.provider.buildOnce(this.opContext, factory, []);
    this.opContext.registerProvider(cs);
    if (!cs || cs.system() !== system || cs.version() !== version) {
      return null;
    }
    // When no entry validates a display for this system and the provider reports that its
    // stored base display suffices for the requested languages, leave designation rows unread.
    return cs.prefetchCodes([...codes], true, displayOnly ? { displayOnly: true } : {});
  }
}

module.exports = {
  BatchValidateWorker
};