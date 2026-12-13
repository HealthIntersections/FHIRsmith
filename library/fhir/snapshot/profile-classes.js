//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Small classes the snapshot generator shares: Java's org.hl7.fhir.services.conformance
 * ElementRedirection, and conformance.profile BindingResolution and ProfileKnowledgeProvider.
 *
 * @module library/fhir/snapshot/profile-classes
 */

class ElementRedirection {
  constructor(element, path) {
    this.path = path;
    this.element = element;
  }

  getElement() {
    return this.element;
  }

  getPath() {
    return this.path;
  }

  toString() {
    return (this.element ? this.element.id || this.element.path : 'null') + ' : ' + this.path;
  }
}

class BindingResolution {
  constructor(display = null, url = null) {
    this.display = display;
    this.url = url;
    this.uri = null;
    this.external = false;
  }
}

/**
 * Java ProfileKnowledgeProvider: what the generator asks of whatever it is generating for (links
 * for the IG publisher). The default knows nothing, as no provider; pass one with the methods it
 * overrides.
 */
class ProfileKnowledgeProvider {
  isDatatype() {
    return false;
  }

  isPrimitiveType() {
    return false;
  }

  isResource() {
    return false;
  }

  hasLinkFor() {
    return false;
  }

  getLinkFor() {
    return null;
  }

  resolveBinding() {
    return null;
  }

  getLinkForProfile() {
    return null;
  }

  prependLinks() {
    return false;
  }

  getLinkForUrl() {
    return null;
  }

  getCanonicalForDefaultContext() {
    return null;
  }

  getDefinitionsName() {
    return null;
  }
}

module.exports = { ElementRedirection, BindingResolution, ProfileKnowledgeProvider };
