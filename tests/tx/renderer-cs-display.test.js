const { Renderer } = require('../../tx/library/renderer');
const { OperationContext } = require('../../tx/operation-context');
const { Languages } = require('../../library/i18n/languages');
const { TestUtilities } = require('../test-utilities');

// An expansion of a value set that gives its own displays: the display is the value set's, and the
// code system's display is a designation with use 'acceptable' (SNOMED CT 900000000000549004).
// The renderer shows that as its own column, not as one more designation.

const SIMPLE = 'http://hl7.org/fhir/test/CodeSystem/simple';
const ACCEPTABLE = { system: 'http://snomed.info/sct', code: '900000000000549004' };

let renderer;

beforeAll(async () => {
  const langDefs = await TestUtilities.loadLanguageDefinitions();
  const i18n = await TestUtilities.loadTranslations(langDefs);
  renderer = new Renderer(new OperationContext(Languages.fromAcceptLanguage('en-US', langDefs), i18n));
});

function expansion(contains) {
  return {
    resourceType: 'ValueSet', url: 'http://hl7.org/fhir/test/ValueSet/designation-display-custom', status: 'active',
    expansion: { identifier: 'urn:uuid:1', timestamp: '2026-12-11T00:00:00Z', total: contains.length, contains }
  };
}

// the header cells and each row's cells of the expansion table
function table(html) {
  const tbl = html.substring(html.lastIndexOf('<table'));
  const rows = tbl.split('<tr').slice(1);
  const cells = r => r.split(/<t[hd][ >]/).slice(1).map(c => c.replace(/<[^>]*>/g, '').replace(/&nbsp;|\u00a0/g, '').trim());
  return { header: cells(rows[0]), rows: rows.slice(1).map(cells) };
}

describe('Renderer - expansion with code system displays', () => {
  test('the value set display and the code system display get their own columns', async () => {
    const html = await renderer.renderValueSet(expansion([
      { system: SIMPLE, code: 'code1', display: 'Custom Display 1', designation: [{ language: 'en', use: ACCEPTABLE, value: 'Display 1' }] },
      { system: SIMPLE, code: 'code2b', display: 'Display 2b' }
    ]));
    const t = table(html);
    expect(t.header).toContain('ValueSet display');
    expect(t.header).toContain('CodeSystem display');
    expect(t.header).not.toContain('Display');
    const vsCol = t.header.indexOf('ValueSet display');
    expect(t.header.indexOf('CodeSystem display')).toBe(vsCol + 1);
    expect(t.header.length).toBe(vsCol + 2); // no other designation column for the acceptable designation
    expect(t.rows[0].slice(vsCol, vsCol + 2)).toEqual(['Custom Display 1', 'Display 1']);
    expect(t.rows[1].slice(vsCol, vsCol + 2)).toEqual(['Display 2b', '']);
  });

  test('without code system displays the column is just Display', async () => {
    const html = await renderer.renderValueSet(expansion([{ system: SIMPLE, code: 'code1', display: 'Display 1' }]));
    const t = table(html);
    expect(t.header).toContain('Display');
    expect(t.header).not.toContain('CodeSystem display');
  });
});
