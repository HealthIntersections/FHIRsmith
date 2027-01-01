//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * The FHIRPath string functions: a port of the Java FHIRPathEngine's (the R6 engine,
 * org.hl7.fhir.services.fhirpath.FHIRPathEngine, core commit 51c48e6c9c), as methods on the
 * engine's class, and the parts of Java's Utilities they use (escaping, encoding, splitting).
 *
 * Regular expressions are run by re2js (library/utils/regex-utilities.js), which runs in linear
 * time, so there's no timeout as Java has (RegexTimeout); the length of what replaceMatches() makes
 * is still limited.
 *
 * @module library/fhir/fhirpath/fhirpath-strings
 */

const { Element } = require('../element-model');
const regexUtilities = require('../../utils/regex-utilities');
const { FHIR_TYPES_STRING } = require('./fhirpath-execute');

const isStringType = (item) => FHIR_TYPES_STRING.includes(item.fhirType());

/** As Java's Utilities.noString */
const noString = (s) => s == null || s === '';

/** As Java's Utilities.isInteger: an optional -, then up to 10 digits in the int range */
function isInteger(s) {
  if (s == null || s.trim() === '') {
    return false;
  }
  const value = s.startsWith('-') ? s.substring(1) : s;
  if (value === '' || !/^\d+$/.test(value) || value.length > 10) {
    return false;
  }
  if (value.length === 10) {
    return value <= (s.startsWith('-') ? '2147483648' : '2147483647');
  }
  return true;
}

// ---- Java's Utilities: escaping and encoding --------------------------------------------------

function escapeXml(s) {
  if (s == null) {
    return '';
  }
  return s.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
}

function unescapeXml(xml) {
  if (xml == null) {
    return null;
  }
  let b = '';
  let i = 0;
  while (i < xml.length) {
    if (xml.charAt(i) === '&') {
      const end = xml.indexOf(';', i + 1);
      if (end < 0) {
        throw new Error('String index out of range');
      }
      const e = xml.substring(i + 1, end);
      const v = { lt: '<', gt: '>', amp: '&', quot: '"', mu: String.fromCharCode(956) }[e];
      if (v === undefined) {
        throw new Error(`unknown XML entity "${e}"`);
      }
      b += v;
      i = end;
    } else {
      b += xml.charAt(i);
    }
    i++;
  }
  return b;
}

/** As Java's Utilities.isWhitespace */
function isWhitespace(ch) {
  if (ch < 0x80) {
    return ch === 0x20 || (ch >= 0x09 && ch <= 0x0D);
  }
  return [0x0085, 0x00A0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200A,
    0x2028, 0x2029, 0x202F, 0x205F, 0x3000].includes(ch);
}

const hex4 = (c) => '\\u' + c.toString(16).padStart(4, '0');

/** As Java's Utilities.escapeJson(value) (unicode whitespace escaped) */
function escapeJson(value) {
  if (value == null) {
    return '';
  }
  let b = '';
  for (let i = 0; i < value.length; i++) {
    const c = value.charAt(i);
    const code = value.charCodeAt(i);
    if (c === '\r') {
      b += '\\r';
    } else if (c === '\n') {
      b += '\\n';
    } else if (c === '\t') {
      b += '\\t';
    } else if (c === '"') {
      b += '\\"';
    } else if (c === '\\') {
      b += '\\\\';
    } else if (c === ' ') {
      b += ' ';
    } else if (isWhitespace(code) || code < 32) {
      b += hex4(code);
    } else {
      b += c;
    }
  }
  return b;
}

function unescapeJson(json) {
  if (json == null) {
    return null;
  }
  let b = '';
  let i = 0;
  while (i < json.length) {
    if (json.charAt(i) === '\\') {
      i++;
      if (i === json.length) {
        throw new Error('Unterminated JSON escape at the end of the string');
      }
      const ch = json.charAt(i);
      const simple = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' }[ch];
      if (simple !== undefined) {
        b += simple;
      } else if (ch === 'u') {
        if (i + 5 > json.length) {
          throw new Error('Incomplete JSON escape \\' + json.substring(i));
        }
        const hex = json.substring(i + 1, i + 5);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
          throw new Error('Invalid JSON escape \\u' + hex);
        }
        b += String.fromCharCode(parseInt(hex, 16));
        i += 4;
      } else {
        throw new Error('Unknown JSON escape \\' + ch);
      }
    } else {
      b += json.charAt(i);
    }
    i++;
  }
  return b;
}

