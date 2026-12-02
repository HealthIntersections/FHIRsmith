/**
 * vsacCfg.enabled: false - a server whose library names VSAC doesn't load it, and needs no API
 * key, so a library shared with servers that do load it (tx.fhir.org.yml) can be used by one
 * without a VSAC account (test.fhir.org). Without it, and with no API key, the server won't
 * start, and says how to make it.
 */
const { Library } = require('../../tx/library');
const { VSACValueSetProvider } = require('../../tx/vs/vs-vsac');
const path = require('path');
const fs = require('fs').promises;
const os = require('os');

describe('a library that names VSAC', () => {
  let tmpDir;
  let yamlPath;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'lib-vsac-'));
    yamlPath = path.join(tmpDir, 'library.yml');
    await fs.writeFile(yamlPath, [
      'base:',
      '  url: https://storage.googleapis.com/tx-fhir-org',
      'sources:',
      '  - internal:lang',
      '  - internal:vsac=vsac',
    ].join('\n'));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  function createLibrary(vsacCfg) {
    const log = { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() };
    return { library: new Library(yamlPath, vsacCfg, log, { addStat: jest.fn() }), log };
  }

  test('with vsacCfg.enabled false, loads without it', async () => {
    const { library, log } = createLibrary({ enabled: false });
    await library.load();
    expect(library.valueSetProviders.some(p => p instanceof VSACValueSetProvider)).toBe(false);
    expect(log.info.mock.calls.some(c => /vsac\s+not loaded/.test(c[0]))).toBe(true);
  }, 30000);

  test('with no vsacCfg (or no API key), fails, saying how not to load it', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    try {
      await expect(createLibrary(undefined).library.load()).rejects.toThrow(/vsacCfg\.enabled is false/);
      await expect(createLibrary({ baseUrl: 'https://cts.nlm.nih.gov/fhir' }).library.load()).rejects.toThrow(/with an apiKey/);
    } finally {
      consoleSpy.mockRestore();
    }
  }, 30000);
});
