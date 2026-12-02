'use strict';

const zlib = require('zlib');

/**
 * The unzipped bytes of a package (.tgz), as the chunks tar reads (its input option): unzipped
 * as a stream, on libuv's pool, and stopped with tooBig() as soon as they pass maxBytes
 * (package-limits.js), however small the download. tar is given what is already unzipped, with
 * maxDecompressionRatio: 1, so it unzips nothing more itself (a second layer of gzip inside is
 * refused, not unzipped)
 * @param {Buffer} buffer - the .tgz
 * @param {Object} options
 * @param {number} options.maxBytes - the most it may unzip to
 * @param {function(): Error} options.tooBig - the error when it unzips to more
 * @param {function(Error): Error} [options.unzipError] - the error when it can't be unzipped (default: zlib's)
 * @returns {AsyncGenerator<Buffer>}
 */
async function* unzipped(buffer, { maxBytes, tooBig, unzipError = (e) => e }) {
  const gunzip = zlib.createGunzip();
  gunzip.end(buffer);
  let total = 0;
  try {
    for await (const chunk of readChunks(gunzip, unzipError)) {
      total += chunk.length;
      if (total > maxBytes) {
        throw tooBig();
      }
      yield chunk;
    }
  } finally {
    gunzip.destroy();
  }
}

// the stream's chunks, with an error from the stream itself (not from whoever reads them) made
// unzipError's
async function* readChunks(stream, unzipError) {
  const it = stream[Symbol.asyncIterator]();
  for (;;) {
    let next;
    try {
      next = await it.next();
    } catch (e) {
      throw unzipError(e);
    }
    if (next.done) {
      return;
    }
    yield next.value;
  }
}

module.exports = { unzipped };
