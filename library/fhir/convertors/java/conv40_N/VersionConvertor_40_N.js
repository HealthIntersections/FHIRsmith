//
// Generated from conv40_N/VersionConvertor_40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../runtime');
const BackboneElement40_N = require('./datatypes40_N/BackboneElement40_N');
const Element40_N = require('./datatypes40_N/Element40_N');
const Resource40_N = require('./resources40_N/Resource40_N');
const Type40_N = require('./datatypes40_N/Type40_N');

class VersionConvertor_40_N {
  constructor(advisor$) {
    this.$advisor = null;
    this.elementConvertor = null;
    this.backboneElementConvertor = null;
    this.resourceConvertor = null;
    this.typeConvertor = null;
    this.$advisor = advisor$;
    this.elementConvertor = new Element40_N.Element40_N(advisor$);
    this.backboneElementConvertor = BackboneElement40_N;
    this.resourceConvertor = new Resource40_N.Resource40_N(advisor$);
    this.typeConvertor = new Type40_N.Type40_N(advisor$);
  }
  advisor() {
    return this.$advisor;
  }

  copyResource$1(src, tgt) {
    this.resourceConvertor.copyResource(src, tgt);
  }

  copyResource$2(src, tgt) {
    this.resourceConvertor.copyResource(src, tgt);
  }

  copyResource(...a) {
    if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Resource')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Resource'))) {
      return this.copyResource$1(...a);
    }
    if (a.length === 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Resource')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Resource'))) {
      return this.copyResource$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of copyResource for ' + $J.describeArgs(a));
  }
  convertResource$1(src) {
    $J.context('40_N').init(this);
    try {
      return this.resourceConvertor.convertResource(src);
    } finally {
      $J.context('40_N').close();
    }
  }

  convertResource$2(src) {
    $J.context('40_N').init(this);
    try {
      return this.resourceConvertor.convertResource(src);
    } finally {
      $J.context('40_N').close();
    }
  }

  convertResource(...a) {
    if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Resource'))) {
      return this.convertResource$1(...a);
    }
    if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Resource'))) {
      return this.convertResource$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of convertResource for ' + $J.describeArgs(a));
  }
  convertType$1(src) {
    $J.context('40_N').init(this);
    try {
      return this.typeConvertor.convertType(src);
    } finally {
      $J.context('40_N').close();
    }
  }

  convertType$2(src) {
    $J.context('40_N').init(this);
    try {
      return this.typeConvertor.convertType(src);
    } finally {
      $J.context('40_N').close();
    }
  }

  convertType(...a) {
    if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Type'))) {
      return this.convertType$1(...a);
    }
    if (a.length === 1 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DataType'))) {
      return this.convertType$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of convertType for ' + $J.describeArgs(a));
  }
  copyDomainResource$1(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    this.resourceConvertor.copyDomainResource(src, tgt, extensionUrlsToIgnore);
  }

  copyDomainResource$2(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    this.resourceConvertor.copyDomainResource(src, tgt, extensionUrlsToIgnore);
  }

  copyDomainResource(...a) {
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'DomainResource')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'DomainResource'))) {
      return this.copyDomainResource$1(...a);
    }
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'DomainResource')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'DomainResource'))) {
      return this.copyDomainResource$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of copyDomainResource for ' + $J.describeArgs(a));
  }
  copyElement$1(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    this.elementConvertor.copyElement(src, tgt, extensionUrlsToIgnore);
  }

  copyElement$2(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    this.elementConvertor.copyElement(src, tgt, extensionUrlsToIgnore);
  }

  copyElement(...a) {
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'Element')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'Element'))) {
      return this.copyElement$1(...a);
    }
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'Element')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'Element'))) {
      return this.copyElement$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of copyElement for ' + $J.describeArgs(a));
  }
  copyBackboneElement$1(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    this.backboneElementConvertor.copyBackboneElement(src, tgt, extensionUrlsToIgnore);
  }

  copyBackboneElement$2(src, tgt, ...extensionUrlsToIgnore) {
    extensionUrlsToIgnore = $J.varargs(extensionUrlsToIgnore);
    this.backboneElementConvertor.copyBackboneElement(src, tgt, extensionUrlsToIgnore);
  }

  copyBackboneElement(...a) {
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r6', 'BackboneElement')) && (a[1] == null || $J.isInstance(a[1], 'r4', 'BackboneElement'))) {
      return this.copyBackboneElement$1(...a);
    }
    if (a.length >= 2 && (a[0] == null || $J.isInstance(a[0], 'r4', 'BackboneElement')) && (a[1] == null || $J.isInstance(a[1], 'r6', 'BackboneElement'))) {
      return this.copyBackboneElement$2(...a);
    }
    throw new $J.IllegalArgumentException('No overload of copyBackboneElement for ' + $J.describeArgs(a));
  }
}
Object.assign(module.exports, { VersionConvertor_40_N });
