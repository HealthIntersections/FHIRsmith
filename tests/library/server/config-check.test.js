// node server.js --check / cluster.js --check (library/server/config-check.js): the configuration
// checked without starting anything

const fs = require('fs');
const os = require('os');
const path = require('path');
const { checkParsedConfig, runCheck, wantsCheck } = require('../../../library/server/config-check');
const { readConfig } = require('../../../library/utils/config-reader');

const ROOT = path.join(__dirname, '..', '..', '..');

let tmp;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'config-check-'));
});
afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

function check(config) {
  return checkParsedConfig(config, { dataDir: tmp, environment: false });
}

const where = (list) => list.map(e => e.where);

let libraries = 0;
function library(text) {
  const file = path.join(tmp, `library-${++libraries}.yml`);
  fs.writeFileSync(file, text);
  return file;
}

function txConfig(extra = {}) {
  return {
    server: { administratorEmail: 'admin@example.org' },
    modules: {
      tx: {
        enabled: true,
        librarySource: library('base:\n  url: https://example.org\nsources:\n  - internal:lang\n  - npm:hl7.terminology=tho\n'),
        endpoints: [{ path: '/tx/r4', fhirVersion: '4.0' }],
        ...extra
      }
    }
  };
}

describe('config-check', () => {
  test('modules.tx.packageServers: a non-empty list of urls', () => {
    expect(check(txConfig({ packageServers: ['https://packages.example.org/packages'] })).errors).toEqual([]);
    expect(where(check(txConfig({ packageServers: [] })).errors)).toEqual(['modules.tx.packageServers']);
    expect(where(check(txConfig({ packageServers: ['ftp://x'] })).errors)).toEqual(['modules.tx.packageServers[0]']);
    expect(where(check(txConfig({ packageServers: 'https://x' })).errors)).toEqual(['modules.tx.packageServers']);
  });

  test('modules.tx.packageServerTimeout: seconds, above 0', () => {
    expect(check(txConfig({ packageServerTimeout: 10 })).errors).toEqual([]);
    expect(where(check(txConfig({ packageServerTimeout: 0 })).errors)).toEqual(['modules.tx.packageServerTimeout']);
    expect(where(check(txConfig({ packageServerTimeout: 'soon' })).errors)).toEqual(['modules.tx.packageServerTimeout']);
  });

  test('modules.tx.expansionCacheMinMs: non-negative number (0 caches every expansion)', () => {
    expect(check(txConfig({ expansionCacheMinMs: 250 })).errors).toEqual([]);
    expect(check(txConfig({ expansionCacheMinMs: 10 })).errors).toEqual([]);
    expect(check(txConfig({ expansionCacheMinMs: 0 })).errors).toEqual([]);
    expect(where(check(txConfig({ expansionCacheMinMs: -1 })).errors)).toEqual(['modules.tx.expansionCacheMinMs']);
    expect(where(check(txConfig({ expansionCacheMinMs: 'fast' })).errors)).toEqual(['modules.tx.expansionCacheMinMs']);
    expect(where(check(txConfig({ expansionCacheMinMs: true })).errors)).toEqual(['modules.tx.expansionCacheMinMs']);
  });

  test('modules.tx.eclTimeLimit: seconds, 0 or more (0 = no limit), known (it was warned about as unknown)', () => {
    for (const ok of [10, 2.5, 0]) {
      const r = check(txConfig({ eclTimeLimit: ok }));
      expect(r.errors).toEqual([]);
      expect(where(r.warnings)).not.toContain('modules.tx.eclTimeLimit');
    }
    expect(where(check(txConfig({ eclTimeLimit: -1 })).errors)).toEqual(['modules.tx.eclTimeLimit']);
    expect(where(check(txConfig({ eclTimeLimit: 'ten' })).errors)).toEqual(['modules.tx.eclTimeLimit']);
  });

  test('the command line flags', () => {
    expect(wantsCheck(['--check'])).toBe(true);
    expect(wantsCheck(['-t'])).toBe(true);
    expect(wantsCheck(['--role=master'])).toBe(false);
  });

  test('config-template.json, with every module enabled, has no errors or unknown settings', () => {
    const config = readConfig(path.join(ROOT, 'config-template.json'));
    for (const m of Object.values(config.modules)) {
      m.enabled = true;
    }
    // the template's paths are placeholders: point the ones that are checked at real files
    config.modules.tx.librarySource = path.join(ROOT, 'tx', 'tx.fhir.org.yml');
    delete config.modules.shl.certificates;
    delete config.modules.publisher['github-app'];
    config.modules.folder.folders = [];
    const report = check(config);
    expect(report.errors).toEqual([]);
    expect(report.warnings.filter(w => !w.where.startsWith('modules.publisher.sessionSecret'))).toEqual([]);
  });

  test('ips: Fetch Summary\'s servers need a URL', () => {
    const ips = (summary) => check({ server: { administratorEmail: 'admin@example.org' }, modules: { ips: { enabled: true, summary } } });
    const good = ips({ servers: [{ name: 'HAPI', url: 'https://hapi.fhir.org/baseR4' }, { url: 'https://x.example.org/fhir', username: 'u', password: 'p' }], allowPrivateAddresses: false, timeout: 30, maxMB: 10 });
    expect(good.errors).toEqual([]);
    expect(good.warnings.filter(w => w.where.startsWith('modules.ips.summary'))).toEqual([]);
    expect(where(ips({ servers: [{ name: 'no url' }, { url: 'ftp://x' }] }).errors)).toEqual(expect.arrayContaining(['modules.ips.summary.servers[0].url', 'modules.ips.summary.servers[1].url']));
    expect(where(ips({ serverz: [] }).warnings)).toContain('modules.ips.summary.serverz');
  });

  test('an unknown setting is a warning, with the setting it may have meant', () => {
    const report = check({ servr: {}, ...txConfig({ cacheTimout: 30 }), server: { port: 3000, prot: 1, administratorEmail: 'admin@example.org' } });
    expect(report.ok).toBe(true);
    expect(where(report.warnings)).toEqual(expect.arrayContaining(['servr', 'server.prot', 'modules.tx.cacheTimout']));
    expect(report.warnings.find(w => w.where === 'modules.tx.cacheTimout').message).toContain('did you mean cacheTimeout?');
  });

  test('homePage: the order and the panels name the modules on the home page', () => {
    const fine = check({ homePage: { order: ['tx', 'rest', 'packages'], modules: { tx: { title: 'Terminology', description: 'For the FHIR community' }, 'ext-tracker': { description: 'Extensions' }, testing: { hide: true } } } });
    expect(fine.errors).toEqual([]);
    expect(fine.warnings).toEqual([]);
    const bad = check({ homePage: { order: ['tx', 'terminology'], modules: { tx: { description: '' }, txx: { title: 'X' }, rest: { hide: 'yes' } } } });
    expect(where(bad.errors).sort()).toEqual(['homePage.modules.rest.hide', 'homePage.modules.tx.description', 'homePage.order[1]']);
    expect(bad.warnings.find(w => w.where === 'homePage.modules.txx').message).toContain('did you mean tx?');
  });

    test('keys starting with _ or x- are parked, not unknown', () => {
    const report = check({ server: { 'x-webBase': 'http://example.org', _note: 'hi' } });
    expect(report.warnings).toEqual([]);
  });

  test('the passwords and secrets logins have replaced are warnings, not errors, so an old configuration still runs', () => {
    const report = check({
      auth: { sessionSecret: 'x', administrators: ['admin@example.org', 'github:someone', 'bare-name'] },
      modules: {
        publisher: { enabled: true, database: 'p.db', workspaceRoot: '/tmp', adminPassword: 'a', sessionSecret: 'b' },
        testing: { enabled: true, token: 't', adminToken: 'a', adminPassword: 'p' },
        packages: { enabled: true, database: 'p.db', crawlToken: 'c' },
        token: { enabled: true, database: 'x' }
      }
    });
    const warned = where(report.warnings);
    for (const w of ['modules.publisher.adminPassword', 'modules.publisher.sessionSecret', 'modules.testing.token', 'modules.testing.adminToken',
      'modules.testing.adminPassword', 'modules.packages.crawlToken', 'modules.token']) {
      expect(warned).toContain(w);
    }
    expect(where(report.errors)).toEqual(['auth.administrators[2]']);
    // without the auth block: said, once
    expect(check({}).notes.some(n => n.where === 'auth')).toBe(true);
  });

  test('auth.hl7, and hl7: and id administrators, are known', () => {
    const report = check({
      auth: {
        sessionSecret: 'x', publicUrl: 'https://tx.example.org', administrators: ['hl7:boss@example.org', 'hl7:#005ABC', 'github:#77', 'google:#1001', 'hl7:no-at-sign'],
        hl7: { clientId: 'id', clientSecret: 's', issuer: 'https://test.my.site.com/portal' }
      }
    });
    expect(where(report.warnings)).toEqual([]);
    expect(where(report.errors)).toEqual(['auth.administrators[4]']);
  });

  test('an unknown module is a warning', () => {
    const report = check({ modules: { txx: { enabled: true } } });
    expect(report.warnings[0].where).toBe('modules.txx');
    expect(report.warnings[0].message).toContain('did you mean tx?');
  });

  test('a disabled module is not checked', () => {
    const report = check({ modules: { tx: { enabled: false, cacheTimeout: 'soon', bogus: 1 } } });
    expect(report.errors).toEqual([]);
    expect(report.warnings).toEqual([]);
  });

  test('types, ranges, allowed values and schedules', () => {
    const report = check({
      server: { port: 70000, administratorEmail: 'admin@example.org', memory: { rejectFraction: 1.5 } },
      logging: { level: 'loud' },
      modules: {
        packages: { enabled: true, database: 'p.db', crawler: { schedule: '61 * * * *', signatures: 'maybe', maxFiles: 0 } },
        ...txConfig({ cacheTimeout: 'soon', publishLibrarySource: 'yes' }).modules
      }
    });
    expect(where(report.errors).sort()).toEqual([
      'logging.level', 'modules.packages.crawler.maxFiles', 'modules.packages.crawler.schedule',
      'modules.packages.crawler.signatures', 'modules.tx.cacheTimeout', 'modules.tx.publishLibrarySource',
      'server.memory.rejectFraction', 'server.port'
    ]);
    expect(report.errors.find(e => e.where === 'server.port').message).toBe('must be at most 65535, not 70000');
  });

  test('a secret that is wrong is reported without its value, and an object or list without its content', () => {
    const report = check({
      email: { host: 'smtp.example.org', password: 4242 },
      auth: { sessionSecret: ['s3cr3t'] },
      modules: {
        registry: { enabled: true, apiKeys: { nzhts: 12345678 }, oauth: { nzhts: { tokenEndpoint: 'https://x.org/t', clientId: 'c', clientSecret: 98765 } } }
      }
    });
    const text = report.errors.map(e => `${e.where}: ${e.message}`).join('\n');
    expect(where(report.errors)).toEqual(expect.arrayContaining(['modules.registry.apiKeys.nzhts',
      'modules.registry.oauth.nzhts.clientSecret', 'email.password', 'auth.sessionSecret']));
    for (const secret of ['12345678', '98765', '4242', 's3cr3t']) {
      expect(text).not.toContain(secret);
    }
    expect(report.errors.find(e => e.where === 'email.password').message).toBe('must be a string, not a number (not shown)');
    expect(report.errors.find(e => e.where === 'auth.sessionSecret').message).toBe('must be a string, not a list');
    // an object where a list belongs is said to be one, not shown (it could hold a secret)
    const list = check({ modules: { registry: { enabled: true, oauth: [{ clientSecret: 'hidden-value' }] } } });
    expect(list.errors.map(e => e.message).join('\n')).not.toContain('hidden-value');
  });

  test('a required setting', () => {
    const report = check({ modules: { tx: { enabled: true, endpoints: [{ fhirVersion: '4.0' }] } } });
    expect(where(report.errors)).toEqual(expect.arrayContaining(['modules.tx.librarySource', 'modules.tx.endpoints[0].path']));
  });

  test('the tx module needs the administrator\'s email address', () => {
    const rest = txConfig();
    delete rest.server;
    expect(where(check(rest).errors)).toEqual(['server.administratorEmail']);
    expect(where(check({ ...rest, server: { administratorEmail: 'nobody' } }).errors)).toEqual(['server.administratorEmail']);
    expect(check(txConfig()).errors).toEqual([]);
    expect(check(txConfig({ specialCodeSystems: ['http://example.org/cs'] })).errors).toEqual([]);
    expect(where(check(txConfig({ specialCodeSystems: 'http://example.org/cs' })).errors)).toEqual(['modules.tx.specialCodeSystems']);
  });

  test('a replaced setting is an error that names its replacement', () => {
    const report = check(txConfig({ ecosystemResolution: true }));
    expect(report.errors[0].where).toBe('modules.tx.ecosystemResolution');
    expect(report.errors[0].message).toContain('modules.tx.ecosystem');
  });

  test('a setting the server makes itself can\'t be in the file', () => {
    const report = check(txConfig({ clusterRole: 'master', vsacCfg: { apiKey: 'k', cluster: 'leader' } }));
    expect(where(report.errors).sort()).toEqual(['modules.tx.clusterRole', 'modules.tx.vsacCfg.cluster']);
  });

  test('vsacCfg needs an apiKey, unless enabled is false', () => {
    expect(where(check(txConfig({ vsacCfg: { baseUrl: 'https://cts.nlm.nih.gov/fhir' } })).errors)).toEqual(['modules.tx.vsacCfg.apiKey']);
    expect(check(txConfig({ vsacCfg: { apiKey: 'k' } })).errors).toEqual([]);
    expect(check(txConfig({ vsacCfg: { enabled: false } })).errors).toEqual([]);
    expect(check(txConfig({ vsacCfg: { enabled: true, apiKey: 'k' } })).errors).toEqual([]);
    expect(where(check(txConfig({ vsacCfg: { enabled: 'false' } })).errors).sort())
      .toEqual(['modules.tx.vsacCfg.apiKey', 'modules.tx.vsacCfg.enabled']);
  });

  test('the ecosystem block is checked as the tx module checks it', () => {
    const report = check(txConfig({ ecosystem: { use: 'yes', excludedServer: [] } }));
    expect(report.errors[0].message).toBe('use must be true or false, not "yes"');
    expect(report.warnings[0].message).toContain('did you mean excludedServers?');
  });

  test('the expansion limits go together', () => {
    expect(where(check(txConfig({ externalLimit: 200000 })).errors)).toEqual(['modules.tx.externalLimit']);
    expect(where(check(txConfig({ internalLimit: 5000, walkLimit: 4000, externalLimit: 100 })).errors)).toEqual(['modules.tx.walkLimit']);
    expect(check(txConfig({ internalLimit: 5000 })).errors).toEqual([]);
  });

  test('the library: missing', () => {
    const report = check(txConfig({ librarySource: path.join(tmp, 'none.yml') }));
    expect(report.errors[0].message).toContain('doesn\'t exist');
  });

  test('the library: its sources', () => {
    const file = library('base:\n  url: https://example.org\nsources:\n  - internal:lang\n  - nope:x\n  - npm:a=tho\n  - npm:b=tho\n  - npm:c=bad_prefix!\n  - folder:no/such/folder\n  - nocolon\n');
    const report = check(txConfig({ librarySource: file }));
    const messages = report.errors.map(e => e.message);
    expect(messages).toEqual(expect.arrayContaining([
      expect.stringContaining('\'nope\' is not a source type'),
      expect.stringContaining('the id prefix \'tho\' is also given for \'npm:a=tho\''),
      expect.stringContaining('doesn\'t exist'),
      expect.stringContaining('a source is type:details')
    ]));
    expect(report.errors.length).toBe(5);
  });

  test('the library: ? marks a terminology file used only when named; not with !, nor on sources of resources', () => {
    expect(check(txConfig({ librarySource: library('base:\n  url: https://example.org\nsources:\n  - omop:omop-20260829.db\n  - omop?:omop-20260829-test.db\n') })).errors).toEqual([]);
    const report = check(txConfig({ librarySource: library('base:\n  url: https://example.org\nsources:\n  - omop!?:omop-test.db\n  - npm?:hl7.terminology\n  - internal?:lang\n') }));
    expect(report.errors.map(e => e.message)).toEqual([
      'a source is either the default (!) or used only when named (?), not both',
      expect.stringContaining('? (used only when named) applies to a source that loads a code system version (a terminology file), not to npm:'),
      expect.stringContaining('not to internal:')
    ]);
  });

  test('the library: the classic cpt: source is retired, and the error says what to use', () => {
    const report = check(txConfig({ librarySource: library('base:\n  url: https://example.org\nsources:\n  - cpt:cpt-2023-fragment-0.1.db\n  - cpt-v2:cpt-2027-1-fragment.db\n') }));
    expect(report.errors.map(e => e.message)).toEqual([expect.stringMatching(/^'cpt' is no longer a source type: .*cpt-v2-classic/)]);
  });

  test('the library: snomed, loinc and rxnorm are the same source types as snomed-v2, loinc-v2 and rxnorm-v2', () => {
    const report = check(txConfig({ librarySource: library('base:\n  url: https://example.org\nsources:\n  - rxnorm:rxnorm-11022026-v2.db\n  - loinc!:Loinc_2.83-v2.db\n  - snomed:sct_intl-v2.db\n  - snomed-v2:sct_us-v2.db\n') }));
    expect(report.errors).toEqual([]);
  });

  test('the library: a file in the terminology cache that isn\'t a sqlite-v2 terminology file (a classic file) is an error, saying how to replace it', () => {
    const cache = path.join(tmp, 'terminology-cache');
    fs.mkdirSync(cache, { recursive: true });
    // a classic SNOMED CT .cache is not an SQLite database; a classic LOINC database is one, without the format
    fs.writeFileSync(path.join(cache, 'sct_classic.cache'), Buffer.from('not an sqlite database, at some length, so that it is read as a file'.repeat(40)));
    const Database = require('../../../library/sql/better-sqlite3');
    const db = new Database(path.join(cache, 'loinc-classic.db'));
    db.exec('CREATE TABLE Codes (CodeKey INTEGER PRIMARY KEY, Code TEXT)');
    db.close();
    const report = check(txConfig({ librarySource: library('base:\n  url: https://example.org\nsources:\n  - snomed:sct_classic.cache\n  - loinc!:loinc-classic.db=loinc\n  - rxnorm:not-downloaded-yet.db\n  - sqlite-v2:loinc-classic.db\n') }));
    const messages = report.errors.map(e => e.message);
    expect(messages).toEqual([
      expect.stringMatching(/sct_classic\.cache is not a sqlite-v2 terminology file.*classic format.*tx-import snomed-v2/),
      expect.stringMatching(/loinc-classic\.db is not a sqlite-v2 terminology file.*classic format.*tx-import loinc-v2/),
      // (no classic format for a plain sqlite-v2 source: just what's wrong)
      expect.stringMatching(/loinc-classic\.db is not a sqlite-v2 terminology file/)
    ]);
    expect(messages[2]).not.toContain('classic format');
  });

  test('the library: a file in the terminology cache whose download didn\'t finish is not checked (it is downloaded again at start-up)', () => {
    const cache = path.join(tmp, 'terminology-cache');
    fs.mkdirSync(cache, { recursive: true });
    fs.writeFileSync(path.join(cache, 'omop-partial.db'), Buffer.from('the first part of a download'.repeat(40)));
    const config = txConfig({ librarySource: library('base:\n  url: https://example.org\nsources:\n  - omop:omop-partial.db\n') });
    expect(check(config).errors.map(e => e.message)).toEqual([expect.stringContaining('omop-partial.db')]);
    fs.writeFileSync(path.join(cache, 'omop-partial.db.downloading'), 'x');
    expect(check(config).errors).toEqual([]);
  });

  test('the library: sqlite-v2, ndc-v2, unii-v2, and cpt-v2 source types are accepted', () => {
    const report = check(txConfig({ librarySource: library('base:\n  url: https://example.org\nsources:\n  - sqlite-v2:omop.db\n  - ndc-v2!:ndc.db\n  - unii-v2:unii.db\n  - cpt-v2:cpt.db\n') }));
    expect(report.errors).toEqual([]);
  });

  test('the library: no base url, and YAML that doesn\'t parse', () => {
    expect(check(txConfig({ librarySource: library('sources:\n  - internal:lang\n') })).errors[0].message).toContain('no base: url:');
    expect(check(txConfig({ librarySource: library('base: [\n') })).errors[0].message).toContain('can\'t be read');
  });

  test('two endpoints with one path', () => {
    const report = check(txConfig({ endpoints: [{ path: '/r4', fhirVersion: '4.0' }, { path: '/r4/', fhirVersion: '4.0' }] }));
    expect(report.errors[0].message).toContain('given twice');
  });

  test('the data folder: one that isn\'t there yet is made by the server', () => {
    const report = checkParsedConfig({}, { dataDir: path.join(tmp, 'data'), environment: false });
    expect(report.ok).toBe(true);
    expect(report.notes.map(n => n.message)).toEqual(expect.arrayContaining([expect.stringContaining('the server will make it')]));
    expect(fs.existsSync(path.join(tmp, 'data'))).toBe(false);
  });

  test('the data folder: a file is not a folder', () => {
    const file = path.join(tmp, 'data');
    fs.writeFileSync(file, '');
    expect(checkParsedConfig({}, { dataDir: file, environment: false }).errors[0].message).toContain('is not a folder');
  });

  test('a daily report with no email', () => {
    expect(check({ dailyReport: { enabled: true, to: 'ops@example.org' } }).warnings[0].where).toBe('dailyReport');
  });

  test('the report reads like nginx -t', () => {
    const report = check({ server: { port: 0 }, servr: {} });
    const text = report.format('/data/config.json');
    expect(text).toContain('fhirsmith: [error] server.port: must be at least 1, not 0');
    expect(text).toContain('fhirsmith: [warn] servr: ');
    expect(text.split('\n').pop()).toBe('fhirsmith: the configuration file /data/config.json test failed (1 error, 1 warning)');
  });
});

