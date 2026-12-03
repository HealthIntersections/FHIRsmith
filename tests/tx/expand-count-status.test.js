/**
 * $expand with activeOnly and excludeNotForUI, with count=0 (the total only) and without (A9).
 * count=0 is answered by counting rather than building the codes; those shortcuts must leave out
 * what the full expansion leaves out (inactive codes for activeOnly, abstract ones for
 * excludeNotForUI), and must not count a code twice when two includes overlap. Each case checks
 * the total, and for full expansions the codes, against what the value set holds.
 * The same cases are in the tx ecosystem IG's parameters suite (parameters-count-*).
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const CODE_SYSTEM = {
  "resourceType": "CodeSystem",
  "id": "parameters-count",
  "url": "http://hl7.org/fhir/test/CodeSystem/parameters-count",
  "version": "1.0.0",
  "name": "ParametersCountTest",
  "title": "Code system for the count and parameters tests",
  "status": "active",
  "experimental": false,
  "date": "2026-12-03",
  "publisher": "FHIR Project",
  "caseSensitive": true,
  "hierarchyMeaning": "is-a",
  "content": "complete",
  "property": [
    {
      "code": "status",
      "uri": "http://hl7.org/fhir/concept-properties#status",
      "type": "code"
    },
    {
      "code": "notSelectable",
      "uri": "http://hl7.org/fhir/concept-properties#notSelectable",
      "type": "boolean"
    },
    {
      "code": "parent",
      "uri": "http://hl7.org/fhir/concept-properties#parent",
      "type": "code"
    }
  ],
  "concept": [
    {
      "code": "a",
      "display": "Alpha",
      "concept": [
        {
          "code": "e",
          "display": "Epsilon",
          "property": [
            {
              "code": "parent",
              "valueCode": "c"
            }
          ]
        }
      ]
    },
    {
      "code": "b",
      "display": "Beta",
      "property": [
        {
          "code": "status",
          "valueCode": "retired"
        }
      ]
    },
    {
      "code": "c",
      "display": "Gamma",
      "property": [
        {
          "code": "notSelectable",
          "valueBoolean": true
        }
      ],
      "concept": [
        {
          "code": "c1",
          "display": "Gamma one"
        },
        {
          "code": "c2",
          "display": "Gamma two"
        }
      ]
    },
    {
      "code": "d",
      "display": "Delta",
      "property": [
        {
          "code": "status",
          "valueCode": "retired"
        },
        {
          "code": "notSelectable",
          "valueBoolean": true
        }
      ]
    }
  ]
};

const VALUE_SETS = {
  "all": {
    "resourceType": "ValueSet",
    "id": "parameters-count-all",
    "url": "http://hl7.org/fhir/test/ValueSet/parameters-count-all",
    "version": "1.0.0",
    "name": "ParametersCountAll",
    "title": "All of the count code system",
    "status": "active",
    "experimental": false,
    "date": "2026-12-03",
    "publisher": "FHIR Project",
    "compose": {
      "include": [
        {
          "system": "http://hl7.org/fhir/test/CodeSystem/parameters-count"
        }
      ]
    }
  },
  "isa": {
    "resourceType": "ValueSet",
    "id": "parameters-count-isa",
    "url": "http://hl7.org/fhir/test/ValueSet/parameters-count-isa",
    "version": "1.0.0",
    "name": "ParametersCountIsa",
    "title": "is-a c (abstract), including e, a child of c by its parent property",
    "status": "active",
    "experimental": false,
    "date": "2026-12-03",
    "publisher": "FHIR Project",
    "compose": {
      "include": [
        {
          "system": "http://hl7.org/fhir/test/CodeSystem/parameters-count",
          "filter": [
            {
              "property": "concept",
              "op": "is-a",
              "value": "c"
            }
          ]
        }
      ]
    }
  },
  "enum": {
    "resourceType": "ValueSet",
    "id": "parameters-count-enum",
    "url": "http://hl7.org/fhir/test/ValueSet/parameters-count-enum",
    "version": "1.0.0",
    "name": "ParametersCountEnum",
    "title": "Listed codes: a, b (inactive), c (abstract), d (inactive and abstract), e",
    "status": "active",
    "experimental": false,
    "date": "2026-12-03",
    "publisher": "FHIR Project",
    "compose": {
      "include": [
        {
          "system": "http://hl7.org/fhir/test/CodeSystem/parameters-count",
          "concept": [
            {
              "code": "a"
            },
            {
              "code": "b"
            },
            {
              "code": "c"
            },
            {
              "code": "d"
            },
            {
              "code": "e"
            }
          ]
        }
      ]
    }
  },
  "overlap": {
    "resourceType": "ValueSet",
    "id": "parameters-count-overlap",
    "url": "http://hl7.org/fhir/test/ValueSet/parameters-count-overlap",
    "version": "1.0.0",
    "name": "ParametersCountOverlap",
    "title": "All of the code system, and is-a c again: the two includes overlap",
    "status": "active",
    "experimental": false,
    "date": "2026-12-03",
    "publisher": "FHIR Project",
    "compose": {
      "include": [
        {
          "system": "http://hl7.org/fhir/test/CodeSystem/parameters-count"
        },
        {
          "system": "http://hl7.org/fhir/test/CodeSystem/parameters-count",
          "filter": [
            {
              "property": "concept",
              "op": "is-a",
              "value": "c"
            }
          ]
        }
      ]
    }
  },
  "overlap-enum": {
    "resourceType": "ValueSet",
    "id": "parameters-count-overlap-enum",
    "url": "http://hl7.org/fhir/test/ValueSet/parameters-count-overlap-enum",
    "version": "1.0.0",
    "name": "ParametersCountOverlapEnum",
    "title": "Two includes that list overlapping codes: a, b and b, c",
    "status": "active",
    "experimental": false,
    "date": "2026-12-03",
    "publisher": "FHIR Project",
    "compose": {
      "include": [
        {
          "system": "http://hl7.org/fhir/test/CodeSystem/parameters-count",
          "concept": [
            {
              "code": "a"
            },
            {
              "code": "b"
            }
          ]
        },
        {
          "system": "http://hl7.org/fhir/test/CodeSystem/parameters-count",
          "concept": [
            {
              "code": "b"
            },
            {
              "code": "c"
            }
          ]
        }
      ]
    }
  },
  "exclude": {
    "resourceType": "ValueSet",
    "id": "parameters-count-exclude",
    "url": "http://hl7.org/fhir/test/ValueSet/parameters-count-exclude",
    "version": "1.0.0",
    "name": "ParametersCountExclude",
    "title": "All of the code system, but c1",
    "status": "active",
    "experimental": false,
    "date": "2026-12-03",
    "publisher": "FHIR Project",
    "compose": {
      "include": [
        {
          "system": "http://hl7.org/fhir/test/CodeSystem/parameters-count"
        }
      ],
      "exclude": [
        {
          "system": "http://hl7.org/fhir/test/CodeSystem/parameters-count",
          "concept": [
            {
              "code": "c1"
            }
          ]
        }
      ]
    }
  }
};

// the codes each value set holds ('all-filter' is 'all' with the text filter gamma)
const MEMBERS = {"all": ["a", "b", "c", "c1", "c2", "d", "e"], "isa": ["c", "c1", "c2", "e"], "enum": ["a", "b", "c", "d", "e"], "overlap": ["a", "b", "c", "c1", "c2", "d", "e"], "overlap-enum": ["a", "b", "c"], "exclude": ["a", "b", "c", "c2", "d", "e"], "all-filter": ["c", "c1", "c2"]};
// i: inactive (retired), n: notSelectable (abstract)
const FLAGS = {"a": "", "b": "i", "c": "n", "c1": "", "c2": "", "d": "in", "e": ""};

const PARAMS = {
  plain: { activeOnly: false, excludeNotForUI: false },
  active: { activeOnly: true, excludeNotForUI: false },
  notforui: { activeOnly: false, excludeNotForUI: true },
  both: { activeOnly: true, excludeNotForUI: true }
};

function expected(vs, p) {
  return MEMBERS[vs].filter(c => !(p.activeOnly && FLAGS[c].includes('i')) && !(p.excludeNotForUI && FLAGS[c].includes('n'))).sort();
}

const cases = [];
for (const vs of [...Object.keys(VALUE_SETS), 'all-filter']) {
  for (const [pk, p] of Object.entries(PARAMS)) {
    for (const count0 of [true, false]) {
      cases.push([`${vs} ${pk} ${count0 ? 'count=0' : 'full'}`, vs, p, count0]);
    }
  }
}

describe('$expand totals with activeOnly and excludeNotForUI (A9)', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json({ limit: '10mb' }));
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library-snomed.yaml'),
      endpoints: [{ path: '/tx/r5', fhirVersion: '5.0', context: null }]
    }, app);
  });

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  test.each(cases)('%s', async (name, vs, p, count0) => {
    const parameter = [
      { name: 'valueSet', resource: VALUE_SETS[vs === 'all-filter' ? 'all' : vs] },
      { name: 'excludeNested', valueBoolean: true },
      { name: 'tx-resource', resource: CODE_SYSTEM }
    ];
    if (vs === 'all-filter') {
      parameter.push({ name: 'filter', valueString: 'gamma' });
    }
    if (p.activeOnly) {
      parameter.push({ name: 'activeOnly', valueBoolean: true });
    }
    if (p.excludeNotForUI) {
      parameter.push({ name: 'excludeNotForUI', valueBoolean: true });
    }
    if (count0) {
      parameter.push({ name: 'count', valueInteger: 0 });
    }
    const res = await request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Accept', 'application/json')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter });
    expect(res.status).toBe(200);
    const want = expected(vs, p);
    expect(res.body.expansion.total).toBe(want.length);
    const codes = (res.body.expansion.contains || []).map(c => c.code).sort();
    expect(codes).toEqual(count0 ? [] : want);
  });
});
