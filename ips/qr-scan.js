//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/*
 * Reading a QR code on the SHL viewer's page (/view): with the device's camera, live, in the
 * page itself - so nothing but this page is offered the code - or from a picture of one that
 * is chosen, pasted or dropped. A code that holds an SHL (shlink:/..., with or without a
 * viewer's address in front) or a VHL (HC1:...) goes into the form, which is submitted; any
 * other code is reported, not opened.
 *
 * The pictures and the camera's frames are decoded here, in the browser, with ZXing
 * (ips/vendor/zxing.min.js, fetched when it is first needed): they are never sent anywhere.
 *
 * ZXing's detector misses a fair share of dense codes (a VHL's has 100 modules a side or more)
 * on any one attempt, even in a clean picture - a third to a half of them, measured on
 * generated codes - but often finds them at another size. So a picture is tried at several
 * sizes, and at each first as a "pure" barcode (nothing but the code, square on, as a
 * screenshot or a saved QR image is: ZXing then reads the modules where they are, without
 * looking for the code, which read every generated code), then with the detector; and the
 * camera's frames are tried at a different size each time.
 *
 * The page gives: <div id="ips-qr" data-zxing="{the library's URL}" hidden> (only its ?v= version is
 * read: the library is loaded from beside this script, base/assets/vendor/zxing.min.js) with a
 * .ips-qr-scan button, an input[type=file], .ips-qr-live (holding a video and a .ips-qr-stop
 * button) and .ips-qr-status; and the viewer's form, #ips-viewer-form.
 */
