//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The snapshot generator (a port of the R6 one in org.hl7.fhir.core: see README.md), and
 * snapshotGenerator(), which makes the function a StructureDefinitionContext
 * (library/fhir/structure-definition-context.js) generates snapshots with, as Java's
 * ContextUtilities.generateSnapshot does.
 *
 * @module library/fhir/snapshot
 */

const M = require('./model-utils');
const { ProfileUtilities } = require('./profile-utilities');
const { install } = require('./profile-utilities-2');
const { SnapshotWorkerContext } = require('./worker-context');
const { I18nConstants } = require('./i18n-constants');
const XV = require('./xver-extension-manager');

install(ProfileUtilities);

// The most profiles without a snapshot that can be based on each other. Real chains of profiles have a handful of
// steps (and most of those have a snapshot already); each step here is some levels of recursion
const MAX_BASES_WITHOUT_SNAPSHOT = 100;

/**
 * Java SnapshotGenerator.checkBasesWithoutSnapshot. A base that has no snapshot gets one when it's fetched, inside
 * the generation of the snapshot of the profile that is based on it. So a profile that is based on itself - directly,
 * or by way of other profiles - would never get there, and nor would a very long chain of profiles without snapshots.
 * This follows the bases without generating anything (fetchResourceRaw), and reports a circle or a chain that is too long
 */
function checkBasesWithoutSnapshot(context, p) {
  const seen = [];
  const urls = [];
  let sd = p;
  do {
    if (seen.includes(sd)) {
      throw new M.DefinitionException(context.formatMessage(I18nConstants.CIRCULAR_SNAPSHOT_REFERENCES_DETECTED_CANNOT_GENERATE_SNAPSHOT_STACK__, '[' + urls.join(', ') + ']'));
    }
    seen.push(sd);
    urls.push(M.versionedUrl(sd));
    if (seen.length > MAX_BASES_WITHOUT_SNAPSHOT) {
      throw new M.DefinitionException(context.formatMessage(I18nConstants.SNAPSHOT_BASE_CHAIN_TOO_LONG, M.versionedUrl(p), MAX_BASES_WITHOUT_SNAPSHOT));
    }
    sd = M.has(sd, 'baseDefinition') ? context.fetchResourceRaw('StructureDefinition', sd.baseDefinition, M.getVersionResolutionRules()) : null;
  } while (sd && !M.has(sd, 'snapshot'));
}

/**
 * The function a StructureDefinitionContext generates snapshots with (its snapshotGenerator
 * option): Java's ContextUtilities.generateSnapshot. The StructureDefinition it is given isn't
 * changed: a copy is given the snapshot. Errors (not ones Java can ignore) are thrown.
 * @param {Object} [options]
 * @param {string} [options.fhirVersion] - the FHIR version (default 6.0.0)
 * @param {boolean} [options.forPublication]
 * @param {string[]} [options.suppressedMappings]
 * @param {Object} [options.messages] - formatMessage / formatMessagePlural (default English)
 * @param {function(Object, Object[]): void} [options.onMessages] - given the StructureDefinition
 *   and the messages generating its snapshot produced (all of them, not just errors)
 * @returns {function(Object, import('../structure-definition-context').StructureDefinitionContext): Object}
 */
function snapshotGenerator(options = {}) {
  const workers = new WeakMap();
  return (p, structures) => {
    let context = workers.get(structures);
    if (!context) {
      context = new SnapshotWorkerContext(structures, { fhirVersion: options.fhirVersion, messages: options.messages });
      context.xverManager = XV.createExtensionManager(context);
      workers.set(structures, context);
    }
    if (!p.baseDefinition) {
      throw new M.DefinitionException(context.formatMessage(I18nConstants.PROFILE___HAS_NO_BASE_AND_NO_SNAPSHOT, p.name, p.url));
    }
    checkBasesWithoutSnapshot(context, p);
    const sd = context.fetchResource('StructureDefinition', p.baseDefinition);
    if (!sd) {
      throw new M.DefinitionException(context.formatMessage(I18nConstants.PROFILE___BASE__COULD_NOT_BE_RESOLVED, p.name, p.url, p.baseDefinition));
    }
    const out = M.copy(p);
    const msgs = [];
    const errors = [];
    const pu = new ProfileUtilities(context, msgs, null);
    pu.setAutoFixSliceNames(true);
    pu.setThrowException(false);
    pu.setForPublication(!!options.forPublication);
    pu.setSuppressedMappings(options.suppressedMappings || []);
    pu.setXver(context.xverManager);
    // an element with no path (or an empty one) can't be placed, and sorting the differential would just leave it
    // out: the profile would then be used without what that element says. So it's refused here, before anything
    // is generated, and the profile has no snapshot
    for (const ed of M.items(out.differential || {}, 'element')) {
      if (!M.has(ed, 'path') || ed.path === '') {
        throw new M.DefinitionException(context.formatMessage(I18nConstants.NO_PATH_ON_ELEMENT_IN_DIFFERENTIAL_IN_, out.url));
      }
    }
    if (sd.derivation === 'constraint') {
      pu.sortDifferential(sd, out, out.url, errors, true);
    }
    for (const err of errors) {
      msgs.push({ source: 'ProfileValidator', type: 'exception', path: out.url, message: 'Error sorting Differential: ' + err, level: 'error' });
    }
    pu.generateSnapshot(sd, out, out.url, M.getUserString(sd, M.UserDataNames.render_webroot), out.name);
    if (options.onMessages) {
      options.onMessages(out, msgs);
    }
    for (const msg of msgs) {
      if ((!ProfileUtilities.isSuppressIgnorableExceptions() && msg.level === 'error') || msg.level === 'fatal') {
        if (!msg.ignorableError) {
          throw new M.DefinitionException(context.formatMessage(I18nConstants.PROFILE___ELEMENT__ERROR_GENERATING_SNAPSHOT_,
            out.name, out.url, msg.path, msg.message));
        }
      }
    }
    if (!M.has(out, 'snapshot')) {
      throw new M.FHIRException(context.formatMessage(I18nConstants.PROFILE___ERROR_GENERATING_SNAPSHOT, out.name, out.url));
    }
    return out;
  };
}

module.exports = { ProfileUtilities, SnapshotWorkerContext, snapshotGenerator };
