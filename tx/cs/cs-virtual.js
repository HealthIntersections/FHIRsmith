const { CodeSystemProvider, FilterExecutionContext } = require('./cs-api');
const { DesignationUse } = require('../library/designations');
const { Issue } = require('../library/operation-outcome');

/**
 * A code system (and version) that this server doesn't hold, answered by asking another server
 * in the terminology ecosystem that does (see ecosystem-resolver.js, and
 * modules.tx.ecosystem in README.md).
 *
 * This is deliberately minimal: only what $validate-code against a value set needs, and with no
 * regard for performance (every concept is a $lookup - or a $validate-code, where the server won't
 * answer $lookup - and every filter check a $validate-code). Every
 * other method of the code system provider API throws, saying so - the defaults that
 * CodeSystemProvider provides would otherwise give plausible but wrong answers (not abstract, not
 * inactive, no designations...) for a code system that isn't here
 */
class VirtualCodeSystemProvider extends CodeSystemProvider {

  /**
   * @param {OperationContext} opContext
   * @param {CodeSystem[]} supplements
   * @param {string} server - the address of the server that has the code system
   * @param {string} system - the code system
   * @param {string} version - the version of the code system on that server (may be null)
   * @param {EcosystemResolver} ecosystem - sends the requests to the server (with its credentials)
   */
  constructor(opContext, supplements, server, system, version, ecosystem) {
    super(opContext, supplements);
    this.ecosystem = ecosystem;
    this.server = server.endsWith('/') ? server.substring(0, server.length - 1) : server;
    this.systemUrl = system;
    this.versionId = version || null;
    for (const name of Object.getOwnPropertyNames(CodeSystemProvider.prototype)) {
      if (name === 'constructor' || name.startsWith('_') || Object.prototype.hasOwnProperty.call(VirtualCodeSystemProvider.prototype, name)) {
        continue;
      }
      const d = Object.getOwnPropertyDescriptor(CodeSystemProvider.prototype, name);
      if (d && typeof d.value === 'function') {
        this[name] = () => { throw this.#notSupported(name); };
      }
    }
  }

  // What the request asked for can't be done with a code system on another server (an $expand,
  // say): the answer to the request (422), not a failure of the server - which was a 500, logged
  // with its stack
  #notSupported(name) {
    return new Issue('error', 'not-supported', null, null,
      `${this.vurl()} is not held on this server, and is provided by ${this.server}, but '${name}' isn't supported for code systems on other servers`,
      'not-found', 422).handleAsOO(422);
  }

  // --- metadata -------------------------------------------------------------------------------

  system() { return this.systemUrl; }
  version() { return this.versionId; }
  vurl() { return this.systemUrl + (this.versionId ? '|' + this.versionId : ''); }
  name() { return this.vurl(); }
  description() { return this.vurl() + ' (on ' + this.server + ')'; }
  defLang() { return 'en'; }
  // whether it is isn't known here; a code is compared as written, and the other server says
  // whether a code in another case is the same code when it is asked about it (#434)
  isCaseSensitive() { return true; }
  contentMode() { return 'complete'; }
  sourcePackage() { return null; }
  // what the other server asks to be said about it (its X-Copyright-Statement headers) isn't passed on yet
  clientStatement() { return null; }
  status() { return {}; }
  versionNeeded() { return false; }
  versionAlgorithm() { return null; }
  displaysAreOnlyAdvisory() { return false; } // the other server checks the displays
  hasSupplement() { return false; }
  valueSet() { return null; } // the code system's all-codes value set: not known here, and not needed

  versionIsMoreDetailed(checkVersion, actualVersion) {
    return !!actualVersion && !!checkVersion && actualVersion.startsWith(checkVersion);
  }

  // --- talking to the other server --------------------------------------------------------------

