# Connecting FHIRsmith to MySQL

Two modules keep their data in MySQL: [rest](rest/README.md) (optionally; it can use SQLite
instead) and [mappings](mappings/readme.md) (MySQL only). Both use the same `database` settings,
described here, and both connect through the [mysql2](https://www.npmjs.com/package/mysql2)
driver. These notes are for MySQL 8 and later.

* [Making the database](#making-the-database)
* [The settings](#the-settings)
* [How FHIRsmith logs in](#how-fhirsmith-logs-in) - the part that usually goes wrong
* [MySQL on the same machine: use the socket](#mysql-on-the-same-machine-use-the-socket)
* [MySQL on another machine](#mysql-on-another-machine)
  * [TLS](#tls)
  * [Without TLS: pin the server's key](#without-tls-pin-the-servers-key)
* [Troubleshooting](#troubleshooting)

## Making the database

Each database must exist before FHIRsmith starts, in `utf8mb4`, with a user that can create and
change tables in it. FHIRsmith makes its own tables, and brings them up to date when a new
version needs it. Two rest endpoints can't share a database, and the mappings module needs one of
its own.

```sql
CREATE DATABASE fhir_r5 CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'fhirsmith'@'localhost' IDENTIFIED BY '...';
GRANT ALL PRIVILEGES ON fhir_r5.* TO 'fhirsmith'@'localhost';
```

`'fhirsmith'@'localhost'` is the user for connections over the socket, or over TCP from the
same machine. For connections from other machines, create the user for the hosts it connects
from, e.g. `'fhirsmith'@'10.0.0.%'`.

## The settings

```json
"database": {
  "type": "mysql",
  "socketPath": "/var/run/mysqld/mysqld.sock",
  "database": "fhir_r5",
  "user": "fhirsmith",
  "passwordEnv": "FHIR_R5_DB_PASSWORD",
  "connections": 10
}
```

| Setting | |
|---|---|
| `type` | `mysql` (for rest; optional for mappings, which only uses MySQL). |
| `socketPath` | The MySQL server's Unix socket. Use this when MySQL is on the same machine (see below). When it is given, `host` and `port` are ignored. |
| `host`, `port` | Where the MySQL server is, over TCP. Default `localhost` and `3306`. |
| `database` | The database (it must exist). |
| `user` | The MySQL user. |
| `passwordEnv` | The name of an environment variable that holds the password. |
| `passwordFile` | Or: a file that holds the password (one line; a final newline is ignored). Make it readable only by the user FHIRsmith runs as. |
| `ssl` | Over TCP: connect with TLS. `true`, or `{ "caFile", "certFile", "keyFile", "verifyHostname" }` (see [TLS](#tls)). Not with `socketPath`. |
| `serverPublicKeyFile` | Over TCP without TLS: a file holding the MySQL server's RSA public key (see below). |
| `allowPublicKeyRetrieval` | Over TCP without TLS: `true` to let the driver ask the server for its RSA public key instead (see below). |
| `connections` | The size of the connection pool, in each FHIRsmith process. Default 10. |

The password never goes in config.json: a `password` setting is refused at start-up.

## How FHIRsmith logs in

MySQL 8 creates users with the `caching_sha2_password` authentication plugin by default.
Logging in with it takes one of two paths:

* **The fast path.** The server keeps a cache of users who have logged in successfully since it
  started. If the user is in the cache, the login is a challenge and response, and needs nothing
  more.
* **Full authentication.** If the user isn't in the cache (the first login after MySQL starts,
  or after the user's password is changed, or after `FLUSH PRIVILEGES`), the client has to send
  the password itself. It does that only over a secure channel (TLS or a Unix socket), or
  encrypted with the server's RSA public key.

Over plain TCP, the client needs the server's public key. It could ask the server for it, but
anyone who can tamper with the connection could then hand it their own key and read the
password. Since version 3.26, mysql2 refuses to ask unless told it may. Without the socket, a
pinned key or that permission, full authentication fails with:

> Server requested authentication using caching_sha2_password, which needs the server's RSA
> public key. ... it is disabled by default.

(error code `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`). Because the fast path doesn't need the key, this
can go unnoticed: FHIRsmith works while MySQL's cache is warm, then every new connection fails
after MySQL restarts. The rest module's background jobs (maintenance, search cleanup, closure,
package loads, value set membership, async requests) all report it on the home page.

There are four ways to give the client what it needs. In order of preference:

1. **`socketPath`**, when MySQL is on the same machine. A Unix socket counts as a secure channel,
   so the password can be sent as it is, and there's no key to manage.
2. **`ssl`**, when MySQL is on another machine. TLS is a secure channel too, and it protects all
   the data, not just the password.
3. **`serverPublicKeyFile`**, when MySQL is on another machine and TLS isn't available. The
   client encrypts the password with a key it already trusts, and never asks the server for one.
   Everything else crosses the network unencrypted.
4. **`allowPublicKeyRetrieval: true`**, only when nothing can tamper with the network between
   FHIRsmith and MySQL (the same machine over `127.0.0.1`, a private network you control). This
   is how MySQL clients behaved before the change.

Users made with the older `mysql_native_password` plugin don't need any of these, but MySQL 8.4
turns that plugin off by default and MySQL 9 removes it: don't rely on it.

## MySQL on the same machine: use the socket

Ask MySQL where its socket is:

```sh
mysql -u root -p -e "SELECT @@socket"
```

Common places are `/var/run/mysqld/mysqld.sock` (Debian, Ubuntu), `/var/lib/mysql/mysql.sock`
(Red Hat, Fedora) and `/tmp/mysql.sock` (macOS with Homebrew). Put that path in `socketPath`,
and leave out `host` and `port`.

FHIRsmith must be able to reach the socket:

* The user FHIRsmith runs as needs to be able to open the socket file and the folders above it.
  MySQL's own packages usually make it open to everyone; check with `ls -l` on the path.
* A systemd unit with `PrivateTmp=true` has its own `/tmp`, so it can't see a socket in `/tmp`.
  Use one of the other locations (MySQL's `socket` setting), or turn `PrivateTmp` off.
* In Docker, the socket is only reachable if MySQL's socket folder is mounted into FHIRsmith's
  container. If it isn't, connect over TCP with `serverPublicKeyFile`.

Connect as the same user from the command line to check that the user and password work over the
socket:

```sh
mysql --socket=/var/run/mysqld/mysqld.sock -u fhirsmith -p fhir_r5
```

## MySQL on another machine

Connect over TCP with `host` and `port`, and use TLS if you can.

### TLS

```json
"database": {
  "type": "mysql",
  "host": "db.example.org",
  "database": "fhir_r5",
  "user": "fhirsmith",
  "passwordEnv": "FHIR_R5_DB_PASSWORD",
  "ssl": { "caFile": "/etc/fhirsmith/mysql-ca.pem" }
}
```

| `ssl` setting | |
|---|---|
| `true` | TLS, with the server's certificate checked against the system's trusted CAs. For a server with a certificate from a public CA. |
| `caFile` | The CA certificate (PEM) the server's certificate must be issued by, instead of the system's CAs. |
| `certFile`, `keyFile` | A client certificate and its key (PEM), for a MySQL user made with `REQUIRE X509` or `REQUIRE SUBJECT`. Both or neither. The key file must be readable only by the user FHIRsmith runs as. |
| `verifyHostname` | Default `true`: the certificate must be issued for `host`. `false` for MySQL's auto-generated certificates (below). |

The server's certificate is always checked: there's no setting to accept any certificate.
With `verifyHostname` true, `host` must be a name the certificate is issued for (in its subject
alternative names), not an IP address that isn't in it.

**MySQL's own certificates.** MySQL makes a CA and a server certificate in its data folder when
it first starts (`ca.pem`, `server-cert.pem`), and turns TLS on with them. They name no host, so:

1. Copy `ca.pem` from the server's data folder (`SELECT @@datadir`, or the `ssl_ca` setting) to
   the FHIRsmith machine, and point `caFile` at it. It isn't secret.
2. Set `verifyHostname` to `false`. The certificate is still checked against that CA, which only
   this MySQL server has the key for, so a man in the middle can't present one that passes.
3. If the data folder is ever made again, copy the new `ca.pem` across.

For a server with a certificate for its host name (from your own CA, or a public one), leave
`verifyHostname` on.

**Making the server insist on TLS.** FHIRsmith uses TLS whenever `ssl` is set, but a server that
also accepts plain connections would accept a misconfigured client. Require it for the user:

```sql
ALTER USER 'fhirsmith'@'10.0.0.%' REQUIRE SSL;
```

or for everyone, with `require_secure_transport = ON` in the server's configuration (socket
connections are still allowed).

With TLS, `serverPublicKeyFile` and `allowPublicKeyRetrieval` aren't needed.

Check that the user can connect with TLS and that the certificate checks out, from the
FHIRsmith machine:

```sh
mysql -h db.example.org -u fhirsmith -p --ssl-mode=VERIFY_CA --ssl-ca=/etc/fhirsmith/mysql-ca.pem fhir_r5
```

(`--ssl-mode=VERIFY_IDENTITY` for `verifyHostname` true; `\s` in the client shows the cipher in
use.)

### Without TLS: pin the server's key

If the server doesn't offer TLS, pin its public key instead:

1. Get the key from the MySQL server. It is in `public_key.pem` in the server's data folder (or
   wherever its `caching_sha2_password_public_key_path` setting says), or ask the server:

   ```sql
   SHOW STATUS LIKE 'Caching_sha2_password_rsa_public_key';
   ```

   Ask over a connection you trust (on the server itself), not over the network you're worried
   about.
2. Save it, from `-----BEGIN PUBLIC KEY-----` to `-----END PUBLIC KEY-----`, in a file on the
   FHIRsmith machine, and point `serverPublicKeyFile` at it. The key isn't secret.
3. If the MySQL server's keys are ever regenerated (a new data folder, or new key files), copy the
   new key across: until then, full authentication fails.

The key protects only the password. Everything else (the FHIR resources, search parameters, user
data) crosses the network unencrypted. Keep the connection on a private network, or tunnel it
(SSH, WireGuard), or use TLS.

Under the cluster ([cluster.md](cluster.md)), every process opens its own pool of
`connections` connections, so the MySQL server's `max_connections` must allow for
(number of processes) × (connections) for each database, plus some to spare.

## Troubleshooting

| Error | Cause and fix |
|---|---|
| `Server requested authentication using caching_sha2_password, which needs the server's RSA public key` | Connecting over TCP without a pinned key. Use `socketPath`, `serverPublicKeyFile` or `allowPublicKeyRetrieval` (see [How FHIRsmith logs in](#how-fhirsmith-logs-in)). |
| `self-signed certificate in certificate chain`, `unable to verify the first certificate`, `unable to get local issuer certificate` | The server's certificate isn't issued by the `caFile` CA (or a system CA, with `ssl: true`). For MySQL's own certificates, `caFile` must be that server's `ca.pem`. |
| `Hostname/IP does not match certificate's altnames` | The certificate isn't for `host`. Connect by a name it is for, or, for MySQL's own certificates, set `verifyHostname` to `false`. |
| `Server does not support secure connection` | `ssl` is set but the server has TLS turned off (`have_ssl` is `DISABLED`). |
| `Connections using insecure transport are prohibited` | The server requires TLS (`require_secure_transport`) and `ssl` isn't set. |
| `connect ENOENT /var/run/mysqld/mysqld.sock` | `socketPath` is wrong, or not visible to FHIRsmith (`PrivateTmp`, Docker). |
| `connect EACCES ...sock` | The user FHIRsmith runs as can't open the socket. |
| `connect ECONNREFUSED` | Nothing listening at `host`:`port`. MySQL may be down, listening only on the socket (`skip-networking`), or bound to another address (`bind-address`). |
| `Access denied for user 'fhirsmith'@'...'` | Wrong password, or no user for the host MySQL sees the connection coming from. Over the socket that host is `localhost`. |
| `The database password environment variable ... is not set` | `passwordEnv` names a variable that isn't in FHIRsmith's environment. Under systemd, set it with `Environment=` or `EnvironmentFile=` in the unit. |
| `Too many connections` | `max_connections` is too low for the processes × `connections` (see above). |
