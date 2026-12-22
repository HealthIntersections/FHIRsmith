// The code regex filter of a small in-memory code system (cs-base.js _regexFilterList): the
// same checks for each provider that offers it. Call inside the provider's describe.

/**
 * @param {function(): Object} getProvider - the provider under test (built in a beforeEach)
 * @param {Object} c
 * @param {string} c.pattern - a regex that selects a few codes
 * @param {string[]} c.expected - the codes it selects
 * @param {string} c.prefix - a prefix of one of those codes, that matches no code on its own
 */
function describeCodeRegexFilter(getProvider, { pattern, expected, prefix }) {
  describe('code regex filter (cs-base.js)', () => {
    async function codes(value) {
      const p = getProvider();
      const ctxt = await p.getPrepContext(false);
      await p.filter(ctxt, true, 'code', 'regex', value);
      const [set] = await p.executeFilters(ctxt);
      const result = [];
      while (await p.filterMore(ctxt, set)) result.push((await p.filterConcept(ctxt, set)).code);
      return { result, ctxt, set };
    }

    test('is supported, on code only', async () => {
      expect(await getProvider().doesFilter('code', 'regex', pattern)).toBe(true);
      expect(await getProvider().doesFilter('display', 'regex', pattern)).toBe(false);
    });

    test('selects the codes the regex matches', async () => {
      const { result, ctxt, set } = await codes(pattern);
      expect(result.sort()).toEqual([...expected].sort());
      expect(await getProvider().filterSize(ctxt, set)).toBe(expected.length);
    });

    test('matches the whole code', async () => {
      expect((await codes(prefix)).result).toEqual([]);
    });

    test('filterLocate and filterCheck agree with the selection', async () => {
      const p = getProvider();
      const { ctxt, set } = await codes(pattern);
      const inside = await p.filterLocate(ctxt, set, expected[0]);
      expect(inside.code).toBe(expected[0]);
      expect(await p.filterCheck(ctxt, set, inside)).toBe(true);
      expect(await p.filterLocate(ctxt, set, prefix)).toBeNull();
    });

    test('an invalid regex is refused: 422 INVALID_REGEX', async () => {
      const p = getProvider();
      await expect(p.filter(await p.getPrepContext(false), true, 'code', 'regex', '[unclosed(regex'))
        .rejects.toMatchObject({ cause: 'invalid', msgId: 'INVALID_REGEX', statusCode: 422 });
    });
  });
}

module.exports = { describeCodeRegexFilter };
