//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.Utilities40_N
 *
 * (convertType so far: the FHIR type codes of DataRequirement.type and ParameterDefinition.type)
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/Utilities40_N
 */

const S = require('../../conversion-support');
const C = require('../../VersionConvertorConstants');
const ConversionContext40_N = require('../ConversionContext40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

// R4 types R6 doesn't have -> the R6 type used instead (the R4 code is kept in EXT_OPDEF_ORIGINAL_TYPE)
const RENAMED = {
  Media: 'DocumentReference',
  DeviceUseStatement: 'DeviceUsage',
  DocumentManifest: 'List',
  MedicinalProduct: 'MedicinalProductDefinition',
  MedicinalProductAuthorization: 'RegulatedAuthorization',
  RequestGroup: 'RequestOrchestration',
  MedicinalProductIngredient: 'Ingredient',
  MedicinalProductManufactured: 'ManufacturedItemDefinition',
  MedicinalProductPackaged: 'PackagedProductDefinition',
  MedicinalProductPharmaceutical: 'AdministrableProductDefinition',
  SubstanceSpecification: 'SubstanceDefinition',
  MedicinalProductContraindication: 'SubstanceDefinition',
  MedicinalProductIndication: 'SubstanceDefinition',
  MedicinalProductInteraction: 'SubstanceDefinition',
  MedicinalProductUndesirableEffect: 'SubstanceDefinition',
  ClinicalUseDefinition: 'SubstanceDefinition',
  EffectEvidenceSynthesis: 'Basic',
  CatalogEntry: 'Basic',
  ResearchDefinition: 'Basic',
  ResearchElementDefinition: 'Basic',
  RiskEvidenceSynthesis: 'Basic',
  Contributor: 'Basic',
  ProdCharacteristic: 'Basic',
  SubstanceAmount: 'Basic',
  // R5 renamed Any to Resource. The original code is kept in the extension, so converting back
  // restores Any rather than leaving Resource behind
  Any: 'Resource'
};

/**
 * R4 type code (holder) to R6 (the holder made): the element, not just its value, so its id and
 * extensions come too. (Java's FHIRTypes.fromCode refuses a code that isn't an R6 type; this
 * keeps it)
 */
function convertTypeToR6(src) {
  const tgt = {};
  VC().copyElementToR6(src, tgt);
  const code = S.primitiveValue(src);
  if (code !== null && RENAMED[code]) {
    tgt.value = RENAMED[code];
    S.addExtension(tgt, S.newExtension(C.EXT_OPDEF_ORIGINAL_TYPE, S.typed('code', code)));
  } else if (code !== null) {
    tgt.value = code;
  }
  return tgt;
}

/** R6 type code (holder) to R4 (the holder made) */
function convertTypeToR4(src) {
  const tgt = {};
  VC().copyElementToR4(src, tgt, C.EXT_OPDEF_ORIGINAL_TYPE);
  if (S.hasExtension(src, C.EXT_OPDEF_ORIGINAL_TYPE)) {
    tgt.value = S.getExtensionString(src, C.EXT_OPDEF_ORIGINAL_TYPE);
  } else if (S.hasValue(src)) {
    tgt.value = src.value;
  }
  return tgt;
}

/**
 * R4 Immunization.protocolApplied.doseNumber[x] and seriesDoses[x] are positiveInt|string choices,
 * but CodeableConcepts in R6. The value goes into CodeableConcept.text, and the primitive's id and
 * extensions move to the CodeableConcept. Where the source was a positiveInt, that is recorded, so
 * the original type can be restored converting back. src is a typed value; the result a concept
 */
function convertPositiveIntOrStringToCodeableConceptToR6(src, url) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src.v, tgt);
  const value = S.primitiveValue(src.v);
  if (value !== null) {
    tgt.text = value;
  }
  if (src.type === 'positiveInt') {
    S.addExtension(tgt, S.newExtension(C.EXT_ORIGINAL_DATATYPE, S.typed('code', 'positiveInt')));
  }
  if (url && S.hasExtension(src.v, url)) {
    const kept = VC().convertTypeToR6(S.extensionValue(S.getExtensionByUrl(src.v, url)));
    S.removeExtensions(tgt, url);
    if (kept && kept.v.id) {
      tgt.id = kept.v.id;
    } else {
      delete tgt.id;
    }
    for (const c of S.getList(kept ? kept.v : null, 'coding')) {
      S.addComplex(tgt, 'coding', c);
    }
    if (kept && S.hasPrimitive(S.getPrimitive(kept.v, 'text'))) {
      S.setPrimitive(tgt, 'text', S.getPrimitive(kept.v, 'text'));
    }
  }
  return tgt;
}

/**
 * The other half: rebuild the R4 choice (a typed value) from the R6 CodeableConcept's text. With
 * url, if the concept has codings, or its text has an id or extensions, the whole concept goes on
 * the R4 value in that extension (the concept's id is the value's, and comes back with it)
 */
function convertCodeableConceptToPositiveIntOrStringToR4(src, url) {
  if (!src) {
    return null;
  }
  const positiveInt = S.getExtensionString(src, C.EXT_ORIGINAL_DATATYPE, false) === 'positiveInt';
  const tgt = {};
  if (S.hasValue(S.getPrimitive(src, 'text'))) {
    tgt.value = positiveInt ? Number(src.text) : src.text;
  }
  VC().copyElementToR4(src, tgt, C.EXT_ORIGINAL_DATATYPE);
  const text = S.getPrimitive(src, 'text');
  if (url && (S.getList(src, 'coding').length > 0 || (text && (text.id || S.getList(text, 'extension').length > 0)))) {
    const cc = VC().convertTypeToR4({ type: 'CodeableConcept', v: src });
    S.removeExtensions(cc.v, C.EXT_ORIGINAL_DATATYPE);
    S.addExtension(tgt, S.newExtension(url, cc));
  }
  return { type: positiveInt ? 'positiveInt' : 'string', v: tgt };
}

Object.assign(module.exports, {
  convertTypeToR6, convertTypeToR4, convertPositiveIntOrStringToCodeableConceptToR6, convertCodeableConceptToPositiveIntOrStringToR4
});
