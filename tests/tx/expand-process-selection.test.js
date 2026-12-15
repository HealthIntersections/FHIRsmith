/**
 * $expand hands a whole compose to a code system provider that handles selecting
 * (CodeSystemProvider.handlesSelecting / processSelection; see ValueSetExpander.processCodes).
 *
 * The provider here is the ordinary FHIR CodeSystem provider, told to handle selecting for one
 * test code system only. Its processSelection selects from the CodeSystem's concepts (an include
 * of the whole system, an exclude with a `concept in` filter), applies offset and count, and
 * reports the total - or declines (null), in which case the usual include/exclude path must give
 * the same expansion as a provider that doesn't handle selecting at all.
 */
const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');
const { pageSettings } = require('../../tx/library/expansion-pages');

// A page past the first is expanded on its own here, as it is when the expansion is too big to
// slice pages from: what that does is what is tested. (Otherwise page 2 builds the whole expansion
// once, and later pages are slices of it: tests/tx/expansion-pages.test.js)
beforeAll(() => {
  pageSettings.enabled = false;
});
afterAll(() => {
  pageSettings.enabled = true;
});
const { FhirCodeSystemProvider, FhirCodeSystemProviderFilterContext } = require('../../tx/cs/cs-cs');
const { Issue } = require('../../tx/library/operation-outcome');

const CS_URL = 'http://example.org/fhir/CodeSystem/process-selection-cs';
const N = 12;
const codes = Array.from({ length: N }, (_, i) => 'c' + String(i).padStart(2, '0'));
const CS = {
  resourceType: 'CodeSystem', url: CS_URL, version: '1.0.0', status: 'active', content: 'complete',
  property: [{ code: 'grade', type: 'code' }],
  concept: codes.map((code, i) => ({ code, display: 'Display ' + code, property: [{ code: 'grade', valueCode: 'g' + (i % 3) }] }))
};
// a supplement that gives two of the codes a property the code system doesn't have
const SUPP_URL = 'http://example.org/fhir/CodeSystem/process-selection-supplement';
const SUPPLEMENT = {
  resourceType: 'CodeSystem', url: SUPP_URL, version: '1', status: 'active', content: 'supplement', supplements: CS_URL,
  property: [{ code: 'group', type: 'code' }],
  concept: [{ code: 'c03', property: [{ code: 'group', valueCode: 'x' }] }, { code: 'c04', property: [{ code: 'group', valueCode: 'x' }] }]
};

let vsCounter = 0;
function valueSet(compose) {
  vsCounter++;
  return {
    resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/process-selection-' + vsCounter,
    version: '1.0.0', status: 'active', compose
  };
}
const wholeSystem = { system: CS_URL };
const excludeTwo = { system: CS_URL, filter: [{ property: 'concept', op: 'in', value: 'c01,c02' }] };

async function expand(app, vs, extra = []) {
  const res = await request(app).post('/tx/r5/ValueSet/$expand')
    .set('Content-Type', 'application/json')
    .send({ resourceType: 'Parameters', parameter: [
      { name: 'tx-resource', resource: CS },
      { name: 'valueSet', resource: vs },
      ...extra
    ] });
  expect(res.status).toBe(200);
  return res.body;
}
const codesOf = (vs) => (vs.expansion.contains || []).map(c => c.code);

/**
 * the selection a provider would make for this test code system (filters: `concept in` only), in
 * the usual path's order: include by include, the codes one lists in the order it lists them,
 * then its filter's (or the whole system's) in the code system's order, each code once
 */
function select(includes, excludes) {
  const selected = (cset) => {
    const f = (cset.filter || [])[0];
    const listed = (cset.concept || []).map(c => c.code).filter(c => codes.includes(c));
    if (f) {
      const wanted = new Set(f.value.split(','));
      return [...listed, ...codes.filter(c => wanted.has(c))];
    }
    return cset.concept ? listed : codes;
  };
  const excluded = new Set(excludes.flatMap(selected));
  const out = [];
  for (const cset of includes) {
    for (const code of selected(cset)) {
      if (!excluded.has(code) && !out.includes(code)) {
        out.push(code);
      }
    }
  }
  return out;
}

