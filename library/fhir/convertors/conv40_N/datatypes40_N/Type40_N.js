//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.Type40_N: convert a value of any datatype, by
 * its type. Values are typed values ({ type, v }: see conversion-support); the result has the
 * type it is in the other version.
 *
 * The datatypes not yet ported are listed in NOT_YET_PORTED: they fail as Java fails for a type
 * it doesn't handle.
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/Type40_N
 */

const S = require('../../conversion-support');
const P = require('./primitive40_N');

const general = name => require('./general40_N/' + name);
const metadata = name => require('./metadata40_N/' + name);
const special = name => require('./special40_N/' + name);

// type -> [function to R6, function to R4, the type in R4 (if not the same)]
const TYPES = {
  base64Binary: [v => P.Base64Binary40_N.convertBase64BinaryToR6(v), v => P.Base64Binary40_N.convertBase64BinaryToR4(v)],
  boolean: [v => P.Boolean40_N.convertBooleanToR6(v), v => P.Boolean40_N.convertBooleanToR4(v)],
  canonical: [v => P.Canonical40_N.convertCanonicalToR6(v), v => P.Canonical40_N.convertCanonicalToR4(v)],
  code: [v => P.Code40_N.convertCodeToR6(v), v => P.Code40_N.convertCodeToR4(v)],
  date: [v => P.Date40_N.convertDateToR6(v), v => P.Date40_N.convertDateToR4(v)],
  dateTime: [v => P.DateTime40_N.convertDateTimeToR6(v), v => P.DateTime40_N.convertDateTimeToR4(v)],
  decimal: [v => P.Decimal40_N.convertDecimalToR6(v), v => P.Decimal40_N.convertDecimalToR4(v)],
  id: [v => P.Id40_N.convertIdToR6(v), v => P.Id40_N.convertIdToR4(v)],
  instant: [v => P.Instant40_N.convertInstantToR6(v), v => P.Instant40_N.convertInstantToR4(v)],
  unsignedInt: [v => P.UnsignedInt40_N.convertUnsignedIntToR6(v), v => P.UnsignedInt40_N.convertUnsignedIntToR4(v)],
  positiveInt: [v => P.PositiveInt40_N.convertPositiveIntToR6(v), v => P.PositiveInt40_N.convertPositiveIntToR4(v)],
  integer: [v => P.Integer40_N.convertIntegerToR6(v), v => P.Integer40_N.convertIntegerToR4(v)],
  integer64: [null, v => P.Integer40_N.convertInteger64ToR4(v), 'integer'],
  markdown: [v => P.MarkDown40_N.convertMarkdownToR6(v), v => P.MarkDown40_N.convertMarkdownToR4(v)],
  oid: [v => P.Oid40_N.convertOidToR6(v), v => P.Oid40_N.convertOidToR4(v)],
  string: [v => P.String40_N.convertStringToR6(v), v => P.String40_N.convertStringToR4(v)],
  time: [v => P.Time40_N.convertTimeToR6(v), v => P.Time40_N.convertTimeToR4(v)],
  url: [v => P.Url40_N.convertUrlToR6(v), v => P.Url40_N.convertUrlToR4(v)],
  uuid: [v => P.Uuid40_N.convertUuidToR6(v), v => P.Uuid40_N.convertUuidToR4(v)],
  uri: [v => P.Uri40_N.convertUriToR6(v), v => P.Uri40_N.convertUriToR4(v)],
  Extension: [v => special('Extension40_N').convertExtensionToR6(v), v => special('Extension40_N').convertExtensionToR4(v)],
  Narrative: [v => special('Narrative40_N').convertNarrativeToR6(v), v => special('Narrative40_N').convertNarrativeToR4(v)],
  Age: [v => general('Age40_N').convertAgeToR6(v), v => general('Age40_N').convertAgeToR4(v)],
  Count: [v => general('Count40_N').convertCountToR6(v), v => general('Count40_N').convertCountToR4(v)],
  Distance: [v => general('Distance40_N').convertDistanceToR6(v), v => general('Distance40_N').convertDistanceToR4(v)],
  Duration: [v => general('Duration40_N').convertDurationToR6(v), v => general('Duration40_N').convertDurationToR4(v)],
  DataRequirement: [v => metadata('DataRequirement40_N').convertDataRequirementToR6(v), v => metadata('DataRequirement40_N').convertDataRequirementToR4(v)],
  Expression: [v => metadata('Expression40_N').convertExpressionToR6(v), v => metadata('Expression40_N').convertExpressionToR4(v)],
  ParameterDefinition: [v => metadata('ParameterDefinition40_N').convertParameterDefinitionToR6(v), v => metadata('ParameterDefinition40_N').convertParameterDefinitionToR4(v)],
  TriggerDefinition: [v => metadata('TriggerDefinition40_N').convertTriggerDefinitionToR6(v), v => metadata('TriggerDefinition40_N').convertTriggerDefinitionToR4(v)],
  Attachment: [v => general('Attachment40_N').convertAttachmentToR6(v), v => general('Attachment40_N').convertAttachmentToR4(v)],
  CodeableConcept: [v => general('CodeableConcept40_N').convertCodeableConceptToR6(v), v => general('CodeableConcept40_N').convertCodeableConceptToR4(v)],
  Coding: [v => general('Coding40_N').convertCodingToR6(v), v => general('Coding40_N').convertCodingToR4(v)],
  ContactDetail: [v => metadata('ContactDetail40_N').convertContactDetailToR6(v), v => metadata('ContactDetail40_N').convertContactDetailToR4(v)],
  ContactPoint: [v => general('ContactPoint40_N').convertContactPointToR6(v), v => general('ContactPoint40_N').convertContactPointToR4(v)],
  Identifier: [v => general('Identifier40_N').convertIdentifierToR6(v), v => general('Identifier40_N').convertIdentifierToR4(v)],
  Meta: [v => special('Meta40_N').convertMetaToR6(v), v => special('Meta40_N').convertMetaToR4(v)],
  Period: [v => general('Period40_N').convertPeriodToR6(v), v => general('Period40_N').convertPeriodToR4(v)],
  Quantity: [v => general('Quantity40_N').convertQuantityToR6(v), v => general('Quantity40_N').convertQuantityToR4(v)],
  Range: [v => general('Range40_N').convertRangeToR6(v), v => general('Range40_N').convertRangeToR4(v)],
  Reference: [v => special('Reference40_N').convertReferenceToR6(v), v => special('Reference40_N').convertReferenceToR4(v)],
  RelatedArtifact: [v => metadata('RelatedArtifact40_N').convertRelatedArtifactToR6(v), v => metadata('RelatedArtifact40_N').convertRelatedArtifactToR4(v)],
  UsageContext: [v => metadata('UsageContext40_N').convertUsageContextToR6(v), v => metadata('UsageContext40_N').convertUsageContextToR4(v)]
};

