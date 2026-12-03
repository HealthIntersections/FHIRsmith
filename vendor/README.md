# vendor

## tar-stream-shim

`sqlite3`, `node-gyp` and `@mapbox/node-pre-gyp` (the last two come with `roaring`) depend on
tar 7. They use it only while installing: to unpack a prebuilt binary, the Node headers, or the
SQLite source for a build from source. tar 7 has advisories that are fixed only in tar 8, and
none of the three has a release on tar 8.

tar 8 can't simply be put in its place (`"overrides": { "tar": "$tar" }`), as it changed two
calls they make:

- `tar.extract(opts)` with no `file` returned a stream to pipe an archive into. In tar 8 the
  archive is the `input` option and the call returns a Promise. `node-gyp` and
  `@mapbox/node-pre-gyp` pipe their download into it, so `roaring` fails to install.
- `tar.extract({ sync: true, ... })` had finished when it returned. tar 8 ignores `sync`
  (the synchronous call is `extractSync`), so `sqlite3/deps/extract.js` goes on before
  anything is extracted, and the `VERSION` file it means to delete stays - which breaks a
  build of sqlite3 from source on a case-insensitive file system (macOS, Windows).

`tar-stream-shim` is tar 8 with those two calls as they were. package.json `overrides` installs
it as `tar` under the three packages, so the only tar installed is tar 8.

This holds for a clone and for the Docker image. npm doesn't apply a package's `overrides` when
the package is itself installed (`npm install fhirsmith`), so an install from the registry still
gets tar 7 under the three; `vendor/` is not in the published package.

The override names the packed file, `tar-stream-shim-1.0.0.tgz`, not the directory: npm links a
directory named in an override from the wrong place. After changing `tar-stream-shim/`:

    cd vendor/tar-stream-shim && npm pack --pack-destination ..

and update the three `node_modules/*/node_modules/tar` entries' `integrity` in
package-lock.json (the Install check workflow fails if the `.tgz` and the directory differ). npm (11 and 12) fails to add these entries to an existing package-lock.json
by itself (it looks for the file under the package the override is for); they were written to
a new lock file and copied in.

Remove all of this - the directory, the `.tgz`, the three `overrides`, and the `COPY` in the
Dockerfile - once `sqlite3`, `node-gyp` and `@mapbox/node-pre-gyp` depend on tar 8.