describe('$expand: handing a whole compose to the provider (processSelection)', () => {
  let app;
  let calls;
  let behaviour; // 'handle' | 'decline' | 'no-total' | 'large' | 'refuse' | 'off'
  const spies = [];

  beforeAll(async () => {
    app = await getTestApp();
    const origHandles = FhirCodeSystemProvider.prototype.handlesSelecting;
    spies.push(jest.spyOn(FhirCodeSystemProvider.prototype, 'handlesSelecting').mockImplementation(function () {
      return this.system() === CS_URL && behaviour !== 'off' ? true : origHandles.call(this);
    }));
    spies.push(jest.spyOn(FhirCodeSystemProvider.prototype, 'processSelection').mockImplementation(async function (params, includes, excludes, excludeInactive, offset, count, context) {
      calls.push({ includes, excludes, excludeInactive, offset, count, context });
      if (behaviour === 'decline') {
        return null;
      }
      if (behaviour === 'refuse') {
        // the form cs-api.js documents for a provider that won't produce the selection
        const vs = context.valueSet;
        const vurl = vs.version ? vs.url + '|' + vs.version : vs.url;
        throw new Issue('error', 'too-costly', null, 'VALUESET_TOO_COSTLY',
          this.opContext.i18n.translate('VALUESET_TOO_COSTLY', params.httpLanguages, [vurl, '>' + 7]),
          null, 422).withDiagnostics(this.opContext.diagnostics());
      }
      const all = select(includes, excludes);
      const start = Math.max(offset, 0);
      const page = count < 0 ? all.slice(start) : all.slice(start, start + count);
      const set = new FhirCodeSystemProviderFilterContext();
      for (const code of page) {
        set.add(this.codeSystem.getConceptByCode(code));
      }
      const total = behaviour === 'no-total' ? -1 : behaviour === 'large' ? 1000000 : behaviour === 'huge' ? 1000001 : all.length;
      return { sets: [set], total };
    }));
  }, 60000);

  afterAll(async () => {
    spies.forEach(s => s.mockRestore());
    await shutdownTestApp();
  });

  beforeEach(() => {
    calls = [];
    behaviour = 'handle';
  });

  test('the provider gets the includes and excludes, and its codes and total make the expansion', async () => {
    const vs = await expand(app, valueSet({ include: [wholeSystem], exclude: [excludeTwo] }));
    expect(calls).toHaveLength(1);
    expect(calls[0].includes).toEqual([wholeSystem]);
    expect(calls[0].excludes).toEqual([excludeTwo]);
    expect(calls[0].offset).toBe(-1);
    expect(calls[0].count).toBe(-1);
    expect(codesOf(vs)).toEqual(codes.filter(c => c !== 'c01' && c !== 'c02'));
    expect(vs.expansion.total).toBe(N - 2);
    expect(vs.expansion.contains[0].display).toBe('Display c00');
    expect(vs.expansion.parameter.some(p => p.name === 'used-codesystem' && p.valueUri === CS_URL + '|1.0.0')).toBe(true);
  });

  test('paging: the provider gets offset and count, and the page it returns is not paged again', async () => {
    const vs = await expand(app, valueSet({ include: [wholeSystem], exclude: [excludeTwo] }),
      [{ name: 'offset', valueInteger: 3 }, { name: 'count', valueInteger: 4 }]);
    expect(calls).toHaveLength(1);
    expect(calls[0].offset).toBe(3);
    expect(calls[0].count).toBe(4);
    expect(codesOf(vs)).toEqual(['c05', 'c06', 'c07', 'c08']);
    expect(vs.expansion.total).toBe(N - 2);
    expect(vs.expansion.offset).toBe(3);
  });

  test('count=0: the total only', async () => {
    const vs = await expand(app, valueSet({ include: [wholeSystem] }), [{ name: 'count', valueInteger: 0 }]);
    expect(calls[0].count).toBe(0);
    expect(vs.expansion.contains).toBeUndefined();
    expect(vs.expansion.total).toBe(N);
  });

  test('a total the provider has not counted (-1) leaves the expansion without one', async () => {
    behaviour = 'no-total';
    const vs = await expand(app, valueSet({ include: [wholeSystem] }), [{ name: 'count', valueInteger: 5 }]);
    expect(codesOf(vs)).toEqual(codes.slice(0, 5));
    expect(vs.expansion.total).toBeUndefined();
  });

  test('declined (null): the usual path gives the same expansion as a provider that does not handle selecting', async () => {
    const compose = { include: [wholeSystem], exclude: [excludeTwo] };
    const paging = [{ name: 'offset', valueInteger: 2 }, { name: 'count', valueInteger: 5 }];
    behaviour = 'decline';
    const declined = await expand(app, valueSet(compose), paging);
    expect(calls).toHaveLength(1);
    behaviour = 'off';
    const usual = await expand(app, valueSet(compose), paging);
    expect(codesOf(declined)).toEqual(codesOf(usual));
    expect(codesOf(declined)).toEqual(['c04', 'c05', 'c06', 'c07', 'c08']);
    expect(declined.expansion.total).toEqual(usual.expansion.total);
  });

  test('handled gives the same codes as the usual path', async () => {
    const compose = { include: [{ system: CS_URL, filter: [{ property: 'concept', op: 'in', value: 'c03,c04,c05,c09' }] }], exclude: [excludeTwo] };
    const handled = await expand(app, valueSet(compose));
    expect(calls).toHaveLength(1);
    behaviour = 'off';
    const usual = await expand(app, valueSet(compose));
    expect(codesOf(handled)).toEqual(codesOf(usual));
    expect(handled.expansion.total).toEqual(usual.expansion.total);
  });

  test('a whole-system selection over the limit is refused as on the usual path, naming url|version', async () => {
    const refuse = async (vs) => {
      const res = await request(app).post('/tx/r5/ValueSet/$expand')
        .set('Content-Type', 'application/json')
        .send({ resourceType: 'Parameters', parameter: [
          { name: 'tx-resource', resource: CS }, { name: 'valueSet', resource: vs }, { name: 'limit', valueInteger: 5 }
        ] });
      expect(res.status).toBe(422);
      expect(res.body.issue[0].code).toBe('too-costly');
      return res.body.issue[0];
    };
    const vs = valueSet({ include: [wholeSystem] });
    behaviour = 'large'; // the provider reports a total far over the limit
    const handled = await refuse(vs);
    expect(calls).toHaveLength(1);
    behaviour = 'off';
    const usual = await refuse(vs);
    // the same message, each with the size it knows: the provider's total for the selection,
    // and the code system's size on the usual path
    // (not the wording after the count: core's Messages.properties says 'produce', this copy 'display')
    const start = (n) => "The value set '" + vs.url + "|1.0.0' expansion has " + n + " codes, which is too many";
    expect(handled.details.text.startsWith(start(1000000))).toBe(true);
    expect(handled.details.text.endsWith('(5)')).toBe(true);
    expect(usual.details.text.startsWith(start(12))).toBe(true);
    expect(usual.details.text.endsWith('(5)')).toBe(true);
  });

  test('the provider is told which value set the compose belongs to', async () => {
    const vs = valueSet({ include: [wholeSystem] });
    await expand(app, vs, [{ name: 'count', valueInteger: 2 }]);
    expect(calls).toHaveLength(1);
    expect(calls[0].context).toEqual({ valueSet: { url: vs.url, version: '1.0.0' } });
  });

  test('a provider may refuse as too costly with the standard Issue', async () => {
    behaviour = 'refuse';
    const vs = valueSet({ include: [wholeSystem] });
    const res = await request(app).post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [
        { name: 'tx-resource', resource: CS }, { name: 'valueSet', resource: vs }
      ] });
    expect(res.status).toBe(422);
    expect(res.body.issue[0].code).toBe('too-costly');
    expect(res.body.issue[0].details.text).toBe(
      "The value set '" + vs.url + "|1.0.0' expansion has too many codes to produce (>7)");
  });

  test('a page that fits inside the limit is not refused', async () => {
    behaviour = 'large';
    const vs = await expand(app, valueSet({ include: [wholeSystem] }),
      [{ name: 'limit', valueInteger: 5 }, { name: 'count', valueInteger: 3 }]);
    expect(codesOf(vs)).toEqual(codes.slice(0, 3));
    // no total: the selection is over the limit, and a paged walk reports none then (#finishIfPageFilled)
    expect(vs.expansion.total).toBeUndefined();
  });

  test('a deep page is not refused: only the page counts against the limit', async () => {
    behaviour = 'large';
    const vs = await expand(app, valueSet({ include: [wholeSystem] }),
      [{ name: 'limit', valueInteger: 5 }, { name: 'offset', valueInteger: 4 }, { name: 'count', valueInteger: 3 }]);
    expect(codesOf(vs)).toEqual(codes.slice(4, 7));
    expect(vs.expansion.total).toBeUndefined();
  });

  test('a page past the last code: the total, as the walk counts every code when its page never fills', async () => {
    behaviour = 'large';
    const vs = await expand(app, valueSet({ include: [wholeSystem] }),
      [{ name: 'limit', valueInteger: 5 }, { name: 'offset', valueInteger: 1000000 }, { name: 'count', valueInteger: 3 }]);
    expect(codesOf(vs)).toEqual([]);
    expect(vs.expansion.total).toBe(1000000);
  });

  test('count=0 of a filter over the walk limit: too costly, as the usual path\'s counting walk; the whole system is counted', async () => {
    behaviour = 'huge';
    const filtered = valueSet({ include: [{ system: CS_URL, filter: [{ property: 'group', op: '=', value: 'x' }] }] });
    const res = await request(app).post('/tx/r5/ValueSet/$expand').set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [{ name: 'tx-resource', resource: CS }, { name: 'valueSet', resource: filtered },
        { name: 'count', valueInteger: 0 }] });
    expect(res.status).toBe(422);
    expect(res.body.issue[0].details.text).toContain('>1000000');
    const vs = await expand(app, valueSet({ include: [wholeSystem] }), [{ name: 'count', valueInteger: 0 }]);
    expect(vs.expansion.total).toBe(1000001);
  });

  test('the requested properties are on each code the provider selected', async () => {
    const vs = await expand(app, valueSet({ include: [wholeSystem] }),
      [{ name: 'property', valueString: 'grade' }, { name: 'count', valueInteger: 4 }]);
    expect(calls).toHaveLength(1);
    expect(vs.expansion.contains.map(c => (c.property || []).map(p => p.code + '=' + p.valueCode).join())).toEqual(['grade=g0', 'grade=g1', 'grade=g2', 'grade=g0']);
  });

  test('a filter on a property a supplement defines: not handed over, evaluated from the supplement', async () => {
    const vs = valueSet({ include: [{ system: CS_URL, filter: [{ property: 'group', op: '=', value: 'x' }] }] });
    vs.extension = [{ url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement', valueCanonical: SUPP_URL + '|1' }];
    const res = await request(app).post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [
        { name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: SUPPLEMENT }, { name: 'valueSet', resource: vs }
      ] });
    expect(res.status).toBe(200);
    expect(calls).toHaveLength(0);
    expect(codesOf(res.body)).toEqual(['c03', 'c04']);
  });

  // a value set that names a supplement no code system takes (replay: a Belgian SNOMED CT
  // supplement for http://snomed.info/sct/11000172109, which no loaded edition is): the usual path
  // reports it missing only when its walk gets to the end of the compose; a paged walk that stops
  // with the expansion finished (#finishIfPageFilled) never checks. Handed over, the same answer
  test.each([
    ['unpaged', [wholeSystem], [], [], 'handle', 422],
    ['a full page, the rest over the limit', [wholeSystem], [], [{ name: 'limit', valueInteger: 5 }, { name: 'count', valueInteger: 3 }], 'large', 200],
    ['a full page within the limit (the walk takes the size as the total)', [wholeSystem], [], [{ name: 'count', valueInteger: 3 }], 'handle', 200],
    ['the last page, exactly full', [wholeSystem], [], [{ name: 'offset', valueInteger: 9 }, { name: 'count', valueInteger: 3 }], 'handle', 200],
    ['a page that is never filled', [wholeSystem], [], [{ name: 'count', valueInteger: 50 }], 'handle', 422],
    ['a full page within the limit, with an exclude (the walk counts to the end)', [wholeSystem], [excludeTwo], [{ name: 'count', valueInteger: 3 }], 'handle', 422]
  ])('a required supplement that is not there, %s: the usual path\'s status and codes', async (_label, include, exclude, extra, handled, status) => {
    const vs = valueSet({ include, exclude });
    vs.extension = [{ url: 'http://hl7.org/fhir/StructureDefinition/valueset-supplement', valueCanonical: 'http://example.org/fhir/CodeSystem/no-such-supplement' }];
    const run = async () => request(app).post('/tx/r5/ValueSet/$expand').set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [{ name: 'tx-resource', resource: CS }, { name: 'valueSet', resource: vs }, ...extra] });
    behaviour = 'off';
    const usual = await run();
    behaviour = handled;
    const res = await run();
    expect(calls).toHaveLength(1);
    expect(usual.status).toBe(status);
    expect(res.status).toBe(status);
    if (status === 200) {
      expect(codesOf(res.body)).toEqual(codesOf(usual.body));
    } else {
      expect(res.body.issue[0].details.text).toBe(usual.body.issue[0].details.text);
    }
  });

  // Codes an include lists carry what the value set says about them: a display, designations,
  // extensions, an item weight. The provider selects the codes; the expander adds those, for a
  // code that is in the expansion because the value set lists it - not for one that an include
  // before the listing has anyway, as on the usual path, which takes a code from the first
  // include that has it
  describe('codes an include lists', () => {
    const designation = [{ language: 'de', value: 'Anzeige' }];
    const extension = [{ url: 'http://example.org/fhir/StructureDefinition/note', valueString: 'a note' }];
    const weight = [{ url: 'http://hl7.org/fhir/StructureDefinition/itemWeight', valueDecimal: 3 }];
    const listedSome = { system: CS_URL, concept: [{ code: 'c09', display: 'Nine', designation, extension }, { code: 'c04', display: 'Four' }, { code: 'c02', extension: weight }] };
    const inFilter = { system: CS_URL, filter: [{ property: 'concept', op: 'in', value: 'c03,c04,c05' }] };
    const comparable = (body) => {
      const b = JSON.parse(JSON.stringify(body));
      delete b.expansion.identifier;
      delete b.expansion.timestamp;
      delete b.id;
      return b;
    };

    test.each([
      ['listed, with displays, designations, extensions and an item weight', { include: [listedSome] }, []],
      ['listed, with designations asked for', { include: [listedSome] }, [{ name: 'includeDesignations', valueBoolean: true }]],
      ['listed after a filter that has one of them', { include: [inFilter, listedSome] }, []],
      ['listed before a filter that has one of them', { include: [listedSome, inFilter] }, []],
      ['listed after the whole code system', { include: [wholeSystem, listedSome] }, []],
      ['listed twice, with different displays', { include: [listedSome, { system: CS_URL, concept: [{ code: 'c04', display: 'Four again' }, { code: 'c07', display: 'Seven' }] }] }, []],
      ['listed, and one of them excluded', { include: [listedSome], exclude: [{ system: CS_URL, concept: [{ code: 'c04' }] }] }, []],
      ['a page', { include: [inFilter, listedSome] }, [{ name: 'offset', valueInteger: 2 }, { name: 'count', valueInteger: 2 }]]
    ])('%s: handed over, and the same expansion as the usual path makes', async (_label, compose, extra) => {
      const vs = valueSet(compose);
      behaviour = 'off';
      const usual = await expand(app, vs, extra);
      expect(calls).toHaveLength(0);
      behaviour = 'handle';
      const handed = await expand(app, vs, extra);
      expect(calls).toHaveLength(1);
      expect(comparable(handed)).toEqual(comparable(usual));
    });

    test('what the value set says is in the expansion, for the codes it is listed for', async () => {
      const vs = await expand(app, valueSet({ include: [inFilter, listedSome] }));
      expect(calls).toHaveLength(1);
      const byCode = Object.fromEntries(vs.expansion.contains.map(c => [c.code, c]));
      expect(Object.keys(byCode)).toEqual(['c03', 'c04', 'c05', 'c09', 'c02']);
      // the filter has c04: the code system's display, not the listing's
      expect(byCode.c04.display).toBe('Display c04');
      expect(byCode.c09.display).toBe('Nine');
      expect(byCode.c02.display).toBe('Display c02');
    });
  });

  test.each([
    ['a text filter', { include: [wholeSystem] }, [{ name: 'filter', valueString: 'c03' }]],
    ['more codes listed than the limit, and not a page of them', { include: [{ system: CS_URL, concept: codes.map(code => ({ code })) }] }, [{ name: 'limit', valueInteger: 5 }]],
    ['a value set import', { include: [{ system: CS_URL, valueSet: ['http://example.org/fhir/ValueSet/none'] }] }, []],
    ['a second code system', { include: [wholeSystem, { system: 'http://hl7.org/fhir/administrative-gender' }] }, []]
  ])('%s: the compose is not handed over', async (_label, compose, extra) => {
    await request(app).post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [
        { name: 'tx-resource', resource: CS }, { name: 'valueSet', resource: valueSet(compose) }, ...extra
      ] });
    expect(calls).toHaveLength(0);
  });
});
