//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Contact details that might reach a real person: for the analysis step (analysis.js). Test
 * documents are made with made-up patients, but often with real-looking email addresses and
 * phone numbers, and those can belong to someone.
 *
 * - an email address whose domain isn't reserved for examples and testing (RFC 2606, RFC 6761:
 *   example.com, example.net, example.org and their subdomains; the .example, .test, .invalid
 *   and .localhost top level domains)
 * - a phone number (phone, fax, sms, pager) that isn't in its country's numbers reserved for
 *   fiction, for the countries whose regulators have reserved some (PHONE_RANGES). The country
 *   is the number's own (+61...), else the one the caller says (the resource's address, the
 *   document's jurisdiction); a number from another country, or from an unknown one, isn't
 *   looked at: there is nothing to check it against
 *
 * @module ips/contact-check
 */

const RESERVED_DOMAINS = ['example.com', 'example.net', 'example.org'];
const RESERVED_TLDS = ['example', 'test', 'invalid', 'localhost'];

/**
 * The numbers reserved for fiction (TV, film, drama), by country, as national significant
 * numbers (no country code, no trunk 0). An entry is a pattern, 'x' for any digit, or a range
 * 'lo-hi' of numbers of the same length. Sources: AU - ACMA, "Phone numbers for use in TV
 * shows, films and creative works"; the others - Wikipedia, "Fictitious telephone number",
 * which cites each regulator (NANPA, Ofcom 2019, ARCEP 2018-0881, Bundesnetzagentur, ComReg,
 * PTS). UK Northern Ireland has two ranges there (9018 0xxx, and 9649 6xxx, said to replace it):
 * both are here.
 */
const PHONE_RANGES = {
  AU: {
    name: 'Australia', code: '61', regulator: 'ACMA',
    numbers: ['25550xxxx', '27010xxxx', '35550xxxx', '37010xxxx', '75550xxxx', '77010xxxx', '85550xxxx', '87010xxxx',
      '491570006', '491570156', '491570157', '491570158', '491570159', '491570110', '491570313', '491570737', '491571266',
      '491571491', '491571804', '491572549', '491572665', '491572983', '491573770', '491573087', '491574118', '491574632',
      '491575254', '491575789', '491576398', '491576801', '491577426', '491577644', '491578957', '491578148', '491578888',
      '491579212', '491579760', '491579455',
      '1800160401', '1800975707-1800975711', '1300975707-1300975711']
  },
  NANP: {
    name: 'North America (the NANP: the US, Canada...)', code: '1', regulator: 'NANPA',
    // any area code, 555-0100 to 555-0199; and so also written without the area code
    numbers: ['xxx55501xx', '55501xx']
  },
  GB: {
    name: 'the United Kingdom', code: '44', regulator: 'Ofcom',
    numbers: ['1134960xxx', '1144960xxx', '1154960xxx', '1164960xxx', '1174960xxx', '1184960xxx', '1214960xxx', '1314960xxx',
      '1414960xxx', '1514960xxx', '1614960xxx', '1914980xxx', '2079460xxx', '2890180xxx', '2896496xxx', '2920180xxx',
      '1632960xxx', '7700900xxx', '3069990xxx', '8081570xxx', '9098790xxx']
  },
  FR: {
    name: 'France', code: '33', regulator: 'ARCEP',
    numbers: ['19900xxxx', '26191xxxx', '35301xxxx', '46571xxxx', '53649xxxx', '63998xxxx']
  },
  DE: {
    name: 'Germany', code: '49', regulator: 'the Bundesnetzagentur',
    numbers: ['3023125xxx', '6990009xxx', '4066969xxx', '2214710xxx', '8999998xxx',
      '17139200xx', '176040690xx',
      '15228817386', '15228895456', '15254599371', '1729925904', '1729968532', '1729973185', '1729973186', '1729980752',
      '1749091317', '1749464308']
  },
  IE: {
    name: 'Ireland', code: '353', regulator: 'ComReg',
    numbers: ['2091xxxxx', '890110xxx']
  },
  SE: {
    name: 'Sweden', code: '46', regulator: 'PTS',
    numbers: ['701740605-701740699', '313900600-313900699', '406280400-406280499', '846500400-846500499', '980319200-980319299']
  }
};

