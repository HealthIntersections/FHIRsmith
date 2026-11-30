//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// #456: system-version / force-system-version given more than once for one code system. The
// same version twice is fine; two different versions are the client's error (400), not a 500.

const { TxParameters } = require('../../tx/params');
const { TerminologyWorker } = require('../../tx/workers/worker');
const { Issue } = require('../../tx/library/operation-outcome');
const { TestUtilities } = require('../test-utilities');

const CS = 'http://hl7.org/fhir/administrative-gender';
let langDefs;
let i18n;

beforeAll(async () => {
  langDefs = await TestUtilities.loadLanguageDefinitions();
  i18n = await TestUtilities.loadTranslations(langDefs);
});

function determine(parameter, version = null) {
  const params = new TxParameters(langDefs, i18n);
  params.readParams({ resourceType: 'Parameters', parameter });
  const worker = { i18n, foundParameters: [] };
  const result = TerminologyWorker.prototype.determineVersionBase.call(worker, CS, version, params);
  return { result, found: worker.foundParameters };
}

const sv = (v) => ({ name: 'system-version', valueCanonical: `${CS}|${v}` });
const fsv = (v) => ({ name: 'force-system-version', valueCanonical: `${CS}|${v}` });

describe('repeated system versions (#456)', () => {
  test('one system-version: that version', () => {
    expect(determine([sv('4.0.1')]).result).toBe('4.0.1');
  });

  test('the same system-version twice: that version, said once', () => {
    const r = determine([sv('4.0.1'), sv('4.0.1')]);
    expect(r.result).toBe('4.0.1');
    expect(r.found).toEqual([`system-version=${CS}|4.0.1`]);
  });

  test('two different system-versions: a 400', () => {
    let err = null;
    try {
      determine([sv('4.0.1'), sv('5.0.0')]);
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(Issue);
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe(`Multiple default versions found for system ${CS}: '4.0.1', '5.0.0'`);
  });

  test('the same force-system-version twice: that version', () => {
    expect(determine([fsv('4.0.1'), fsv('4.0.1')]).result).toBe('4.0.1');
  });

  test('two different force-system-versions: a 400', () => {
    let err = null;
    try {
      determine([fsv('4.0.1'), fsv('5.0.0')]);
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(Issue);
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe(`Multiple version overrides found for system ${CS}: '4.0.1', '5.0.0'`);
  });

  test('a force-system-version wins over system-versions, even ones that differ', () => {
    expect(determine([fsv('4.0.1'), sv('4.0.1'), sv('5.0.0')]).result).toBe('4.0.1');
  });

  test('a version in the request is used when there is no rule', () => {
    expect(determine([], '3.0.0').result).toBe('3.0.0');
  });
});
