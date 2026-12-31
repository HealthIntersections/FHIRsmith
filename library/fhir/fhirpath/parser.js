//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * FHIRPath text to an ExpressionNode tree (library/fhir/fhirpath/expression-node.js), without
 * evaluating it: a port of the Java FHIRLexer and of the parsing half of the Java FHIRPathEngine
 * (org.hl7.fhir.r5.fhirpath: parse, parseExpression, organisePrecedence, gatherPrecedence,
 * processConstant, checkParameters), core commit 51c48e6c9c, with the fixes to FHIRLexer's isToken
 * (names with '_') and to locations after a block comment that followed it.
 *
 * The method names, the order things are done in and the messages are Java's, so changes there
 * can be carried across. Java's quirks are kept too (where a node ends, which numbers are
 * integers...), since the tests compare with Java.
 *
 * Not ported: liquid mode, the metadata format, comment collection, and parsing part of a
 * longer text (parsePartial): nothing here needs them.
 *
 * Constants are as expression-node.js describes them: { type: 'string' | 'integer' | 'decimal' |
 * 'boolean', value }, { type: 'Quantity', ... }, and { type: 'constant', value } (Java's
 * FHIRConstant: a %name or a date / time, as written, so %`vs-x` keeps its backticks); {} is null.
 *
 * @module library/fhir/fhirpath/parser
 */

const {
  ExpressionNode, SourceLocation, Kind, Function, Operation, functionFromCode, operationFromCode
} = require('./expression-node');

/**
 * A problem with the text of an expression (Java's FHIRLexerException): where it is (line and
 * column, from 1). The message starts "Error @line, column: " (as Java's lexer.error), except for
 * the few that Java makes without it
 */
class FHIRPathParseError extends Error {
  constructor(message, line, column, prefixed = true) {
    super(prefixed && line != null ? `Error @${line}, ${column}: ${message}` : message);
    this.name = 'FHIRPathParseError';
    this.detail = message;
    this.line = line;
    this.column = column;
  }
}

/** How deep the parser may go (as Java's FHIRPathEngine MAX_PARSE_DEPTH): each bracket, parameter and '.' is a level */
const MAX_PARSE_DEPTH = 100;
/** How many operators may follow one another (as Java's MAX_OPERATOR_CHAIN) */
const MAX_OPERATOR_CHAIN = 1000;
/** Java's Integer.MAX_VALUE: the most parameters coalesce() can have */
const JAVA_MAX_INT = 2147483647;

const CALENDAR_UNITS = ['year', 'years', 'month', 'months', 'week', 'weeks', 'day', 'days', 'hour', 'hours',
  'minute', 'minutes', 'second', 'seconds', 'millisecond', 'milliseconds'];

