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
    switch (src.fhirType()) {
      case "base64Binary":
        return Base64Binary40_N.convertBase64Binary$1($J.cast(src, 'r4', 'Base64BinaryType'));
      case "boolean":
        return Boolean40_N.convertBoolean$1($J.cast(src, 'r4', 'BooleanType'));
      case "canonical":
        return Canonical40_N.convertCanonical$1($J.cast(src, 'r4', 'CanonicalType'));
      case "code":
        if ($J.isInstance(src, 'r4', 'CodeType')) {
          return Code40_N.convertCode$1($J.cast(src, 'r4', 'CodeType'));
        }
        break;
      case "date":
        return Date40_N.convertDate$1($J.cast(src, 'r4', 'DateType'));
      case "dateTime":
        return DateTime40_N.convertDateTime$1($J.cast(src, 'r4', 'DateTimeType'));
      case "decimal":
        return Decimal40_N.convertDecimal$1($J.cast(src, 'r4', 'DecimalType'));
      case "id":
        return Id40_N.convertId$1($J.cast(src, 'r4', 'IdType'));
      case "instant":
        return Instant40_N.convertInstant$1($J.cast(src, 'r4', 'InstantType'));
      case "unsignedInt":
        return UnsignedInt40_N.convertUnsignedInt$1($J.cast(src, 'r4', 'UnsignedIntType'));
      case "positiveInt":
        return PositiveInt40_N.convertPositiveInt$1($J.cast(src, 'r4', 'PositiveIntType'));
      case "integer":
        return Integer40_N.convertInteger$1($J.cast(src, 'r4', 'IntegerType'));
      case "markdown":
        return MarkDown40_N.convertMarkdown$1($J.cast(src, 'r4', 'MarkdownType'));
      case "oid":
        return Oid40_N.convertOid$1($J.cast(src, 'r4', 'OidType'));
      case "time":
        return Time40_N.convertTime$1($J.cast(src, 'r4', 'TimeType'));
      case "url":
        return Url40_N.convertUrl$1($J.cast(src, 'r4', 'UrlType'));
      case "uuid":
        return Uuid40_N.convertUuid$1($J.cast(src, 'r4', 'UuidType'));
      case "uri":
        return Uri40_N.convertUri$1($J.cast(src, 'r4', 'UriType'));
      case "string":
        return String40_N.convertString$1($J.cast(src, 'r4', 'StringType'));
      case "Extension":
        return Extension40_N.convertExtension$1($J.cast(src, 'r4', 'Extension'));
      case "Narrative":
        return Narrative40_N.convertNarrative$1($J.cast(src, 'r4', 'Narrative'));
      case "Address":
        return Address40_N.convertAddress$1($J.cast(src, 'r4', 'Address'));
      case "Age":
        return Age40_N.convertAge$1($J.cast(src, 'r4', 'Age'));
      case "Annotation":
        return Annotation40_N.convertAnnotation$1($J.cast(src, 'r4', 'Annotation'));
      case "Attachment":
        return Attachment40_N.convertAttachment$1($J.cast(src, 'r4', 'Attachment'));
      case "CodeableConcept":
        return CodeableConcept40_N.convertCodeableConcept$1($J.cast(src, 'r4', 'CodeableConcept'));
      case "Coding":
        return Coding40_N.convertCoding$1($J.cast(src, 'r4', 'Coding'));
      case "ContactDetail":
        return ContactDetail40_N.convertContactDetail$1($J.cast(src, 'r4', 'ContactDetail'));
      case "ContactPoint":
        return ContactPoint40_N.convertContactPoint$1($J.cast(src, 'r4', 'ContactPoint'));
      case "Count":
        return Count40_N.convertCount$1($J.cast(src, 'r4', 'Count'));
      case "DataRequirement":
        return DataRequirement40_N.convertDataRequirement$1($J.cast(src, 'r4', 'DataRequirement'));
      case "Distance":
        return Distance40_N.convertDistance$1($J.cast(src, 'r4', 'Distance'));
      case "Dosage":
        return Dosage40_N.convertDosage$1($J.cast(src, 'r4', 'Dosage'));
      case "Duration":
        return Duration40_N.convertDuration$1($J.cast(src, 'r4', 'Duration'));
      case "Expression":
        return Expression40_N.convertExpression$1($J.cast(src, 'r4', 'Expression'));
      case "HumanName":
        return HumanName40_N.convertHumanName$1($J.cast(src, 'r4', 'HumanName'));
      case "Identifier":
        return Identifier40_N.convertIdentifier$1($J.cast(src, 'r4', 'Identifier'));
      case "MarketingStatus":
        return MarketingStatus40_N.convertMarketingStatus$1($J.cast(src, 'r4', 'MarketingStatus'));
      case "Meta":
        return Meta40_N.convertMeta$1($J.cast(src, 'r4', 'Meta'));
      case "Money":
        return Money40_N.convertMoney$1($J.cast(src, 'r4', 'Money'));
      case "ParameterDefinition":
        return ParameterDefinition40_N.convertParameterDefinition$1($J.cast(src, 'r4', 'ParameterDefinition'));
      case "Period":
        return Period40_N.convertPeriod$1($J.cast(src, 'r4', 'Period'));
      case "ProductShelfLife":
        return ProductShelfLife40_N.convertProductShelfLife$1($J.cast(src, 'r4', 'ProductShelfLife'));
      case "Quantity":
        if ($J.isInstance(src, 'r4', 'MoneyQuantity')) {
          return MoneyQuantity40_N.convertMoneyQuantity$1($J.cast(src, 'r4', 'MoneyQuantity'));
        }
        if ($J.isInstance(src, 'r4', 'SimpleQuantity')) {
          return SimpleQuantity40_N.convertSimpleQuantity$1($J.cast(src, 'r4', 'SimpleQuantity'));
        }
        return Quantity40_N.convertQuantity$1($J.cast(src, 'r4', 'Quantity'));
      case "Range":
        return Range40_N.convertRange$1($J.cast(src, 'r4', 'Range'));
      case "Ratio":
        return Ratio40_N.convertRatio$1($J.cast(src, 'r4', 'Ratio'));
      case "Reference":
        return Reference40_N.convertReference$1($J.cast(src, 'r4', 'Reference'));
      case "RelatedArtifact":
        return RelatedArtifact40_N.convertRelatedArtifact$1($J.cast(src, 'r4', 'RelatedArtifact'));
      case "SampledData":
        return SampledData40_N.convertSampledData$1($J.cast(src, 'r4', 'SampledData'));
      case "Signature":
        return Signature40_N.convertSignature$1($J.cast(src, 'r4', 'Signature'));
      case "Timing":
        return Timing40_N.convertTiming$2($J.cast(src, 'r4', 'Timing'));
      case "TriggerDefinition":
        return TriggerDefinition40_N.convertTriggerDefinition$1($J.cast(src, 'r4', 'TriggerDefinition'));
      case "UsageContext":
        return UsageContext40_N.convertUsageContext$1($J.cast(src, 'r4', 'UsageContext'));
      case "ElementDefinition":
        return ElementDefinition40_N.convertElementDefinition$1($J.cast(src, 'r4', 'ElementDefinition'));
      default:
        break;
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
    switch (src.fhirType()) {
      case "base64Binary":
        return Base64Binary40_N.convertBase64Binary$2($J.cast(src, 'r6', 'Base64BinaryType'));
      case "boolean":
        return Boolean40_N.convertBoolean$2($J.cast(src, 'r6', 'BooleanType'));
      case "canonical":
        return Canonical40_N.convertCanonical$2($J.cast(src, 'r6', 'CanonicalType'));
      case "code":
        if ($J.isInstance(src, 'r6', 'CodeType')) {
          return Code40_N.convertCode$2($J.cast(src, 'r6', 'CodeType'));
        }
        break;
      case "date":
        return Date40_N.convertDate$2($J.cast(src, 'r6', 'DateType'));
      case "dateTime":
        return DateTime40_N.convertDateTime$2($J.cast(src, 'r6', 'DateTimeType'));
      case "decimal":
        return Decimal40_N.convertDecimal$2($J.cast(src, 'r6', 'DecimalType'));
      case "id":
        return Id40_N.convertId$2($J.cast(src, 'r6', 'IdType'));
      case "instant":
        return Instant40_N.convertInstant$2($J.cast(src, 'r6', 'InstantType'));
      case "markdown":
        return MarkDown40_N.convertMarkdown$2($J.cast(src, 'r6', 'MarkdownType'));
      case "oid":
        return Oid40_N.convertOid$2($J.cast(src, 'r6', 'OidType'));
      case "positiveInt":
        return PositiveInt40_N.convertPositiveInt$2($J.cast(src, 'r6', 'PositiveIntType'));
      case "string":
        return String40_N.convertString$2($J.cast(src, 'r6', 'StringType'));
      case "time":
        return Time40_N.convertTime$2($J.cast(src, 'r6', 'TimeType'));
      case "unsignedInt":
        return UnsignedInt40_N.convertUnsignedInt$2($J.cast(src, 'r6', 'UnsignedIntType'));
      case "integer":
        return Integer40_N.convertInteger$2($J.cast(src, 'r6', 'IntegerType'));
      case "integer64":
        return Integer40_N.convertInteger64$2($J.cast(src, 'r6', 'Integer64Type'));
      case "url":
        return Url40_N.convertUrl$2($J.cast(src, 'r6', 'UrlType'));
      case "uuid":
        return Uuid40_N.convertUuid$2($J.cast(src, 'r6', 'UuidType'));
      case "uri":
        return Uri40_N.convertUri$2($J.cast(src, 'r6', 'UriType'));
      case "Extension":
        return Extension40_N.convertExtension$2($J.cast(src, 'r6', 'Extension'));
      case "Narrative":
        return Narrative40_N.convertNarrative$2($J.cast(src, 'r6', 'Narrative'));
      case "Address":
        return Address40_N.convertAddress$2($J.cast(src, 'r6', 'Address'));
      case "Age":
        return Age40_N.convertAge$2($J.cast(src, 'r6', 'Age'));
      case "Annotation":
        return Annotation40_N.convertAnnotation$2($J.cast(src, 'r6', 'Annotation'));
      case "Attachment":
        return Attachment40_N.convertAttachment$2($J.cast(src, 'r6', 'Attachment'));
      case "CodeableConcept":
        return CodeableConcept40_N.convertCodeableConcept$2($J.cast(src, 'r6', 'CodeableConcept'));
      case "Coding":
        return Coding40_N.convertCoding$2($J.cast(src, 'r6', 'Coding'));
      case "ContactDetail":
        return ContactDetail40_N.convertContactDetail$2($J.cast(src, 'r6', 'ContactDetail'));
      case "ContactPoint":
        return ContactPoint40_N.convertContactPoint$2($J.cast(src, 'r6', 'ContactPoint'));
      case "Count":
        return Count40_N.convertCount$2($J.cast(src, 'r6', 'Count'));
      case "DataRequirement":
        return DataRequirement40_N.convertDataRequirement$2($J.cast(src, 'r6', 'DataRequirement'));
      case "Distance":
        return Distance40_N.convertDistance$2($J.cast(src, 'r6', 'Distance'));
      case "Dosage":
        return Dosage40_N.convertDosage$2($J.cast(src, 'r6', 'Dosage'));
      case "Duration":
        return Duration40_N.convertDuration$2($J.cast(src, 'r6', 'Duration'));
      case "Expression":
        return Expression40_N.convertExpression$3($J.cast(src, 'r6', 'Expression'));
      case "HumanName":
        return HumanName40_N.convertHumanName$2($J.cast(src, 'r6', 'HumanName'));
      case "Identifier":
        return Identifier40_N.convertIdentifier$2($J.cast(src, 'r6', 'Identifier'));
      case "MarketingStatus":
        return MarketingStatus40_N.convertMarketingStatus$2($J.cast(src, 'r6', 'MarketingStatus'));
      case "Meta":
        return Meta40_N.convertMeta$2($J.cast(src, 'r6', 'Meta'));
      case "Money":
        return Money40_N.convertMoney$2($J.cast(src, 'r6', 'Money'));
      case "ParameterDefinition":
        return ParameterDefinition40_N.convertParameterDefinition$2($J.cast(src, 'r6', 'ParameterDefinition'));
      case "Period":
        return Period40_N.convertPeriod$2($J.cast(src, 'r6', 'Period'));
      case "ProductShelfLife":
        return ProductShelfLife40_N.convertProductShelfLife$2($J.cast(src, 'r6', 'ProductShelfLife'));
      case "Quantity":
        if ($J.isInstance(src, 'r6', 'SimpleQuantity')) {
          return SimpleQuantity40_N.convertSimpleQuantity$2($J.cast(src, 'r6', 'SimpleQuantity'));
        }
        return Quantity40_N.convertQuantity$2($J.cast(src, 'r6', 'Quantity'));
      case "Range":
        return Range40_N.convertRange$2($J.cast(src, 'r6', 'Range'));
      case "Ratio":
        return Ratio40_N.convertRatio$2($J.cast(src, 'r6', 'Ratio'));
      case "Reference":
        return Reference40_N.convertReference$2($J.cast(src, 'r6', 'Reference'));
      case "RelatedArtifact":
        return RelatedArtifact40_N.convertRelatedArtifact$2($J.cast(src, 'r6', 'RelatedArtifact'));
      case "SampledData":
        return SampledData40_N.convertSampledData$2($J.cast(src, 'r6', 'SampledData'));
      case "Signature":
        return Signature40_N.convertSignature$2($J.cast(src, 'r6', 'Signature'));
      case "Timing":
        return Timing40_N.convertTiming$1($J.cast(src, 'r6', 'Timing'));
      case "TriggerDefinition":
        return TriggerDefinition40_N.convertTriggerDefinition$2($J.cast(src, 'r6', 'TriggerDefinition'));
      case "UsageContext":
        return UsageContext40_N.convertUsageContext$2($J.cast(src, 'r6', 'UsageContext'));
      case "ElementDefinition":
        return ElementDefinition40_N.convertElementDefinition$2($J.cast(src, 'r6', 'ElementDefinition'));
      default:
        break;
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
