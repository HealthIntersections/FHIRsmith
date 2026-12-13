// A code system's settings page (mappings/pages.js settingsPage): deleting a version asks first.
(function () {
  'use strict';
  var forms = document.querySelectorAll('form.mappings-delete');
  for (var i = 0; i < forms.length; i++) {
    forms[i].addEventListener('submit', function (e) {
      if (!window.confirm('Delete this version, with its codes\' facts for this version? This cannot be undone.')) {
        e.preventDefault();
      }
    });
  }
}());
