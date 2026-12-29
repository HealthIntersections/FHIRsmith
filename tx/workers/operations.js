
const {TerminologyWorker} = require("./worker");

/**
 * this handles assembling the information for the operations form
 */
class OperationsWorker extends TerminologyWorker {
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

  async handle(req, res) {
    // the page asks for the value sets as the user types (valueSetSuggestions): it carried every
    // value set url, 3.4 MB and 1.6 s on tx.fhir.org (2026-12)
    const formData = { resourceType : "Operations" };
    return res.json(formData);
  }
}

// the urls a provider's value sets have, kept a while for the suggestions (provider -> {at, urls, lower})
const SUGGESTION_URLS_MS = 5 * 60 * 1000;
const SUGGESTIONS = 50;
const suggestionUrls = new WeakMap();

/**
 * The value set urls containing the text (any case), up to 50, for the operations page as the
 * user types. The urls are read once in 5 minutes (shared by the requests that want them at the
 * same time)
 * @returns {Promise<string[]>}
 */
async function valueSetSuggestions(provider, text) {
  const q = String(text || '').toLowerCase();
  if (q.length < 2) return [];
  let entry = suggestionUrls.get(provider);
  if (!entry || Date.now() - entry.at > SUGGESTION_URLS_MS) {
    entry = { at: Date.now(), list: (async () => {
      const urls = [...new Set(await provider.listAllValueSets())].sort();
      return { urls, lower: urls.map((u) => u.toLowerCase()) };
    })() };
    suggestionUrls.set(provider, entry);
    entry.list.catch(() => suggestionUrls.delete(provider));
  }
  const { urls, lower } = await entry.list;
  const out = [];
  for (let i = 0; i < lower.length && out.length < SUGGESTIONS; i++) {
    if (lower[i].includes(q)) out.push(urls[i]);
  }
  return out;
}

module.exports = { OperationsWorker, valueSetSuggestions };