/** As Java's URLEncoder.encode(s, UTF-8): form encoding, a space is + */
function urlEncode(s) {
  let b = '';
  for (const byte of Buffer.from(s, 'utf8')) {
    const c = String.fromCharCode(byte);
    if (/[A-Za-z0-9.\-*_]/.test(c)) {
      b += c;
    } else if (c === ' ') {
      b += '+';
    } else {
      b += '%' + byte.toString(16).toUpperCase().padStart(2, '0');
    }
  }
  return b;
}

/** As Java's URLDecoder.decode(s, UTF-8) */
function urlDecode(s) {
  const bytes = [];
  let b = '';
  const flush = () => {
    if (bytes.length > 0) {
      b += Buffer.from(bytes).toString('utf8');
      bytes.length = 0;
    }
  };
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === '%') {
      const h = s.substring(i + 1, i + 3);
      if (!/^[0-9a-fA-F]{2}$/.test(h)) {
        throw new Error('URLDecoder: Illegal hex characters in escape (%) pattern');
      }
      bytes.push(parseInt(h, 16));
      i += 2;
    } else {
      flush();
      b += c === '+' ? ' ' : c;
    }
  }
  flush();
  return b;
}

const MARKDOWN_ESCAPABLE = '*&#[><`';

function makeStringSafeAsMarkdown(content) {
  let b = '';
  for (const c of content) {
    if (MARKDOWN_ESCAPABLE.includes(c)) {
      b += '\\';
    }
    b += c;
  }
  return b;
}

function makeMarkdownForString(content) {
  let b = '';
  for (let i = 0; i < content.length; i++) {
    const c = content.charAt(i);
    if (c !== '\\' || i === content.length - 1 || !MARKDOWN_ESCAPABLE.includes(content.charAt(i + 1))) {
      b += c;
    }
  }
  return b;
}

/** As Java's Base64 decoder (strict: anything that isn't base64 is an error) */
function decodeBase64Strict(s, alphabet) {
  const re = alphabet === 'url' ? /^[A-Za-z0-9_-]*={0,2}$/ : /^[A-Za-z0-9+/]*={0,2}$/;
  if (!re.test(s) || s.replace(/=+$/, '').length % 4 === 1 || (s.includes('=') && s.length % 4 !== 0)) {
    throw new Error('Illegal base64 character');
  }
  return Buffer.from(s, alphabet === 'url' ? 'base64url' : 'base64');
}

/** As Java's Utilities.decodeBase64(value, true): characters that aren't base64 are left out */
function decodeBase64(value) {
  return decodeBase64Strict(value.replace(/[^A-Za-z0-9+/=]/g, ''), 'std');
}

/** As Java's Utilities.simpleSplit: split by a literal divider */
function simpleSplit(cnt, div) {
  if (cnt == null) {
    return [];
  }
  if (div != null && div === '' && cnt !== '') {
    return [...Array(cnt.length).keys()].map(i => cnt.substring(i, i + 1));
  }
  if (div == null || div === '') {
    return [cnt];
  }
  return cnt.split(div);
}

// ---- the functions ----------------------------------------------------------------------------

