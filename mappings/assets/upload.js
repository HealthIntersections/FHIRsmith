// Uploading a CodeSystem or ConceptMap (mappings/pages.js uploadPage): the file is sent as the request body,
// with the session's CSRF token in a header, and the page goes to the task that loads it.
(function () {
  'use strict';
  var form = document.getElementById('mappings-upload');
  if (!form) {
    return;
  }
  var status = document.getElementById('upload-status');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var file = document.getElementById('upload-file').files[0];
    if (!file) {
      status.textContent = 'Choose a file first';
      return;
    }
    var params = new URLSearchParams();
    params.set('fhirVersion', document.getElementById('upload-fhir-version').value);
    params.set('visibility', document.getElementById('upload-visibility').value);
    params.set('name', file.name);
    var edition = document.getElementById('upload-snomed-edition');
    if (edition) { params.set('snomedEdition', edition.value); }
    status.textContent = 'Uploading ' + file.name + '...';
    fetch('/mappings/upload?' + params.toString(), {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/octet-stream', 'X-CSRF-Token': form.getAttribute('data-csrf') },
      body: file
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, json: j }; }, function () { return { ok: false, json: { message: r.statusText } }; });
    }).then(function (r) {
      if (r.ok && r.json.url) {
        window.location.href = r.json.url;
      } else {
        status.textContent = 'The upload failed: ' + (r.json.message || r.json.error || 'unknown error');
      }
    }).catch(function (err) {
      status.textContent = 'The upload failed: ' + (err.message || err);
    });
  });
}());
