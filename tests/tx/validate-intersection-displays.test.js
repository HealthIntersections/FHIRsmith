/**
 * Regression test for display duplication when ValueSet.compose.include or
 * ValueSet.compose.exclude evaluates intersections (e.g. include.system + filter
 * intersected with include.valueSet, as in ch-elm / lab-orderCodes-eu-lab,
 * multiple include.valueSet entries, or exclude.valueSet).
 */

const { ValidateWorker } = require('../../tx/workers/validate');
const { CodeSystem } = require('../../tx/library/codesystem');
const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');
const ValueSet = require('../../tx/library/valueset');
const { Languages } = require('../../library/i18n/languages');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { TxParameters } = require('../../tx/params');

const mockLog = { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() };
const CS_URL = 'http://example.org/cs/lab-tests';
const INNER_VS_URL = 'http://example.org/ValueSet/inner-lab';
const INNER_VS_2_URL = 'http://example.org/ValueSet/inner-lab-2';
const INNER_CUSTOM_VS_URL = 'http://example.org/ValueSet/inner-lab-custom-display';
const EMPTY_VS_URL = 'http://example.org/ValueSet/empty-lab';

function labCS() {
  return new CodeSystem({
    resourceType: 'CodeSystem',
    url: CS_URL,
    version: '1.0.0',
    name: 'LabTests',
    status: 'active',
    language: 'en',
    caseSensitive: true,
    content: 'complete',
    property: [
      { code: 'ORDER_OBS', type: 'code' }
    ],
    concept: [
      {
        code: '16600-9',
        display: 'Chlamydia trachomatis rRNA [Presence] in Genital specimen by Probe',
        designation: [
          {
            language: 'de-DE',
            value: 'Chlamydia trachomatis rRNA [Nachweis] in Probenmaterial vom Genitaltrakt mittels Sondendetektion'
          }
        ],
        property: [
          { code: 'ORDER_OBS', valueCode: 'Both' }
        ]
      }
    ]
  });
}

function makeProvider(valueSets) {
  return {
    getCodeSystem: (c, url) => (url === CS_URL ? labCS().jsonObj : null),
    getCodeSystemProvider: (c, url, version, supps) =>
      (url === CS_URL ? new FhirCodeSystemProvider(c, labCS(), supps || []) : null),
    getCodeSystemById: () => null,
    findValueSet: (c, url) => valueSets.get(url) || null,
    getValueSetById: () => null,
    loadSupplements: () => []
  };
}

function param(res, name) {
  return (res.parameter || []).find(p => p.name === name);
}