/**
 * The datatypes Java's Type40_N handles that aren't ported yet (they fail, as Java does for a
 * type it doesn't handle)
 */
const NOT_YET_PORTED = ['Address', 'Annotation', 'Dosage', 'HumanName', 'MarketingStatus', 'Money', 'ProductShelfLife', 'MoneyQuantity',
  'SimpleQuantity', 'Ratio', 'SampledData', 'Signature', 'Timing', 'ElementDefinition'];

class Type40_N {
  constructor(advisor) {
    this.advisor = advisor;
  }

  convertTypeToR6(src) {
    if (!S.hasTyped(src)) {
      return null;
    }
    const t = TYPES[src.type];
    if (t && t[0]) {
      return { type: src.type, v: t[0](src.v) };
    }
    if (this.advisor.failFastOnNullOrUnknownEntry()) {
      throw new S.FHIRException('The type ' + src.type + ' cannot be converted from R4 to RN');
    }
    return null;
  }

  convertTypeToR4(src) {
    if (!S.hasTyped(src)) {
      return null;
    }
    const t = TYPES[src.type];
    if (t && t[1]) {
      return { type: t[2] || src.type, v: t[1](src.v) };
    }
    if (this.advisor.failFastOnNullOrUnknownEntry()) {
      throw new S.FHIRException('The type ' + src.type + ' cannot be converted from RN to R4');
    }
    return null;
  }
}

module.exports = { Type40_N, NOT_YET_PORTED };
