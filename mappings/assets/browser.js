// The code system browser (mappings/pages.js browserPage): the search on the left fetches its
// results as the user types, and a code chosen on the left (or a parent, child or version on the
// right) is fetched into the right without reloading the page. Every state is a URL (pushState),
// and the page works without this script (the forms and links reload it).
(function () {
  'use strict';
  var browser = document.querySelector('.mappings-browser');
  if (!browser || !window.fetch || !window.history.pushState) {
    return;
  }
  var lineId = browser.getAttribute('data-line');
  var base = '/mappings/cs/' + lineId;
  var q = document.getElementById('cs-q');
  var all = document.getElementById('cs-all');
  var versionSelect = document.getElementById('cs-version');
  var results = document.getElementById('cs-results');
  var detail = document.getElementById('cs-detail');
  var state = readState(window.location.search);
  var timer = null;
  var searchSeq = 0;
  var detailSeq = 0;

  function readState(search) {
    var p = new URLSearchParams(search);
    return { q: p.get('q') || '', all: p.get('all') === '1', version: p.get('version') || '', code: p.get('code') || '' };
  }

  function query(s, extra) {
    var p = new URLSearchParams();
    if (s.q) { p.set('q', s.q); }
    if (s.all) { p.set('all', '1'); }
    if (s.version) { p.set('version', s.version); }
    if (s.code) { p.set('code', s.code); }
    if (extra) { Object.keys(extra).forEach(function (k) { p.set(k, extra[k]); }); }
    var t = p.toString();
    return t ? '?' + t : '';
  }

  function push() {
    window.history.pushState(state, '', base + query(state));
  }

  function load(url, target, seqName, done) {
    var seq = seqName === 'search' ? ++searchSeq : ++detailSeq;
    fetch(url, { credentials: 'same-origin' }).then(function (r) {
      return r.text().then(function (t) { return { ok: r.ok, text: t }; });
    }).then(function (r) {
      // only the latest request's answer is shown
      if ((seqName === 'search' ? searchSeq : detailSeq) !== seq) { return; }
      target.innerHTML = r.ok ? r.text : '<p class="mappings-hint">Something went wrong: ' + r.text.replace(/</g, '&lt;').slice(0, 300) + '</p>';
      if (done) { done(); }
    }).catch(function (e) {
      target.innerHTML = '<p class="mappings-hint">Something went wrong: ' + String(e.message || e).replace(/</g, '&lt;') + '</p>';
    });
  }

  function markActive() {
    var items = results.querySelectorAll('li');
    for (var i = 0; i < items.length; i++) {
      var a = items[i].querySelector('a.cs-code-link');
      items[i].classList.toggle('mappings-active', !!a && a.getAttribute('data-code') === state.code);
    }
  }

  function search() {
    load(base + '/search' + query({ q: state.q, all: state.all, version: state.version }), results, 'search', markActive);
  }

  function showCode() {
    if (!state.code) {
      detail.innerHTML = '<p class="mappings-hint">Choose a code on the left.</p>';
      return;
    }
    load(base + '/code' + query({ code: state.code, version: state.version }), detail, 'detail');
    markActive();
  }

  q.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      state.q = q.value.trim();
      push();
      search();
    }, 250);
  });
  all.addEventListener('change', function () {
    state.all = all.checked;
    push();
    search();
  });
  document.getElementById('cs-search').addEventListener('submit', function (e) {
    e.preventDefault();
    clearTimeout(timer);
    state.q = q.value.trim();
    push();
    search();
  });
  if (versionSelect) {
    versionSelect.addEventListener('change', function () {
      state.version = versionSelect.value;
      push();
      showCode();
    });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a.cs-code-link, a.cs-version-link') : null;
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (a.classList.contains('cs-version-link')) {
      state.version = a.getAttribute('data-version');
      if (versionSelect) { versionSelect.value = state.version; }
    } else {
      state.code = a.getAttribute('data-code');
    }
    push();
    showCode();
  });
  window.addEventListener('popstate', function () {
    state = readState(window.location.search);
    q.value = state.q;
    all.checked = state.all;
    if (versionSelect && state.version) { versionSelect.value = state.version; }
    search();
    showCode();
  });
  markActive();
}());
