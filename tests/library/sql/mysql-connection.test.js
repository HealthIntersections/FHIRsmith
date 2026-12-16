// library/sql/mysql-connection.js: the mysql2 options for a FHIRsmith MySQL database setting (mysql.md)

const { mysqlConnectionOptions } = require('../../../library/sql/mysql-connection');

const files = { '/k/ca.pem': 'CA', '/k/client-cert.pem': 'CERT', '/k/client-key.pem': 'KEY', '/k/public_key.pem': 'PUB' };
const read = (f) => {
  if (!(f in files)) {
    throw new Error(`ENOENT ${f}`);
  }
  return files[f];
};
const opts = (cfg) => mysqlConnectionOptions(cfg, read);

describe('mysqlConnectionOptions', () => {
  test('TCP by default, to localhost:3306; a socket instead of host and port', () => {
    expect(opts({})).toEqual({ host: 'localhost', port: 3306 });
    expect(opts({ host: 'db', port: 3307 })).toEqual({ host: 'db', port: 3307 });
    expect(opts({ socketPath: '/run/mysqld.sock', host: 'db' })).toEqual({ socketPath: '/run/mysqld.sock' });
  });

  test('a pinned public key, or permission to fetch it', () => {
    expect(opts({ host: 'db', serverPublicKeyFile: '/k/public_key.pem' }).serverPublicKey).toBe('PUB');
    expect(opts({ host: 'db', allowPublicKeyRetrieval: true }).allowPublicKeyRetrieval).toBe(true);
    expect(opts({ host: 'db', allowPublicKeyRetrieval: false })).not.toHaveProperty('allowPublicKeyRetrieval');
  });

  test('ssl: true checks the certificate and the host name, against the system CAs', () => {
    expect(opts({ host: 'db', ssl: true }).ssl).toEqual({ rejectUnauthorized: true, verifyIdentity: true });
    expect(opts({ host: 'db', ssl: false })).not.toHaveProperty('ssl');
  });

  test('ssl: a CA, a client certificate, and verifyHostname false for MySQL\'s own certificates', () => {
    expect(opts({ host: 'db', ssl: { caFile: '/k/ca.pem', certFile: '/k/client-cert.pem', keyFile: '/k/client-key.pem' } }).ssl)
      .toEqual({ rejectUnauthorized: true, verifyIdentity: true, ca: 'CA', cert: 'CERT', key: 'KEY' });
    expect(opts({ host: 'db', ssl: { caFile: '/k/ca.pem', verifyHostname: false } }).ssl)
      .toEqual({ rejectUnauthorized: true, verifyIdentity: false, ca: 'CA' });
  });

  test('ssl: refused with a socket, with half a client certificate, or as anything but true or an object', () => {
    expect(() => opts({ socketPath: '/run/mysqld.sock', ssl: true })).toThrow('socketPath is already a secure channel');
    expect(() => opts({ host: 'db', ssl: { certFile: '/k/client-cert.pem' } })).toThrow('both certFile and keyFile');
    expect(() => opts({ host: 'db', ssl: 'yes' })).toThrow('ssl is true, or');
  });

  test('a missing file is an error, not a connection without it', () => {
    expect(() => opts({ host: 'db', ssl: { caFile: '/k/nope.pem' } })).toThrow('ENOENT');
  });
});
