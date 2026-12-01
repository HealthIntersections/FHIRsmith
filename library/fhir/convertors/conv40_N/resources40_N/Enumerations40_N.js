//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * org.hl7.fhir.convertors.conv40_N.resources40_N.Enumerations40_N (the enumerations ported so far)
 *
 * @module library/fhir/convertors/conv40_N/resources40_N/Enumerations40_N
 */

const { convertEnum } = require('../datatypes40_N/primitive40_N');

const PUBLICATION_STATUSES = ['draft', 'active', 'retired', 'unknown'];

function convertPublicationStatusToR6(src) {
  return convertEnum(src, PUBLICATION_STATUSES, true);
}

function convertPublicationStatusToR4(src) {
  return convertEnum(src, PUBLICATION_STATUSES, false);
}

Object.assign(module.exports, { convertPublicationStatusToR6, convertPublicationStatusToR4 });
