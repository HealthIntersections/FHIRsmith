/**
 * The codings in Resource.meta - tags and security labels - in the metadata table at the
 * top of a resource's page. A coding is shown as its code, linked to wherever the code lives
 * where this server has its code system, with what it means: the coding's own display, or
 * failing that the code system's.
 */

const { Renderer } = require('../../tx/library/renderer');
const { div } = require('../../library/html/html');

const SYSTEM = 'http://terminology.hl7.org/CodeSystem/v3-ActReason';

function renderer(known = {}) {
  const linkResolver = {
    resolveURL: async () => null,
    resolveCode: async (ctx, system, version, code) =>
      (system === SYSTEM && known[code] ? { link: 'LINK:' + code, description: known[code] } : null),
  };
  const opContext = { i18n: { formatPhrase: (id) => id }, langs: null };
  return new Renderer(opContext, linkResolver);
}

async function table(r, meta) {
  const x = div();
  const tbl = x.table();
  await r.renderMetadataTags({ meta }, tbl);
  await r.renderMetadataLabels({ meta }, tbl);
  return x.toString();
}

describe('meta codings in the metadata table', () => {
  test('a tag the server knows links to the code, with its display', async () => {
    const html = await table(renderer({ HTEST: 'test health data' }), { tag: [{ system: SYSTEM, code: 'HTEST' }] });
    expect(html).toContain('RES_REND_TAG');
    expect(html).toContain(`<a href="LINK:HTEST" title="${SYSTEM}"><code>HTEST</code></a>: test health data`);
  });

  test("the coding's own display wins over the code system's", async () => {
    const html = await table(renderer({ HTEST: 'test health data' }), { tag: [{ system: SYSTEM, code: 'HTEST', display: 'Test' }] });
    expect(html).toContain('</a>: Test');
    expect(html).not.toContain('test health data');
  });

  test('a code the server does not know is shown with its system, unlinked', async () => {
    const html = await table(renderer(), { tag: [{ system: 'http://example.org/tags', code: 'draft' }] });
    expect(html).toContain('<code>draft</code> (http://example.org/tags)');
    expect(html).not.toContain('<a ');
  });

  test('security labels are rendered from meta.security, as security labels', async () => {
    const html = await table(renderer(), {
      security: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-Confidentiality', code: 'N' },
        { system: 'http://terminology.hl7.org/CodeSystem/v3-Confidentiality', code: 'R' }]
    });
    expect(html).toContain('GENERAL_SECURITY_LABEL');
    expect(html).not.toContain('RES_REND_TAG');
    expect(html.replace(/\s+</g, '<')).toMatch(/<ul><li><code>N<\/code>[^<]*<\/li><li><code>R<\/code>/);
  });

  test('no tags or labels, no rows', async () => {
    expect(await table(renderer(), {})).not.toContain('<tr');
  });
});