const methods = {

  /** Strings a function made mustn't be too long (Java's checkLengths) */
  checkLengths(context, exp, result) {
    for (const b of result) {
      const v = b.primitiveValue();
      if (v != null) {
        this.checkLength(context, exp, v.length);
      }
    }
    return result;
  },

  /** The (first) parameter, on $this */
  async stringParameter(context, exp, index = 0) {
    return this.execute(context, this.thisList(context), exp.parameters[index], true);
  },

  /** Whether the item is one string functions work on (or implicit string conversion is on) */
  isStringish(context, item) {
    return isStringType(item) || context.frame.settings.doImplicitStringConversion;
  },

  async funcEncode(context, focus, exp) {
    const nl = await this.stringParameter(context, exp);
    const param = nl[0].primitiveValue();
    const result = [];
    if (focus.length === 1 && focus[0].primitiveValue() != null) {
      const cnt = Buffer.from(focus[0].primitiveValue(), 'utf8');
      if (param === 'hex') {
        result.push(Element.system('String', cnt.toString('hex').toUpperCase()));
      } else if (param === 'base64') {
        result.push(Element.system('String', cnt.toString('base64')));
      } else if (param === 'urlbase64') {
        result.push(Element.system('String', cnt.toString('base64').replace(/\+/g, '-').replace(/\//g, '_')));
      }
    }
    return this.checkLengths(context, exp, result);
  },

  async funcDecode(context, focus, exp) {
    const nl = await this.stringParameter(context, exp);
    const param = nl[0].primitiveValue();
    const result = [];
    if (focus.length === 1 && focus[0].primitiveValue() != null) {
      const cnt = focus[0].primitiveValue();
      if (param === 'hex') {
        if (cnt.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(cnt)) {
          throw new Error(`Invalid hex string: ${cnt}`);
        }
        result.push(Element.system('String', Buffer.from(cnt, 'hex').toString('utf8')));
      } else if (param === 'base64') {
        result.push(Element.system('String', decodeBase64(cnt).toString('utf8')));
      } else if (param === 'urlbase64') {
        result.push(Element.system('String', decodeBase64Strict(cnt, 'url').toString('utf8')));
      }
    }
    return result;
  },

  async funcEscape(context, focus, exp) {
    const nl = await this.stringParameter(context, exp);
    const param = nl[0].primitiveValue();
    const result = [];
    if (focus.length === 1 && focus[0].primitiveValue() != null) {
      const cnt = focus[0].primitiveValue();
      const f = { html: escapeXml, json: escapeJson, url: urlEncode, md: makeStringSafeAsMarkdown }[param];
      if (f) {
        result.push(Element.system('String', f(cnt)));
      }
    }
    return this.checkLengths(context, exp, result);
  },

  async funcUnescape(context, focus, exp) {
    const nl = await this.stringParameter(context, exp);
    const param = nl[0].primitiveValue();
    const result = [];
    if (focus.length === 1 && focus[0].primitiveValue() != null) {
      const cnt = focus[0].primitiveValue();
      const f = { html: unescapeXml, json: unescapeJson, url: urlDecode, md: makeMarkdownForString }[param];
      if (f) {
        result.push(Element.system('String', f(cnt)));
      }
    }
    return this.checkLengths(context, exp, result);
  },

  funcTrim(context, focus) {
    if (focus.length === 1 && focus[0].primitiveValue() != null) {
      // (Java's trim: the control characters and space go from each end)
      return [Element.system('String', javaTrim(focus[0].primitiveValue()))];
    }
    return [];
  },

  async funcSplit(context, focus, exp) {
    const nl = await this.stringParameter(context, exp);
    const param = nl[0].primitiveValue();
    if (focus.length !== 1) {
      return [];
    }
    return simpleSplit(focus[0].primitiveValue(), param).map(s => Element.system('String', s));
  },

  async funcJoin(context, focus, exp) {
    if (focus.length === 0) {
      return [];
    }
    let param = '';
    let param2 = '';
    if (exp.parameters.length > 0) {
      param = (await this.stringParameter(context, exp, 0))[0].primitiveValue();
      param2 = param;
      if (exp.parameters.length === 2) {
        param2 = (await this.stringParameter(context, exp, 1))[0].primitiveValue();
      }
    }
    let length = 0;
    for (const i of focus) {
      const v = i.primitiveValue();
      length += (v == null ? 0 : v.length) + Math.max(param == null ? 0 : param.length, param2 == null ? 0 : param2.length);
    }
    this.checkLength(context, exp, length);
    // as Java's CommaSeparatedStringBuilder(param, param2): null values are left out, and the last
    // separator is param2
    const values = focus.map(i => i.primitiveValue()).filter(v => v != null);
    let s = '';
    values.forEach((v, i) => {
      if (i > 0) {
        s += i === values.length - 1 ? String(param2) : String(param);
      }
      s += v;
    });
    return [Element.system('String', s)];
  },

  async funcReplace(context, focus, exp) {
    const tB = await this.stringParameter(context, exp, 0);
    const t = this.convertToString(tB);
    const rB = await this.stringParameter(context, exp, 1);
    const r = this.convertToString(rB);
    if (focus.length === 0 || tB.length === 0 || rB.length === 0) {
      return [];
    } else if (focus.length === 1) {
      if (this.isStringish(context, focus[0])) {
        const f = this.convertItemToString(focus[0]);
        if (noString(f)) {
          return [Element.system('String', '')];
        }
        this.checkLength(context, exp, replacedLength(f, t, r));
        return [Element.system('String', javaReplace(f, t, r))];
      }
      return [];
    }
    throw this.makeException(context.frame, exp, 'FHIRPATH_NO_COLLECTION', 'replace', focus.length);
  },

  async funcReplaceMatches(context, focus, exp) {
    const regexB = await this.stringParameter(context, exp, 0);
    const regex = this.convertToString(regexB);
    const replB = await this.stringParameter(context, exp, 1);
    const repl = this.convertToString(replB);
    if (focus.length === 0 || regexB.length === 0 || replB.length === 0) {
      return [];
    } else if (focus.length === 1 && !noString(regex)) {
      const f = this.convertItemToString(focus[0]);
      if (this.isStringish(context, focus[0]) && f != null) {
        const max = context.getExecutionLimits().getMaxStringLength();
        const replaced = regexUtilities.compile(regex).replaceAll(f, repl);
        if (max > 0 && replaced.length > max) {
          throw this.makeException(context.frame, exp, 'FHIRPATH_STRING_TOO_LONG', String(max));
        }
        return [Element.system('String', replaced)];
      }
      return [];
    }
    return [Element.system('String', this.convertItemToString(focus[0]))];
  },

  async funcMatches(context, focus, exp) {
    const swb = await this.stringParameter(context, exp);
    const sw = this.convertToString(swb);
    if (focus.length === 0 || swb.length === 0 || noString(sw)) {
      // nothing to match, or nothing to match it with: empty
      return [];
    } else if (focus.length === 1) {
      if (this.isStringish(context, focus[0])) {
        const st = this.convertItemToString(focus[0]);
        // (an empty string: empty)
        return noString(st) ? [] : this.makeBoolean(regexUtilities.compile(sw, 's').test(st));
      }
      return [];
    }
    return this.makeBoolean(false);
  },

  async funcMatchesFull(context, focus, exp) {
    const swb = await this.stringParameter(context, exp);
    const sw = this.convertToString(swb);
    // (the same rules as matches() for what there is nothing to say about)
    if (focus.length === 0 || swb.length === 0 || noString(sw)) {
      // nothing to match, or nothing to match it with: empty
      return [];
    } else if (focus.length === 1) {
      if (this.isStringish(context, focus[0])) {
        const st = this.convertItemToString(focus[0]);
        // (an empty string: empty)
        return noString(st) ? [] : this.makeBoolean(regexUtilities.compile(sw, 's').matches(st));
      }
      return [];
    }
    return this.makeBoolean(false);
  },

  async funcContains(context, focus, exp) {
    const swb = await this.stringParameter(context, exp);
    const sw = this.convertToString(swb);
    if (focus.length !== 1 || swb.length !== 1) {
      return [];
    } else if (noString(sw)) {
      return this.makeBoolean(true);
    } else if (this.isStringish(context, focus[0])) {
      const st = this.convertItemToString(focus[0]);
      return this.makeBoolean(!noString(st) && st.includes(sw));
    }
    return [];
  },

  async funcStartsWith(context, focus, exp) {
    const swb = await this.stringParameter(context, exp);
    const sw = this.convertToString(swb);
    if (focus.length === 0 || swb.length === 0) {
      return [];
    } else if (noString(sw)) {
      return this.makeBoolean(true);
    } else if (this.isStringish(context, focus[0])) {
      const s = this.convertItemToString(focus[0]);
      return this.makeBoolean(s != null && s.startsWith(sw));
    }
    return [];
  },

  async funcEndsWith(context, focus, exp) {
    const swb = await this.stringParameter(context, exp);
    const sw = this.convertToString(swb);
    if (focus.length === 0 || swb.length === 0) {
      return [];
    } else if (noString(sw)) {
      return this.makeBoolean(true);
    } else if (this.isStringish(context, focus[0])) {
      const s = this.convertItemToString(focus[0]);
      return this.makeBoolean(focus.length === 1 && s != null && s.endsWith(sw));
    }
    return [];
  },

  funcLength(context, focus) {
    if (focus.length === 1 && this.isStringish(context, focus[0])) {
      const s = this.convertItemToString(focus[0]);
      if (s != null) {
        return [Element.system('Integer', s.length)];
      }
    }
    return [];
  },

  funcLower(context, focus) {
    if (focus.length === 1 && this.isStringish(context, focus[0])) {
      const s = this.convertItemToString(focus[0]);
      if (!noString(s)) {
        return [Element.system('String', s.toLowerCase())];
      }
    }
    return [];
  },

  funcUpper(context, focus) {
    if (focus.length === 1 && this.isStringish(context, focus[0])) {
      const s = this.convertItemToString(focus[0]);
      if (!noString(s)) {
        return [Element.system('String', s.toUpperCase())];
      }
    }
    return [];
  },

  funcToChars(context, focus) {
    if (focus.length === 1 && this.isStringish(context, focus[0])) {
      const s = this.convertItemToString(focus[0]);
      if (s != null) {
        // (Java's chars: UTF-16 code units)
        return [...Array(s.length).keys()].map(i => Element.system('String', s.charAt(i)));
      }
    }
    return [];
  },

  async funcIndexOf(context, focus, exp) {
    if (focus.length === 0) {
      return [];
    }
    const swb = await this.stringParameter(context, exp);
    const sw = this.convertToString(swb);
    if (swb.length === 0) {
      return [];
    } else if (noString(sw)) {
      return [Element.system('Integer', 0)];
    } else if (this.isStringish(context, focus[0])) {
      const s = this.convertItemToString(focus[0]);
      return [Element.system('Integer', s == null ? 0 : s.indexOf(sw))];
    }
    return [];
  },

  async funcSubstring(context, focus, exp) {
    if (focus.length === 0) {
      return [];
    }
    const n1 = await this.stringParameter(context, exp, 0);
    if (n1.length === 0) {
      return [];
    }
    const i1 = parseJavaInt(n1[0].primitiveValue());
    let i2 = -1;
    if (exp.parameters.length === 2) {
      const n2 = await this.stringParameter(context, exp, 1);
      if (n2.length === 0) {
        i2 = 2147483647; // an empty length is the same as no length
      } else if (!n2[0].isPrimitive() || !isInteger(n2[0].primitiveValue())) {
        return [];
      } else {
        i2 = Number(n2[0].primitiveValue());
      }
    }
    if (focus.length === 1 && this.isStringish(context, focus[0])) {
      const sw = this.convertItemToString(focus[0]);
      if (sw == null || i1 < 0 || i1 >= sw.length) {
        return [];
      }
      const s = exp.parameters.length === 2 ? sw.substring(i1, i1 + Math.max(0, Math.min(i2, sw.length - i1))) : sw.substring(i1);
      return [Element.system('String', s)];
    }
    return [];
  },

  funcHasValue(context, focus) {
    if (focus.length === 1) {
      // only something with a primitive value has a value (a logical model type can have one too)
      const b = focus[0];
      const s = b.isPrimitive() ? this.convertItemToString(b) : !b.isSystem() && b.hasValue() ? b.primitiveValue() : null;
      return this.makeBoolean(!noString(s));
    }
    return this.makeBoolean(false);
  }
};

/** Java's String.trim */
function javaTrim(s) {
  let start = 0;
  let end = s.length;
  while (start < end && s.charCodeAt(start) <= 0x20) {
    start++;
  }
  while (end > start && s.charCodeAt(end - 1) <= 0x20) {
    end--;
  }
  return s.substring(start, end);
}

/** Java's Integer.parseInt: an int, or an error */
function parseJavaInt(s) {
  if (s == null || !/^[+-]?\d+$/.test(s) || Math.abs(Number(s)) > 2147483648 || Number(s) === 2147483648) {
    throw new Error(`For input string: "${s}"`);
  }
  return Number(s);
}

/** Java's String.replace(t, r): every occurrence; an empty t goes between every character */
function javaReplace(f, t, r) {
  if (t === '') {
    return r + [...Array(f.length).keys()].map(i => f.charAt(i) + r).join('');
  }
  return f.split(t).join(r);
}

/** how long f.replace(t, r) will be, without making it */
function replacedLength(f, t, r) {
  if (t === '') {
    return f.length + (f.length + 1) * r.length;
  }
  let count = 0;
  let i = f.indexOf(t);
  while (i >= 0) {
    count++;
    i = f.indexOf(t, i + t.length);
  }
  return f.length + count * (r.length - t.length);
}

function install(FHIRPathEngine) {
  Object.assign(FHIRPathEngine.prototype, methods);
}

module.exports = {
  install, javaTrim, isInteger, escapeXml, unescapeXml, escapeJson, unescapeJson, urlEncode, urlDecode, simpleSplit, javaReplace, parseJavaInt
};
