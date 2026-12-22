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

// the statement for each code system that has one: what its provider asks for (clientStatement),
// and what $translate says for its codes when a map from elsewhere gives them (an OMOP mapping to
// SNOMED CT, say), without its provider
const STATEMENTS_BY_SYSTEM = new Map([
  ['http://snomed.info/sct', SNOMED_CT_STATEMENT],
  ['http://www.ama-assn.org/go/cpt', CPT_STATEMENT],
]);

/**
 * The statement to make for content from a code system: null when it has none
 *
 * @param {string} system - the url, without a version
 * @returns {string|null}
 */
function statementForSystem(system) {
  return STATEMENTS_BY_SYSTEM.get(system) || null;
}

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
  return '<div class="copyright-statements" style="margin-top: 1em">'
    + statements.map(s => '<div class="copyright-statement" style="display: flex; align-items: center; gap: 0.75em; '
      + 'margin: 0.5em 0; padding: 0.5em 0.9em; border: 1px solid #f0c8a0; border-radius: 8px; background-color: #fff8f2">'
      + '<span aria-hidden="true" style="flex: none; color: #e8700a; font-size: 20pt; font-weight: bold; line-height: 1">&copy;</span>'
      + '<span style="font-size: smaller">' + escape(s) + '</span></div>').join('')
    + '</div>';
}

module.exports = {
  SNOMED_CT_STATEMENT,
  CPT_STATEMENT,
  statementForSystem,
  HEADER_NAME,
  headerValue,
  setStatementHeaders,
  statementsHtml
};
