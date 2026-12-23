# Running the terminology server in an air-gapped network

This is about running the terminology module (`tx`) on its own, on a network with no internet
access, without logins. It lists everything the server reaches out to, and what to set up inside
the network in its place.

In short, you need:

1. the **FHIR packages** the library loads: from a package server inside the network (with
   `modules.tx.packageServers` pointing at it), or copied into the data directory's
   `terminology-cache` folder
2. the **terminology files** (the `.db` and `.cache` files the library names), copied into
   `terminology-cache` too
3. a **library YAML** that leaves out the sources that call outside services
4. the **server settings** that turn off what calls home

To build IGs on the same network with the IG Publisher, using this server for terminology, see the
IG Publisher's [AIRGAPPED.md](https://github.com/HL7/fhir-ig-publisher/blob/master/AIRGAPPED.md).

At this time, FHIRsmith's own package server is not appropriate for use inside an airgapped network.

The IG Publisher adds `/r3`, `/r4` or `/r5` to the server address it's given, so the tx module's
endpoint paths must end that way: with the endpoint `/tx/r4` below, the publisher is given
`-tx https://{host}/tx`.

## 1. The FHIR packages

The terminology library loads FHIR packages:

- each endpoint's FHIR core package (`hl7.fhir.r3.core`, `hl7.fhir.r4.core` or `hl7.fhir.r5.core`,
  depending on its `fhirVersion`)
- every `npm:` source in the library YAML (`npm:hl7.terminology=tho`, ...)

It gets them from a package server, `https://packages2.fhir.org/packages` unless
`modules.tx.packageServers` says otherwise, and keeps them in `terminology-cache`, in folders named
`{packageId}#{version}`. A package that is already there isn't downloaded again.

For a package loaded without a version, the server asks the package servers for the latest
version at every start. The endpoints' core packages are always loaded without one, and so is any
`npm:` source that doesn't give one. When no package server answers, the server uses the newest
version of the package that's in the cache, and logs a warning that it did. When the cache doesn't
have the package either, it can't be loaded.

So there are two ways to provide the packages:

- **A package server inside the network** (recommended). New packages and versions can be added
  to it without touching the terminology server, and the same server can serve the other FHIR
  tools on the network (the validator, the IG Publisher).
- **No package server**: copy the packages into `terminology-cache` (step 2 explains how). The
  server then tries the package servers at every start for each package loaded without a version,
  and uses the cache once that fails. A network that refuses the connection, or has no DNS for
  packages2.fhir.org, fails at once. On one that silently drops the packets, set
  `modules.tx.packageServerTimeout` (seconds, e.g. `10`): without it the server waits for the
  operating system to give up on the connection, which can be minutes, for each of those packages.

### A package server inside the network

Set `packageServers` in the tx module's configuration:

```json
"tx": {
  "enabled": true,
  "librarySource": "/opt/fhirsmith/library.yml",
  "packageServers": ["https://packages.internal.example/packages"],
  ...
}
```

