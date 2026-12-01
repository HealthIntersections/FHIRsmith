//
// Generated from conv40_N/datatypes40_N/Type40_N.java (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
'use strict';

const $J = require('../../runtime');
const Address40_N = require('./general40_N/Address40_N');
const Age40_N = require('./general40_N/Age40_N');
const Annotation40_N = require('./general40_N/Annotation40_N');
const Attachment40_N = require('./general40_N/Attachment40_N');
const Base64Binary40_N = require('./primitive40_N/Base64Binary40_N');
const Boolean40_N = require('./primitive40_N/Boolean40_N');
const Canonical40_N = require('./primitive40_N/Canonical40_N');
const Code40_N = require('./primitive40_N/Code40_N');
const CodeableConcept40_N = require('./general40_N/CodeableConcept40_N');
const Coding40_N = require('./general40_N/Coding40_N');
const ContactDetail40_N = require('./metadata40_N/ContactDetail40_N');
const ContactPoint40_N = require('./general40_N/ContactPoint40_N');
const Count40_N = require('./general40_N/Count40_N');
const DataRequirement40_N = require('./metadata40_N/DataRequirement40_N');
const Date40_N = require('./primitive40_N/Date40_N');
const DateTime40_N = require('./primitive40_N/DateTime40_N');
const Decimal40_N = require('./primitive40_N/Decimal40_N');
const Distance40_N = require('./general40_N/Distance40_N');
const Dosage40_N = require('./special40_N/Dosage40_N');
const Duration40_N = require('./general40_N/Duration40_N');
const ElementDefinition40_N = require('./special40_N/ElementDefinition40_N');
const Expression40_N = require('./metadata40_N/Expression40_N');
const Extension40_N = require('./special40_N/Extension40_N');
const HumanName40_N = require('./general40_N/HumanName40_N');
const Id40_N = require('./primitive40_N/Id40_N');
const Identifier40_N = require('./general40_N/Identifier40_N');
const Instant40_N = require('./primitive40_N/Instant40_N');
const Integer40_N = require('./primitive40_N/Integer40_N');
const MarkDown40_N = require('./primitive40_N/MarkDown40_N');
const MarketingStatus40_N = require('../resources40_N/MarketingStatus40_N');
const Meta40_N = require('./special40_N/Meta40_N');
const Money40_N = require('./general40_N/Money40_N');
const MoneyQuantity40_N = require('./general40_N/MoneyQuantity40_N');
const Narrative40_N = require('./special40_N/Narrative40_N');
const Oid40_N = require('./primitive40_N/Oid40_N');
const ParameterDefinition40_N = require('./metadata40_N/ParameterDefinition40_N');
const Period40_N = require('./general40_N/Period40_N');
const PositiveInt40_N = require('./primitive40_N/PositiveInt40_N');
const ProductShelfLife40_N = require('../resources40_N/ProductShelfLife40_N');
const Quantity40_N = require('./general40_N/Quantity40_N');
const Range40_N = require('./general40_N/Range40_N');
const Ratio40_N = require('./general40_N/Ratio40_N');
const Reference40_N = require('./special40_N/Reference40_N');
const RelatedArtifact40_N = require('./metadata40_N/RelatedArtifact40_N');
const SampledData40_N = require('./general40_N/SampledData40_N');
const Signature40_N = require('./general40_N/Signature40_N');
const SimpleQuantity40_N = require('./general40_N/SimpleQuantity40_N');
const String40_N = require('./primitive40_N/String40_N');
const Time40_N = require('./primitive40_N/Time40_N');
const Timing40_N = require('./general40_N/Timing40_N');
const TriggerDefinition40_N = require('./metadata40_N/TriggerDefinition40_N');
const UnsignedInt40_N = require('./primitive40_N/UnsignedInt40_N');
const Uri40_N = require('./primitive40_N/Uri40_N');
const Url40_N = require('./primitive40_N/Url40_N');
const UsageContext40_N = require('./metadata40_N/UsageContext40_N');
const Uuid40_N = require('./primitive40_N/Uuid40_N');