const isAsciiDigit = (ch) => ch >= '0' && ch <= '9';
const isAsciiLetter = (ch) => (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');
// Java's Character.isDigit: any Unicode decimal digit
const isJavaDigit = (ch) => /^\p{Nd}$/u.test(ch);

/** As Java's Utilities.isWhitespace */
function isWhitespace(ch) {
  const c = ch.charCodeAt(0);
  if (c < 0x80) {
    return c === 0x20 || (c >= 0x09 && c <= 0x0D);
  }
  return [0x0085, 0x00A0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008,
    0x2009, 0x200A, 0x2028, 0x2029, 0x202F, 0x205F, 0x3000].includes(c);
}

/** As Java's Utilities.isInteger: digits (and a sign), in Java's int range */
function isInteger(s) {
  if (s == null || !s.trim()) {
    return false;
  }
  const value = s.startsWith('-') ? s.substring(1) : s;
  if (!value) {
    return false;
  }
  for (const ch of value) {
    if (!isJavaDigit(ch)) {
      return false;
    }
  }
  if (value.length > 10) {
    return false;
  }
  if (value.length === 10 && value > (s.startsWith('-') ? '2147483648' : '2147483647')) {
    return false;
  }
  return true;
}

/** As Java's Utilities.isDecimal(value, false): no exponent, no leading zeros (out of range is still a decimal) */
function isDecimal(value) {
  if (value == null || !value.trim()) {
    return false;
  }
  for (const sign of ['', '-', '+']) {
    if (value.startsWith(sign + '0') && value !== sign + '0' && !value.startsWith(sign + '0.')) {
      return false;
    }
  }
  if (value.endsWith('.')) {
    return false;
  }
  let havePeriod = false;
  let haveSign = false;
  let haveDigits = false;
  for (const next of value) {
    if (next === '.') {
      if (!haveDigits || havePeriod) {
        return false;
      }
      havePeriod = true;
    } else if (next === '-' || next === '+') {
      if (haveDigits || haveSign) {
        return false;
      }
      haveSign = true;
    } else if (!isJavaDigit(next)) {
      return false;
    } else {
      haveDigits = true;
    }
  }
  return true;
}

/**
 * The Java FHIRLexer: reads an expression a token at a time. current is the token, and
 * currentLocation is where it ends (the character after it); currentStartLocation is where it starts
 */
class FHIRLexer {
  /**
   * @param {string} source
   * @param {boolean} [allowDoubleQuotes] - strings can be in double quotes too
   */
  constructor(source, allowDoubleQuotes = false) {
    this.source = source == null ? '' : String(source).replace(/\uFEFF/g, '');
    this.allowDoubleQuotes = allowDoubleQuotes;
    this.cursor = 0;
    this.currentStart = 0;
    this.current = null;
    this.currentLocation = new SourceLocation(1, 1);
    this.currentStartLocation = null;
    this.id = 0;
    this.next();
  }

  getCurrent() {
    return this.current;
  }

  getCurrentLocation() {
    return this.currentLocation;
  }

  getCurrentStartLocation() {
    return this.currentStartLocation;
  }

  /** As Java's FHIRPathConstant.isFHIRPathConstant */
  isConstant() {
    const s = this.current;
    if (!s) {
      return false;
    }
    const c = s.charAt(0);
    return c === '\'' || c === '"' || c === '@' || c === '%' || c === '-' || c === '+' || isAsciiDigit(c) ||
      s === 'true' || s === 'false' || s === '{}';
  }

  /** As Java's FHIRPathConstant.isFHIRPathFixedName: a name in backticks */
  isFixedName() {
    return this.current != null && this.current.charAt(0) === '`';
  }

  /** As Java's FHIRPathConstant.isFHIRPathStringConstant */
  isStringConstant() {
    if (this.current == null) {
      return false;
    }
    const c = this.current.charAt(0);
    return c === '\'' || c === '"' || c === '`';
  }

  take() {
    const s = this.current;
    this.next();
    return s;
  }

  isToken() {
    const current = this.current;
    if (!current) {
      return false;
    }
    if (current.startsWith('$')) {
      return true;
    }
    if (current === '*' || current === '**') {
      return true;
    }
    if (isAsciiLetter(current.charAt(0))) {
      // the same characters next() reads into a name
      for (let i = 1; i < current.length; i++) {
        const ch = current.charAt(i);
        if (!(isAsciiLetter(ch) || isAsciiDigit(ch) || ch === '_')) {
          return false;
        }
      }
      return true;
    }
    return false;
  }

  /** An error where the current token ends */
  error(msg) {
    return this.errorAt(msg, this.currentLocation);
  }

  errorAt(msg, loc) {
    return new FHIRPathParseError(msg, loc.line, loc.column);
  }

  next() {
    this.skipWhitespaceAndComments();
    const source = this.source;
    const len = source.length;
    this.current = null;
    this.currentStart = this.cursor;
    this.currentStartLocation = this.currentLocation.copy();
    if (this.cursor < len) {
      const ch = source.charAt(this.cursor);
      if (ch === '!' || ch === '>' || ch === '<' || ch === ':' || ch === '-' || ch === '=') {
        this.cursor++;
        const c = source.charAt(this.cursor);
        if ((this.cursor < len && (c === '=' || c === '~' || c === '-')) || (ch === '-' && this.cursor < len && c === '>')) {
          this.cursor++;
        }
        this.current = source.substring(this.currentStart, this.cursor);
      } else if (ch === '.') {
        this.cursor++;
        if (this.cursor < len && source.charAt(this.cursor) === '.') {
          this.cursor++;
        }
        this.current = source.substring(this.currentStart, this.cursor);
      } else if (isAsciiDigit(ch)) {
        this.cursor++;
        let dotted = false;
        while (this.cursor < len && (isAsciiDigit(source.charAt(this.cursor)) || (source.charAt(this.cursor) === '.' && !dotted))) {
          if (source.charAt(this.cursor) === '.') {
            dotted = true;
          }
          this.cursor++;
        }
        if (source.charAt(this.cursor - 1) === '.') {
          this.cursor--;
        }
        this.current = source.substring(this.currentStart, this.cursor);
      } else if (isAsciiLetter(ch)) {
        while (this.cursor < len && (isAsciiLetter(source.charAt(this.cursor)) || isAsciiDigit(source.charAt(this.cursor)) ||
          source.charAt(this.cursor) === '_')) {
          this.cursor++;
        }
        this.current = source.substring(this.currentStart, this.cursor);
      } else if (ch === '%') {
        this.cursor++;
        if (this.cursor < len && source.charAt(this.cursor) === '`') {
          this.cursor++;
          while (this.cursor < len && source.charAt(this.cursor) !== '`') {
            this.cursor++;
          }
          if (this.cursor === len) {
            throw this.error('Unterminated string');
          }
          this.cursor++;
        } else {
          while (this.cursor < len) {
            const c = source.charAt(this.cursor);
            if (!(isAsciiLetter(c) || isAsciiDigit(c) || c === ':' || c === '-' || c === '_')) {
              break;
            }
            this.cursor++;
          }
        }
        this.current = source.substring(this.currentStart, this.cursor);
      } else if (ch === '/') {
        this.cursor++;
        if (this.cursor < len && source.charAt(this.cursor) === '/') {
          // Java: metadata (only in the metadata format, which isn't ported)
          this.cursor += 2;
        }
        this.current = source.substring(this.currentStart, this.cursor);
      } else if (ch === '$') {
        this.cursor++;
        while (this.cursor < len && source.charAt(this.cursor) >= 'a' && source.charAt(this.cursor) <= 'z') {
          this.cursor++;
        }
        this.current = source.substring(this.currentStart, this.cursor);
      } else if (ch === '{') {
        this.cursor++;
        if (this.cursor < len && source.charAt(this.cursor) === '}') {
          this.cursor++;
        }
        this.current = source.substring(this.currentStart, this.cursor);
      } else if ((ch === '"' && this.allowDoubleQuotes) || ch === '`' || ch === '\'') {
        this.cursor++;
        let escape = false;
        while (this.cursor < len && (escape || source.charAt(this.cursor) !== ch)) {
          if (escape) {
            escape = false;
          } else {
            escape = source.charAt(this.cursor) === '\\';
          }
          this.cursor++;
        }
        if (this.cursor === len) {
          throw this.error('Unterminated string');
        }
        this.cursor++;
        this.current = source.substring(this.currentStart, this.cursor);
      } else if (ch === '@') {
        const start = this.cursor;
        this.cursor++;
        while (this.cursor < len && this.isDateChar(source.charAt(this.cursor), start)) {
          this.cursor++;
        }
        this.current = source.substring(this.currentStart, this.cursor);
      } else {
        this.cursor++;
        this.current = source.substring(this.currentStart, this.cursor);
      }
    }
    this.currentLocation.incColumn(this.cursor - this.currentStart);
  }

  skipWhitespaceAndComments() {
    const source = this.source;
    const len = source.length;
    let last13 = false;
    let done = false;
    while (this.cursor < len && !done) {
      if (this.cursor < len - 1 && source.substring(this.cursor, this.cursor + 2) === '//') {
        while (this.cursor < len && !(source.charAt(this.cursor) === '\r' || source.charAt(this.cursor) === '\n')) {
          this.cursor++;
          this.currentLocation.incColumn();
        }
      } else if (this.cursor < len - 1 && source.substring(this.cursor, this.cursor + 2) === '/*') {
        const start = this.cursor + 2;
        while (this.cursor < len - 1 && (this.cursor < start || source.substring(this.cursor, this.cursor + 2) !== '*/')) {
          // checkChar moves the location on (a column, or to the next line)
          last13 = this.currentLocation.checkChar(source.charAt(this.cursor), last13);
          this.cursor++;
        }
        if (this.cursor >= len - 1) {
          throw this.error('Unfinished comment');
        } else {
          this.cursor += 2;
          this.currentLocation.incColumn(2);
        }
      } else if (isWhitespace(source.charAt(this.cursor))) {
        last13 = this.currentLocation.checkChar(source.charAt(this.cursor), last13);
        this.cursor++;
      } else {
        done = true;
      }
    }
  }

  isDateChar(ch, start) {
    const eot = this.source.charAt(start + 1) === 'T' ? 10 : 20;
    return ch === '-' || ch === ':' || ch === 'T' || ch === '+' || ch === 'Z' || isJavaDigit(ch) ||
      (this.cursor - start === eot && ch === '.' && this.cursor < this.source.length - 1 && isJavaDigit(this.source.charAt(this.cursor + 1)));
  }

  isOp() {
    return operationFromCode(this.current) != null;
  }

  done() {
    return this.currentStart >= this.source.length;
  }

  nextId() {
    this.id++;
    return this.id;
  }

  /** special case use */
  setCurrent(current) {
    this.current = current;
  }

  hasToken(...names) {
    return !this.done() && names.includes(this.current);
  }

  readConstant(desc) {
    if (!this.isStringConstant()) {
      throw this.error(`Found ${this.current} expecting "[${desc}]"`);
    }
    return this.processConstant(this.take());
  }

  readFixedName(desc) {
    if (!this.isFixedName()) {
      throw this.error(`Found ${this.current} expecting "[${desc}]"`);
    }
    return this.processConstant(this.take());
  }

  /** The text of a string or delimited name, without its delimiters, and its escapes done */
  processConstant(s) {
    return unescape(s, (msg) => this.error(msg), (msg) => {
      // Java makes this one without the location in the message
      return new FHIRPathParseError(msg, this.currentLocation.line, this.currentLocation.column, false);
    });
  }
}

/**
 * Java's FHIRLexer.processConstant and FHIRPathEngine.processConstantString (which are the same,
 * but for how an unknown escape is reported)
 */
function unescape(s, error, unknownEscapeError) {
  let b = '';
  let i = 1;
  while (i < s.length - 1) {
    const ch = s.charAt(i);
    if (ch === '\\') {
      i++;
      const e = s.charAt(i);
      switch (e) {
        case 't': b += '\t'; break;
        case 'r': b += '\r'; break;
        case 'n': b += '\n'; break;
        case 'f': b += '\f'; break;
        case '\'': b += '\''; break;
        case '"': b += '"'; break;
        case '`': b += '`'; break;
        case '\\': b += '\\'; break;
        case '/': b += '/'; break;
        case 'u': {
          i++;
          const hex = s.substring(i, Math.min(i + 4, s.length - 1));
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
            throw error('Invalid FHIRPath unicode escape \\u' + hex);
          }
          b += String.fromCharCode(parseInt(hex, 16));
          i = i + 3;
          break;
        }
        default:
          throw unknownEscapeError('Unknown FHIRPath character escape \\' + e);
      }
      i++;
    } else {
      b += ch;
      i++;
    }
  }
  return b;
}

