const path = require("path");
const fs = require("fs");
const { getProperties } = require("properties-file");
const {validateParameter} = require("../utils/utilities");
const {LanguageDefinitions, Languages} = require("./languages");

/**
 * Internationalization support for loading Java properties files
 */
class I18nSupport {
  constructor(translationsPath, languageDefinitions) {
    validateParameter(translationsPath, "translationsPath", String);
    validateParameter(languageDefinitions, "languageDefinitions", LanguageDefinitions);
    this.translationsPath = translationsPath;
    this.languageDefinitions = languageDefinitions;
    this.bundles = new Map(); // Cache for loaded message bundles by language code
    this.phrases = new Map(); // Cache for loaded message bundles by language code
  }

  /**
   * Load all available message bundles from the translations directory
   */
  async load() {
    this.loadSync();
  }

  /**
   * load(), for code that can't wait (the files are read synchronously either way)
   */
  loadSync() {
    this._loadResourceBundle(this.bundles, 'Messages');
    this._loadResourceBundle(this.phrases, 'rendering-phrases');
  }

  _loadResourceBundle(bundles, name) {
    // Load default Messages.properties first
    this._loadBundle(bundles, 'en', name+'.properties');

    // Scan for Messages_*.properties files
    try {
      const files = fs.readdirSync(this.translationsPath);
      const messageFiles = files.filter(file =>
        file.startsWith(name+'_') && file.endsWith('.properties')
      );

      for (const file of messageFiles) {
        // Extract language code from filename: Messages_fr_FR.properties -> fr-FR
        const langCode = file
          .substring((name + '_').length, file.length - '.properties'.length)
          .replace(/_/g, '-');

        this._loadBundle(bundles, langCode, file);
      }
    } catch (error) {
      throw new Error(`Failed to scan translations directory: ${error.message}`);
    }
  }

  /**
   * Load a specific message bundle file
   */
  _loadBundle(bundles, langCode, filename) {
    try {
      const filePath = path.join(this.translationsPath, filename);
      const content = fs.readFileSync(filePath, 'utf8');
      const properties = getProperties(content);

      bundles.set(langCode, properties);
    } catch (error) {
      // Don't throw for missing files - just skip them
      console.warn(`Warning: Could not load ${filename}: ${error.message}`);
    }
  }

  /**
   * Format a message with parameter substitution
   * @param {Languages} languages - Languages object with preference order
   * @param {string} messageId - Message key from properties file
   * @param {Array} parameters - Parameters for {0}, {1}, etc. substitution
   * @returns {string} Formatted message
   */
  formatMessage(languages, messageId, parameters = []) {
    return this._formatMessageFromBundle(this.bundles, languages, messageId, parameters);
  }

  translate(messageId, languages, parameters = []) {
    return this.formatMessage(languages, messageId, parameters);
  }

  translatePlural(count, messageId, languages, parameters = []) {
    return this.formatMessagePlural(languages, messageId, count, parameters);
  }

  /**
   * Format a message with pluralization support
   * @param {Languages} languages - Languages object with preference order
   * @param {string} messageId - Base message key from properties file
   * @param {number} count - Count for pluralization (becomes {0} in final message)
   * @param {Array} parameters - Additional parameters for {1}, {2}, etc. substitution
   * @returns {string} Formatted message
   */
  formatMessagePlural(languages, messageId, count, parameters = []) {
    return this._formatMessagePluralFromBundle(this.bundles, languages, messageId, count, parameters);
  }

  /**
   * Format a message with parameter substitution
   * @param {Languages} languages - Languages object with preference order
   * @param {string} messageId - Message key from properties file
   * @param {Array} parameters - Parameters for {0}, {1}, etc. substitution
   * @returns {string} Formatted message
   */
  formatPhrase(messageId, languages, parameters = []) {
    return this._formatMessageFromBundle(this.phrases, languages, messageId, parameters);
  }

  translatePhrase(messageId, languages, parameters = []) {
    return this.formatPhrase(languages, messageId, parameters);
  }

  translatePhrasePlural(count, messageId, languages, parameters = []) {
    return this.formatPhrasePlural(languages, messageId, count, parameters);
  }

  /**
   * Format a message with pluralization support
   * @param {Languages} languages - Languages object with preference order
   * @param {string} messageId - Base message key from properties file
   * @param {number} count - Count for pluralization (becomes {0} in final message)
   * @param {Array} parameters - Additional parameters for {1}, {2}, etc. substitution
   * @returns {string} Formatted message
   */
  formatPhrasePlural(messageId, languages, count, parameters = []) {
    return this._formatMessagePluralFromBundle(this.phrases, languages, messageId, count, parameters);
  }

  _formatMessageFromBundle(bundles, languages, messageId, parameters = []) {
    // Find the best language bundle that has this message
    const message = this._findMessage(bundles, languages, messageId);

    if (!message) {
      return messageId; // Fallback to message ID if not found
    }

    // Unescape ICU '' in the template before substituting parameters so values starting with ' are preserved
    return this._substituteParameters(message.trim().replaceAll("''", "'"), parameters);
  }