class Type40_N {
  constructor(advisor) {
    this.advisor = null;
    this.advisor = advisor;
  }
  convertType$1(src) {
    if ((src == null) || $J.m(src, "isEmpty")) {
      return null;
    }
    if ($J.isInstance(src, 'r4', 'Base64BinaryType')) {
      return Base64Binary40_N.convertBase64Binary($J.cast(src, 'r4', 'Base64BinaryType'));
    }
    if ($J.isInstance(src, 'r4', 'BooleanType')) {
      return Boolean40_N.convertBoolean($J.cast(src, 'r4', 'BooleanType'));
    }
    if ($J.isInstance(src, 'r4', 'CanonicalType')) {
      return Canonical40_N.convertCanonical($J.cast(src, 'r4', 'CanonicalType'));
    }
    if ($J.isInstance(src, 'r4', 'CodeType')) {
      return Code40_N.convertCode($J.cast(src, 'r4', 'CodeType'));
    }
    if ($J.isInstance(src, 'r4', 'DateType')) {
      return Date40_N.convertDate($J.cast(src, 'r4', 'DateType'));
    }
    if ($J.isInstance(src, 'r4', 'DateTimeType')) {
      return DateTime40_N.convertDateTime($J.cast(src, 'r4', 'DateTimeType'));
    }
    if ($J.isInstance(src, 'r4', 'DecimalType')) {
      return Decimal40_N.convertDecimal($J.cast(src, 'r4', 'DecimalType'));
    }
    if ($J.isInstance(src, 'r4', 'IdType')) {
      return Id40_N.convertId($J.cast(src, 'r4', 'IdType'));
    }
    if ($J.isInstance(src, 'r4', 'InstantType')) {
      return Instant40_N.convertInstant($J.cast(src, 'r4', 'InstantType'));
    }
    if ($J.isInstance(src, 'r4', 'UnsignedIntType')) {
      return UnsignedInt40_N.convertUnsignedInt($J.cast(src, 'r4', 'UnsignedIntType'));
    }
    if ($J.isInstance(src, 'r4', 'PositiveIntType')) {
      return PositiveInt40_N.convertPositiveInt($J.cast(src, 'r4', 'PositiveIntType'));
    }
    if ($J.isInstance(src, 'r4', 'IntegerType')) {
      return Integer40_N.convertInteger($J.cast(src, 'r4', 'IntegerType'));
    }
    if ($J.isInstance(src, 'r4', 'MarkdownType')) {
      return MarkDown40_N.convertMarkdown($J.cast(src, 'r4', 'MarkdownType'));
    }
    if ($J.isInstance(src, 'r4', 'OidType')) {
      return Oid40_N.convertOid($J.cast(src, 'r4', 'OidType'));
    }
    if ($J.isInstance(src, 'r4', 'TimeType')) {
      return Time40_N.convertTime($J.cast(src, 'r4', 'TimeType'));
    }
    if ($J.isInstance(src, 'r4', 'UrlType')) {
      return Url40_N.convertUrl($J.cast(src, 'r4', 'UrlType'));
    }
    if ($J.isInstance(src, 'r4', 'UuidType')) {
      return Uuid40_N.convertUuid($J.cast(src, 'r4', 'UuidType'));
    }
    if ($J.isInstance(src, 'r4', 'UriType')) {
      return Uri40_N.convertUri($J.cast(src, 'r4', 'UriType'));
    }
    if ($J.isInstance(src, 'r4', 'StringType')) {
      return String40_N.convertString($J.cast(src, 'r4', 'StringType'));
    }
    if ($J.isInstance(src, 'r4', 'Extension')) {
      return Extension40_N.convertExtension($J.cast(src, 'r4', 'Extension'));
    }
    if ($J.isInstance(src, 'r4', 'Narrative')) {
      return Narrative40_N.convertNarrative($J.cast(src, 'r4', 'Narrative'));
    }
    if ($J.isInstance(src, 'r4', 'Address')) {
      return Address40_N.convertAddress($J.cast(src, 'r4', 'Address'));
    }
    if ($J.isInstance(src, 'r4', 'Age')) {
      return Age40_N.convertAge($J.cast(src, 'r4', 'Age'));
    }
    if ($J.isInstance(src, 'r4', 'Annotation')) {
      return Annotation40_N.convertAnnotation($J.cast(src, 'r4', 'Annotation'));
    }
    if ($J.isInstance(src, 'r4', 'Attachment')) {
      return Attachment40_N.convertAttachment($J.cast(src, 'r4', 'Attachment'));
    }
    if ($J.isInstance(src, 'r4', 'CodeableConcept')) {
      return CodeableConcept40_N.convertCodeableConcept($J.cast(src, 'r4', 'CodeableConcept'));
    }
    if ($J.isInstance(src, 'r4', 'Coding')) {
      return Coding40_N.convertCoding($J.cast(src, 'r4', 'Coding'));
    }
    if ($J.isInstance(src, 'r4', 'ContactDetail')) {
      return ContactDetail40_N.convertContactDetail($J.cast(src, 'r4', 'ContactDetail'));
    }
    if ($J.isInstance(src, 'r4', 'ContactPoint')) {
      return ContactPoint40_N.convertContactPoint($J.cast(src, 'r4', 'ContactPoint'));
    }
    if ($J.isInstance(src, 'r4', 'Count')) {
      return Count40_N.convertCount($J.cast(src, 'r4', 'Count'));
    }
    if ($J.isInstance(src, 'r4', 'DataRequirement')) {
      return DataRequirement40_N.convertDataRequirement($J.cast(src, 'r4', 'DataRequirement'));
    }
    if ($J.isInstance(src, 'r4', 'Distance')) {
      return Distance40_N.convertDistance($J.cast(src, 'r4', 'Distance'));
    }
    if ($J.isInstance(src, 'r4', 'Dosage')) {
      return Dosage40_N.convertDosage($J.cast(src, 'r4', 'Dosage'));
    }
    if ($J.isInstance(src, 'r4', 'Duration')) {
      return Duration40_N.convertDuration($J.cast(src, 'r4', 'Duration'));
    }
    if ($J.isInstance(src, 'r4', 'Expression')) {
      return Expression40_N.convertExpression($J.cast(src, 'r4', 'Expression'));
    }
    if ($J.isInstance(src, 'r4', 'HumanName')) {
      return HumanName40_N.convertHumanName($J.cast(src, 'r4', 'HumanName'));
    }
    if ($J.isInstance(src, 'r4', 'Identifier')) {
      return Identifier40_N.convertIdentifier($J.cast(src, 'r4', 'Identifier'));
    }
    if ($J.isInstance(src, 'r4', 'MarketingStatus')) {
      return MarketingStatus40_N.convertMarketingStatus($J.cast(src, 'r4', 'MarketingStatus'));
    }
    if ($J.isInstance(src, 'r4', 'Meta')) {
      return Meta40_N.convertMeta($J.cast(src, 'r4', 'Meta'));
    }
    if ($J.isInstance(src, 'r4', 'Money')) {
      return Money40_N.convertMoney($J.cast(src, 'r4', 'Money'));
    }
    if ($J.isInstance(src, 'r4', 'ParameterDefinition')) {
      return ParameterDefinition40_N.convertParameterDefinition($J.cast(src, 'r4', 'ParameterDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'Period')) {
      return Period40_N.convertPeriod($J.cast(src, 'r4', 'Period'));
    }
    if ($J.isInstance(src, 'r4', 'ProductShelfLife')) {
      return ProductShelfLife40_N.convertProductShelfLife($J.cast(src, 'r4', 'ProductShelfLife'));
    }
    if ($J.isInstance(src, 'r4', 'MoneyQuantity')) {
      return MoneyQuantity40_N.convertMoneyQuantity($J.cast(src, 'r4', 'MoneyQuantity'));
    }
    if ($J.isInstance(src, 'r4', 'SimpleQuantity')) {
      return SimpleQuantity40_N.convertSimpleQuantity($J.cast(src, 'r4', 'SimpleQuantity'));
    }
    if ($J.isInstance(src, 'r4', 'Quantity')) {
      return Quantity40_N.convertQuantity($J.cast(src, 'r4', 'Quantity'));
    }
    if ($J.isInstance(src, 'r4', 'Range')) {
      return Range40_N.convertRange($J.cast(src, 'r4', 'Range'));
    }
    if ($J.isInstance(src, 'r4', 'Ratio')) {
      return Ratio40_N.convertRatio($J.cast(src, 'r4', 'Ratio'));
    }
    if ($J.isInstance(src, 'r4', 'Reference')) {
      return Reference40_N.convertReference($J.cast(src, 'r4', 'Reference'));
    }
    if ($J.isInstance(src, 'r4', 'RelatedArtifact')) {
      return RelatedArtifact40_N.convertRelatedArtifact($J.cast(src, 'r4', 'RelatedArtifact'));
    }
    if ($J.isInstance(src, 'r4', 'SampledData')) {
      return SampledData40_N.convertSampledData($J.cast(src, 'r4', 'SampledData'));
    }
    if ($J.isInstance(src, 'r4', 'Signature')) {
      return Signature40_N.convertSignature($J.cast(src, 'r4', 'Signature'));
    }
    if ($J.isInstance(src, 'r4', 'Timing')) {
      return Timing40_N.convertTiming($J.cast(src, 'r4', 'Timing'));
    }
    if ($J.isInstance(src, 'r4', 'TriggerDefinition')) {
      return TriggerDefinition40_N.convertTriggerDefinition($J.cast(src, 'r4', 'TriggerDefinition'));
    }
    if ($J.isInstance(src, 'r4', 'UsageContext')) {
      return UsageContext40_N.convertUsageContext($J.cast(src, 'r4', 'UsageContext'));
    }
    if ($J.isInstance(src, 'r4', 'ElementDefinition')) {
      return ElementDefinition40_N.convertElementDefinition($J.cast(src, 'r4', 'ElementDefinition'));
    }
    if (this.advisor.failFastOnNullOrUnknownEntry()) {
      throw new $J.FHIRException(("The type " + src.fhirType()) + " cannot be converted from R4 to RN");
    } else {
      return null;
    }
  }

  convertType$2(src) {
    if ((src == null) || $J.m(src, "isEmpty")) {
      return null;
    }
    if ($J.isInstance(src, 'r6', 'Base64BinaryType')) {
      return Base64Binary40_N.convertBase64Binary($J.cast(src, 'r6', 'Base64BinaryType'));
    }
    if ($J.isInstance(src, 'r6', 'BooleanType')) {
      return Boolean40_N.convertBoolean($J.cast(src, 'r6', 'BooleanType'));
    }
    if ($J.isInstance(src, 'r6', 'CanonicalType')) {
      return Canonical40_N.convertCanonical($J.cast(src, 'r6', 'CanonicalType'));
    }
    if ($J.isInstance(src, 'r6', 'CodeType')) {
      return Code40_N.convertCode($J.cast(src, 'r6', 'CodeType'));
    }
    if ($J.isInstance(src, 'r6', 'DateType')) {
      return Date40_N.convertDate($J.cast(src, 'r6', 'DateType'));
    }
    if ($J.isInstance(src, 'r6', 'DateTimeType')) {
      return DateTime40_N.convertDateTime($J.cast(src, 'r6', 'DateTimeType'));
    }
    if ($J.isInstance(src, 'r6', 'DecimalType')) {
      return Decimal40_N.convertDecimal($J.cast(src, 'r6', 'DecimalType'));
    }
    if ($J.isInstance(src, 'r6', 'IdType')) {
      return Id40_N.convertId($J.cast(src, 'r6', 'IdType'));
    }
    if ($J.isInstance(src, 'r6', 'InstantType')) {
      return Instant40_N.convertInstant($J.cast(src, 'r6', 'InstantType'));
    }
    if ($J.isInstance(src, 'r6', 'MarkdownType')) {
      return MarkDown40_N.convertMarkdown($J.cast(src, 'r6', 'MarkdownType'));
    }
    if ($J.isInstance(src, 'r6', 'OidType')) {
      return Oid40_N.convertOid($J.cast(src, 'r6', 'OidType'));
    }
    if ($J.isInstance(src, 'r6', 'PositiveIntType')) {
      return PositiveInt40_N.convertPositiveInt($J.cast(src, 'r6', 'PositiveIntType'));
    }
    if ($J.isInstance(src, 'r6', 'StringType')) {
      return String40_N.convertString($J.cast(src, 'r6', 'StringType'));
    }
    if ($J.isInstance(src, 'r6', 'TimeType')) {
      return Time40_N.convertTime($J.cast(src, 'r6', 'TimeType'));
    }
    if ($J.isInstance(src, 'r6', 'UnsignedIntType')) {
      return UnsignedInt40_N.convertUnsignedInt($J.cast(src, 'r6', 'UnsignedIntType'));
    }
    if ($J.isInstance(src, 'r6', 'IntegerType')) {
      return Integer40_N.convertInteger($J.cast(src, 'r6', 'IntegerType'));
    }
    if ($J.isInstance(src, 'r6', 'Integer64Type')) {
      return Integer40_N.convertInteger64($J.cast(src, 'r6', 'Integer64Type'));
    }
    if ($J.isInstance(src, 'r6', 'UrlType')) {
      return Url40_N.convertUrl($J.cast(src, 'r6', 'UrlType'));
    }
    if ($J.isInstance(src, 'r6', 'UuidType')) {
      return Uuid40_N.convertUuid($J.cast(src, 'r6', 'UuidType'));
    }
    if ($J.isInstance(src, 'r6', 'UriType')) {
      return Uri40_N.convertUri($J.cast(src, 'r6', 'UriType'));
    }
    if ($J.isInstance(src, 'r6', 'Extension')) {
      return Extension40_N.convertExtension($J.cast(src, 'r6', 'Extension'));
    }
    if ($J.isInstance(src, 'r6', 'Narrative')) {
      return Narrative40_N.convertNarrative($J.cast(src, 'r6', 'Narrative'));
    }
    if ($J.isInstance(src, 'r6', 'Address')) {
      return Address40_N.convertAddress($J.cast(src, 'r6', 'Address'));
    }
    if ($J.isInstance(src, 'r6', 'Age')) {
      return Age40_N.convertAge($J.cast(src, 'r6', 'Age'));
    }
    if ($J.isInstance(src, 'r6', 'Annotation')) {
      return Annotation40_N.convertAnnotation($J.cast(src, 'r6', 'Annotation'));
    }
    if ($J.isInstance(src, 'r6', 'Attachment')) {
      return Attachment40_N.convertAttachment($J.cast(src, 'r6', 'Attachment'));
    }
    if ($J.isInstance(src, 'r6', 'CodeableConcept')) {
      return CodeableConcept40_N.convertCodeableConcept($J.cast(src, 'r6', 'CodeableConcept'));
    }
    if ($J.isInstance(src, 'r6', 'Coding')) {
      return Coding40_N.convertCoding($J.cast(src, 'r6', 'Coding'));
    }
    if ($J.isInstance(src, 'r6', 'ContactDetail')) {
      return ContactDetail40_N.convertContactDetail($J.cast(src, 'r6', 'ContactDetail'));
    }
    if ($J.isInstance(src, 'r6', 'ContactPoint')) {
      return ContactPoint40_N.convertContactPoint($J.cast(src, 'r6', 'ContactPoint'));
    }
    if ($J.isInstance(src, 'r6', 'Count')) {
      return Count40_N.convertCount($J.cast(src, 'r6', 'Count'));
    }
    if ($J.isInstance(src, 'r6', 'DataRequirement')) {
      return DataRequirement40_N.convertDataRequirement($J.cast(src, 'r6', 'DataRequirement'));
    }
    if ($J.isInstance(src, 'r6', 'Distance')) {
      return Distance40_N.convertDistance($J.cast(src, 'r6', 'Distance'));
    }
    if ($J.isInstance(src, 'r6', 'Dosage')) {
      return Dosage40_N.convertDosage($J.cast(src, 'r6', 'Dosage'));
    }
    if ($J.isInstance(src, 'r6', 'Duration')) {
      return Duration40_N.convertDuration($J.cast(src, 'r6', 'Duration'));
    }
    if ($J.isInstance(src, 'r6', 'Expression')) {
      return Expression40_N.convertExpression($J.cast(src, 'r6', 'Expression'));
    }
    if ($J.isInstance(src, 'r6', 'HumanName')) {
      return HumanName40_N.convertHumanName($J.cast(src, 'r6', 'HumanName'));
    }
    if ($J.isInstance(src, 'r6', 'Identifier')) {
      return Identifier40_N.convertIdentifier($J.cast(src, 'r6', 'Identifier'));
    }
    if ($J.isInstance(src, 'r6', 'MarketingStatus')) {
      return MarketingStatus40_N.convertMarketingStatus($J.cast(src, 'r6', 'MarketingStatus'));
    }
    if ($J.isInstance(src, 'r6', 'Meta')) {
      return Meta40_N.convertMeta($J.cast(src, 'r6', 'Meta'));
    }
    if ($J.isInstance(src, 'r6', 'Money')) {
      return Money40_N.convertMoney($J.cast(src, 'r6', 'Money'));
    }
    if ($J.isInstance(src, 'r6', 'ParameterDefinition')) {
      return ParameterDefinition40_N.convertParameterDefinition($J.cast(src, 'r6', 'ParameterDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'Period')) {
      return Period40_N.convertPeriod($J.cast(src, 'r6', 'Period'));
    }
    if ($J.isInstance(src, 'r6', 'ProductShelfLife')) {
      return ProductShelfLife40_N.convertProductShelfLife($J.cast(src, 'r6', 'ProductShelfLife'));
    }
    if ($J.isInstance(src, 'r6', 'SimpleQuantity')) {
      return SimpleQuantity40_N.convertSimpleQuantity($J.cast(src, 'r6', 'SimpleQuantity'));
    }
    if ($J.isInstance(src, 'r6', 'Quantity')) {
      return Quantity40_N.convertQuantity($J.cast(src, 'r6', 'Quantity'));
    }
    if ($J.isInstance(src, 'r6', 'Range')) {
      return Range40_N.convertRange($J.cast(src, 'r6', 'Range'));
    }
    if ($J.isInstance(src, 'r6', 'Ratio')) {
      return Ratio40_N.convertRatio($J.cast(src, 'r6', 'Ratio'));
    }
    if ($J.isInstance(src, 'r6', 'Reference')) {
      return Reference40_N.convertReference($J.cast(src, 'r6', 'Reference'));
    }
    if ($J.isInstance(src, 'r6', 'RelatedArtifact')) {
      return RelatedArtifact40_N.convertRelatedArtifact($J.cast(src, 'r6', 'RelatedArtifact'));
    }
    if ($J.isInstance(src, 'r6', 'SampledData')) {
      return SampledData40_N.convertSampledData($J.cast(src, 'r6', 'SampledData'));
    }
    if ($J.isInstance(src, 'r6', 'Signature')) {
      return Signature40_N.convertSignature($J.cast(src, 'r6', 'Signature'));
    }
    if ($J.isInstance(src, 'r6', 'Timing')) {
      return Timing40_N.convertTiming($J.cast(src, 'r6', 'Timing'));
    }
    if ($J.isInstance(src, 'r6', 'TriggerDefinition')) {
      return TriggerDefinition40_N.convertTriggerDefinition($J.cast(src, 'r6', 'TriggerDefinition'));
    }
    if ($J.isInstance(src, 'r6', 'UsageContext')) {
      return UsageContext40_N.convertUsageContext($J.cast(src, 'r6', 'UsageContext'));
    }
    if ($J.isInstance(src, 'r6', 'ElementDefinition')) {
      return ElementDefinition40_N.convertElementDefinition($J.cast(src, 'r6', 'ElementDefinition'));
    }
    if (this.advisor.failFastOnNullOrUnknownEntry()) {
      throw new $J.FHIRException(("The type " + src.fhirType()) + " cannot be converted from RN to R4");
    } else {
      return null;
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
}
Object.assign(module.exports, { Type40_N });