const PRECEDENCE = [
  new Set([Operation.Times, Operation.DivideBy, Operation.Div, Operation.Mod]),
  new Set([Operation.Plus, Operation.Minus, Operation.Concatenate]),
  new Set([Operation.Is, Operation.As]),
  new Set([Operation.Union]),
  new Set([Operation.LessThan, Operation.Greater, Operation.LessOrEqual, Operation.GreaterOrEqual]),
  new Set([Operation.Equals, Operation.Equivalent, Operation.NotEquals, Operation.NotEquivalent]),
  new Set([Operation.In, Operation.Contains, Operation.MemberOf]),
  new Set([Operation.And]),
  new Set([Operation.Xor, Operation.Or])
  // last: implies
];

// Java's checkParameters: [count], [min, max], or { oneOf: [a, b] }. Functions not here aren't checked
const PARAM_COUNTS = {
  Empty: [0], Not: [0], Exists: [0, 1], SubsetOf: [1], SupersetOf: [1], IsDistinct: [0], Distinct: [0],
  Count: [0], Where: [1], Select: [1], All: [0, 1], Repeat: [1], Aggregate: [1, 2], Item: [1], As: [1],
  OfType: [1], Type: [0], Is: [1], Single: [0], First: [0], Last: [0], Tail: [0], Skip: [1], Take: [1],
  Union: [1], Combine: [1], Intersect: [1], Exclude: [1], Iif: [2, 3], Lower: [0], Upper: [0], ToChars: [0],
  Substring: [1, 2], StartsWith: [1], EndsWith: [1], Matches: [1], MatchesFull: [1], ReplaceMatches: [2],
  Contains: [1], Replace: [2], Length: [0], Children: [0], Descendants: [0], MemberOf: [1], Trace: [1, 2],
  DefineVariable: [1, 2], Check: [2], Today: [0], Now: [0], Resolve: [0], Extension: [1], AllFalse: [0],
  AnyFalse: [0], AllTrue: [0], AnyTrue: [0], HasValue: [0], Encode: [1], Decode: [1], Escape: [1],
  Unescape: [1], Trim: [0], Split: [1], Join: [0, 1], HtmlChecks1: [0], HtmlChecks2: [0], Comparable: [1],
  ToInteger: [0], ToDecimal: [0], ToString: [0], ToQuantity: [0], ToBoolean: [0], ToDate: [0],
  ToDateTime: [0], ToTime: [0], ConvertsToInteger: [0], ConvertsToDecimal: [0], ConvertsToString: [0],
  ConvertsToQuantity: [0], ConvertsToBoolean: [0], ConvertsToDateTime: [0], ConvertsToDate: [0],
  ConvertsToTime: [0], ConformsTo: [1], Round: [0, 1], Sqrt: [0], Abs: [0], Truncate: [0], Sort: [0, 10],
  Coalesce: [1, JAVA_MAX_INT], LowBoundary: [0, 1], HighBoundary: [0, 1], Precision: [0],
  hasTemplateIdOf: [1], Debug: [0, 1], Section: { oneOf: [2, 4] }, Entry: { oneOf: [2, 4] },
  EntryIn: { oneOf: [1, 3] }, Resources: [2, 3], ResourcesIn: [1, 2], SameSubject: [0, 1], HasCoding: [2, 3]
};

