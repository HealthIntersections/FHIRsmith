const {Languages, LanguageDefinitions} = require("../library/i18n/languages");
const { validateResource, strToBool, getValuePrimitive, getValueName, validateParameter, Utilities} = require("../library/utils/utilities");
const {Issue} = require("./library/operation-outcome");
const {I18nSupport} = require("../library/i18n/i18nsupport");

class VersionRule {
  system;
  version;
  mode;

  constructor(system, version, vs, mode = null) {
    this.system = system;
    this.version = version;
    this.vs = vs;
    this.mode = mode;
  }
  asString() {
    return this.mode + ':' + this.system + '#' + this.version;
  }

  asParam() {
    switch (this.mode) {
      case 'default': return (this.vs ? "default-valueset-version": "system-version") + '=' + this.system + '|' + this.version;
      case 'override': return (this.vs ? "force-valueset-version": "force-system-version") + '=' + this.system + '|' + this.version;
      case 'check': return (this.vs ? "check-valueset-version": "check-system-version") + '=' + this.system + '|' + this.version;
      default: throw new Error("Unsupported mode '" + this.mode + "'");
    }
  }

}

class TxParameters {
  count = -1;
  limit = -1;
  offset = -1;
  validating = false;
  abstractOk = true; // note true!
  inferSystem = false;
  sort = 'design';

  constructor(languages, i18n, validating) {
    validateParameter(languages, 'languages', LanguageDefinitions);
    validateParameter(i18n, 'i18n', I18nSupport);

    this.languageDefinitions = languages;
    this.i18n = i18n;
    this.validating = validating;
    this.FVersionRules = [];
    this.FProperties = [];
    this.FDesignations = [];
    this.supplements = new Set;
    this.FGenerateNarrative = true;

    this.FHTTPLanguages = null;
    this.FDisplayLanguages = null;
    // Whether languages were explicitly supplied by the request (vs a
    // synthesised default). Consumed by hasHTTPLanguages/hasDisplayLanguages so
    // the requested language folds into the expansion cache key.
    this.FHasHTTPLanguages = false;
    this.FHasDisplayLanguages = false;
    this.FValueSetVersionRules = null;
    this.FUid = '';

    // names of single-valued parameters that have been set explicitly, so that
    // parameters seen later with overwrite=false (i.e. from a ValueSet's
    // embedded expansion parameters) don't clobber them. See seeParameter.
    this.FSeen = new Set;

    this.FActiveOnly = false;
    this.FExcludeNested = false;
    this.FExcludeNotForUI = false;
    this.FExcludePostCoordinated = false;
    this.FIncludeDesignations = false;
    this.FIncludeDefinition = false;
    this.FDefaultToLatestVersion = false;
    this.FDisplayWarning = false;
    this.FMembershipOnly = false;
    this.FDiagnostics = false;
    this.FVersionsMatch = false;

    this.hasActiveOnly = false;
    this.hasExcludeNested = false;
    this.hasGenerateNarrative = false;
    this.hasExcludeNotForUI = false;
    this.hasExcludePostCoordinated = false;
    this.hasIncludeDesignations = false;
    this.hasIncludeDefinition = false;
    this.hasDefaultToLatestVersion = false;
    this.hasDisplayWarning = false;
    this.hasMembershipOnly = false;
    this.hasVersionsMatch = false;
  }

  readParams(params) {
    validateResource(params, "params", "Parameters");

    if (!params.parameter) {
      return;
    }
    if (this.hasParam(params, "__Content-Language")) {
      const lang = this.paramstr(params, "__Content-Language");
      // a header: an entry that can't be read is left out (displayLanguage, below, is refused)
      this.HTTPLanguages = Languages.fromAcceptLanguage(lang, this.languageDefinitions, !this.validating, true);
      if (lang && this.HTTPLanguages.skipped.length < lang.split(',').length) this.FHasHTTPLanguages = true;
    }
    if (this.hasParam(params, "__Accept-Language")) {
      const lang = this.paramstr(params, "__Accept-Language");
      // a header: an entry that can't be read is left out (displayLanguage, below, is refused)
      this.HTTPLanguages = Languages.fromAcceptLanguage(lang, this.languageDefinitions, !this.validating, true);
      if (lang && this.HTTPLanguages.skipped.length < lang.split(',').length) this.FHasHTTPLanguages = true;
    }

    for (let p of params.parameter) {
      // parameters that come from the request itself always win over anything
      // seen earlier (e.g. from a ValueSet's embedded expansion parameters)
      this.seeParameter(p.name, p, true);
    }

  }