// what addresses and jurisdictions call these countries
const COUNTRY_NAMES = {
  AU: ['au', 'aus', 'australia'],
  NANP: ['us', 'usa', 'united states', 'united states of america', 'ca', 'can', 'canada'],
  GB: ['gb', 'gbr', 'uk', 'united kingdom', 'great britain', 'england', 'scotland', 'wales', 'northern ireland'],
  FR: ['fr', 'fra', 'france'],
  DE: ['de', 'deu', 'germany', 'deutschland'],
  IE: ['ie', 'irl', 'ireland'],
  SE: ['se', 'swe', 'sweden', 'sverige']
};
const COUNTRY_OF = new Map(Object.entries(COUNTRY_NAMES).flatMap(([k, names]) => names.map(n => [n, k])));
// country codes, longest first, so +353 isn't taken for +3...
const CALLING_CODES = Object.entries(PHONE_RANGES).map(([k, v]) => [v.code, k]).sort((a, b) => b[0].length - a[0].length);
// all the other country codes (one to three digits): a number from one of these isn't checked
const PHONE_SYSTEMS = new Set(['phone', 'fax', 'sms', 'pager']);

/** The country key (AU, NANP, GB...) for what an address or jurisdiction says, or null */
function countryOf(s) {
  return typeof s === 'string' ? COUNTRY_OF.get(s.trim().toLowerCase()) || null : null;
}

/**
 * Whether an email address is at a domain reserved for examples and testing
 * @returns {boolean|null} null if it isn't an email address
 */
function reservedEmail(value) {
  let v = String(value).trim();
  if (v.toLowerCase().startsWith('mailto:')) {
    v = v.substring(7);
  }
  const at = v.lastIndexOf('@');
  if (at <= 0 || at === v.length - 1) {
    return null;
  }
  const domain = v.substring(at + 1).toLowerCase().replace(/\.$/, '');
  if (RESERVED_DOMAINS.some(d => domain === d || domain.endsWith(`.${d}`))) {
    return true;
  }
  const tld = domain.substring(domain.lastIndexOf('.') + 1);
  return RESERVED_TLDS.includes(tld);
}

/** Whether a national significant number is one of a pattern or range */
function inEntry(nsn, entry) {
  const dash = entry.indexOf('-');
  if (dash > 0) {
    const lo = entry.substring(0, dash);
    const hi = entry.substring(dash + 1);
    return nsn.length === lo.length && nsn >= lo && nsn <= hi;
  }
  if (nsn.length !== entry.length) {
    return false;
  }
  for (let i = 0; i < entry.length; i++) {
    if (entry[i] !== 'x' && entry[i] !== nsn[i]) {
      return false;
    }
  }
  return true;
}

/**
 * A phone number: which country it is (that has numbers reserved for fiction), and whether it
 * is one of them
 * @param {string} value - as written (+61 491 570 156, (02) 5550 1234, tel:..., 0049 (0)30...)
 * @param {string|null} country - the country it is from if it doesn't say (a COUNTRY_NAMES key)
 * @returns {{country: string, fictional: boolean}|null} null when it can't be checked: another
 *   country, no country, or not a phone number
 */
