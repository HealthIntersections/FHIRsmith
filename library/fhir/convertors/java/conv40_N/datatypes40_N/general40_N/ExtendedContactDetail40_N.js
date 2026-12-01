//
// Generated from conv40_N/datatypes40_N/general40_N/ExtendedContactDetail40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../../runtime');
const ContactPoint40_N = require('./ContactPoint40_N');
const CrossVersionDatatype40_N = require('../special40_N/CrossVersionDatatype40_N');


function isTelecomOnly(c) {
  return ((((((c.hasTelecom() && !c.hasPurpose()) && !c.hasName()) && !c.hasAddress()) && !c.hasOrganization()) && !c.hasPeriod()) && !c.hasId()) && !c.hasExtension();
}

function convertContacts$1(src, telecom, extensions, url) {
  for (let c of $J.iter(src)) {
    if (($J.same(c, $J.m(src, "get", 0))) && isTelecomOnly(c)) {
      for (let cp of $J.iter(c.getTelecomList())) {
        $J.m(telecom, "add", ContactPoint40_N.convertContactPoint$2(cp));
      }
    } else {
      $J.m(extensions, "add", CrossVersionDatatype40_N.convertToExtension(url, c));
    }
  }
}

function convertContacts$2(telecom, extensions, url, addContact) {
  if (!$J.m(telecom, "isEmpty")) {
    let c = $J.m(addContact, "get");
    for (let t of $J.iter(telecom)) {
      c.addTelecom(ContactPoint40_N.convertContactPoint$1(t));
    }
  }
  for (let ext of $J.iter(extensions)) {
    if ($J.m(url, "equals", ext.getUrl())) {
      CrossVersionDatatype40_N.populateDatatype(ext, $J.m(addContact, "get"));
    }
  }
}

function convertContacts(...a) {
  if (a.length === 4 && (a[0] == null || $J.isInstance(a[0], null, 'java:List')) && (a[1] == null || $J.isInstance(a[1], null, 'java:List')) && (a[2] == null || $J.isInstance(a[2], null, 'java:List')) && (a[3] == null || typeof a[3] === 'string')) {
    return convertContacts$1(...a);
  }
  if (a.length === 4 && (a[0] == null || $J.isInstance(a[0], null, 'java:List')) && (a[1] == null || $J.isInstance(a[1], null, 'java:List')) && (a[2] == null || typeof a[2] === 'string')) {
    return convertContacts$2(...a);
  }
  throw new $J.IllegalArgumentException('No overload of convertContacts for ' + $J.describeArgs(a));
}
Object.assign(module.exports, {
  isTelecomOnly,
  convertContacts,
  convertContacts$1,
  convertContacts$2
});