/** The parsing half of Java's FHIRPathEngine */
class FHIRPathParser {
  constructor(options = {}) {
    this.resolveFunction = options.resolveFunction || null;
    this.allowUnknownFunctions = !!options.allowUnknownFunctions;
    this.allowDoubleQuotes = !!options.allowDoubleQuotes;
  }

  parse(path) {
    const lexer = new FHIRLexer(path, this.allowDoubleQuotes);
    if (lexer.done()) {
      throw lexer.error('Path cannot be empty');
    }
    const result = this.parseExpression(lexer, true, 0);
    if (!lexer.done()) {
      throw lexer.error(`Premature ExpressionNode termination at unexpected token "${lexer.getCurrent()}"`);
    }
    return result;
  }

  parseExpression(lexer, proximal, depth) {
    if (depth > MAX_PARSE_DEPTH) {
      throw lexer.error(`The expression is nested too deeply (more than ${MAX_PARSE_DEPTH} levels)`);
    }
    let result = new ExpressionNode(lexer.nextId());
    let wrapper = null;
    const c = lexer.getCurrentStartLocation().copy();
    result.start = lexer.getCurrentStartLocation().copy();
    // special: +/- represents a unary operation at this point, but cannot be a feature of the lexer, since that's
    // not always true. so we back correct for both +/- and as part of a numeric constant below.
    if (lexer.getCurrent() === '-' || lexer.getCurrent() === '+') {
      wrapper = new ExpressionNode(lexer.nextId());
      wrapper.kind = Kind.Unary;
      wrapper.operation = operationFromCode(lexer.take());
      wrapper.start = lexer.getCurrentLocation().copy();
      wrapper.proximal = proximal;
    }

    if (lexer.getCurrent() == null) {
      throw lexer.error('Expression terminated unexpectedly');
    } else if (lexer.isConstant()) {
      const isString = lexer.isStringConstant();
      if (!isString && (lexer.getCurrent().startsWith('-') || lexer.getCurrent().startsWith('+'))) {
        // the grammar says that this is a unary operation; it affects the correct processing order of the inner operations
        wrapper = new ExpressionNode(lexer.nextId());
        wrapper.kind = Kind.Unary;
        wrapper.operation = operationFromCode(lexer.getCurrent().substring(0, 1));
        wrapper.proximal = proximal;
        wrapper.start = lexer.getCurrentLocation().copy();
        const unsigned = lexer.getCurrent().substring(1);
        if (!unsigned || !isAsciiDigit(unsigned.charAt(0))) {
          throw lexer.error(`Found ${lexer.getCurrent()} expecting a number`);
        }
        lexer.setCurrent(unsigned);
      }
      result.end = lexer.getCurrentLocation().copy();
      result.constant = this.processConstant(lexer);
      result.kind = Kind.Constant;
      const numeric = result.constant != null && (result.constant.type === 'integer' || result.constant.type === 'decimal');
      if (!isString && !lexer.done() && numeric && (lexer.isStringConstant() || lexer.hasToken(...CALENDAR_UNITS))) {
        // it's a quantity
        let ucum = null;
        let unit = null;
        if (lexer.hasToken(...CALENDAR_UNITS)) {
          const s = lexer.take();
          unit = s;
          if (s === 'year' || s === 'years' || s === 'month' || s === 'months') {
            // these are not the UCUM year and month
          } else if (s === 'week' || s === 'weeks') {
            ucum = 'wk';
          } else if (s === 'day' || s === 'days') {
            ucum = 'd';
          } else if (s === 'hour' || s === 'hours') {
            ucum = 'h';
          } else if (s === 'minute' || s === 'minutes') {
            ucum = 'min';
          } else if (s === 'second' || s === 'seconds') {
            ucum = 's';
          } else {
            ucum = 'ms';
          }
        } else {
          result.end = lexer.getCurrentLocation().copy();
          ucum = lexer.readConstant('units');
        }
        // a quantity literal is a System.Quantity, as the engine's other quantities are
        const q = { type: 'Quantity', value: result.constant.value, unit, system: ucum == null ? null : 'http://unitsofmeasure.org', code: ucum };
        if (unit != null) {
          q.calendar = true; // a calendar duration, written as one
        }
        result.constant = q;
      }
    } else if (lexer.getCurrent() === '(') {
      lexer.next();
      result.kind = Kind.Group;
      result.group = this.parseExpression(lexer, true, depth + 1);
      if (lexer.getCurrent() !== ')') {
        throw lexer.error(`Found ${lexer.getCurrent()} expecting a ")"`);
      }
      result.end = lexer.getCurrentLocation().copy();
      lexer.next();
    } else {
      if (!lexer.isToken() && !lexer.getCurrent().startsWith('`')) {
        throw lexer.error(`Found ${lexer.getCurrent()} expecting a token name`);
      }
      if (lexer.isFixedName()) {
        result.end = lexer.getCurrentLocation().copy();
        result.name = lexer.readFixedName('Path Name');
        if (result.name == null || result.name === '') {
          throw lexer.error('Found `` expecting a name: there is nothing between the backticks');
        }
      } else {
        result.end = lexer.getCurrentLocation().copy();
        result.name = lexer.take();
      }
      if (!result.checkName()) {
        throw lexer.error(`Found ${result.name} expecting a valid token name`);
      }
      if (lexer.getCurrent() === '(') {
        let f = functionFromCode(result.name);
        let details = null;
        if (f == null) {
          if (this.resolveFunction) {
            details = this.resolveFunction(result.name);
          }
          if (details == null && !this.allowUnknownFunctions) {
            throw lexer.error(`The name ${result.name} is not a known function name`);
          }
          f = Function.Custom;
        }
        result.kind = Kind.Function;
        result.setFunction(f);
        lexer.next();
        while (lexer.getCurrent() !== ')') {
          result.parameters.push(this.parseExpression(lexer, true, depth + 1));
          if (lexer.getCurrent() === ',') {
            lexer.next();
          } else if (lexer.getCurrent() !== ')') {
            throw lexer.error(`The token ${lexer.getCurrent()} is not expected here - either a "," or a ")" expected`);
          }
        }
        lexer.next();
        this.checkParameters(lexer, c, result, details);
      } else {
        result.kind = Kind.Name;
      }
    }
    let focus = result;
    if (lexer.getCurrent() === '[') {
      const item = new ExpressionNode(lexer.nextId());
      item.kind = Kind.Function;
      item.setFunction(Function.Item);
      item.start = lexer.getCurrentStartLocation().copy();
      lexer.next();
      item.parameters.push(this.parseExpression(lexer, true, depth + 1));
      if (lexer.getCurrent() !== ']') {
        throw lexer.error(`The token ${lexer.getCurrent()} is not expected here - a "]" expected`);
      }
      item.end = lexer.getCurrentLocation().copy();
      lexer.next();
      result.inner = item;
      focus = item;
    }
    if (lexer.getCurrent() === '.') {
      lexer.next();
      focus.inner = this.parseExpression(lexer, false, depth + 1);
    }
    if (wrapper != null && proximal && lexer.isOp()) {
      // a sign applies to its operand, not to the operators after it: -1 + 2 is (-1) + 2, not -(1 + 2). So the unary
      // (0 - 1) is made one value before the operators are read, and their precedence can't take it apart
      wrapper.opNext = result;
      result.proximal = false;
      const group = this.newGroup(lexer, wrapper);
      group.start = wrapper.start;
      group.end = result.end;
      result = group;
      wrapper = null;
    }
    result.proximal = proximal;
    if (proximal) {
      // the operators apply to the whole expression so far, not to an indexer on it (name[0].family = 'x')
      focus = result;
      let operators = 0;
      while (lexer.isOp()) {
        if (++operators > MAX_OPERATOR_CHAIN) {
          throw lexer.error(`The expression has too many operators in a row (more than ${MAX_OPERATOR_CHAIN})`);
        }
        focus.operation = operationFromCode(lexer.getCurrent());
        focus.opStart = lexer.getCurrentStartLocation().copy();
        focus.opEnd = lexer.getCurrentLocation().copy();
        lexer.next();
        focus.opNext = this.parseExpression(lexer, false, depth + 1);
        focus = focus.opNext;
      }
      result = this.organisePrecedence(lexer, result);
    }
    if (wrapper != null) {
      wrapper.opNext = result;
      result.proximal = false;
      result = wrapper;
      if (!proximal) {
        // the operand of another operator (5 * -2): the unary (0 - 2) has to stay one value, or the operator
        // precedence would make it 5 * 0 - 2
        const group = this.newGroup(lexer, wrapper);
        group.start = wrapper.start;
        group.end = wrapper.opNext.end;
        result = group;
      }
    }
    return result;
  }

