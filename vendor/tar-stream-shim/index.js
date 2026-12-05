// tar 8, with the two tar 7 call forms that the install scripts of our native dependencies
// still use. package.json "overrides" puts this in place of `tar` under node-gyp,
// @mapbox/node-pre-gyp and sqlite3, so that no tar 7 is installed. See vendor/README.md.
//
// 1. extract(opts) with no `file`: tar 7 returned a writable stream to pipe an archive into
//    (node-gyp's header download, node-pre-gyp's binary download). tar 8 takes the archive as
//    `input` and returns a Promise.
// 2. extract({sync: true, ...}): tar 7 had finished by the time it returned (sqlite3's
//    deps/extract.js deletes a file from the extracted tree on the next line). tar 8 ignores
//    `sync`; the synchronous form is extractSync().
const tar = require('tar8');
const { PassThrough, Writable, Readable } = require('stream');

function extract(opts = {}, ...rest) {
  if (opts.sync) {
    const { sync, ...others } = opts; // eslint-disable-line no-unused-vars
    return tar.extractSync(others, ...rest);
  }
  if (opts.file || opts.f || opts.input) {
    return tar.extract(opts, ...rest);
  }
  const archive = new PassThrough();
  archive.on('error', () => {}); // reported through the returned stream, below
  const done = tar.extract({ ...opts, input: Readable.toWeb(archive) });
  const stream = new Writable({
    write: (chunk, encoding, callback) => {
      if (archive.destroyed || archive.write(chunk, encoding)) {
        callback();
      } else {
        archive.once('drain', callback);
      }
    },
    final: (callback) => { archive.end(); done.then(() => callback(), callback); },
    destroy: (error, callback) => { archive.destroy(error); callback(error); }
  });
  // extraction can fail before the archive has all been written (not an archive, a bad entry):
  // tar stops reading then, so the writer must be told, or it waits on a drain that never comes
  done.catch((error) => stream.destroy(error));
  return stream;
}

module.exports = { ...tar, extract, x: extract };
