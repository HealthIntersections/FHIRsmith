//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Statements a code system provider asks to be made to the client when an operation's output has
 * content from its code system (licence and copyright notices: SNOMED CT, CPT). A provider registers
 * one with opContext.addClientStatement(text) when it is built for the operation; tx.js sends them
 * in X-Copyright-Statement headers, and at the foot of the page when the response is a page.
 *
 * Statements are plain text, not HTML or markdown.
 */

const escape = require('escape-html');

// TODO(gg): the wording is being settled with the licensors; these are placeholders
const SNOMED_CT_STATEMENT = 'This response includes content from SNOMED CT, which is copyright © 2002+ International '
  + 'Health Terminology Standards Development Organisation (IHTSDO), trading as SNOMED International, and '
  + 'distributed by agreement between SNOMED International and HL7. Use of SNOMED CT requires a licence.';

const CPT_STATEMENT = 'This response includes content from CPT, which is copyright © 2002+ American Medical '
  + 'Association, and distributed by agreement between AMA and HL7. AMA and CPT are registered trademarks of '
  + 'the American Medical Association.';

const HEADER_NAME = 'X-Copyright-Statement';

/**
 * A statement as an HTTP header value. A header value is ASCII (latin-1 at most, and clients
 * differ about that), and repeated headers may be joined with ", " on the way, so: UTF-8,
 * percent-encoded where it is not printable ASCII, and also for '%' and ','. decodeURIComponent
 * gives the statement back, and a joined header splits on ','.
 *
 * @param {string} text
 * @returns {string}
 */
function headerValue(text) {
  let out = '';
  // (a lone surrogate, which encodeURIComponent refuses, becomes U+FFFD)
  for (const ch of String(text).toWellFormed()) {
    const c = ch.codePointAt(0);
    if (c < 0x20 || c >= 0x7f || ch === '%' || ch === ',') {
      out += encodeURIComponent(ch === '%' || ch === ',' || c >= 0x20 ? ch : ' ');
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Put the statements on the response, one X-Copyright-Statement header each (replacing any set
 * before: the list only grows during an operation). Nothing when there are none
 *
 * @param {Object} res - the express response
 * @param {string[]} statements
 */
function setStatementHeaders(res, statements) {
  if (statements && statements.length > 0 && !res.headersSent) {
    res.setHeader(HEADER_NAME, statements.map(headerValue));
  }
}

/**
 * The statements at the foot of a page: '' when there are none
 *
 * @param {string[]} statements
 * @returns {string} html
 */
function statementsHtml(statements) {
  if (!statements || statements.length === 0) {
    return '';
  }
  return '<div class="copyright-statements"><hr/>'
    + statements.map(s => '<p style="font-size: smaller">' + escape(s) + '</p>').join('')
    + '</div>';
}

module.exports = {
  SNOMED_CT_STATEMENT,
  CPT_STATEMENT,
  HEADER_NAME,
  headerValue,
  setStatementHeaders,
  statementsHtml
};
