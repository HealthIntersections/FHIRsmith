// The code system browser (tx/view/pages.js browserPage): the search on the left fetches its
// results as the user types, and a code chosen on the left (or a parent, child or version on the
// right) is fetched into the right without reloading the page. Every state is a URL (pushState),
// and the page works without this script (the forms and links reload it).
//
// The search of every code system (pages.js searchPage: data-mode="all") is the same page, with
// the code system chosen along with the code (each match says which it is in), and its own width.
(function () {
  'use strict';
  var browser = document.querySelector('.mappings-browser');
  if (!browser || !window.fetch || !window.history.pushState) {
    return;
  }
  var everywhere = browser.getAttribute('data-mode') === 'all';
  var lineId = browser.getAttribute('data-line');
  var root = browser.getAttribute('data-base') || '/mappings';
  var base = everywhere ? root + '/search' : root + '/cs/' + lineId;
  var q = document.getElementById('cs-q');
  var all = document.getElementById('cs-all');
  var versionSelect = document.getElementById('cs-version');
  var results = document.getElementById('cs-results');
  var detail = document.getElementById('cs-detail');
  var state = readState(window.location.search);
  var timer = null;
  var searchSeq = 0;
  var detailSeq = 0;

  // a code system's id is a number: nothing else from the address (or a link) goes into the path
  // that a code's details are fetched from
  function lineOf(value) {
    return /^\d+$/.test(value || '') ? value : '';
  }

  function readState(search) {
    var p = new URLSearchParams(search);
    return { q: p.get('q') || '', all: p.get('all') === '1', version: p.get('version') || '', code: p.get('code') || '', line: lineOf(p.get('line')),
      focus: p.get('focus') || '', axis: p.get('axis') === 'ancestors' ? 'ancestors' : '' };
  }

  function query(s, extra) {
    var p = new URLSearchParams();
    if (s.q) { p.set('q', s.q); }
    if (s.all) { p.set('all', '1'); }
    if (s.line) { p.set('line', s.line); }
    if (s.version) { p.set('version', s.version); }
    if (s.code) { p.set('code', s.code); }
    if (s.focus) { p.set('focus', s.focus); }
    if (s.focus && s.axis) { p.set('axis', s.axis); }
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
    var items = results.querySelectorAll('li, tbody tr');
    for (var i = 0; i < items.length; i++) {
      var a = items[i].querySelector('a.cs-code-link');
      items[i].classList.toggle('mappings-active', !!a && a.getAttribute('data-code') === state.code
        && (!everywhere || a.getAttribute('data-line') === state.line));
    }
  }

  function search() {
    if (everywhere) {
      load(base + '/results' + query({ q: state.q, line: state.line, code: state.code }), results, 'search', markActive);
      return;
    }
    load(base + '/search' + query({ q: state.q, all: state.all, version: state.version, code: state.code, focus: state.focus, axis: state.axis }),
      results, 'search', markActive);
  }

  function showCode() {
    if (!state.code || (everywhere && !state.line)) {
      detail.innerHTML = '<p class="mappings-hint">Choose a code on the left.</p>';
      return;
    }
    load((everywhere ? root + '/cs/' + encodeURIComponent(state.line) : base) + '/code' + query({ code: state.code, version: state.version }), detail, 'detail', showTab);
    markActive();
  }

  // the code's details are in tabs: show the one chosen last (kept in local storage), or the
  // first if this code doesn't have that one
  var TAB_KEY = 'fhirsmith.mappings.tab';
  function chosenTab() {
    try { return window.localStorage.getItem(TAB_KEY) || 'definition'; } catch (e) { return 'definition'; }
  }
  function showTab(name) {
    var tabs = detail.querySelectorAll('.mappings-tab');
    if (!tabs.length) { return; }
    var wanted = typeof name === 'string' ? name : chosenTab();
    if (!detail.querySelector('.mappings-tab[data-tab="' + wanted + '"]')) {
      wanted = tabs[0].getAttribute('data-tab');
    }
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === wanted;
      tabs[i].classList.toggle('mappings-tab-active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var panels = detail.querySelectorAll('.mappings-panel');
    for (var j = 0; j < panels.length; j++) {
      panels[j].classList.toggle('mappings-panel-active', panels[j].getAttribute('data-panel') === wanted);
    }
  }
  detail.addEventListener('click', function (e) {
    var tab = e.target.closest ? e.target.closest('.mappings-tab') : null;
    if (!tab) { return; }
    var name = tab.getAttribute('data-tab');
    try { window.localStorage.setItem(TAB_KEY, name); } catch (err) { /* storage not available */ }
    showTab(name);
  });

  q.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      state.q = q.value.trim();
      push();
      search();
    }, 250);
  });
  if (all) {
    all.addEventListener('change', function () {
      state.all = all.checked;
      push();
      search();
    });
  }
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
      // the focus's descendants (or ancestors) depend on the version
      if (state.focus) { search(); }
    });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a.cs-code-link, a.cs-version-link, a.cs-focus-link') : null;
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) {
      return;
    }
    // (a search within a code's descendants is in its code system's page: the link goes there)
    if (everywhere && a.classList.contains('cs-focus-link')) {
      return;
    }
    e.preventDefault();
    if (a.classList.contains('cs-focus-link')) {
      // search within a code's descendants or ancestors (or, with no code, the whole system again)
      state.focus = a.getAttribute('data-focus') || '';
      state.axis = a.getAttribute('data-axis') === 'ancestors' ? 'ancestors' : '';
      state.q = '';
      q.value = '';
      push();
      search();
      q.focus();
      return;
    }
    if (a.classList.contains('cs-version-link')) {
      var focusVersionChanged = !!state.focus;
      state.version = a.getAttribute('data-version');
      if (versionSelect) { versionSelect.value = state.version; }
      if (focusVersionChanged) { search(); }
    } else {
      // a match says which code system it is in (and the version shown was the last one's)
      var line = lineOf(a.getAttribute('data-line'));
      if (everywhere && line && line !== state.line) {
        state.line = line;
        state.version = '';
      }
      state.code = a.getAttribute('data-code');
    }
    push();
    showCode();
  });
  window.addEventListener('popstate', function () {
    state = readState(window.location.search);
    q.value = state.q;
    if (all) { all.checked = state.all; }
    if (versionSelect && state.version) { versionSelect.value = state.version; }
    search();
    showCode();
  });
  browser.classList.add('mappings-tabbed');
  showTab();
  markActive();
  splitter();

  // the divider between the left and the right: drag it (or use the arrow keys on it) to resize;
  // the width is kept in local storage, as a percentage of the browser's width
  function splitter() {
    var bar = browser.querySelector('.mappings-splitter');
    // (the search of every code system has more on the left: its width is its own)
    var KEY = everywhere ? 'fhirsmith.mappings.leftWidth.all' : 'fhirsmith.mappings.leftWidth';
    var MIN = 15;
    var MAX = 75;
    if (!bar) { return; }
    function set(pct, save) {
      pct = Math.min(MAX, Math.max(MIN, pct));
      browser.style.setProperty('--mappings-left', pct.toFixed(1) + '%');
      bar.setAttribute('aria-valuenow', Math.round(pct));
      if (save) {
        try { window.localStorage.setItem(KEY, pct.toFixed(1)); } catch (e) { /* storage not available */ }
      }
    }
    var saved = null;
    try { saved = parseFloat(window.localStorage.getItem(KEY)); } catch (e) { /* storage not available */ }
    if (saved && !isNaN(saved)) { set(saved, false); }
    function current() {
      var left = browser.querySelector('.mappings-left');
      return left.getBoundingClientRect().width / browser.getBoundingClientRect().width * 100;
    }
    function at(clientX) {
      var r = browser.getBoundingClientRect();
      return (clientX - r.left) / r.width * 100;
    }
    bar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) { return; }
      e.preventDefault();
      bar.setPointerCapture(e.pointerId);
      bar.classList.add('mappings-dragging');
      document.body.classList.add('mappings-resizing');
    });
    bar.addEventListener('pointermove', function (e) {
      if (bar.hasPointerCapture && bar.hasPointerCapture(e.pointerId)) { set(at(e.clientX), false); }
    });
    function end(e) {
      if (!bar.classList.contains('mappings-dragging')) { return; }
      bar.classList.remove('mappings-dragging');
      document.body.classList.remove('mappings-resizing');
      if (bar.hasPointerCapture && bar.hasPointerCapture(e.pointerId)) { bar.releasePointerCapture(e.pointerId); }
      set(current(), true);
    }
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    bar.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        set(current() + (e.key === 'ArrowLeft' ? -2 : 2), true);
      }
    });
    bar.addEventListener('dblclick', function () {
      try { window.localStorage.removeItem(KEY); } catch (e) { /* storage not available */ }
      browser.style.removeProperty('--mappings-left');
    });
  }
}());