describe('runCheck', () => {
  function run(config, argv = ['--check'], options = {}) {
    if (config !== undefined) {
      fs.writeFileSync(path.join(tmp, 'config.json'), typeof config === 'string' ? config : JSON.stringify(config));
    }
    let text = '';
    const code = runCheck(argv, { FHIRSMITH_DATA_DIR: tmp }, { out: (t) => { text += t; }, ...options });
    return { code, text };
  }

  test('no config.json', () => {
    const { code, text } = run(undefined);
    expect(code).toBe(1);
    expect(text).toContain('config.json: doesn\'t exist');
  });

  test('a failed check is added to the server log, when the log folder is there', () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const logFile = path.join(tmp, 'logs', `server-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.log`);
    fs.rmSync(path.join(tmp, 'logs'), { recursive: true, force: true });
    // no log folder: none is made
    expect(run({ server: { port: 0 }, servr: {} }).code).toBe(1);
    expect(fs.existsSync(path.join(tmp, 'logs'))).toBe(false);
    fs.mkdirSync(path.join(tmp, 'logs'));
    // a check that passes logs nothing
    run({ server: { port: 3000 } });
    const before = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : '';
    expect(before).not.toContain('--check');
    expect(run({ server: { port: 0 }, servr: {} }).code).toBe(1);
    const lines = fs.readFileSync(logFile, 'utf8').substring(before.length).split('\n').filter(l => l);
    expect(lines.some(l => /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{3} error {3}Configuration: server\.port: must be at least 1, not 0$/.test(l))).toBe(true);
    expect(lines.some(l => l.includes(' warn    Configuration: servr: '))).toBe(true);
    expect(lines[lines.length - 1]).toContain('server.js --check of');
    expect(lines[lines.length - 1]).toContain('this is why the server didn\'t start');
    // log: false
    const size = fs.statSync(logFile).size;
    run({ server: { port: 0 } }, ['--check'], { log: false });
    expect(fs.statSync(logFile).size).toBe(size);
  });

  test('config.json that isn\'t JSON', () => {
    const { code, text } = run('{ "server": ');
    expect(code).toBe(1);
    expect(text).toContain('test failed');
  });

  test('a MySQL database\'s ssl: true, or the files and verifyHostname', () => {
    const db = (ssl) => check({ modules: { rest: { enabled: true, endpoints: [{ path: '/fhir/r4',
      database: { type: 'mysql', host: 'db', database: 'r4', user: 'u', passwordEnv: 'P', ssl } }] } } });
    const at = 'modules.rest.endpoints[0].database.ssl';
    for (const fine of [true, { caFile: '/k/ca.pem', verifyHostname: false }, { caFile: '/k/ca.pem', certFile: '/k/c.pem', keyFile: '/k/k.pem' }]) {
      const r = db(fine);
      expect(where(r.errors).filter(w => w.startsWith(at))).toEqual([]);
      expect(where(r.warnings).filter(w => w.startsWith(at))).toEqual([]);
    }
    expect(where(db('yes').errors)).toContain(at);
    expect(where(db({ caFile: '/k/ca.pem', verify: false }).warnings)).toContain(`${at}.verify`);
  });

  test('modules.rest: an endpoint\'s authorization scripts', () => {
    const rest = (authorization) => check({ modules: { rest: { enabled: true, endpoints: [{ path: '/fhir/r4', database: { type: 'sqlite', file: 'rest/r4.db' }, authorization }] } } });
    const at = 'modules.rest.endpoints[0].authorization';
    fs.mkdirSync(path.join(tmp, 'rest', 'authorization'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'rest', 'authorization', 'rules.js'), 'module.exports = { read: () => "pass" };');
    const fine = rest({ scripts: ['rules.js'], default: 'deny', timeoutMs: 50, track: true });
    expect(where(fine.errors).filter(w => w.startsWith(at))).toEqual([]);
    expect(where(fine.warnings).filter(w => w.startsWith(at))).toEqual([]);
    // a locked endpoint: said, not refused
    const locked = rest({ default: 'deny' });
    expect(locked.warnings.find(w => w.where === at).message).toContain('only administrators');
    expect(where(rest({ scripts: ['rules.js'] }).errors)).toContain(`${at}.default`);
    expect(where(rest({ scripts: ['gone.js'], default: 'allow' }).errors)).toContain(`${at}.scripts[0]`);
    expect(where(rest({ scripts: ['../rules.js'], default: 'allow' }).errors)).toContain(`${at}.scripts`);
    expect(where(rest({ default: 'allow', timeoutMs: 0, tracking: true }).errors)).toContain(`${at}.timeoutMs`);
  });

  test('with a role, what the role makes of it', () => {
    const config = txConfig();
    const { text } = run(config, ['--check', '--role=tx-worker']);
    expect(text).toContain('[error] role: A tx-worker needs its own instance code');
    expect(run(config, ['--check', '--role=master', '--instance-code=m0']).text).toContain('[info] role: master (instance code m0)');
  });

  test('the cluster: the launcher\'s settings, and each process', () => {
    const { loadSettings } = require('../../../cluster');
    const config = txConfig({ instanceCode: 'm0' });
    config.server = { port: 3000 };
    const ok = run(config, ['--check', '--workers=2'], { cluster: true, loadSettings });
    expect(ok.text).toContain('[info] cluster: the launcher listens on port 3000; the master on 127.0.0.1:3001, 2 tx-workers on 3002-3003');
    const bad = run(config, ['--check', '--workers=x'], { cluster: true, loadSettings });
    expect(bad.code).toBe(1);
    expect(bad.text).toContain('[error] cluster: the number of workers');
    config.modules.tx.instanceCode = 'tx1';
    expect(run(config, ['--check', '--workers=2'], { cluster: true, loadSettings }).text).toContain('is also the code of a worker');
  });
});