  _formatMessagePluralFromBundle(bundles, languages, messageId, count, parameters = []) {
    // Determine plural form suffix
    const pluralSuffix = count === 1 ? '_one' : '_other';
    const pluralMessageId = messageId + pluralSuffix;

    // Try to find the plural-specific message first
    let message = this._findMessage(bundles, languages, pluralMessageId);

    // If not found, fall back to the base message
    if (!message) {
      message = this._findMessage(bundles, languages, messageId);
    }

    if (!message) {
      return messageId; // Fallback to message ID if not found
    }

    // Prepend count as parameter 0, shift other parameters
    const allParameters = [count.toString(), ...parameters];

    // Unescape ICU '' in the template before substituting parameters
    return this._substituteParameters(message.replaceAll("''", "'"), allParameters);
  }

  /**
   * Find message in language bundles with fallback logic
   */
  _findMessage(bundles, languages, messageId) {
    // Try each language in preference order
    if (languages) {
      for (const language of languages) {
        const message = this._getMessageForLanguage(bundles, language.code, messageId);
        if (message) {
          return message;
        }

        // Try language without region (e.g., 'fr' for 'fr-FR')
        if (language.language && language.language !== language.code) {
          const message = this._getMessageForLanguage(bundles, language.language, messageId);
          if (message) {
            return message;
          }
        }
      }
    }

    // Final fallback to English
    return this._getMessageForLanguage(bundles,'en', messageId);
  }

  /**
   * Get message for specific language code
   */
  _getMessageForLanguage(bundles, langCode, messageId) {
    const bundle = bundles.get(langCode);
    return bundle ? bundle[messageId] : null;
  }

  /**
   * Substitute parameters in message string
   * Replaces {0}, {1}, etc. with provided parameters
   */
  _substituteParameters(message, parameters) {
    if (!parameters || parameters.length === 0) {
      return message;
    }

    return message.replace(/\{(\d+)\}/g, (match, index) => {
      const paramIndex = parseInt(index);
      return paramIndex < parameters.length ? parameters[paramIndex] : match;
    });
  }

  /**
   * Get all available language codes
   */
  getAvailableLanguages() {
    return Array.from(this.bundles.keys());
  }

  /**
   * Check if a message exists for any language
   */
  hasMessage(messageId) {
    for (const bundle of this.bundles.values()) {
      if (bundle[messageId]) {
        return true;
      }
    }
    return false;
  }

  /**
   * Check if a message exists for any language
   */
  hasPhrase(messageId) {
    for (const bundle of this.phrases.values()) {
      if (bundle[messageId]) {
        return true;
      }
    }
    return false;
  }

  /**
   * Create a linked copy of this I18nSupport instance
   */
  link() {
    const copy = new I18nSupport(this.translationsPath, this.languageDefinitions);
    copy.bundles = new Map(this.bundles); // Shallow copy of bundles map
    copy.phrases = new Map(this.phrases); // Shallow copy of bundles map
    return copy;
  }
}

let english = null;

/**
 * A message from translations/Messages.properties, in English, with its parameters, as
 * I18nSupport.translate gives it: for code with no request languages to hand (the shared
 * cache store's lazy reads, the launcher). The message id goes with it, so a client (or a
 * caller that has the languages: msgParams) can render it in another language.
 * @param {string} messageId
 * @param {Array} [parameters]
 */
function englishMessage(messageId, parameters = []) {
  if (!english) {
    english = getProperties(fs.readFileSync(path.join(__dirname, '..', '..', 'translations', 'Messages.properties'), 'utf8'));
  }
  // (own keys only: an id like 'constructor' is not a message)
  const message = Object.prototype.hasOwnProperty.call(english, messageId) ? english[messageId] : null;
  if (!message) {
    return messageId;
  }
  return I18nSupport.prototype._substituteParameters(message.trim().replaceAll("''", "'"), parameters);
}

let shared = null;

/**
 * A message from translations/Messages*.properties in the request's language (its
 * Accept-Language header; English when it has none, or the message isn't translated), for
 * code with no I18nSupport of its own to hand. The bundles are loaded on the first use.
 * @param {string} [acceptLanguage] - the request's Accept-Language header
 * @param {string} messageId
 * @param {Array} [parameters]
 */
function requestMessage(acceptLanguage, messageId, parameters = []) {
  if (!shared) {
    const i18n = new I18nSupport(path.join(__dirname, '..', '..', 'translations'), new LanguageDefinitions());
    i18n.loadSync();
    shared = i18n;
  }
  // (the tags are only broken into parts, not checked against the registry; a tag this can't
  // read is left out, and one with none it can leaves the message in English)
  let languages = null;
  if (typeof acceptLanguage === 'string' && acceptLanguage.trim()) {
    try {
      languages = Languages.fromAcceptLanguage(acceptLanguage, null, false, true);
    } catch {
      languages = null;
    }
  }
  return shared.translate(messageId, languages, parameters);
}

module.exports = {
  I18nSupport,
  englishMessage,
  requestMessage
};