The servers are tried in order. Each must be an npm-style FHIR package registry (the
[FHIR Package API](https://app.swaggerhub.com/apis-docs/firely/Simplifier.net_FHIR_Package_API)):

- `GET {server}/{packageId}` returns JSON with a `versions` object, keyed by version
- `GET {server}/{packageId}/{version}` returns the package's `.tgz`

A server running the FHIRsmith packages module is one (that is what packages2.fhir.org is). Its
crawler fills it from the package feeds a feed list names (`masterUrl`), so inside the network it
needs a feed list and feeds of its own. Its crawler refuses private addresses unless
`allowPrivateAddresses` is set. See [packages/readme.md](packages/readme.md).

The package server must have:

- the FHIR core package of each FHIR version your endpoints serve (`hl7.fhir.r4.core#4.0.1`,
  `hl7.fhir.r5.core#5.0.0`, `hl7.fhir.r3.core#3.0.2`)
- each package your library YAML names, in the versions it names (or the latest one, for a source
  without a version)
- nothing that it shouldn't: whatever version it says is the latest of a package that's loaded
  without a version is the one the server loads

You can download the packages on a connected machine from
`https://packages2.fhir.org/packages/{packageId}/{version}`.

### Either way

Give every `npm:` source in the library YAML a version (`npm:hl7.terminology#7.0.1=tho`), so that
what the server loads doesn't change when a package is added to the package server or the cache.
Don't use `#current` or `#current$branch`: those come from build.fhir.org, whatever
`packageServers` says.

## 2. The terminology files

The library YAML's `base.url` is where the server downloads the `.db` and `.cache` files its
sources name (LOINC, SNOMED CT, RxNorm...). A file that is already in
`<data directory>/terminology-cache` is used as it is, and never downloaded. So:

1. On a connected machine, get the files the library names. tx.fhir.org's are at
   `https://storage.googleapis.com/tx-fhir-org/{file name}`; you can also build them yourself with
   the importers ([tx/importers/readme.md](tx/importers/readme.md)).
2. Copy them into `terminology-cache` in the data directory on the server.

`base.url` must still be there (the configuration checker wants it), but nothing is downloaded
from it once every file is in place. If a file is missing, the server tries to download it and that
source fails to load. Check that you have every file before you start the server.

You can do steps 1 and 2 of this document together: run the server once on a connected machine,
with the same library YAML and endpoints, and copy its whole `terminology-cache` folder across.
That takes the packages too (in folders named `{packageId}#{version}`).

Licences: SNOMED CT, LOINC, CPT, RxNorm and the rest come with their own terms, wherever you run
them. Check that you're licensed for the editions you load.

## 3. The library YAML

Leave out these sources, which call outside services while the server runs:

| Source | What it calls |
|---|---|
| `internal:hgvs` | clinicaltables.nlm.nih.gov, to check each HGVS code |
| `internal:vsac=...` | NLM's VSAC API (and needs an API key). Use a pinned `npm:us.nlm.vsac` package instead, if you need the VSAC value sets |

`internal:mimetypes` downloads the IANA media types list at every start, but carries on without it:
it uses the copy in `terminology-cache/media-types.xml`, if there is one. Copy that file across
from a connected server (or from `https://www.iana.org/assignments/media-types/media-types.xml`).
Without it, everything about media types works except the `registered` filter.

The other `internal:` sources, and `ucum:`, `loinc-v2:`, `snomed-v2:` and the other file sources, work
from the files alone.

## 4. The server settings

```json
{
  "server": {
    "port": 3000,
    "administratorEmail": "terminology@internal.example"
  },
  "tracker": { "post": false },
  "npmAudit": { "enabled": false },
  "modules": {
    "tx": {
      "enabled": true,
      "librarySource": "/opt/fhirsmith/library.yml",
      "packageServers": ["https://packages.internal.example/packages"],
      "endpoints": [{ "path": "/tx/r4", "fhirVersion": "4.0" }]
    }
  }
}
```

- `tracker.post: false`: otherwise the server tries to post its version and modules to the
  FHIRsmith server tracker once a day (and logs a warning when it can't). See
  [CONFIGURATION.md](CONFIGURATION.md#server-tracker).
- `npmAudit.enabled: false`: otherwise the server checks its npm packages against
  registry.npmjs.org once a day.
- `server.administratorEmail` is required to run the tx module. It is shown to clients and nothing
  is sent to it, so an internal address is fine.
- Leave out `email`, `dailyReport`, `keystore`, and the GitHub, Google and HL7 logins in `auth`.
- Don't set `modules.tx.ecosystem` (off by default): it sends requests for code systems the server
  doesn't have to other servers in the terminology ecosystem.

Check the configuration with `node server.js --check` before you start the server.

## Installing

`npm install` needs the npm registry. Either install on a connected machine (same platform and
Node.js version, 24 or later) and copy the installation across with its `node_modules`, or use the
Docker image (`ghcr.io/healthintersections/fhirsmith`), with the data directory mounted from the
host as described in the [README](README.md#data-directory).

## Checking it

Start the server and read its log. Every source should load, and nothing should be downloaded:

- `Downloading: {file}` means a terminology file is missing from `terminology-cache`
- `{file} in the terminology cache is from a download that didn't finish` means there is a
  `{file}.downloading` beside it: the server leaves one while it downloads a file, and a file with
  one is deleted and downloaded again. If you replace such a file by hand, delete its
  `.downloading` file too
- `Error looking for {package} on {server}` means the package server couldn't be reached, or
  doesn't have that package. It's followed by `No package server resolved {package}: using
  {version}, from the cache` when the cache had it (expected, if you have no package server)
- a new `{packageId}#{version}` folder in `terminology-cache` means a package came from the
  package server rather than the cache. That's expected the first time, but not after that
