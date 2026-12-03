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
  if (opts.file || opts.input) {
    return tar.extract(opts, ...rest);
  }
  const archive = new PassThrough();
  const done = tar.extract({ ...opts, input: Readable.toWeb(archive) });
  done.catch(() => {}); // reported through final(), below
  return new Writable({
    write: (chunk, encoding, callback) => (archive.write(chunk, encoding) ? callback() : archive.once('drain', callback)),
    final: (callback) => { archive.end(); done.then(() => callback(), callback); },
    destroy: (error, callback) => { archive.destroy(error); callback(error); }
  });
}

module.exports = { ...tar, extract, x: extract };
