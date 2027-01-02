// Tables that sort by a column and filter by text (tx/view/pages.js): a table.mappings-sortable
// sorts on a click on a column's heading (again: the other way): text ignoring case (and numbers
// in it by their value), and cells with data-sort by that number. With data-filter="{key}" it has
// a filter box above it, kept in localStorage under that key; a row matches on its text and its
// data-filter-text: it has every word, and none of the words that start with -.
// And, on every page, the buttons that copy a URL (button.mappings-copy).
(function () {
  'use strict';
  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  function sortValue(cell) {
    var n = cell.getAttribute('data-sort');
    // (data-sort="": no number)
    return n !== null ? { num: n === '' ? NaN : Number(n) } : { text: cell.textContent.trim() };
  }

  function missing(v) {
    return v.num !== undefined ? isNaN(v.num) : !v.text;
  }

  // dir: 1 or -1; a cell with nothing to sort by goes last, either way
  function compare(a, b, dir) {
    if (missing(a) || missing(b)) {
      return (missing(a) ? 1 : 0) - (missing(b) ? 1 : 0);
    }
    if (a.num !== undefined && b.num !== undefined) {
      return dir * (a.num === b.num ? 0 : a.num < b.num ? -1 : 1);
    }
    return dir * collator.compare(a.text || String(a.num), b.text || String(b.num));
  }

  function setUp(table) {
    var head = table.querySelector('tr');
    var body = head.parentNode;
    var rows = Array.prototype.slice.call(body.querySelectorAll('tr')).filter(function (r) { return r !== head; });
    var sorted = { col: -1, dir: 1 };

    Array.prototype.forEach.call(head.children, function (th, col) {
      if (th.hasAttribute('data-nosort')) {
        return;
      }
      th.classList.add('mappings-sort');
      th.setAttribute('role', 'button');
      th.setAttribute('tabindex', '0');
      th.title = 'Sort by this column';
      var go = function () {
        sorted.dir = sorted.col === col ? -sorted.dir : 1;
        sorted.col = col;
        Array.prototype.forEach.call(head.children, function (h) {
          h.classList.remove('mappings-sort-up', 'mappings-sort-down');
          h.removeAttribute('aria-sort');
        });
        th.classList.add(sorted.dir > 0 ? 'mappings-sort-up' : 'mappings-sort-down');
        th.setAttribute('aria-sort', sorted.dir > 0 ? 'ascending' : 'descending');
        var keyed = rows.map(function (r, i) { return { r: r, i: i, v: sortValue(r.children[col]) }; });
        keyed.sort(function (a, b) { return compare(a.v, b.v, sorted.dir) || a.i - b.i; });
        keyed.forEach(function (k) { body.appendChild(k.r); });
      };
      th.addEventListener('click', go);
      th.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });
    });

    var key = table.getAttribute('data-filter');
    if (!key) {
      return;
    }
    var box = document.createElement('p');
    box.className = 'mappings-table-filter';
    var input = document.createElement('input');
    input.type = 'search';
    input.className = 'form-control input-sm';
    input.placeholder = 'Filter (-word: without it)';
    input.setAttribute('aria-label', 'Filter the list');
    var count = document.createElement('span');
    count.className = 'mappings-hint';
    box.appendChild(input);
    box.appendChild(document.createTextNode(' '));
    box.appendChild(count);
    table.parentNode.insertBefore(box, table);
    var storeKey = 'fhirsmith.mappings.filter.' + key;

    var apply = function () {
      var words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      var shown = 0;
      rows.forEach(function (r) {
        // (and the row's data-filter-text: a URL the row shows contracted)
        var text = (r.textContent + ' ' + (r.getAttribute('data-filter-text') || '')).toLowerCase();
        // (-word: a row without it)
        var ok = words.every(function (w) {
          return w.length > 1 && w.charAt(0) === '-' ? text.indexOf(w.substring(1)) < 0 : text.indexOf(w) >= 0;
        });
        r.style.display = ok ? '' : 'none';
        shown += ok ? 1 : 0;
      });
      count.textContent = words.length ? shown + ' of ' + rows.length : '';
    };
    try {
      input.value = window.localStorage.getItem(storeKey) || '';
    } catch (e) {
      // no localStorage: the filter isn't kept
    }
    input.addEventListener('input', function () {
      try {
        if (input.value) {
          window.localStorage.setItem(storeKey, input.value);
        } else {
          window.localStorage.removeItem(storeKey);
        }
      } catch (e) {
        // not kept
      }
      apply();
    });
    apply();
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('table.mappings-sortable'), setUp);
  }

  // A button.mappings-copy copies its data-copy (a URL) to the clipboard, and says so for a moment
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    // (a page that isn't served securely has no clipboard API)
    return new Promise(function (resolve, reject) {
      var box = document.createElement('textarea');
      box.value = text;
      box.setAttribute('readonly', '');
      box.style.position = 'fixed';
      box.style.opacity = '0';
      document.body.appendChild(box);
      box.select();
      var done = false;
      try {
        done = document.execCommand('copy');
      } catch (e) {
        done = false;
      }
      document.body.removeChild(box);
      return done ? resolve() : reject(new Error('not copied'));
    });
  }

  document.addEventListener('click', function (e) {
    var button = e.target.closest ? e.target.closest('button.mappings-copy') : null;
    if (!button) {
      return;
    }
    e.preventDefault();
    var title = button.getAttribute('data-title') || button.getAttribute('title') || '';
    button.setAttribute('data-title', title);
    var say = function (text, cls) {
      button.setAttribute('title', text);
      button.classList.add(cls);
      setTimeout(function () {
        button.setAttribute('title', title);
        button.classList.remove(cls);
      }, 1500);
    };
    copyText(button.getAttribute('data-copy') || '').then(function () { say('Copied', 'mappings-copied'); }, function () { say('Could not copy', 'mappings-copy-failed'); });
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
