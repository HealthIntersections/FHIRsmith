/**
 * Regression test for multi-coding CodeSystem/$validate-code attributing a
 * secondary draft CodeSystem's MSG_DRAFT_SRC_STATUS warning to coding[0]'s
 * synthetic `/vs` ValueSet instead of the secondary CodeSystem's own `/vs`.
 *
 * Real-world reproducer: de.medizininformatikinitiative.kerndatensatz.pro
 * validating a multi-coding CodeableConcept (coding[0] = active CodeSystem,
 * coding[1] = draft local CodeSystem) via CodeSystem/$validate-code without
 * a `url` parameter.
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');

const R5 = '/tx/r5';

describe('CodeSystem/$validate-code multi-coding canonical status source', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 120000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  const postValidate = (op, parameter) =>
    request(app)
      .post(`${R5}/${op}`)
      .set('Content-Type', 'application/json')
      .set('Accept', 'application/fhir+json')
      .send({ resourceType: 'Parameters', parameter });

  const param = (res, name) => (res.body.parameter || []).find(p => p.name === name);
  const issuesOf = (res) => {
    const p = param(res, 'issues');
    return (p && p.resource && p.resource.issue) || [];
  };

  test('secondary draft CodeSystem in CodeSystem/$validate-code is not attributed to coding[0] synthetic /vs', async () => {
    const activeSys = 'http://hl7.org/fhir/administrative-gender';
    const draftSys = 'http://example.org/fhir/CodeSystem/draft-local';
    const res = await postValidate('CodeSystem/$validate-code', [
      {
        name: 'codeableConcept',
        valueCodeableConcept: {
          coding: [
            { system: activeSys, code: 'male' },
            { system: draftSys, code: 'A1' }
          ]
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: draftSys,
          version: '0.1.0',
          status: 'draft',
          content: 'complete',
          concept: [{ code: 'A1', display: 'Alpha' }]
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);

    const draftIssues = issuesOf(res).filter(i =>
      (i.extension || []).some(e => e.valueString === 'MSG_DRAFT_SRC_STATUS')
    );
    expect(draftIssues).toHaveLength(1);
    expect(draftIssues[0].details.text).toContain(`${draftSys}/vs|0.1.0`);
    expect(draftIssues[0].details.text).not.toContain('administrative-gender');
  });

  test('real ValueSet/$validate-code still attributes secondary draft CodeSystem warning to the real ValueSet', async () => {
    const activeSys = 'http://hl7.org/fhir/administrative-gender';
    const draftSys = 'http://example.org/fhir/CodeSystem/draft-local-vs';
    const vsUrl = 'http://example.org/fhir/ValueSet/active-vs-ref';
    const res = await postValidate('ValueSet/$validate-code', [
      {
        name: 'valueSet',
        resource: {
          resourceType: 'ValueSet',
          url: vsUrl,
          version: '1.0.0',
          status: 'active',
          compose: {
            include: [{ system: activeSys }]
          }
        }
      },
      {
        name: 'codeableConcept',
        valueCodeableConcept: {
          coding: [
            { system: activeSys, code: 'male' },
            { system: draftSys, code: 'A1' }
          ]
        }
      },
      {
        name: 'tx-resource',
        resource: {
          resourceType: 'CodeSystem',
          url: draftSys,
          version: '0.1.0',
          status: 'draft',
          content: 'complete',
          concept: [{ code: 'A1', display: 'Alpha' }]
        }
      }
    ]);

    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);

    const draftIssues = issuesOf(res).filter(i =>
      (i.extension || []).some(e => e.valueString === 'MSG_DRAFT_SRC_STATUS')
    );
    expect(draftIssues).toHaveLength(1);
    expect(draftIssues[0].details.text).toContain(`${vsUrl}|1.0.0`);
  });
});
