//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The constants of org.hl7.fhir.convertors.VersionConvertorConstants (and the extension urls
 * from elsewhere in core) that the convertors use.
 *
 * @module library/fhir/convertors/VersionConvertorConstants
 */

module.exports = {
  EXT_OLD_CONCEPTMAP_EQUIVALENCE: 'http://hl7.org/fhir/1.0/StructureDefinition/extension-ConceptMap.element.target.equivalence',
  // The R3-R4B equivalences that come back unchanged from the R5 relationship they convert to. Only the
  // others (equal, subsumes, specializes, inexact) need EXT_OLD_CONCEPTMAP_EQUIVALENCE to round-trip
  CONCEPTMAP_EQUIVALENCES_KEPT_BY_RELATIONSHIP: new Set(['relatedto', 'equivalent', 'wider', 'narrower', 'disjoint']),
  EXT_VERSION_ALGORITHM: 'http://hl7.org/fhir/5.0/StructureDefinition/extension-CanonicalResource.versionAlgorithm',
  EXT_OPDEF_ORIGINAL_TYPE: 'http://hl7.org/fhir/4.0/StructureDefinition/extension-OperationDefinition.parameter.type',
  EXT_EXPRESSION_LANGUAGE: 'http://hl7.org/fhir/4.0/StructureDefinition/extension-Expression.language',
  EXT_ORIGINAL_DATATYPE: 'http://hl7.org/fhir/tools/StructureDefinition/original-datatype',
  // ExtensionDefinitions.EXT_CM_NOMAP_COMMENT
  EXT_CM_NOMAP_COMMENT: 'http://hl7.org/fhir/4.0/StructureDefinition/extension-ConceptMap.group.element.target.comment'
};
