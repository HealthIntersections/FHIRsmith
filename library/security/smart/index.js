// library/security/smart: FHIRsmith as a SMART App Launch client, for the whole server (see
// README.md). One registry, like the key store.

const { SmartRegistry, CLIENT_TYPES, DEFAULT_SCOPE } = require('./registry');
const { buildRouter } = require('./pages');

const smart = new SmartRegistry();
smart.SmartRegistry = SmartRegistry;
smart.CLIENT_TYPES = CLIENT_TYPES;
smart.DEFAULT_SCOPE = DEFAULT_SCOPE;
smart.router = function router() {
  return buildRouter(this);
};

module.exports = smart;