  organisePrecedence(lexer, node) {
    for (const ops of PRECEDENCE) {
      node = this.gatherPrecedence(lexer, node, ops);
    }
    return node;
  }

  gatherPrecedence(lexer, start, ops) {
    // is there anything to do?
    let work = false;
    let focus = start.opNext;
    if (ops.has(start.operation)) {
      while (focus != null && focus.operation != null) {
        work = work || !ops.has(focus.operation);
        focus = focus.opNext;
      }
    } else {
      while (focus != null && focus.operation != null) {
        work = work || ops.has(focus.operation);
        focus = focus.opNext;
      }
    }
    if (!work) {
      return start;
    }

    // entry point: tricky
    let group;
    if (ops.has(start.operation)) {
      group = this.newGroup(lexer, start);
      group.proximal = true;
      focus = start;
      start = group;
    } else {
      let node = start;
      focus = node.opNext;
      while (!ops.has(focus.operation)) {
        node = focus;
        focus = focus.opNext;
      }
      group = this.newGroup(lexer, focus);
      node.opNext = group;
    }

    // now, at this point:
    //   group is the group we are adding to, it already has a .group property filled out.
    //   focus points at the group.group
    do {
      // run until we find the end of the sequence
      while (ops.has(focus.operation)) {
        focus = focus.opNext;
      }
      if (focus.operation != null) {
        group.operation = focus.operation;
        group.opNext = focus.opNext;
        group.opStart = focus.opStart;
        group.opEnd = focus.opEnd;
        focus.operation = null;
        focus.opNext = null;
        // now look for another sequence, and start it
        let node = group;
        focus = group.opNext;
        if (focus != null) {
          while (focus != null && !ops.has(focus.operation)) {
            node = focus;
            focus = focus.opNext;
          }
          if (focus != null) { // && (focus.operation in ops) - must be true
            group = this.newGroup(lexer, focus);
            node.opNext = group;
          }
        }
      }
    } while (focus != null && focus.operation != null);
    return start;
  }