(function () {
  'use strict';

  // the widths a picture is tried at, the most likely first; none is bigger than the picture
  var SIZES = [1000, 700, 500, 1400, 350, 850, 1900, 420, 600, 1200];
  // the widths the camera's frames are tried at, in turn
  var FRAME_SIZES = [800, 1100, 560, 1400];
  var FRAME_MS = 200;

  /** The luminance (0-255) of each pixel of RGBA data, the way ZXing wants it. */
  function luminance(rgba, width, height) {
    var out = new Uint8ClampedArray(width * height);
    for (var i = 0, j = 0; j < out.length; i += 4, j++) {
      // transparent is white: a QR code on a transparent background
      var a = rgba[i + 3] / 255;
      out[j] = (rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114) * a + 255 * (1 - a);
    }
    return out;
  }

  /**
   * The text of the QR code in the pixels ({data: RGBA, width, height}), or null if none is found.
   * @param {boolean} [pure] - take the picture to be nothing but the code, square on
   */
  function decodePixels(ZXing, pixels, pure) {
    var hints = new Map([[pure ? ZXing.DecodeHintType.PURE_BARCODE : ZXing.DecodeHintType.TRY_HARDER, true]]);
    var source = new ZXing.RGBLuminanceSource(luminance(pixels.data, pixels.width, pixels.height), pixels.width, pixels.height);
    try {
      return new ZXing.QRCodeReader().decode(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(source)), hints).getText();
    } catch (e) {
      // not found, or found and not readable: either way, not this time
      return null;
    }
  }

  /**
   * The text of the QR code in a picture, tried - as a pure barcode, then with the detector -
   * at each of the sizes that is no bigger than the picture (and at its own size, if that is
   * smaller than the biggest of them), or null.
   * @param {function(number): {data, width, height}} pixelsAt - the picture, that many pixels wide
   * @param {number} naturalWidth - the picture's own width
   */
  function decodePicture(ZXing, pixelsAt, naturalWidth, sizes) {
    var all = sizes || SIZES;
    var widths = all.filter(function (w) { return w <= naturalWidth; });
    if (widths.indexOf(naturalWidth) < 0 && naturalWidth < Math.max.apply(null, all)) {
      widths.push(naturalWidth);
    }
    for (var i = 0; i < widths.length; i++) {
      var pixels = pixelsAt(widths[i]);
      var text = decodePixels(ZXing, pixels, true);
      if (text === null) {
        text = decodePixels(ZXing, pixels, false);
      }
      if (text !== null) {
        return text;
      }
    }
    return null;
  }

  /** Whether a QR code's text is something the viewer opens: an SHL, or a VHL. */
  function isHealthLink(text) {
    return typeof text === 'string' && (text.indexOf('shlink:/') >= 0 || /^HC1:/i.test(text.trim()));
  }

  // for the tests (node): the parts that need no page
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { luminance: luminance, decodePixels: decodePixels, decodePicture: decodePicture, isHealthLink: isHealthLink, SIZES: SIZES };
    return;
  }

  // this script's own URL (base/qr-scan.js?v=...), while it runs: ZXing is base/assets/vendor/zxing.min.js
  var self = document.currentScript && document.currentScript.src;
  var root = document.getElementById('ips-qr');
  var form = document.getElementById('ips-viewer-form');
  if (!root || !form || !document.createElement('canvas').getContext) {
    return;
  }
  var status = root.querySelector('.ips-qr-status');
  var scanButton = root.querySelector('.ips-qr-scan');
  var live = root.querySelector('.ips-qr-live');
  var video = live.querySelector('video');
  var fileInput = root.querySelector('input[type=file]');
  var canvas = document.createElement('canvas');
  var stream = null;
  var timer = null;
  var turn = 0;

  function say(text, bad) {
    status.textContent = text || '';
    status.className = 'ips-qr-status ips-small' + (bad ? ' text-danger' : '');
  }

  /** ZXing, loaded once. */
  var loading = null;
  function library() {
    if (!loading) {
      loading = new Promise(function (resolve, reject) {
        if (window.ZXing) { resolve(window.ZXing); return; }
        // this server's copy, beside this script; nothing the page says is loaded. From the page's
        // data-zxing only the version (12 hex digits), and that as a number: the cache key
        var base = self ? new URL('.', self) : null;
        if (!base || base.origin !== window.location.origin) {
          loading = null;
          reject(new Error('The QR code reader could not be loaded'));
          return;
        }
        var v = null;
        try { v = new URL(root.getAttribute('data-zxing') || '', window.location.href).searchParams.get('v'); } catch (e) { v = null; }
        var n = v && v.length === 12 ? parseInt(v, 16) : NaN;
        var hex = Number.isSafeInteger(n) ? n.toString(16).padStart(12, '0') : null;
        var version = hex !== null && hex === v ? '?v=' + hex : '';
        var s = document.createElement('script');
        s.src = base.origin + base.pathname + 'assets/vendor/zxing.min.js' + version;
        s.onload = function () { if (window.ZXing) { resolve(window.ZXing); } else { reject(new Error('The QR code reader did not load')); } };
        s.onerror = function () { loading = null; reject(new Error('The QR code reader could not be loaded')); };
        document.head.appendChild(s);
      });
    }
    return loading;
  }

  /** What is drawn (a picture, or the video), w pixels wide, as pixels. */
  function pixelsOf(what, naturalWidth, naturalHeight, w) {
    var h = Math.max(1, Math.round(naturalHeight * w / naturalWidth));
    canvas.width = w;
    canvas.height = h;
    var c = canvas.getContext('2d', { willReadFrequently: true });
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
    c.drawImage(what, 0, 0, w, h);
    return c.getImageData(0, 0, w, h);
  }

  /** A code was read: open it if it is a health link, and say so if it isn't. @returns whether it was opened */
  function found(text) {
    if (!isHealthLink(text)) {
      say('That QR code does not hold a SMART Health Link or a Verifiable Health Link. It holds: ' + (text.length > 120 ? text.substring(0, 120) + '...' : text), true);
      return false;
    }
    stop();
    form.querySelector('textarea').value = text.trim();
    say('Read the QR code. Opening the link...');
    var opening = form.querySelector('.ips-viewer-opening');
    if (opening) { opening.hidden = false; }
    form.submit();
    return true;
  }

  // ---- a picture: chosen, pasted or dropped ----

  function readPicture(file) {
    if (!file || !/^image\//.test(file.type || '')) {
      say('That is not a picture', true);
      return;
    }
    say('Reading the picture...');
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      library().then(function (ZXing) {
        var text = decodePicture(ZXing, function (w) { return pixelsOf(img, img.naturalWidth, img.naturalHeight, w); }, img.naturalWidth);
        URL.revokeObjectURL(url);
        if (text === null) {
          say('No QR code could be read in that picture. Try one where the code is bigger, sharper and square on.', true);
        } else {
          found(text);
        }
      }, function (e) { URL.revokeObjectURL(url); say(e.message, true); });
    };
    img.onerror = function () { URL.revokeObjectURL(url); say('That picture could not be read', true); };
    img.src = url;
  }

  fileInput.addEventListener('change', function () {
    readPicture(fileInput.files && fileInput.files[0]);
    fileInput.value = '';
  });
  document.addEventListener('paste', function (e) {
    var items = (e.clipboardData && e.clipboardData.items) || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].kind === 'file' && /^image\//.test(items[i].type)) {
        e.preventDefault();
        readPicture(items[i].getAsFile());
        return;
      }
    }
  });
  document.addEventListener('dragover', function (e) {
    if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); }
  });
  document.addEventListener('drop', function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) {
      e.preventDefault();
      readPicture(f);
    }
  });

  // ---- the camera, live ----

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    if (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null;
    }
    video.srcObject = null;
    live.hidden = true;
    scanButton.hidden = !canScan;
  }

  function frame(ZXing) {
    if (!stream || !video.videoWidth) {
      return;
    }
    var w = Math.min(FRAME_SIZES[turn++ % FRAME_SIZES.length], video.videoWidth);
    var text = decodePixels(ZXing, pixelsOf(video, video.videoWidth, video.videoHeight, w));
    if (text !== null) {
      // (a code that is not a health link is said to be so, and the camera keeps looking)
      found(text);
    }
  }

  function start() {
    say('Starting the camera...');
    scanButton.hidden = true;
    Promise.all([library(), navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } })])
      .then(function (r) {
        stream = r[1];
        video.srcObject = stream;
        live.hidden = false;
        say('Hold the QR code in front of the camera. It is read on this device: the picture is not sent anywhere.');
        return video.play().then(function () {
          timer = setInterval(function () { frame(r[0]); }, FRAME_MS);
        });
      })
      .catch(function (e) {
        stop();
        var name = e && e.name;
        say(name === 'NotAllowedError' || name === 'SecurityError' ? 'The camera was not allowed. Allow it for this page in the browser, or choose a picture of the QR code instead.'
          : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'No camera was found. Choose a picture of the QR code instead.'
            : 'The camera could not be started' + (e && e.message ? ': ' + e.message : ''), true);
      });
  }

  var canScan = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  scanButton.hidden = !canScan;
  scanButton.addEventListener('click', start);
  live.querySelector('.ips-qr-stop').addEventListener('click', function () { stop(); say(''); });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', function () { if (document.hidden && stream) { stop(); say('The camera was stopped'); } });
  root.hidden = false;
})();