  paramstr(params, name) {
    if (params.parameter) {
      for (let p of params.parameter) {
        if (p.name == name) {
          return getValuePrimitive(p);
        }
      }
    }
  }

  hasParam(params, name) {
    return params.parameter && params.parameter.find(p => p.name == name);
  }

  get HTTPLanguages() {
    return this.FHTTPLanguages;
  }

  set HTTPLanguages(value) {
    this.FHTTPLanguages = value;
  }

  get DisplayLanguages() {
    return this.FDisplayLanguages;
  }

  set DisplayLanguages(value) {
    this.FDisplayLanguages = value;
  }

  get hasHTTPLanguages() {
    return this.FHasHTTPLanguages;
  }

  get hasDisplayLanguages() {
    return this.FHasDisplayLanguages;
  }

  get hasDesignations() {
    return this.FDesignations.length > 0;
  }

  get activeOnly() {
    return this.FActiveOnly;
  }

  set activeOnly(value) {
    this.FActiveOnly = value;
    this.hasActiveOnly = true;
  }

  get excludeNested() {
    return this.FExcludeNested;
  }

  set excludeNested(value) {
    this.FExcludeNested = value;
    this.hasExcludeNested = true;
  }

  get generateNarrative() {
    return this.FGenerateNarrative;
  }

  set generateNarrative(value) {
    this.FGenerateNarrative = value;
    this.hasGenerateNarrative = true;
  }

  get excludeNotForUI() {
    return this.FExcludeNotForUI;
  }

  set excludeNotForUI(value) {
    this.FExcludeNotForUI = value;
    this.hasExcludeNotForUI = true;
  }

  get excludePostCoordinated() {
    return this.FExcludePostCoordinated;
  }

  set excludePostCoordinated(value) {
    this.FExcludePostCoordinated = value;
    this.hasExcludePostCoordinated = true;
  }

  get includeDesignations() {
    return this.FIncludeDesignations;
  }

  set includeDesignations(value) {
    this.FIncludeDesignations = value;
    this.hasIncludeDesignations = true;
  }

  /**
   * Whether a response to this request shows each code's display and none of its other
   * designations: it asks for no designations (includeDesignations, designation,
   * displayLanguage), and its languages are English or none. A provider may then leave the
   * other designations unread: one that handles selecting asks this of the params
   * processSelection gets; $expand tells prefetchCodes (hints.displayOnly, when there is no text
   * filter either, since a text filter is matched against the designations).
   *
   * @param {Languages|null} langs - the request's languages (OperationContext.langs)
   * @returns {boolean}
   */
  showsDisplayOnly(langs) {
    if (this.includeDesignations || this.hasDesignations || this.hasDisplayLanguages) {
      return false;
    }
    return !langs || (langs.languages || []).every(l => l.code === '*' || l.isEnglishOrNothing());
  }

  get includeDefinition() {
    return this.FIncludeDefinition;
  }

  set includeDefinition(value) {
    this.FIncludeDefinition = value;
    this.hasIncludeDefinition = true;
  }

  get defaultToLatestVersion() {
    return this.FDefaultToLatestVersion;
  }

  set defaultToLatestVersion(value) {
    this.FDefaultToLatestVersion = value;
    this.hasDefaultToLatestVersion = true;
  }

  get displayWarning() {
    return this.FDisplayWarning;
  }

  set displayWarning(value) {
    this.FDisplayWarning = value;
    this.hasDisplayWarning = true;
  }