  newGroup(lexer, next) {
    const result = new ExpressionNode(lexer.nextId());
    result.kind = Kind.Group;
    result.group = next;
    result.group.proximal = true;
    return result;
  }

  processConstant(lexer) {
    const current = lexer.getCurrent();
    if (lexer.isStringConstant()) {
      return { type: 'string', value: unescape(lexer.take(), (msg) => lexer.error(msg), (msg) => lexer.error(msg)) };
    } else if (isInteger(current)) {
      return { type: 'integer', value: lexer.take() };
    } else if (isDecimal(current)) {
      return { type: 'decimal', value: lexer.take() };
    } else if (current === 'true' || current === 'false') {
      return { type: 'boolean', value: lexer.take() };
    } else if (current === '{}') {
      lexer.take();
      return null;
    } else if (current.startsWith('%') || current.startsWith('@')) {
      return { type: 'constant', value: lexer.take() };
    } else {
      throw lexer.error(`Invalid Constant ${current}`);
    }
  }

  checkParamCount(lexer, location, exp, countMin, countMax) {
    const count = exp.parameters.length;
    if (countMax === undefined) {
      if (count !== countMin) {
        throw lexer.errorAt(`The function "${exp.name}" requires ${countMin} parameters`, location);
      }
    } else if (count < countMin || count > countMax) {
      throw lexer.errorAt(`The function "${exp.name}" requires between ${countMin} and ${countMax} parameters`, location);
    }
    return true;
  }

