//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * A FHIR validator (fhir-validator-wrapper: the validator CLI jar, run as a service on a port of
 * its own) that a kind of run uses: started the first time a run wants it, and stopped once no
 * run has wanted it for idleMinutes. The terminology runs have one (with its terminology test
 * endpoints), and the IPA runs another (with the IPA and IPS packages loaded).
 *
 * @module tester/validator-service
 */

const path = require('path');
const folders = require('../library/server/folder-setup');

class ValidatorService {
  /**
   * @param {Object} options
   * @param {string} options.name - what it is for, for the log ('the terminology tests')
   * @param {Object} options.settings - for FhirValidator.start (port, version, txServer, igs...;
   *   ssrfProtection is on unless these turn it off);
   *   autoDownload and skipUpdateCheck are set here
   * @param {string} [options.jar] - a jar of one's own (relative to the data folder), used as it is
   * @param {number} [options.idleMinutes] - default 15
   * @param {Object|function(): Object} [options.given] - a validator to use instead (tests)
   * @param {Object} options.log
   */
  constructor(options) {
    this.options = options;
    this.log = options.log;
    this.validator = null;
    this.starting = null;
    this.idle = null;
  }

  /** The running validator: started if it isn't */
  async get() {
    if (this.idle) {
      clearTimeout(this.idle);
      this.idle = null;
    }
    const given = this.options.given;
    if (given) {
      return typeof given === 'function' ? given() : given;
    }
    if (this.validator) {
      return this.validator;
    }
    if (!this.starting) {
      const FhirValidator = require('fhir-validator-wrapper');
      const jar = this.options.jar;
      const localJar = typeof jar === 'string' && jar.trim() ? (path.isAbsolute(jar) ? jar : folders.filePath(jar)) : null;
      const validator = new FhirValidator(localJar || folders.filePath('bin', 'validator_cli.jar'), this.log);
      this.log.info(`Tester: starting the FHIR validator for ${this.options.name}, on port ${this.options.settings.port}`);
      this.starting = validator.start({ ssrfProtection: true, ...this.options.settings, autoDownload: !localJar, skipUpdateCheck: !!localJar })
        .then(() => {
          this.validator = validator;
          this.log.info(`Tester: the FHIR validator for ${this.options.name} is running (${validator.jarVersion()})`);
          return validator;
        }).finally(() => {
          this.starting = null;
        });
    }
    return this.starting;
  }

  /** The validator's version, if it is running, or null */
  version() {
    const v = this.options.given ? (typeof this.options.given === 'function' ? null : this.options.given) : this.validator;
    try {
      return v && v.jarVersion ? v.jarVersion() : null;
    } catch (e) {
      return null;
    }
  }

  /** Not wanted any more: stopped once it has been idle for idleMinutes */
  release() {
    if (!this.validator || this.options.given) {
      return;
    }
    if (this.idle) {
      clearTimeout(this.idle);
    }
    this.idle = setTimeout(() => void this.stop(), (this.options.idleMinutes || 15) * 60 * 1000);
    this.idle.unref();
  }

  async stop() {
    if (this.idle) {
      clearTimeout(this.idle);
    }
    this.idle = null;
    const v = this.validator;
    this.validator = null;
    if (v) {
      this.log.info(`Tester: stopping the FHIR validator for ${this.options.name} (no runs for a while)`);
      try {
        await v.stop();
      } catch (e) {
        this.log.warn(`Tester: stopping the FHIR validator for ${this.options.name}: ${e.message}`);
      }
    }
  }
}

module.exports = { ValidatorService };