  get membershipOnly() {
    return this.FMembershipOnly;
  }

  set membershipOnly(value) {
    this.FMembershipOnly = value;
    this.hasMembershipOnly = true;
  }

  get versionsMatch() {
    return this.FVersionsMatch;
  }

  set versionsMatch(value) {
    this.FVersionsMatch = value;
    this.hasVersionsMatch = true;
  }

  get versionRules() {
    return this.FVersionRules;
  }

  get properties() {
    return this.FProperties;
  }

  get designations() {
    return this.FDesignations;
  }

  static defaultProfile(langDefs) {
    return new TxParameters(langDefs);
  }

  /**
   * Process a single parameter. This is the single place where parameter names
   * are interpreted; both the request Parameters resource (see readParams) and
   * the valueset-expansion-parameter extension route through here.
   *
   * @param {string} name - the parameter name
   * @param {Object} value - any element getValuePrimitive() understands: a
   *   Parameters.parameter entry, or the 'value' sub-extension of a
   *   valueset-expansion-parameter extension
   * @param {boolean} overwrite - true when the parameter comes from the request
   *   (later values win); false when it comes from a ValueSet's embedded
   *   expansion parameters, which must not clobber what the request set
   *   explicitly. Parameters that accumulate (version rules, designations,
   *   properties, supplements) are unaffected - they always add.
   */
  seeParameter(name, value, overwrite) {
    if (!name || !value) {
      return;
    }

    // returns false if this single-valued parameter has already been set
    // explicitly and we're not allowed to overwrite it
    const claim = (key) => {
      if (!overwrite && this.FSeen.has(key)) {
        return false;
      }
      this.FSeen.add(key);
      return true;
    };
    // string ('true') and boolean (valueBoolean) forms are both accepted, since
    // GET parameters always arrive as valueString
    const asBool = () => strToBool(getValuePrimitive(value), false);

    switch (name) {
      // -- accumulating parameters: version rules --------------------------
      case 'system-version': {
        this.seeVersionRule(getValuePrimitive(value), false, 'default', overwrite);
        break;
      }
      case 'check-system-version': {
        this.seeVersionRule(getValuePrimitive(value), false, 'check', overwrite);
        break;
      }
      case 'force-system-version': {
        this.seeVersionRule(getValuePrimitive(value), false, 'override', overwrite);
        break;
      }
      case 'default-valueset-version': {
        this.seeVersionRule(getValuePrimitive(value), true, 'default', overwrite);
        break;
      }
      case 'force-valueset-version': {
        this.seeVersionRule(getValuePrimitive(value), true, 'override', overwrite);
        break;
      }
      case 'check-valueset-version': {
        this.seeVersionRule(getValuePrimitive(value), true, 'check', overwrite);
        break;
      }

      // -- other accumulating parameters -----------------------------------
      case 'designation': {
        this.designations.push(getValuePrimitive(value));
        break;
      }
      case 'property': {
        // properties can arrive from the request, from an expansion parameter
        // extension, and (R6) from ValueSet.compose.property, so de-duplicate:
        // a repeat would emit the property twice and change the cache key
        const prop = getValuePrimitive(value);
        if (prop && !this.properties.includes(prop)) {
          this.properties.push(prop);
        }
        break;
      }
      case 'useSupplement': {
        this.supplements.add(getValuePrimitive(value));
        break;
      }

      // -- single valued parameters ----------------------------------------
      case 'displayLanguage': {
        if (claim('displayLanguage')) {
          const lang = getValuePrimitive(value);
          try {
            this.DisplayLanguages = Languages.fromAcceptLanguage(lang, this.languageDefinitions, !this.validating);
            if (lang) this.FHasDisplayLanguages = true;
          } catch (error) {
            throw new Issue("error", "processing", null, 'INVALID_DISPLAY_NAME', this.i18n.translate('INVALID_DISPLAY_NAME', this.HTTPLanguages, [lang]), "invalid-display").handleAsOO(400);
          }
        }
        break;
      }
      case 'no-cache': {
        // Write FUid (the field the cache key reads via hashSource); writing
        // `this.uid` was a no-op so no-cache=true never busted the cache.
        if (claim('no-cache') && asBool()) this.FUid = crypto.randomUUID();
        break;
      }
      case 'includeDesignations': {
        if (claim('includeDesignations')) this.includeDesignations = asBool();
        break;
      }
      case 'includeDefinition': {
        if (claim('includeDefinition')) this.includeDefinition = asBool();
        break;
      }
      // $lookup: describe each postcoordination axis in full (ICD-11) - the axis rules, and the
      // axes that carry no value. Off unless asked for
      case 'post-coordination-metadata': {
        if (claim('post-coordination-metadata')) this.postCoordinationMetadata = asBool();
        break;
      }
      case 'activeOnly': {
        if (claim('activeOnly')) this.activeOnly = asBool();
        break;
      }
      case 'excludeNested': {
        if (claim('excludeNested')) this.excludeNested = asBool();
        break;
      }
      case 'excludeNotForUI': {
        if (claim('excludeNotForUI')) this.excludeNotForUI = asBool();
        break;
      }
      case 'excludePostCoordinated': {
        if (claim('excludePostCoordinated')) this.excludePostCoordinated = asBool();
        break;
      }
      case 'default-to-latest-version': {
        if (claim('default-to-latest-version')) this.defaultToLatestVersion = asBool();
        break;
      }
      case 'diagnostics': {
        if (claim('diagnostics')) this.diagnostics = asBool();
        break;
      }
      case 'lenient-display-validation': {
        if (claim('lenient-display-validation')) this.displayWarning = asBool();
        break;
      }
      case 'valueset-membership-only': {
        if (claim('valueset-membership-only')) this.membershipOnly = asBool();
        break;
      }
      case 'versionsMatch': {
        if (claim('versionsMatch')) this.versionsMatch = asBool();
        break;
      }
      case 'inferSystem': {
        if (claim('inferSystem')) this.inferSystem = asBool();
        break;
      }
      case 'abstract': {
        // tri-state: only an explicit true/false changes the default (true)
        const v = getValuePrimitive(value);
        if (v === true || v === 'true') {
          if (claim('abstract')) this.abstractOk = true;
        } else if (v === false || v === 'false') {
          if (claim('abstract')) this.abstractOk = false;
        }
        break;
      }
      case 'term': // jQuery support
      case 'filter': {
        if (claim('filter')) this.filter = getValuePrimitive(value);
        break;
      }
      case 'count': {
        if (claim('count')) this.count = Utilities.parseIntOrDefault(getValuePrimitive(value), -1);
        break;
      }
      case 'offset': {
        if (claim('offset')) this.offset = Utilities.parseIntOrDefault(getValuePrimitive(value), -1);
        break;
      }
      case 'limit': {
        if (claim('limit')) this.limit = Utilities.parseIntOrDefault(getValuePrimitive(value), -1);
        break;
      }
      case 'sort': {
        if (claim('sort')) this.sort = getValuePrimitive(value);
        break;
      }

      // -- nested parameters -------------------------------------------------
      case 'profile': {
        // only an inline Parameters resource can be read. Anything else - an (R3) ExpansionProfile,
        // another resource, or a uri/canonical/string naming a profile - is refused, rather than
        // answered without what it asks for. A 'profile' among a ValueSet's embedded expansion
        // parameters (overwrite=false) can only be a value and is left ignored, as before
        const res = value.resource;
        if (res && res.resourceType === 'Parameters') {
          this.readParams(res);
        } else if (overwrite) {
          const primitive = res ? null : getValuePrimitive(value);
          if (res) {
            this.#notSupported('TX_PARAM_PROFILE_RESOURCE', [res.resourceType]);
          } else if (primitive !== null && primitive !== undefined) {
            this.#notSupported('TX_PARAM_PROFILE_VALUE', [String(primitive)]);
          } else {
            // a value with no primitive (a valueCoding, say): its type
            this.#notSupported('TX_PARAM_PROFILE_TYPE', [(getValueName(value) || 'value').replace(/^value/, '')]);
          }
        }
        break;
      }

      case 'exclude-system': {
        this.#notSupported('TX_PARAM_NOT_SUPPORTED', ['exclude-system']);
      }
    }
  }