  checkParamCountOneOf(lexer, location, exp, count1, count2) {
    const count = exp.parameters.length;
    if (count !== count1 && count !== count2) {
      throw lexer.errorAt(`The function "${exp.name}" requires ${count1} or ${count2} parameters`, location);
    }
    return true;
  }

  checkParameters(lexer, location, exp, details) {
    if (exp.function === Function.Custom) {
      return details != null ? this.checkParamCount(lexer, location, exp, details.minParameters, details.maxParameters) : false;
    }
    const rule = PARAM_COUNTS[exp.function];
    if (!rule) {
      return false;
    }
    if (rule.oneOf) {
      return this.checkParamCountOneOf(lexer, location, exp, rule.oneOf[0], rule.oneOf[1]);
    }
    return this.checkParamCount(lexer, location, exp, rule[0], rule[1]);
  }
}

/**
 * Parse a FHIRPath expression, without evaluating it (Java's FHIRPathEngine.parse).
 * @param {string} expression
 * @param {Object} [options]
 * @param {function(string): ({minParameters: number, maxParameters: number}|null)} [options.resolveFunction]
 *   - the functions the host knows about, beyond FHIRPath's (Custom), as Java's
 *   hostServices.resolveFunction
 * @param {boolean} [options.allowUnknownFunctions] - functions no one knows are Custom, not an error
 * @param {boolean} [options.allowDoubleQuotes] - strings can be in double quotes too
 * @returns {ExpressionNode}
 * @throws {FHIRPathParseError}
 */
function parse(expression, options) {
  return new FHIRPathParser(options).parse(expression);
}

module.exports = { parse, FHIRPathParser, FHIRLexer, FHIRPathParseError, MAX_PARSE_DEPTH, MAX_OPERATOR_CHAIN };
