# ![🔥](static/FHIRsmith64.png) FHIRsmith - FHIR Server toolkit

This server provides a set of server-side services that are useful for the FHIR Community. Each is a module, turned on and configured in `config.json`. The modules share [one login system](library/security/auth/README.md): users log in with a password or GitHub, software uses API tokens, and the server's administrators give users the modules' roles. The modules are at different stages, and stability varies between them: a module in production can still be changing in places (and the terminology server's behaviour follows decisions about its content - ICD-11, SNOMED CT - as they are made).

## In general production

* [REST](rest/README.md) (`rest`) - database-backed FHIR RESTful servers (SQLite or MySQL): the interactions, search, batch and transaction, AuditEvents, each endpoint configured on its own
* [Terminology server](tx/README.md) (`tx`) - the reference terminology server for the FHIR community and the terminology ecosystem (as running on [tx.fhir.org](http://tx.fhir.org/r4))
* [TX Registry](registry/documentation/readme.md) (`registry`) - **Terminology System Registry** as [described by the terminology ecosystem specification](https://build.fhir.org/ig/HL7/fhir-tx-ecosystem-ig) (as running at http://ecosystem.hl7.org/tx-reg). Its API is described by an OpenAPI 3.1 spec at `/tx-reg/openapi.json` (and `.yaml`), with a browsable reference at `/tx-reg/openapi`
* [Package server](packages/readme.md) (`packages`) - **NPM-style FHIR package registry** with search, versioning, and downloads, consistent with the FHIR NPM Specification (as running at http://packages2.fhir.org/packages). Its API is described by an OpenAPI 3.1 spec at `/packages/openapi.json` (and `.yaml`), with a browsable reference at `/packages/openapi`
* [Testing](testing/readme.md) (`testing`) - **TestReport repository**: receives FHIR TestReports from TxTester and other test tools, with a FHIR API and web pages (as running at https://npm.fhir.org/testing). Its API is described by an OpenAPI 3.1 spec at `/testing/openapi.json` (and `.yaml`), with a browsable reference at `/testing/openapi`
* [Tester](tester/README.md) (`tester`) - **Test Engine**: Runs tests against nominated servers.
* [IPS](ips/readme.md) (`ips`) - collections of International Patient Summary documents, each with its own FHIR endpoint, processing (validation, terminology checks, translation, narrative, clinical profiles) and web pages
* XIG server (`xig`) - **Comprehensive FHIR IG analytics** with resource breakdowns by version, authority, and realm (as running at http://packages2.fhir.org/packages)
* [SHL Server](shl/readme.md) (`shl`) - SHL/VHL support services (running on [healthintersections.com.au](http://www.healthintersections.com.au), supporting the ICVP demo and the Patient Document Generator)

## Specific services to support FHIR Product Management

* VCL (`vcl`) - **Parse VCL expressions** into FHIR ValueSet resources (as running at http://fhir.org/vcl)
* Publisher (`publisher`) - FHIR publishing services (as running at [healthintersections.com.au](http://www.healthintersections.com.au/publisher))
* [Extension tracker](extension-tracker/readme.md) (`ext-tracker`) - tracks extensions, profiles and extension usage across FHIR Implementation Guides, from data the IG Publisher submits
* [Server tracker](tracker/readme.md) (`tracker`) - lists the FHIRsmith servers that are running, from what they post (as running at https://www.healthintersections.com.au/tracker)
* [Folder](folder/readme.md) (`folder`) - serves static files from one or more directories, with optional authenticated upload

## Planned

* R4/R6 interconverter

## Open Areas of Work 

* more efficient CodeSystem implementations 
* more work on internationalization of IPS documents and the IPS repository generally

## Summary Statement

* Maintainers: Grahame Grieve, Italo Macêdo, Josh Mandel, Jose Costa Teixeira
* Issues / Discussion: Use github issues
* License: BSD-3-Clause (see [LICENSE](LICENSE))
* Contribution Policy: Make PRs. PRs have to pass all the tests
* Security Information: See [security.md](security.md)
* MySQL (for the rest and mappings modules): See [mysql.md](mysql.md)
* Every FHIRsmith server posts its version, host name, modules, request rate and count, whether it is a cluster, whether npm audit has found known vulnerabilities, and its administrator's email address (solely so we can contact you about operational or security problems) to the [server tracker](tracker/readme.md) once a day, unless its configuration says not to: see [Server tracker](CONFIGURATION.md#server-tracker)

## Build Status
![CI Build](https://github.com/HealthIntersections/fhirsmith/actions/workflows/ci.yml/badge.svg)
[![Release](https://img.shields.io/github/v/release/HealthIntersections/fhirsmith?include_prereleases)](https://github.com/HealthIntersections/fhirsmith/releases)
[![Docker](https://img.shields.io/badge/docker-ghcr.io-blue)](https://github.com/HealthIntersections/fhirsmith/pkgs/container/fhirsmith)

Note: In production, this server always runs behind an nginx reverse proxy, so there's no
in-build support for SSL, rate limiting etc. See [nginx.md](nginx.md) for how to configure it.

## Quick Start

There are 5 executable programs:
* the server (`node server`)
* the cluster server (`node cluster`) - for high performance uses (see [cluster.md](cluster.md))
* the terminology importer (`node --max-old-space-size=8192 tx/importers/tx-import XXX`) - see [Doco](tx/importers/readme.md)
* the test cases (`npm test`)
* the test cases generater (`node tx/tests/testcases-generator.js`)

Unless you're developing, you only need the first three

FHIRsmith is open source - see below, and you're welcome to use it for any kind of use. Note,
though, that if you support FHIRsmith commercially as part of a managed service or product, 
and you seek support for your implementation from the project team, you are required to be a
Commercial Partner of HL7 - consult [The FHIR Product Director](mailto:fhir-director@hl7.org).

### Quick Start

* Install FHIRSmith (using docker, or an NPM release, or just get the code by git)
* Figure out the data directory
* Provide a configuration to tell the server what to run (see [CONFIGURATION.md](CONFIGURATION.md), or use a [prebuilt configuration](configurations/readme.md))
* Run the server

For further details of these steps, read on

### Data Directory

The server separates code from runtime data. All databases, caches, logs, and downloaded
files are stored in a single data directory. The location is determined by:

1. The `FHIRSMITH_DATA_DIR` environment variable (if set)
2. Otherwise, defaults to `./data` relative to the working directory (development set up)

The data directory contains (depending on which modules are in use):
* `config.json` — server and module configuration
* `logs/` — server and nginx log files
* `terminology-cache/` — downloaded terminology packages and FHIR packages
* `packages/` — package server database
* `xig/` — XIG database
* `shl/` — SHL databases and certificates
* `registry/` — registry crawler data
* `publisher/` — publisher database and build workspace

During development with a cloned repository, the data directory defaults to `[root]/data`
(the test cases require this setup). When deployed via Docker or npm, the data directory
is provided by the host — see Deployment below.

### Prerequisites
- Node.js 24 or later
- NPM or Yarn
- Java 17+ (for FHIR validator, also for the test cases)

### Installation

These instructions are for Development. For deployment, see below.

```bash
# Clone the repository
git clone https://github.com/HealthIntersections/FHIRsmith
cd FHIRsmith

# Install dependencies
npm install

# Create required directories
mkdir -p data data/logs

# Copy example configuration
cp config-template.json data/config.json

# Edit configuration: every module is off until you set "enabled": true (comments are allowed)
nano data/config.json
```

### Configuration

The server reads `config.json` from the data directory. See [CONFIGURATION.md](CONFIGURATION.md)
for the server settings (port, body size, logging, email and the daily report), the environment
variables, and where each module's own settings are documented.

To check the configuration without starting the server: `npm run check` (`node server.js --check`).
See [Checking the configuration](CONFIGURATION.md#checking-the-configuration).

### Start the Server

```bash
# Development mode
npm run dev

# Production mode
npm start
```

The server will be available at `http://localhost:{port}` using the port specified in the config.
In the production servers listed above, the server should always sit behind an NGINX server which manages
SSL, security, rate limiting etc. See [nginx.md](nginx.md) for configuration advice, including
running several servers behind one front door. To use more than one CPU core for terminology on
one machine, see [cluster.md](cluster.md): a master and several tx workers, behind nginx. To run
the terminology server on a network with no internet access (with a FHIR package server inside
the network, or the packages copied into its cache), see [AIRGAPPED.md](AIRGAPPED.md).

### Running under Bun

The server also runs under [Bun](https://bun.com) (1.4 or later, for `node:sqlite`), and the
test cases pass against it:

```bash
bun --expose-gc server.js
```

Node.js is what the production servers run and what releases are tested on. Under Bun:

* Bun loads a `.env` file in the current directory without being asked; Node doesn't.
* Set `NODE_ENV` yourself: the default is worked out from Node's `--watch` flag.
* Node's V8 flags (`--max-old-space-size`...) don't apply, and the heap limit that the
  per-operation memory budget and the cluster status are worked out from is Bun's own figure.
* Some of the server's stability and debugging features are written for Node's V8 engine, have
  not been tested under Bun, and are not expected to work as they do under Node: the memory
  guard's recovery (the garbage collection it forces to get memory back) and the stall watchdog's
  record of the main thread's stack.

## Testing

```bash
npm test
```

`npm test` includes the HL7 terminology test cases (`tests/tx/test-cases.test.js`), which run
against a server on the library `tx/fixtures/test-cases.yml` and download its files into the
terminology cache (LOINC and SNOMED CT as sqlite-v2 files, [tx/sqlite-v2/README.md](tx/sqlite-v2/README.md)).
CI runs them as a job of their own:

```bash
npx jest tests/tx/test-cases.test.js
```

`FHIRSMITH_TX_TESTS_LIBRARY` names the library the test cases run over (default: the one in
`tx/fixtures/test-cases-setup.json`); the summary in `test-cases-summary.txt` says which it was.

## Deployment

There are three deployment options: npm global install, Docker, or clone-and-run. All three
use the `FHIRSMITH_DATA_DIR` environment variable to locate the data directory.

### npm Global Install

```bash
# Install globally (no install scripts or native build tools required)
npm install -g fhirsmith

# Create a data directory
mkdir -p /var/lib/fhirsmith
cp node_modules/fhirsmith/config-template.json /var/lib/fhirsmith/config.json
# Edit config.json as needed

# Set the data directory and run
export FHIRSMITH_DATA_DIR=/var/lib/fhirsmith
fhirsmith --check   # check the configuration
fhirsmith
```

Or run it inline:

```bash
FHIRSMITH_DATA_DIR=/var/lib/fhirsmith fhirsmith
```

For cluster mode (a master and tx-workers - see [cluster.md](cluster.md)), run `fhirsmith-cluster`
instead of `fhirsmith`.

### Docker Installation

The server is available as a Docker image. Mount a host directory as the data directory:

```bash
# Pull the latest image
docker pull ghcr.io/healthintersections/fhirsmith:latest

# Create and populate data directory on host
mkdir -p /path/to/data
cp config-template.json /path/to/data/config.json
# Edit config.json as needed

# Check the configuration (exits 0 if it's good, 1 if not)
docker run --rm -e FHIRSMITH_DATA_DIR=/app/data -v /path/to/data:/app/data \
  ghcr.io/healthintersections/fhirsmith:latest node server.js --check

# Run with data directory mounted
docker run -d --name fhirsmith \
  -p 3000:3000 \
  -e FHIRSMITH_DATA_DIR=/app/data \
  -v /path/to/data:/app/data \
  ghcr.io/healthintersections/fhirsmith:latest
```

Available tags:
- `latest`: Latest stable release
- `vX.Y.Z`: Specific version (e.g., `v1.0.0`)
- `cibuild`: Latest build from the main branch

### Clone-and-Run

```bash
git clone https://github.com/HealthIntersections/FHIRsmith
cd FHIRsmith

# Install the dependencies a server needs
npm ci --omit=dev

# Create a data directory
mkdir -p /var/lib/fhirsmith
cp config-template.json /var/lib/fhirsmith/config.json
# Edit config.json as needed

export FHIRSMITH_DATA_DIR=/var/lib/fhirsmith
npm run check   # check the configuration
npm start
```

To update: `git pull`, then `npm ci --omit=dev` again.

`npm ci` installs exactly what `package-lock.json` lists. `--omit=dev` leaves out the
devDependencies (jest, ESLint and what they bring in), which only the tests and the linter use.
A plain `npm install` works too, but installs all of those as well, and npm then warns about
install scripts in some of them (`allowScripts` in package.json says none of them need to run).
The npm global install and the Docker image never include the devDependencies.

### Windows Installation

You can install as a windows service using [windows-install.js](utilities/windows-install.js). You might need to
hack that.

## Releases

This project follows [Semantic Versioning](https://semver.org/) and uses a [CHANGELOG.md](CHANGELOG.md) file to track changes.

### What's in a Release

Each GitHub Release includes:
- **Release notes** extracted from CHANGELOG.md
- **Source code** archives (zip and tar.gz)
- **Docker images** pushed to GitHub Container Registry:
    - `ghcr.io/healthintersections/fhirsmith:latest`
    - `ghcr.io/healthintersections/fhirsmith:vX.Y.Z`
    - `ghcr.io/healthintersections/fhirsmith:X.Y.Z`
- **npm package** published to npmjs.org as [`fhirsmith`](https://www.npmjs.com/package/fhirsmith)

Release images carry OCI labels, so an image says which release it is without
having to trust the tag it was pulled under:

```bash
docker inspect --format '{{json .Config.Labels}}' ghcr.io/healthintersections/fhirsmith:latest
```

`org.opencontainers.image.version` is the release, `.revision` the commit it was
built from, and `.source` is what links the package to this repository on GHCR.

### Tracking Releases

Server administrators should follow releases: a server is only as safe as the
release it runs.

- **Email**: on the [GitHub repository](https://github.com/HealthIntersections/FHIRsmith),
  choose **Watch → Custom → Releases**. Each release is emailed with its notes (needs a GitHub account)
- **Atom feed**: `https://github.com/HealthIntersections/FHIRsmith/releases.atom` - each
  entry carries the release notes, for a feed reader or a Slack/Teams feed integration
- **The server itself**: once a day the server looks up the latest release on npm, and the
  dashboard says whether a newer one is available (this is part of the npm audit check, so
  `npmAudit.enabled = false` turns it off too)

### CI Images

Every push to main also publishes `:cibuild` and `:cibuild-<sha>` to the same
package. These are **not releases** - they are whatever was last merged. The
Docker Build workflow prunes all but the ten most recent afterwards, so they do
not bury the current release on the package page. To prune by hand (or to run
the one-off backfill of images published before that job existed), run the
**GHCR Cleanup** workflow from the Actions tab with `dry_run` on first, read the
log, then run it again with `dry_run` off.

### Creating a Release

GitHub Actions will automatically:
- Run tests
- Create a GitHub Release with notes from CHANGELOG.md
- Build and publish Docker images with appropriate tags

**Prerequisites:**
- All tests passing on main branch
- CHANGELOG.md updated with changes

**Steps:**
1. Update `CHANGELOG.md` with your changes under a new version section:
```markdown
   ## [vX.Y.Z] - YYYY-MM-DD
### Added
- New feature description
### Changed
- Change description
### Fixed
- Bug fix description
### Tx Conformance Statement
     {copy content from text-cases-summary.txt}
```
2. Update `package.json` & `package-lock.json` to the release version:

```bash
   npm version --no-git-tag-version X.Y.Z
   npm install --package-lock-only
```

   This matters more than it looks. The server reports its version from
   `package.json` (`server.js`, `tx/tx.js`) - not from the `APP_VERSION` build
   arg - so a package.json left on the previous number ships a Docker image that
   calls itself by the wrong release for good. The **Verify Version** job fails
   the release if `package.json` or `package-lock.json` disagrees with the tag.

3. Commit your changes:
```bash
   git commit -m "Prepare release vX.Y.Z"
   git push origin main:XXXXXX
```

or do it via a PR

4. Run the tx tests (`npx jest tests/tx/test-cases.test.js`), then tag and push the release:
```bash
   ./release.sh X.Y.Z
```

   `release.sh` checks that the release is ready - on `main` and pushed, the three versions in
   `package.json` and `package-lock.json` match, `CHANGELOG.md` has a dated section with the
   conformance statement, and `test-cases-report.json` passed, is from this version and is
   newer than the last code change - then submits the report to
   [npm.fhir.org](https://npm.fhir.org/testing) (set `FHIRSMITH_TESTING_TOKEN` if it needs a
   token), and only if that is accepted, tags `vX.Y.Z` and pushes the tag.

   The tx test run writes `test-cases-report.json` next to `test-cases-summary.txt` (both
   are ignored by git). The report records the version in `package.json` when the tests
   ran, so run the tx tests after step 2. To submit a report on its own (to a different
   /testing server, say): `node utilities/submit-test-report.js [-server {url}] [-token {token}]`.

5. Monitor the release:
    - Check [GitHub Actions](https://github.com/HealthIntersections/fhirsmith/actions) for the Release workflow
    - Verify the [GitHub Release](https://github.com/HealthIntersections/fhirsmith/releases) was created
    - Confirm Docker images are available at [GHCR](https://github.com/HealthIntersections/fhirsmith/pkgs/container/fhirsmith)

6. Update `package.json` to have the next release version -SNAPSHOT

**If a release fails:**
- Delete the tag: `git tag -d vX.Y.Z && git push origin :refs/tags/vX.Y.Z`
- Fix the issue
- Re-tag and push

### Creating a Release

## License

[BSD-3-Clause](LICENSE) - see also [opensource.org](https://opensource.org/license/bsd-3-clause)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## Support

- **Issues:** [GitHub Issues](repository-url/issues)
- **Documentation:** [Wiki](repository-url/wiki)
- **FHIR Community:** [chat.fhir.org](https://chat.fhir.org)