  // $lookup and $validate-code: the answers are kept (EcosystemResolver.sendCached), so the
  // same question is only asked once (the validator asks for the same concept several times)
  async #send(url, body) {
    return this.ecosystem.sendCached(this.server, url, body, this.opContext);
  }

  static #outcomeText(oo) {
    return (oo && oo.issue || []).map(i => (i.details && i.details.text) || i.diagnostics).filter(t => t).join('; ');
  }

  // --- concepts ---------------------------------------------------------------------------------

  /**
   * One $lookup on the other server. The context is what it says about the concept
   */
  async locate(code) {
    if (code && typeof code === 'object') {
      return { context: code, message: null };
    }
    let url = this.server + '/CodeSystem/$lookup?system=' + encodeURIComponent(this.systemUrl) + '&code=' + encodeURIComponent(code);
    if (this.versionId) {
      url = url + '&version=' + encodeURIComponent(this.versionId);
    }
    // asking for properties gets only those, so designation too: any designation is a valid
    // display (see designations()), not just the preferred term
    url = url + '&property=inactive&property=notSelectable&property=status&property=designation';
    if (this._lookupRefused) {
      return this.#locateByValidateCode(code, this._lookupRefused);
    }
    const { status, json } = await this.#send(url);
    if (status >= 300 || !json || json.resourceType !== 'Parameters') {
      if (VirtualCodeSystemProvider.#isAnAnswer(status, json)) {
        // the server says the code isn't there
        const msg = VirtualCodeSystemProvider.#outcomeText(json);
        return { context: null, message: msg || `Code '${code}' not found on ${this.server}` };
      }
      // the server didn't answer the question - it refused $lookup (tx.hl7.cz's web server does,
      // with a 403), failed, or what came back isn't FHIR. That says nothing about the code, so
      // ask the other way, and for the rest of this request don't ask $lookup again
      this._lookupRefused = '$lookup ' + VirtualCodeSystemProvider.#describeFailure(status, json);
      return this.#locateByValidateCode(code, this._lookupRefused);
    }
    const ctxt = { code, display: null, inactive: false, abstract: false, status: null, designations: [] };
    for (const p of json.parameter || []) {
      if (p.name === 'display') {
        ctxt.display = p.valueString;
      } else if (p.name === 'abstract') {
        ctxt.abstract = p.valueBoolean === true;
      } else if (p.name === 'inactive') {
        ctxt.inactive = p.valueBoolean === true;
      } else if (p.name === 'designation') {
        const d = {};
        for (const part of p.part || []) {
          if (part.name === 'language') d.language = part.valueCode;
          if (part.name === 'use') d.use = part.valueCoding;
          if (part.name === 'value') d.value = part.valueString;
        }
        if (d.value) {
          ctxt.designations.push(d);
        }
      } else if (p.name === 'property') {
        const pc = (p.part || []).find(x => x.name === 'code');
        const pv = (p.part || []).find(x => x.name === 'value');
        if (pc && pv) {
          if (pc.valueCode === 'inactive' && pv.valueBoolean !== undefined) ctxt.inactive = pv.valueBoolean;
          if (pc.valueCode === 'notSelectable' && pv.valueBoolean !== undefined) ctxt.abstract = pv.valueBoolean;
          if (pc.valueCode === 'status') ctxt.status = pv.valueCode || pv.valueString || null;
        }
      }
    }
    return { context: ctxt, message: null };
  }

  /**
   * Whether a response that isn't a Parameters is the server's answer - an OperationOutcome
   * saying the code (or code system) isn't there, or the request is wrong - rather than a refusal
   * or a failure to answer at all (401, 403, 405, 429, 5xx, or not FHIR)
   */
  static #isAnAnswer(status, json) {
    return status >= 400 && status < 500 && ![401, 403, 405, 429].includes(status) &&
      !!json && json.resourceType === 'OperationOutcome';
  }

  static #describeFailure(status, json) {
    if (json && json.resourceType === 'OperationOutcome') {
      const text = VirtualCodeSystemProvider.#outcomeText(json);
      return `returned ${status}` + (text ? `: ${text}` : '');
    }
    return `returned ${status}` + (json ? '' : ', not a FHIR response');
  }

  /**
   * Find a concept with CodeSystem/$validate-code, when the other server won't answer $lookup.
   * It says whether the code is there, its display, and whether it's inactive - not its other
   * designations, so only its display is known to be a valid one. If that can't be had either,
   * the code can't be checked at all, and that is an error: not that the code doesn't exist
   *
   * @param {string} code
   * @param {string} why - what went wrong with $lookup
   */
  async #locateByValidateCode(code, why) {
    const parameters = { resourceType: 'Parameters', parameter: [
      { name: 'url', valueUri: this.systemUrl },
      { name: 'code', valueCode: code }
    ]};
    if (this.versionId) {
      parameters.parameter.push({ name: 'version', valueString: this.versionId });
    }
    const { status, json } = await this.#send(this.server + '/CodeSystem/$validate-code', parameters);
    if (status < 300 && json && json.resourceType === 'Parameters') {
      const param = (name) => (json.parameter || []).find(p => p.name === name);
      if (param('result')?.valueBoolean !== true) {
        return { context: null, message: param('message')?.valueString || `Code '${code}' not found on ${this.server}` };
      }
      return { context: { code, display: param('display')?.valueString || null,
        inactive: param('inactive')?.valueBoolean === true, abstract: false, status: null, designations: [] }, message: null };
    }
    if (VirtualCodeSystemProvider.#isAnAnswer(status, json)) {
      return { context: null, message: VirtualCodeSystemProvider.#outcomeText(json) || `Code '${code}' not found on ${this.server}` };
    }
    throw new Error(`Unable to look up '${code}' in ${this.vurl()} on ${this.server}: ${why}, and ` +
      `$validate-code ${VirtualCodeSystemProvider.#describeFailure(status, json)}`);
  }

  async code(context) { return typeof context === 'string' ? context : context.code; }
  async display(context) { return (await this.locate(context)).context?.display || null; }
  async isAbstract(context) { return (await this.locate(context)).context?.abstract || false; }
  async isInactive(context) { return (await this.locate(context)).context?.inactive || false; }
  async getStatus(context) {
    const ctxt = (await this.locate(context)).context;
    return ctxt ? (ctxt.status || (ctxt.inactive ? 'inactive' : null)) : null;
  }
  async incompleteValidationMessage() { return null; }
  async classificationCode() { return null; }
  async codeIssues() { return []; }
  async reportedClassificationCode() { return null; }

  // designations() marks the ones that are displays as it adds them, so no others are
  isDisplay() { return false; }

  async designations(context, displays) {
    const ctxt = (await this.locate(context)).context;
    if (ctxt) {
      if (ctxt.display) {
        displays.addDesignation(true, 'active', this.defLang(), DesignationUse.DISPLAY, ctxt.display);
      }
      for (const d of ctxt.designations) {
        if (d.value !== ctxt.display) {
          // any designation is a valid display, except a fully specified name
          const fsn = d.use && d.use.code === DesignationUse.FSN.code;
          displays.addDesignation(!fsn, 'active', d.language || '', d.use || null, d.value);
        }
      }
    }
  }

  // --- filters ----------------------------------------------------------------------------------
  //
  // the filters on an include are collected, and a code is checked against them all at once, by
  // $validate-code on the other server against a value set with just that include

  async doesFilter() { return true; } // the other server says, when the filter is used

  // the codes a filter selects by (concept is-a etc.): checked by the workers with locate, as
  // for any code system
  filterConceptCodes(prop, op, value) { return super.filterConceptCodes(prop, op, value); }

  async getPrepContext(iterate) {
    return new FilterExecutionContext(iterate);
  }

  async filter(filterContext, forIteration, prop, op, value) {
    filterContext.filters.push({ property: prop, op, value });
  }

  async executeFilters(filterContext) {
    return [{ filters: filterContext.filters }];
  }

  async filterLocate(filterContext, set, code) {
    const include = { system: this.systemUrl, filter: set.filters };
    if (this.versionId) {
      include.version = this.versionId;
    }
    const parameters = { resourceType: 'Parameters', parameter: [
      { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [include] } } },
      { name: 'system', valueUri: this.systemUrl },
      { name: 'code', valueCode: code }
    ]};
    if (this.versionId) {
      parameters.parameter.push({ name: 'systemVersion', valueString: this.versionId });
    }
    const { status, json } = await this.#send(this.server + '/ValueSet/$validate-code', parameters);
    if (status >= 300 || !json || json.resourceType !== 'Parameters') {
      // the other server couldn't say: that's why the code isn't located, and it's worth reporting
      // (it's passed up to the message, if the code turns out not to be in the value set)
      return `Unable to check '${code}' against the filter ${set.filters.map(f => f.property + ' ' + f.op + ' ' + f.value).join(' and ')} on ${this.server}: ` +
        (json && json.resourceType === 'OperationOutcome' ? VirtualCodeSystemProvider.#outcomeText(json) : 'it returned status ' + status);
    }
    const result = (json.parameter || []).find(p => p.name === 'result');
    if (result && result.valueBoolean === true) {
      const loc = await this.locate(code);
      return loc.context || loc.message;
    }
    // not in the filter: nothing worth saying (the other server's message is about the value set made up here)
    return null;
  }
}

module.exports = { VirtualCodeSystemProvider };