function checkPhone(value, country) {
  let v = String(value).trim();
  if (v.toLowerCase().startsWith('tel:')) {
    v = v.substring(4);
  }
  // an extension, or other trailing words: only the number itself
  v = v.split(/[;,]|\s(?:ext|x)\.?\s*\d/i)[0];
  // +61 (0)4..., 0049 (0)30: the trunk 0 in parentheses isn't dialled
  v = v.replace(/\(0\)/g, '');
  const international = v.startsWith('+') || v.startsWith('00');
  const digits = v.replace(/[^0-9]/g, '');
  if (digits.length < 6 || /[A-Za-z]/.test(v)) {
    return null;
  }
  let key = null;
  let nsn = null;
  if (international) {
    const rest = v.startsWith('+') ? digits : digits.substring(2);
    const found = CALLING_CODES.find(([code]) => rest.startsWith(code));
    if (!found) {
      return null;
    }
    key = found[1];
    nsn = rest.substring(found[0].length);
  } else {
    key = country && PHONE_RANGES[country] ? country : null;
    if (!key) {
      return null;
    }
    nsn = digits;
    if (key === 'NANP') {
      if (nsn.length === 11 && nsn.startsWith('1')) {
        nsn = nsn.substring(1);
      }
    } else if (nsn.startsWith('0')) {
      nsn = nsn.substring(1);
    }
  }
  return { country: key, fictional: PHONE_RANGES[key].numbers.some(e => inEntry(nsn, e)) };
}

/**
 * The ContactPoints in a resource (not its contained resources), with their paths, and the
 * address country nearest each (the containing element's - a Patient.contact's - else the
 * resource's; an address's country, else the last part of its text, if that names one)
 * @returns {Array<{path: string, system: string, value: string, country: string|null}>}
 */
function contactPoints(resource, prefix, skip = []) {
  const out = [];
  const countryIn = (v) => {
    const addresses = Array.isArray(v?.address) ? v.address : v?.address ? [v.address] : [];
    for (const a of addresses) {
      // the country, else the end of the text, when it names one ("..., Belmont, 3216, AU")
      const tail = typeof a?.text === 'string' ? a.text.substring(a.text.lastIndexOf(',') + 1) : null;
      const c = countryOf(a?.country) || countryOf(tail);
      if (c) {
        return c;
      }
    }
    return null;
  };
  const go = (v, path, country) => {
    if (Array.isArray(v)) {
      v.forEach((x, i) => go(x, `${path}[${i}]`, country));
    } else if (v && typeof v === 'object') {
      if (typeof v.system === 'string' && typeof v.value === 'string' && (v.system === 'email' || PHONE_SYSTEMS.has(v.system))) {
        out.push({ path, system: v.system, value: v.value, country });
        return;
      }
      const here = countryIn(v) || country;
      for (const [k, x] of Object.entries(v)) {
        if (k === 'contained' || k.startsWith('_') || (path === prefix && skip.includes(k))) {
          continue;
        }
        go(x, `${path}.${k}`, here);
      }
    }
  };
  go(resource, prefix, null);
  return out;
}

/**
 * What to say about a resource's contact details
 * @param {Object} resource
 * @param {string} prefix - its path (its type)
 * @param {string[]} skip - elements not to look in (the Composition's sections)
 * @param {string|null} jurisdiction - the document's (the nationality step), for numbers with
 *   no country of their own and no address country
 * @returns {string[]} the findings' texts
 */
function contactFindings(resource, prefix, skip, jurisdiction) {
  const out = [];
  const fallback = countryOf(jurisdiction);
  for (const cp of contactPoints(resource, prefix, skip)) {
    if (cp.system === 'email') {
      if (reservedEmail(cp.value) === false) {
        out.push(`An email address that may be real: ${cp.path} = ${cp.value}. Test data should use a domain reserved for examples ` +
          '(example.org, example.com, example.net, or .example, .test, .invalid)');
      }
    } else {
      const r = checkPhone(cp.value, cp.country || fallback);
      if (r && !r.fictional) {
        const c = PHONE_RANGES[r.country];
        out.push(`A ${cp.system === 'phone' ? 'phone' : cp.system} number that may be real: ${cp.path} = ${cp.value} is not one of the numbers ` +
          `${c.regulator} reserves for fiction in ${c.name}. Test data should use one of those`);
      }
    }
  }
  return out;
}

module.exports = { contactFindings, contactPoints, checkPhone, reservedEmail, countryOf, PHONE_RANGES };
