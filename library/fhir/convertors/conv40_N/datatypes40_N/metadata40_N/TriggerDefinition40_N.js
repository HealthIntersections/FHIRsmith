//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.datatypes40_N.metadata40_N.TriggerDefinition40_N
 *
 * @module library/fhir/convertors/conv40_N/datatypes40_N/metadata40_N/TriggerDefinition40_N
 */

const S = require('../../../conversion-support');
const ConversionContext40_N = require('../../ConversionContext40_N');
const { String40_N, convertEnum } = require('../primitive40_N');
const { copyPrimitive } = require('../general40_N/Coding40_N');
const DataRequirement40_N = require('./DataRequirement40_N');
const Expression40_N = require('./Expression40_N');
const CrossVersionElements40_N = require('../special40_N/CrossVersionElements40_N');

const VC = () => ConversionContext40_N.getVersionConvertor_40_N();

const TYPES = ['named-event', 'periodic', 'data-changed', 'data-added', 'data-modified', 'data-removed', 'data-accessed', 'data-access-ended'];

function convertTriggerDefinitionToR6(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR6(src, tgt, CrossVersionElements40_N.urls('TriggerDefinition', '5.0', ['code', 'subscriptionTopic'], CrossVersionElements40_N.urls('TriggerDefinition', '6.0', [])));
  const srcExtensions = S.getList(src, 'extension');
  CrossVersionElements40_N.extensionsToElements(srcExtensions, tgt, 'TriggerDefinition', '5.0', 'code', 'subscriptionTopic');
  const type = S.getPrimitive(src, 'type');
  if (S.hasPrimitive(type)) {
    S.setPrimitive(tgt, 'type', CrossVersionElements40_N.toR6Code(type, convertEnum(type, TYPES, true), 'TriggerDefinition', 'type'));
  }
  copyPrimitive(src, tgt, 'name', String40_N.convertStringToR6);
  // R4 and R6 allow different types
  CrossVersionElements40_N.choiceToR6(src, 'TriggerDefinition', srcExtensions, 'TriggerDefinition', 'timing', tgt, 'TriggerDefinition');
  for (const t of S.getList(src, 'data')) {
    S.addComplex(tgt, 'data', DataRequirement40_N.convertDataRequirementToR6(t));
  }
  if (!S.isEmpty(src.condition)) {
    S.setComplex(tgt, 'condition', Expression40_N.convertExpressionToR6(src.condition));
  }
  return tgt;
}

function convertTriggerDefinitionToR4(src) {
  if (!src) {
    return null;
  }
  const tgt = {};
  VC().copyElementToR4(src, tgt);
  CrossVersionElements40_N.elementsToExtensions(src, 'TriggerDefinition', tgt, '5.0', 'code', 'subscriptionTopic');
  const type = S.getPrimitive(src, 'type');
  if (S.hasPrimitive(type)) {
    S.setPrimitive(tgt, 'type', CrossVersionElements40_N.toR4Code(type, convertEnum(type, TYPES, false), 'TriggerDefinition', 'type'));
  }
  copyPrimitive(src, tgt, 'name', String40_N.convertStringToR4);
  CrossVersionElements40_N.choiceToR4(src, 'TriggerDefinition', S.getList(src, 'extension'), 'TriggerDefinition', 'timing', tgt, 'TriggerDefinition');
  for (const t of S.getList(src, 'data')) {
    S.addComplex(tgt, 'data', DataRequirement40_N.convertDataRequirementToR4(t));
  }
  if (!S.isEmpty(src.condition)) {
    S.setComplex(tgt, 'condition', Expression40_N.convertExpressionToR4(src.condition));
  }
  return tgt;
}

Object.assign(module.exports, { convertTriggerDefinitionToR6, convertTriggerDefinitionToR4 });