  /**
   * Refuse a request for a parameter, or a form of one, that this server doesn't support (400)
   * @param {string} msgId - the message (translations/Messages.properties)
   * @param {string[]} args - its parameters
   */
  #notSupported(msgId, args) {
    throw new Issue('error', 'not-supported', null, msgId, this.i18n.translate(msgId, this.HTTPLanguages, args), 'not-supported', 400);
  }

  /**
   * Read parameters a ValueSet declares on its own compose. Presently that's
   * R6's ValueSet.compose.property (0..* code) - the properties to return in
   * the expansion, named by the value set rather than by the request. We don't
   * formally support R6, but the element is harmless in earlier versions and
   * honouring it costs nothing.
   *
   * @param {Object} compose - ValueSet.compose (raw JSON)
   */
  seeCompose(compose) {
    if (compose && Array.isArray(compose.property)) {
      for (const prop of compose.property) {
        if (typeof prop === 'string') {
          this.seeParameter('property', {valueCode: prop}, false);
        }
      }
    }
  }

  getVersionForRule(systemURI, mode) {
    for (let rule of this.FVersionRules) {
      if (rule.system === systemURI && rule.mode === mode) {
        return rule.version;
      }
    }
    return '';
  }

  // The code system version the request's version rules ask for - force-system-version,
  // else system-version - or null when they name none. check-system-version doesn't choose
  // a version: it only checks the one that was chosen
  requestedSystemVersion(systemURI) {
    const rules = this.rulesForSystem(systemURI).filter(t => !t.vs);
    for (const mode of ['override', 'default']) {
      const rule = rules.find(t => t.mode === mode);
      if (rule) {
        return rule.version;
      }
    }
    return null;
  }

  rulesForSystem(systemURI) {
    let result = [];
    for (let t of this.FVersionRules) {
      if (t.system === systemURI) {
        result.push(t);
      }
    }
    return result;
  }

  /**
   * A version rule: the url of a code system (or value set), '|', and the version. Anything else
   * (no '|', or nothing either side of it) is a 400 that says which parameter, and why.
   *
   * There's one rule of each kind for each url: a value set's own rule (valueset-expansion-parameter:
   * overwrite false) is a default, so the request's rule for the same url and kind replaces it - two from
   * the request, for different versions, are still a conflict (see the multiple version checks)
   */
  seeVersionRule(url, vs, mode, overwrite = true) {
    const i = typeof url === 'string' ? url.indexOf('|') : -1;
    if (i > 0 && i < url.length - 1) {
      const system = url.substring(0, i);
      const same = t => t.system === system && !!t.vs === !!vs && t.mode === mode;
      if (!overwrite) {
        if (this.versionRules.some(same)) {
          return; // the request's rule wins
        }
      } else {
        this.FVersionRules = this.versionRules.filter(t => !(same(t) && t.fromValueSet));
      }
      const rule = new VersionRule(system, url.substring(i + 1), vs, mode);
      rule.fromValueSet = !overwrite;
      this.versionRules.push(rule);
    } else {
      const name = new VersionRule('', '', vs, mode).asParam().split('=')[0];
      throw new Issue('error', 'invalid', null, 'TX_PARAM_VERSION_RULE_INVALID',
        this.i18n.translate('TX_PARAM_VERSION_RULE_INVALID', this.HTTPLanguages, [name, url, vs ? 'value set' : 'code system']),
        'invalid-data', 400).handleAsOO(400);
    }
  }

  // The languages the request named - displayLanguage, else the HTTP Accept-Language - or
  // null when it named none (workingLanguages() falls back to a default; this does not)
  requestedLanguages() {
    if (this.FHasDisplayLanguages && this.FDisplayLanguages) {
      return this.FDisplayLanguages;
    }
    if (this.FHasHTTPLanguages && this.FHTTPLanguages) {
      return this.FHTTPLanguages;
    }
    return null;
  }

  workingLanguages() {
    if (this.FDisplayLanguages) {
      return this.FDisplayLanguages;
    } else {
      return this.FHTTPLanguages;
    }
  }

  langSummary() {
    if (this.FDisplayLanguages) {
      return this.FDisplayLanguages.asString(false);
    } else if (this.FHTTPLanguages) {
      return this.FHTTPLanguages.asString(false);
    } else {
      return '--';
    }
  }

  summary() {
    let result = '';

    const commaAdd = (r, s) => {
      if (!r) return s;
      return r + ', ' + s;
    };

    const b = (s, v) => {
      if (v) {
        result = commaAdd(result, s);
      }
    };

    const sv = (s, v) => {
      if (v) {
        result = commaAdd(result, s + '=' + v);
      }
    };

    sv('uid', this.FUid);
    if (this.FProperties) {
      sv('properties', this.FProperties.join(','));
    }
    if (this.FHTTPLanguages) {
      sv('http-lang', this.FHTTPLanguages.asString(true));
    }
    if (this.FDisplayLanguages) {
      sv('disp-lang', this.FDisplayLanguages.asString(true));
    }
    if (this.FDesignations) {
      sv('designations', this.FDesignations.join(','));
    }
    b('active-only', this.FActiveOnly);
    b('exclude-nested', this.FExcludeNested);
    b('generate-narrative', this.FGenerateNarrative);
    b('for-ui', this.FExcludeNotForUI);
    b('exclude-post-coordinated', this.FExcludePostCoordinated);
    b('include-designations', this.FIncludeDesignations);
    b('include-definition', this.FIncludeDefinition);
    b('membership-only', this.FMembershipOnly);
    b('versions-match', this.FVersionsMatch);
    b('default-to-latest', this.FDefaultToLatestVersion);
    b('display-warning', this.FDisplayWarning);

    return result;
  }

  verSummary() {
    let result = '';
    for (let p of this.FVersionRules) {
      if (!result) {
        result = p.asString();
      } else {
        result = result + ', ' + p.asString();
      }
    }
    return result;
  }

  /**
   * @param {boolean} [anyPage] - the same for every page (count and offset left out): the key
   *   of a whole expansion that pages are sliced from (ExpansionCache, pages)
   */
  hashSource(anyPage = false) {
    const b = (v) => {
      return v ? '1|' : '0|';
    };

    let s = (anyPage ? '|page|' + this.limit + '|page' : '|'+this.count+'|'+this.limit+'|'+this.offset)+
      this.FUid + '|' + b(this.FMembershipOnly) + '|' + b(this.FVersionsMatch)+'|' + this.FProperties.join(',') + '|' +
      b(this.FActiveOnly) + b(this.FDisplayWarning) + b(this.FExcludeNested) + b(this.FGenerateNarrative) + b(this.FExcludeNotForUI) + b(this.FExcludePostCoordinated) +
      b(this.FIncludeDesignations) + b(this.FIncludeDefinition) + b(this.hasActiveOnly) + b(this.hasExcludeNested) + b(this.hasGenerateNarrative) +
      b(this.hasExcludeNotForUI) + b(this.hasExcludePostCoordinated) + b(this.hasIncludeDesignations) + this.sort+'|'+
      b(this.hasIncludeDefinition) + b(this.hasDefaultToLatestVersion) + b(this.hasDisplayWarning) + b(this.hasExcludeNotForUI) + b(this.hasMembershipOnly) + b(this.hasVersionsMatch) + b(this.FDefaultToLatestVersion);

    if (this.hasHTTPLanguages) {
      s = s + this.FHTTPLanguages.asString(true) + '|';
    }
    if (this.hasDisplayLanguages) {
      s = s + '*' + this.FDisplayLanguages.asString(true) + '|';
    }
    if (this.hasDesignations) {
      s = s + this.FDesignations.join(',') + '|';
    }
    if (this.supplements && this.supplements.size > 0) {
      // useSupplement changes the expansion result (and a bad supplement must
      // error), so it must be part of the cache key. Sort for determinism.
      s = s + '$' + [...this.supplements].sort().join(',') + '|';
    }
    // Further result-affecting parameters that were previously omitted from the
    // key: the text filter (changes which codes expand), whether abstract codes
    // are included, and diagnostics.
    // filter is free text, so JSON.stringify it to avoid delimiter collisions.
    s = s + 'f:' + JSON.stringify(this.filter || '') + '|' +
      b(this.abstractOk) + b(this.diagnostics) + b(this.postCoordinationMetadata);
    for (let t of this.FVersionRules) {
      s = s + t.asString() + '|';
    }
    for (let t of this.FValueSetVersionRules || []) {
      s = s + t.asString() + '|';
    }

    return s;
  }

  link() {
    return this;
  }

  clone() {
    let result = new TxParameters(this.languageDefinitions, this.i18n, this.validating);
    result.assign(this);
    return result;
  }

  assign(other) {
    if (other.FVersionRules) {
      this.FVersionRules = [...other.FVersionRules];
    }
    if (other.FValueSetVersionRules) {
      this.FValueSetVersionRules = [...other.FValueSetVersionRules];
    }
    this.FActiveOnly = other.FActiveOnly;
    this.FExcludeNested = other.FExcludeNested;
    this.FGenerateNarrative = other.FGenerateNarrative;
    this.FExcludeNotForUI = other.FExcludeNotForUI;
    this.FExcludePostCoordinated = other.FExcludePostCoordinated;
    this.FIncludeDesignations = other.FIncludeDesignations;
    this.FIncludeDefinition = other.FIncludeDefinition;
    this.FUid = other.FUid;
    this.FMembershipOnly = other.FMembershipOnly;
    this.FVersionsMatch = other.FVersionsMatch;
    this.FDefaultToLatestVersion = other.FDefaultToLatestVersion;
    this.FDisplayWarning = other.FDisplayWarning;
    this.FDiagnostics = other.FDiagnostics;
    this.hasActiveOnly = other.hasActiveOnly;
    this.hasExcludeNested = other.hasExcludeNested;
    this.hasGenerateNarrative = other.hasGenerateNarrative;
    this.hasExcludeNotForUI = other.hasExcludeNotForUI;
    this.hasExcludePostCoordinated = other.hasExcludePostCoordinated;
    this.hasIncludeDesignations = other.hasIncludeDesignations;
    this.hasIncludeDefinition = other.hasIncludeDefinition;
    this.hasDefaultToLatestVersion = other.hasDefaultToLatestVersion;
    this.hasVersionsMatch = other.hasVersionsMatch;
    this.hasDisplayWarning = other.hasDisplayWarning;
    this.sort = other.sort;
    this.postCoordinationMetadata = other.postCoordinationMetadata;

    if (other.FSeen) {
      this.FSeen = new Set(other.FSeen);
    }

    if (other.FProperties) {
      this.FProperties = [...other.FProperties];
    }

    if (other.FDesignations) {
      this.FDesignations = [...other.FDesignations];
    }

    if (other.supplements) {
      this.supplements = new Set(other.supplements);
    }

    if (other.FHTTPLanguages) {
      this.FHTTPLanguages = other.FHTTPLanguages;
      this.FHasHTTPLanguages = this.FHasHTTPLanguages || other.FHasHTTPLanguages;
    }
    if (other.FDisplayLanguages) {
      this.FDisplayLanguages = other.FDisplayLanguages;
      this.FHasDisplayLanguages = this.FHasDisplayLanguages || other.FHasDisplayLanguages;
    }
  }

  logInfo() {
    return ""; // any parameters worth logging
  }
}

module.exports = { TxParameters, VersionRule };