describe('ValueSet/$validate-code does not duplicate displays across compose intersections or excludes', () => {
  let worker, opContext, txp, valueSets;

  beforeEach(async () => {
    jest.clearAllMocks();
    const langDefs = await TestUtilities.loadLanguageDefinitions();
    const i18n = await TestUtilities.loadTranslations(langDefs);
    opContext = new OperationContext(new Languages(), i18n);

    valueSets = new Map([
      [INNER_VS_URL, new ValueSet({
        resourceType: 'ValueSet',
        url: INNER_VS_URL,
        version: '1.0.0',
        status: 'active',
        compose: {
          include: [{
            system: CS_URL,
            concept: [{ code: '16600-9' }]
          }]
        }
      })],
      [INNER_VS_2_URL, new ValueSet({
        resourceType: 'ValueSet',
        url: INNER_VS_2_URL,
        version: '1.0.0',
        status: 'active',
        compose: {
          include: [{
            system: CS_URL,
            filter: [{ property: 'ORDER_OBS', op: '=', value: 'Both' }]
          }]
        }
      })],
      [INNER_CUSTOM_VS_URL, new ValueSet({
        resourceType: 'ValueSet',
        url: INNER_CUSTOM_VS_URL,
        version: '1.0.0',
        status: 'active',
        language: 'de-DE',
        compose: {
          include: [{
            system: CS_URL,
            concept: [{
              code: '16600-9',
              display: 'Chlamydia Nachweis (Kurzname)'
            }]
          }]
        }
      })],
      [EMPTY_VS_URL, new ValueSet({
        resourceType: 'ValueSet',
        url: EMPTY_VS_URL,
        version: '1.0.0',
        status: 'active',
        compose: {
          include: [{
            system: CS_URL,
            concept: [{ code: 'other-code' }]
          }]
        }
      })]
    ]);

    worker = new ValidateWorker(opContext, mockLog, makeProvider(valueSets), langDefs, i18n);
    txp = new TxParameters(opContext.i18n.languageDefinitions, opContext.i18n, true);
  });

  function readParams(extra = []) {
    txp.readParams({
      resourceType: 'Parameters',
      parameter: [
        { name: '__Accept-Language', valueCode: 'en' },
        { name: 'displayLanguage', valueCode: 'de' },
        { name: 'lenient-display-validation', valueBoolean: true },
        ...extra
      ]
    });
  }

  test('include.system + filter intersected with include.valueSet reports single valid display, not 2 duplicates', async () => {
    readParams();
    const vs = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/ValueSet/intersection-dup-repro',
      version: '1.0.0',
      status: 'active',
      compose: {
        include: [{
          system: CS_URL,
          filter: [{ property: 'ORDER_OBS', op: '=', value: 'Both' }],
          valueSet: [INNER_VS_URL]
        }]
      }
    });
    const coded = {
      coding: [{
        system: CS_URL,
        code: '16600-9',
        display: 'Chlamydia trachomatis rRNA [Presence] in Genital specimen by Probe'
      }]
    };
    const res = await worker.doValidationVS(coded, vs, txp, 'coded', 'Coding');
    expect(param(res, 'result').valueBoolean).toBe(true);
    const msg = param(res, 'message').valueString;
    expect(msg).toContain(
      "Valid display is 'Chlamydia trachomatis rRNA [Nachweis] in Probenmaterial vom Genitaltrakt mittels Sondendetektion' (de-DE) (for the language(s) 'de')"
    );
    expect(msg).not.toContain('one of 2 choices');
  });

  test('include.system intersected with include.valueSet preserves distinct inner concept display without duplicating CodeSystem displays', async () => {
    readParams();
    const vs = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/ValueSet/intersection-custom-inner',
      version: '1.0.0',
      status: 'active',
      compose: {
        include: [{
          system: CS_URL,
          filter: [{ property: 'ORDER_OBS', op: '=', value: 'Both' }],
          valueSet: [INNER_CUSTOM_VS_URL]
        }]
      }
    });
    const coded = {
      coding: [{
        system: CS_URL,
        code: '16600-9',
        display: 'Chlamydia Nachweis (Kurzname)'
      }]
    };
    const res = await worker.doValidationVS(coded, vs, txp, 'coded', 'Coding');
    expect(param(res, 'result').valueBoolean).toBe(true);
    expect(param(res, 'message')).toBeUndefined();

    // And when display is wrong, both distinct displays are listed once each (not 3)
    const codedWrong = {
      coding: [{
        system: CS_URL,
        code: '16600-9',
        display: 'Wrong Display'
      }]
    };
    const resWrong = await worker.doValidationVS(codedWrong, vs, txp, 'coded', 'Coding');
    const msg = param(resWrong, 'message').valueString;
    expect(msg).toContain('one of 2 choices');
    expect(msg).toContain('Chlamydia Nachweis (Kurzname)');
    expect(msg).not.toContain('one of 3 choices');
  });

  test('include with multiple valueSets intersected does not duplicate displays', async () => {
    readParams();
    const vs = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/ValueSet/two-vs-intersection',
      version: '1.0.0',
      status: 'active',
      compose: {
        include: [{
          valueSet: [INNER_VS_URL, INNER_VS_2_URL]
        }]
      }
    });
    const coded = {
      coding: [{
        system: CS_URL,
        code: '16600-9',
        display: 'Wrong Display'
      }]
    };
    const res = await worker.doValidationVS(coded, vs, txp, 'coded', 'Coding');
    expect(param(res, 'result').valueBoolean).toBe(true);
    const msg = param(res, 'message').valueString;
    expect(msg).toContain(
      "Valid display is 'Chlamydia trachomatis rRNA [Nachweis] in Probenmaterial vom Genitaltrakt mittels Sondendetektion' (de-DE)"
    );
    expect(msg).not.toContain('one of 2 choices');
  });

  test('failed include intersection does not leak displays into a later matching include', async () => {
    readParams();
    const vs = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/ValueSet/failed-then-matching-include',
      version: '1.0.0',
      status: 'active',
      compose: {
        include: [
          {
            system: CS_URL,
            concept: [{ code: '16600-9', display: 'Stale Display From Failed Include' }],
            valueSet: [EMPTY_VS_URL]
          },
          {
            system: CS_URL,
            concept: [{ code: '16600-9' }]
          }
        ]
      }
    });
    const coded = {
      coding: [{
        system: CS_URL,
        code: '16600-9',
        display: 'Wrong Display'
      }]
    };
    const res = await worker.doValidationVS(coded, vs, txp, 'coded', 'Coding');
    expect(param(res, 'result').valueBoolean).toBe(true);
    const msg = param(res, 'message').valueString;
    expect(msg).toContain(
      "Valid display is 'Chlamydia trachomatis rRNA [Nachweis] in Probenmaterial vom Genitaltrakt mittels Sondendetektion' (de-DE)"
    );
    expect(msg).not.toContain('Stale Display From Failed Include');
    expect(msg).not.toContain('one of 2 choices');
  });

  test('compose.exclude with valueSet intersection does not pollute displays when code is not excluded', async () => {
    readParams();
    const vs = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/ValueSet/exclude-vs-intersection',
      version: '1.0.0',
      status: 'active',
      compose: {
        include: [{ system: CS_URL }],
        exclude: [{
          valueSet: [INNER_VS_URL, EMPTY_VS_URL]
        }]
      }
    });
    const coded = {
      coding: [{
        system: CS_URL,
        code: '16600-9',
        display: 'Wrong Display'
      }]
    };
    const res = await worker.doValidationVS(coded, vs, txp, 'coded', 'Coding');
    expect(param(res, 'result').valueBoolean).toBe(true);
    const msg = param(res, 'message').valueString;
    expect(msg).toContain(
      "Valid display is 'Chlamydia trachomatis rRNA [Nachweis] in Probenmaterial vom Genitaltrakt mittels Sondendetektion' (de-DE)"
    );
    expect(msg).not.toContain('one of 2 choices');
  });
});
