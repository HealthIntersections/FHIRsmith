// Proposing a change to a mapping (mappings/proposals.js): a button with the class
// mappings-propose (data-proposal, data-element, data-group, or data-line and data-code) opens a
// panel over the page. The server gives the panel's data (proposal-pages.js panel); the form is
// built here, with text only (no HTML from the data). Codes are searched on the module's
// terminology server ($expand); a code system it doesn't have is typed in. The proposal is
// posted as JSON, with the session's CSRF token in a header.
(function () {
  'use strict';
  var overlay = null;

  function el(tag, props, children) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') {
        e.textContent = props[k];
      } else if (k === 'className') {
        e.className = props[k];
      } else if (k.indexOf('on') === 0) {
        e.addEventListener(k.substring(2), props[k]);
      } else if (props[k] !== null && props[k] !== undefined && props[k] !== false) {
        e.setAttribute(k, props[k] === true ? '' : props[k]);
      }
    });
    (children || []).forEach(function (c) {
      if (c) {
        e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      }
    });
    return e;
  }

  function input(props) {
    return el('input', Object.assign({ type: 'text', className: 'form-control input-sm' }, props));
  }

  function select(options, value, props) {
    var s = el('select', Object.assign({ className: 'form-control input-sm' }, props));
    options.forEach(function (o) {
      var opt = el('option', { value: o[0], text: o[1] });
      if (String(o[0]) === String(value)) {
        opt.selected = true;
      }
      s.appendChild(opt);
    });
    return s;
  }

  // ---- opening and closing ----

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.mappings-propose') : null;
    if (b) {
      e.preventDefault();
      open(b.dataset);
      return;
    }
    if (overlay && (e.target === overlay || (e.target.closest && e.target.closest('.mappings-panel-close')))) {
      close();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (overlay && e.key === 'Escape') {
      close();
    }
  });

  function close() {
    if (!overlay) {
      return;
    }
    var j = overlay.querySelector('.mappings-justification');
    if (j && j.value.trim() && !window.confirm('Discard this proposal?')) {
      return;
    }
    overlay.remove();
    overlay = null;
    document.body.classList.remove('mappings-panel-open');
  }

  function open(ds) {
    if (overlay) {
      return;
    }
    var params = new URLSearchParams();
    ['proposal', 'element', 'group', 'line', 'code'].forEach(function (k) {
      if (ds[k]) {
        params.set(k, ds[k]);
      }
    });
    var box = el('div', { className: 'mappings-panel', role: 'dialog', 'aria-modal': 'true' }, [el('p', { className: 'mappings-hint', text: 'Loading...' })]);
    overlay = el('div', { className: 'mappings-overlay' }, [box]);
    document.body.appendChild(overlay);
    document.body.classList.add('mappings-panel-open');
    fetch('/mappings/proposals/form?' + params.toString(), { credentials: 'same-origin' }).then(function (r) {
      return r.text();
    }).then(function (html) {
      // (the server's own page fragment: everything in it from users is escaped)
      box.innerHTML = html;
      var data = box.querySelector('.mappings-proposal-data');
      if (data) {
        build(box.querySelector('.mappings-proposal-form'), JSON.parse(data.textContent));
      }
    }).catch(function (err) {
      box.textContent = 'The form could not be loaded: ' + (err.message || err);
    });
  }

  // ---- searching codes ----

  /**
   * A code: its code system (if the scope has more than one), the code and display, and a search
   * on the terminology server when it has the code system
   */
  function picker(data, lines, value, labels) {
    var codeInput = input({ placeholder: 'code', value: value.code || '', 'aria-label': (labels || 'The') + ' code' });
    var displayInput = input({ placeholder: 'display', value: value.display || '', 'aria-label': (labels || 'The') + ' display' });
    var lineSelect = lines.length > 1 ? select(lines.map(function (l, i) { return [i, l.label]; }), 0, { 'aria-label': 'Code system' }) : null;
    var search = input({ type: 'search', className: 'form-control input-sm mappings-picker-search', autocomplete: 'off' });
    var results = el('ul', { className: 'mappings-picker-results' });
    var hint = el('div', { className: 'mappings-hint' });
    var timer = null;
    var asked = 0;

    function line() {
      return lines.length ? lines[lineSelect ? Number(lineSelect.value) : 0] : null;
    }
    function refresh() {
      var l = line();
      results.textContent = '';
      var can = !!(l && l.expandable && data.txServer);
      search.style.display = can ? '' : 'none';
      search.placeholder = can ? 'Search ' + l.label + '...' : '';
      hint.textContent = can ? '' : !l ? 'This code system isn\'t held here: type the code.'
        : !data.txServer ? 'No terminology server is set up to search codes with (modules.mappings.txServer): type the code.'
          : l.label + ' isn\'t on the terminology server (only public code systems are): type the code.';
    }
    function expand(text) {
      var l = line();
      var mine = ++asked;
      var body = {
        resourceType: 'Parameters',
        parameter: [
          { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: l.uri, version: l.version }] } } },
          { name: 'filter', valueString: text },
          { name: 'count', valueInteger: 20 }
        ]
      };
      results.textContent = '';
      results.appendChild(el('li', { className: 'mappings-hint', text: 'Searching...' }));
      fetch(data.txServer + '/ValueSet/$expand', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/fhir+json', Accept: 'application/fhir+json' },
        body: JSON.stringify(body)
      }).then(function (r) {
        return r.json();
      }).then(function (vs) {
        if (mine !== asked) {
          return;
        }
        results.textContent = '';
        var contains = (vs && vs.expansion && vs.expansion.contains) || [];
        if (vs.resourceType === 'OperationOutcome') {
          var issue = (vs.issue || [])[0] || {};
          results.appendChild(el('li', { className: 'mappings-hint', text: (issue.details && issue.details.text) || issue.diagnostics || 'The search failed' }));
          return;
        }
        if (!contains.length) {
          results.appendChild(el('li', { className: 'mappings-hint', text: 'Nothing found' }));
        }
        contains.forEach(function (c) {
          results.appendChild(el('li', {}, [el('button', {
            type: 'button', className: 'btn btn-link btn-xs',
            onclick: function () {
              codeInput.value = c.code;
              displayInput.value = c.display || '';
              results.textContent = '';
              search.value = '';
            }
          }, [el('code', { text: c.code }), ' ' + (c.display || '')])]));
        });
      }).catch(function (err) {
        if (mine === asked) {
          results.textContent = '';
          results.appendChild(el('li', { className: 'mappings-hint', text: 'The search failed: ' + (err.message || err) }));
        }
      });
    }
    search.addEventListener('input', function () {
      clearTimeout(timer);
      var text = search.value.trim();
      if (text.length < 2) {
        asked++;
        results.textContent = '';
        return;
      }
      timer = setTimeout(function () { expand(text); }, 300);
    });
    if (lineSelect) {
      lineSelect.addEventListener('change', refresh);
    }
    refresh();
    var node = el('div', { className: 'mappings-picker' }, [lineSelect, el('div', { className: 'mappings-picker-row' }, [codeInput, displayInput]), search, results, hint]);
    return {
      node: node,
      get: function () {
        return { code: codeInput.value, display: displayInput.value.trim() || null, system: line() ? line().uri : null };
      }
    };
  }

  // ---- the form ----

  function build(root, data) {
    var group = data.groups[0];
    var proposed = data.proposed || null;
    var actionValue = data.action;
    var parts = {};
    var status = el('p', { className: 'mappings-panel-status' });
    var groupBox = el('div');
    var elementBox = el('div');
    var kindBox = el('div', { className: 'form-group' });
    var justification = el('textarea', {
      className: 'form-control mappings-justification', rows: 5, maxlength: 20000, required: true,
      placeholder: 'Why? (markdown: CommonMark, no HTML)'
    });
    justification.value = data.justification || '';

    if (data.groups.length > 1) {
      var gs = select(data.groups.map(function (g, i) { return [i, g.label + (g.base ? ' (has a mapping: propose a change to it)' : '')]; }), 0, { 'aria-label': 'Map and group' });
      gs.addEventListener('change', function () {
        group = data.groups[Number(gs.value)];
        actionValue = group.base ? 'revise' : 'new';
        // the code stays; the rest is the group's
        var keep = parts.source ? parts.source.get() : {};
        proposed = group.base || { code: keep.code, display: keep.display, targets: [], noMap: false };
        drawElement();
      });
      groupBox.appendChild(el('div', { className: 'form-group' }, [el('label', { text: 'Map and group' }), gs]));
      if (data.groups[0].base && !data.proposalId) {
        actionValue = 'revise';
        proposed = data.groups[0].base;
      }
    } else {
      groupBox.appendChild(el('p', { className: 'mappings-hint', text: group.label }));
    }

    function drawKinds() {
      var current = parts.kind ? parts.kind.value : data.kind;
      var allowed = data.kinds.filter(function (k) { return actionValue !== 'delete' || data.deleteKinds.indexOf(k[0]) >= 0; });
      parts.kind = select([['', '(choose)']].concat(allowed), current, { 'aria-label': 'Kind of change' });
      kindBox.textContent = '';
      kindBox.appendChild(el('label', { text: 'Kind of change' }));
      kindBox.appendChild(parts.kind);
    }

    function targetRow(t, list) {
      var p = picker(data, group.target, t, 'The target');
      var rel = select(data.relationships, t.relationship || 'equivalent', { 'aria-label': 'Relationship' });
      var comment = input({ placeholder: 'comment', value: t.comment || '' });
      var attrs = el('div', { className: 'mappings-attrs' });
      var rows = [];
      var row = el('div', { className: 'mappings-target' });
      function attrRow(a) {
        var entry = { kept: null };
        var r = el('div', { className: 'mappings-attr' });
        var editable = (a.kind === 'dependsOn' || a.kind === 'product') && (!a.valueType || a.valueType === 'Coding');
        if (!editable) {
          // other attributes (properties, values that aren't codes): kept as they are
          entry.kept = a;
          r.appendChild(el('span', { className: 'mappings-hint', text: a.kind + ' ' + a.attribute + ' = ' + a.value }));
        } else {
          var kind = select([['dependsOn', 'depends on'], ['product', 'product']], a.kind, { 'aria-label': 'Attribute kind' });
          var listId = 'mappings-attr-names-' + Math.random().toString(36).slice(2);
          var attribute = input({ placeholder: 'attribute', value: a.attribute || '', list: listId, 'aria-label': 'Attribute' });
          var names = el('datalist', { id: listId }, group.attributes.map(function (n) { return el('option', { value: n }); }));
          var systems = data.codeSystems;
          var at = Math.max(0, systems.findIndex(function (s) { return s.uri === a.system; }));
          var sys = select(systems.map(function (s, i) { return [i, s.label]; }), at, { 'aria-label': 'Code system' });
          var holder = el('div');
          var vp = null;
          var drawValue = function (value) {
            vp = picker(data, systems.length ? [systems[Number(sys.value)]] : [], value || {}, 'The value');
            holder.textContent = '';
            holder.appendChild(vp.node);
          };
          sys.addEventListener('change', function () { drawValue({}); });
          drawValue({ code: a.value, display: a.display });
          entry.get = function () {
            var v = vp.get();
            return { kind: kind.value, attribute: attribute.value, valueType: 'Coding', value: v.code, system: v.system, display: v.display };
          };
          r.appendChild(el('div', { className: 'mappings-picker-row' }, [kind, attribute, names, sys]));
          r.appendChild(holder);
        }
        r.appendChild(el('button', {
          type: 'button', className: 'btn btn-link btn-xs', text: 'remove',
          onclick: function () { rows.splice(rows.indexOf(entry), 1); r.remove(); }
        }));
        rows.push(entry);
        attrs.appendChild(r);
      }
      (t.attrs || []).forEach(attrRow);
      var entry = {
        get: function () {
          var v = p.get();
          return {
            code: v.code, display: v.display, relationship: rel.value, comment: comment.value || null, valueSet: t.valueSet || null,
            attrs: rows.map(function (x) { return x.kept || x.get(); })
          };
        }
      };
      row.appendChild(el('div', { className: 'mappings-picker-row' }, [el('label', { text: 'Relationship' }), rel,
        el('button', { type: 'button', className: 'btn btn-link btn-xs', text: 'remove this target', onclick: function () { list.splice(list.indexOf(entry), 1); row.remove(); } })]));
      row.appendChild(p.node);
      row.appendChild(comment);
      row.appendChild(attrs);
      row.appendChild(el('button', { type: 'button', className: 'btn btn-xs mappings-btn', text: 'Add depends on / product', onclick: function () { attrRow({ kind: 'dependsOn' }); } }));
      list.push(entry);
      return row;
    }

    function drawElement() {
      elementBox.textContent = '';
      parts = { kind: parts.kind };
      var e = proposed || { targets: [] };
      if (group.base) {
        var change = el('input', { type: 'radio', name: 'mappings-action', value: 'revise', checked: actionValue !== 'delete' });
        var del = el('input', { type: 'radio', name: 'mappings-action', value: 'delete', checked: actionValue === 'delete' });
        var pick = function () {
          actionValue = del.checked ? 'delete' : 'revise';
          body.style.display = actionValue === 'delete' ? 'none' : '';
          drawKinds();
        };
        change.addEventListener('change', pick);
        del.addEventListener('change', pick);
        elementBox.appendChild(el('div', { className: 'form-group' }, [el('label', { className: 'mappings-inline-label' }, [change, ' Change this mapping']),
          ' ', el('label', { className: 'mappings-inline-label' }, [del, ' Delete it'])]));
      }
      var body = el('div');
      parts.source = picker(data, group.source, { code: e.code, display: e.display }, 'The source');
      body.appendChild(el('div', { className: 'form-group' }, [el('label', { text: 'Source' }), parts.source.node]));
      parts.comment = input({ placeholder: 'comment on the mapping', value: e.comment || '' });
      body.appendChild(parts.comment);
      parts.noMap = el('input', { type: 'checkbox', checked: !!e.noMap });
      var targetsBox = el('div', { className: 'mappings-targets' });
      var addTarget = el('button', { type: 'button', className: 'btn btn-xs mappings-btn', text: 'Add a target' });
      parts.targets = [];
      (e.targets || []).forEach(function (t) { targetsBox.appendChild(targetRow(t, parts.targets)); });
      addTarget.addEventListener('click', function () { targetsBox.appendChild(targetRow({}, parts.targets)); });
      var showTargets = function () {
        targetsBox.style.display = parts.noMap.checked ? 'none' : '';
        addTarget.style.display = parts.noMap.checked ? 'none' : '';
      };
      parts.noMap.addEventListener('change', showTargets);
      body.appendChild(el('div', { className: 'checkbox' }, [el('label', {}, [parts.noMap, ' No map: nothing in the target code system matches'])]));
      body.appendChild(el('h4', { text: 'Targets' }));
      body.appendChild(targetsBox);
      body.appendChild(addTarget);
      showTargets();
      if (!group.base && !(e.targets || []).length && !e.noMap) {
        targetsBox.appendChild(targetRow({}, parts.targets));
      }
      body.style.display = actionValue === 'delete' ? 'none' : '';
      elementBox.appendChild(body);
      drawKinds();
    }

    function submit() {
      if (!parts.kind.value) {
        status.textContent = 'Choose the kind of change.';
        return;
      }
      var src = parts.source.get();
      var body = {
        groupId: group.groupId, elementId: group.elementId, action: group.base ? actionValue : 'new', kind: parts.kind.value, justification: justification.value,
        proposed: actionValue === 'delete' ? null : {
          code: src.code, display: src.display, comment: parts.comment.value || null, noMap: parts.noMap.checked,
          valueSet: proposed && proposed.valueSet ? proposed.valueSet : null,
          targets: parts.noMap.checked ? [] : parts.targets.map(function (t) { return t.get(); })
        }
      };
      status.textContent = 'Saving...';
      fetch(data.proposalId ? '/mappings/proposals/' + data.proposalId : '/mappings/proposals', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': data.csrf },
        body: JSON.stringify(body)
      }).then(function (r) {
        return r.json().then(function (j) { return { ok: r.ok, json: j }; }, function () { return { ok: false, json: { message: r.statusText } }; });
      }).then(function (r) {
        if (r.ok && r.json.url) {
          justification.value = '';
          window.location.href = r.json.url;
        } else {
          status.textContent = r.json.message || r.json.error || 'The proposal could not be saved';
        }
      }).catch(function (err) {
        status.textContent = 'The proposal could not be saved: ' + (err.message || err);
      });
    }

    root.appendChild(groupBox);
    root.appendChild(elementBox);
    root.appendChild(kindBox);
    root.appendChild(el('div', { className: 'form-group' }, [el('label', { text: 'Why' }), justification]));
    root.appendChild(status);
    root.appendChild(el('p', {}, [el('button', { type: 'button', className: 'btn btn-primary btn-sm', text: data.proposalId ? 'Save the revision' : 'Propose', onclick: submit }),
      ' ', el('button', { type: 'button', className: 'btn btn-sm mappings-btn mappings-panel-close', text: 'Cancel' })]));
    drawElement();
  }
}());
