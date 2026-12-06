//
// Copyright 2025, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * ValueSet Compose Language (VCL) parser: https://build.fhir.org/ig/FHIR/ig-guidance/en/vcl.html
 *
 * An expression is parsed by the grammar into a tree, and the tree is then written as a
 * ValueSet.compose. Kept in step with the Java parser in org.hl7.fhir.core (VCLParser, in
 * org.hl7.fhir.r5 and org.hl7.fhir.model); both are tested by the shared cases in
 * fhir-test-cases/vcl (tests/vcl/vcl-test-cases.test.js), whose readme sets out these rules.
 *
 * Parsing follows the grammar, with the lexer taking the longest match (so A-B is one code), and
 * these differences:
 * - a URI doesn't contain ';', ',', '^', '{' or '}' (the grammar's character set has them, so that
 *   ^http://a/vs1;^http://a/vs2 would be one URI, and {p^http://a/vs} would swallow its brace)
 * - a version (uri|version) ends at '|', '(', ')', '{', '}', ';', ',' or white space (the grammar's
 *   ~[|()]* would run on to the end of ^vs|1;^vs2)
 * Newlines are not allowed (white space is spaces and tabs), and a quoted value escapes only " and \.
 *
 * Meaning, and the compose it gives:
 * - a (system) scope applies to the sub-expression after it, and carries into brackets inside it,
 *   unless they have a scope of their own
 * - ';' is a union: each part its own include (parts that are only codes, in the same system and
 *   version, are one include)
 * - ',' is an intersection: one include, with the parts' system, codes (intersected), filters and
 *   value sets (all of which an include requires a code to be in)
 * - '-' at the top is compose.exclude
 * - anything an include can't hold - a union, or an exclusion, inside an intersection; an
 *   exclusion anywhere but the top; a part in another system; codes no other part has - is an
 *   include of the implicit value set for that sub-expression (include.valueSet:
 *   http://fhir.org/VCL?v1={the sub-expression, with its system, percent-encoded})
 * - (system)* is all of the system: an include with just the system
 */

class VCLParseException extends Error {
  constructor(message, position = -1) {
    super(position >= 0 ? `${message} at position ${position}` : message);
    this.name = 'VCLParseException';
    this.position = position;
  }
}

const TokenType = {
  DASH: 'DASH',
  OPEN: 'OPEN',
  CLOSE: 'CLOSE',
  LCRLY: 'LCRLY',
  RCRLY: 'RCRLY',
  SEMI: 'SEMI',
  COMMA: 'COMMA',
  DOT: 'DOT',
  STAR: 'STAR',
  EQ: 'EQ',
  IS_A: 'IS_A',
  IS_NOT_A: 'IS_NOT_A',
  DESC_OF: 'DESC_OF',
  REGEX: 'REGEX',
  IN: 'IN',
  NOT_IN: 'NOT_IN',
  GENERALIZES: 'GENERALIZES',
  CHILD_OF: 'CHILD_OF',
  DESC_LEAF: 'DESC_LEAF',
  EXISTS: 'EXISTS',
  URI: 'URI',
  SCODE: 'SCODE',
  QUOTED_VALUE: 'QUOTED_VALUE',
  EOF: 'EOF'
};

const FilterOperator = {
  EQUAL: '=',
  IS_A: 'is-a',
  IS_NOT_A: 'is-not-a',
  DESCENDENT_OF: 'descendent-of',
  REGEX: 'regex',
  IN: 'in',
  NOT_IN: 'not-in',
  GENERALIZES: 'generalizes',
  CHILD_OF: 'child-of',
  DESCENDENT_LEAF: 'descendent-leaf',
  EXISTS: 'exists'
};

// the operator tokens: their symbol, and the filter operator
const OPERATORS = {
  [TokenType.EQ]: ['=', FilterOperator.EQUAL],
  [TokenType.IS_A]: ['<<', FilterOperator.IS_A],
  [TokenType.IS_NOT_A]: ['~<<', FilterOperator.IS_NOT_A],
  [TokenType.DESC_OF]: ['<', FilterOperator.DESCENDENT_OF],
  [TokenType.REGEX]: ['/', FilterOperator.REGEX],
  [TokenType.IN]: ['^', FilterOperator.IN],
  [TokenType.NOT_IN]: ['~^', FilterOperator.NOT_IN],
  [TokenType.GENERALIZES]: ['>>', FilterOperator.GENERALIZES],
  [TokenType.CHILD_OF]: ['<!', FilterOperator.CHILD_OF],
  [TokenType.DESC_LEAF]: ['!!<', FilterOperator.DESCENDENT_LEAF],
  [TokenType.EXISTS]: ['?', FilterOperator.EXISTS]
};

const VCL_URI = 'http://fhir.org/VCL?v1=';

// the R6 filter operator "of", pre-adopted in R5 as an extension on op (= is the R5 code)
const OF_EXTENSION = 'http://hl7.org/fhir/6.0/StructureDefinition/extension-ValueSet.compose.include.filter.op';

class Token {
  constructor(type, value, position) {
    this.type = type;
    this.value = value;
    this.position = position;
  }

  toString() {
    return `${this.type}(${this.value})`;
  }
}

const SCODE_START = /[a-zA-Z0-9]/;
const SCODE_CHAR = /[-_a-zA-Z0-9]/;
const SCHEME_CHAR = /[a-zA-Z]/;
// the grammar's URI characters, but ';', ',', '^', '{' and '}' (see above)
const URI_CHAR = /[a-zA-Z0-9?=:&_%+\-.@#$!/]/;
// a version runs to '|', '(', ')', '{', '}', ';', ',' or white space
const VERSION_CHAR = /[^|(){};,\s]/;

class VCLLexer {
  constructor(input) {
    if (typeof input !== 'string') {
      throw new VCLParseException('VCL expression must be a string');
    }
    this.input = input;
    this.pos = 0;
  }

  current() {
    return this.pos < this.input.length ? this.input[this.pos] : '\0';
  }

  peek(offset = 0) {
    const peekPos = this.pos + 1 + offset;
    return peekPos < this.input.length ? this.input[peekPos] : '\0';
  }

  readQuotedValue(startPos) {
    let value = '';
    this.pos++; // the opening quote
    while (this.pos < this.input.length) {
      const ch = this.input[this.pos];
      if (ch === '"') {
        this.pos++;
        return new Token(TokenType.QUOTED_VALUE, value, startPos);
      } else if (ch === '\\') {
        const escaped = this.input[this.pos + 1];
        if (escaped !== '"' && escaped !== '\\') {
          throw new VCLParseException('Only \\" and \\\\ can be escaped in a quoted value', this.pos);
        }
        value += escaped;
        this.pos += 2;
      } else if (ch === '\n' || ch === '\r') {
        throw new VCLParseException('A quoted value can\'t contain a newline', this.pos);
      } else {
        value += ch;
        this.pos++;
      }
    }
    throw new VCLParseException('Unterminated quoted string', startPos);
  }

  /** a URI (a letters-only scheme and ':' were seen), with its version */
  readUri(startPos) {
    while (this.pos < this.input.length && SCHEME_CHAR.test(this.input[this.pos])) {
      this.pos++;
    }
    this.pos++; // ':'
    const restStart = this.pos;
    while (this.pos < this.input.length && URI_CHAR.test(this.input[this.pos])) {
      this.pos++;
    }
    if (this.pos === restStart) {
      throw new VCLParseException('A URI needs something after the scheme', startPos);
    }
    if (this.current() === '|') {
      this.pos++;
      while (this.pos < this.input.length && VERSION_CHAR.test(this.input[this.pos])) {
        this.pos++;
      }
    }
    return new Token(TokenType.URI, this.input.substring(startPos, this.pos), startPos);
  }

  /** is a URI next: letters, then ':' */
  atUri() {
    let p = this.pos;
    while (p < this.input.length && SCHEME_CHAR.test(this.input[p])) {
      p++;
    }
    return p > this.pos && this.input[p] === ':';
  }

  tokenize() {
    const tokens = [];
    const single = { '-': TokenType.DASH, '(': TokenType.OPEN, ')': TokenType.CLOSE, '{': TokenType.LCRLY, '}': TokenType.RCRLY,
      ';': TokenType.SEMI, ',': TokenType.COMMA, '.': TokenType.DOT, '*': TokenType.STAR, '=': TokenType.EQ, '/': TokenType.REGEX,
      '^': TokenType.IN, '?': TokenType.EXISTS };
    while (this.pos < this.input.length) {
      const ch = this.input[this.pos];
      if (ch === ' ' || ch === '\t') {
        this.pos++;
        continue;
      }
      const startPos = this.pos;
      if (ch === '\n' || ch === '\r') {
        throw new VCLParseException('Newlines are not allowed in VCL', startPos);
      } else if (single[ch]) {
        tokens.push(new Token(single[ch], ch, startPos));
        this.pos++;
      } else if (ch === '>' && this.peek() === '>') {
        tokens.push(new Token(TokenType.GENERALIZES, '>>', startPos));
        this.pos += 2;
      } else if (ch === '<' && this.peek() === '<') {
        tokens.push(new Token(TokenType.IS_A, '<<', startPos));
        this.pos += 2;
      } else if (ch === '<' && this.peek() === '!') {
        tokens.push(new Token(TokenType.CHILD_OF, '<!', startPos));
        this.pos += 2;
      } else if (ch === '<') {
        tokens.push(new Token(TokenType.DESC_OF, '<', startPos));
        this.pos++;
      } else if (ch === '~' && this.peek() === '<' && this.peek(1) === '<') {
        tokens.push(new Token(TokenType.IS_NOT_A, '~<<', startPos));
        this.pos += 3;
      } else if (ch === '~' && this.peek() === '^') {
        tokens.push(new Token(TokenType.NOT_IN, '~^', startPos));
        this.pos += 2;
      } else if (ch === '!' && this.peek() === '!' && this.peek(1) === '<') {
        tokens.push(new Token(TokenType.DESC_LEAF, '!!<', startPos));
        this.pos += 3;
      } else if (ch === '"') {
        tokens.push(this.readQuotedValue(startPos));
      } else if (this.atUri()) {
        tokens.push(this.readUri(startPos));
      } else if (SCODE_START.test(ch)) {
        while (this.pos < this.input.length && SCODE_CHAR.test(this.input[this.pos])) {
          this.pos++;
        }
        tokens.push(new Token(TokenType.SCODE, this.input.substring(startPos, this.pos), startPos));
      } else {
        const cp = this.input.codePointAt(startPos);
        const disp = (cp !== undefined ? String.fromCodePoint(cp) : ch).toWellFormed();
        throw new VCLParseException(`Unexpected character: ${disp}`, startPos);
      }
    }
    tokens.push(new Token(TokenType.EOF, '', this.pos));
    return tokens;
  }
}

// How deep brackets may nest. The parser recurses once per bracket, so without a bound a hostile
// expression of thousands of brackets overflows the stack
const MAX_VCL_DEPTH = 100;

/*
 * The tree:
 *   { t: 'or' | 'and', parts: [...] }        ; and ,
 *   { t: 'minus', a, b }                     a - b
 *   { t: 'scope', system, version, e }       (uri) e
 *   { t: 'star' }                            *
 *   { t: 'code', code }
 *   { t: 'filter', property, op, value }     value: { code } | { codes: [] } | { uri } | { filters: [] } | { str }
 *   { t: 'of', source, property }            source: as a filter value, or { star: true }
 *   { t: 'vs', uri }                         ^uri
 */

class VCLParserClass {
  constructor(tokens, fhirFactory = null) {
    this.tokens = tokens;
    this.pos = 0;
    this.depth = 0;
    this.fhirFactory = fhirFactory;
  }

  createValueSet() {
    if (this.fhirFactory && typeof this.fhirFactory.createValueSet === 'function') {
      return this.fhirFactory.createValueSet();
    }
    return {
      resourceType: 'ValueSet',
      status: 'draft',
      compose: {
        include: [],
        exclude: []
      }
    };
  }

  current() {
    return this.pos < this.tokens.length ? this.tokens[this.pos] : new Token(TokenType.EOF, '', -1);
  }

  peek(offset = 1) {
    return this.pos + offset < this.tokens.length ? this.tokens[this.pos + offset] : new Token(TokenType.EOF, '', -1);
  }

  consume(expected) {
    const current = this.current();
    if (current.type !== expected) {
      throw new VCLParseException(`Expected ${expected} but got ${current.type}`, current.position);
    }
    this.pos++;
    return current;
  }

  isFilterOperator(tokenType) {
    return OPERATORS[tokenType] !== undefined;
  }

  // ---- parsing: the grammar ----------------------------------------------------------------

  // expr : subExpr (conjunction | disjunction | exclusion)?
  parseExpr() {
    const first = this.parseSubExpr();
    const type = this.current().type;
    if (type === TokenType.COMMA || type === TokenType.SEMI) {
      const parts = [first];
      while (this.current().type === type) {
        this.consume(type);
        parts.push(this.parseSubExpr());
      }
      const other = type === TokenType.COMMA ? TokenType.SEMI : TokenType.COMMA;
      if (this.current().type === other || this.current().type === TokenType.DASH) {
        throw new VCLParseException('Use brackets to mix \',\', \';\' and \'-\'', this.current().position);
      }
      return { t: type === TokenType.COMMA ? 'and' : 'or', parts };
    } else if (type === TokenType.DASH) {
      this.consume(TokenType.DASH);
      const b = this.parseSubExpr();
      if ([TokenType.COMMA, TokenType.SEMI, TokenType.DASH].includes(this.current().type)) {
        throw new VCLParseException('Use brackets to mix \',\', \';\' and \'-\'', this.current().position);
      }
      return { t: 'minus', a: first, b };
    }
    return first;
  }

  // subExpr : systemUri? (simpleExpr | OPEN expr CLOSE)
  parseSubExpr() {
    let scope = null;
    if (this.isSystemUri()) {
      scope = this.parseSystemUri();
    }
    let e;
    if (this.current().type === TokenType.OPEN) {
      const open = this.consume(TokenType.OPEN);
      if (++this.depth > MAX_VCL_DEPTH) {
        throw new VCLParseException(`The expression nests more than ${MAX_VCL_DEPTH} levels deep`, open.position);
      }
      e = this.parseExpr();
      this.consume(TokenType.CLOSE);
      this.depth--;
    } else {
      e = this.parseSimpleExpr();
    }
    return scope ? { t: 'scope', system: scope.system, version: scope.version, e } : e;
  }

  isSystemUri() {
    return this.current().type === TokenType.OPEN && this.peek().type === TokenType.URI && this.peek(2).type === TokenType.CLOSE;
  }

  // systemUri : OPEN URI CLOSE
  parseSystemUri() {
    this.consume(TokenType.OPEN);
    const uri = this.consume(TokenType.URI).value;
    this.consume(TokenType.CLOSE);
    return splitSystemUri(uri);
  }

  // simpleExpr : STAR | code | filter | includeVs
  parseSimpleExpr() {
    const tok = this.current();
    switch (tok.type) {
      case TokenType.STAR:
        this.consume(TokenType.STAR);
        if (this.current().type === TokenType.DOT) {
          return this.parseOfRest({ star: true });
        }
        return { t: 'star' };
      case TokenType.IN:
        return this.parseIncludeVs();
      case TokenType.SCODE:
      case TokenType.QUOTED_VALUE: {
        const code = this.parseCode();
        if (this.isFilterOperator(this.current().type)) {
          return this.parseFilterRest(code);
        } else if (this.current().type === TokenType.DOT) {
          return this.parseOfRest({ code });
        }
        return { t: 'code', code };
      }
      case TokenType.URI: {
        const uri = this.consume(TokenType.URI).value;
        if (this.current().type !== TokenType.DOT) {
          throw new VCLParseException('A URI here must be followed by \'.\' and a property', this.current().position);
        }
        return this.parseOfRest({ uri });
      }
      case TokenType.LCRLY: {
        const value = this.parseCodeOrFilterList();
        if (this.current().type !== TokenType.DOT) {
          throw new VCLParseException('A list here must be followed by \'.\' and a property', this.current().position);
        }
        return this.parseOfRest(value);
      }
      default:
        throw new VCLParseException('Expected a code, a filter, \'*\', \'^\' or \'(\'', tok.position);
    }
  }

  // includeVs : IN (URI | systemUri)
  parseIncludeVs() {
    this.consume(TokenType.IN);
    if (this.current().type === TokenType.URI) {
      return { t: 'vs', uri: this.consume(TokenType.URI).value };
    } else if (this.isSystemUri()) {
      this.consume(TokenType.OPEN);
      const uri = this.consume(TokenType.URI).value;
      this.consume(TokenType.CLOSE);
      return { t: 'vs', uri };
    }
    throw new VCLParseException('Expected a URI after \'^\'', this.current().position);
  }

  // filter: property op value
  parseFilterRest(property) {
    const opTok = this.current();
    this.pos++;
    const op = OPERATORS[opTok.type][1];
    let value;
    switch (opTok.type) {
      case TokenType.REGEX:
        if (this.current().type !== TokenType.QUOTED_VALUE) {
          throw new VCLParseException('A regex must be a quoted value', this.current().position);
        }
        if (this.current().value === '') {
          // as for a quoted code or value (parseCode): the filter would have no value
          throw new VCLParseException("A regex can't be empty", this.current().position);
        }
        value = { str: this.consume(TokenType.QUOTED_VALUE).value };
        break;
      case TokenType.IN:
      case TokenType.NOT_IN:
        if (this.current().type === TokenType.URI) {
          value = { uri: this.consume(TokenType.URI).value };
        } else if (this.current().type === TokenType.LCRLY) {
          value = this.parseCodeOrFilterList();
        } else {
          throw new VCLParseException('Expected a list of codes or filters, or a URI', this.current().position);
        }
        break;
      case TokenType.EXISTS: {
        const pos = this.current().position;
        const code = this.parseCode();
        if (code !== 'true' && code !== 'false') {
          throw new VCLParseException('\'?\' takes true or false', pos);
        }
        value = { code };
        break;
      }
      default:
        value = { code: this.parseCode() };
    }
    return { t: 'filter', property, op, value };
  }

  // (code | codeList | STAR | URI | filterList) DOT property
  parseOfRest(source) {
    this.consume(TokenType.DOT);
    return { t: 'of', source, property: this.parseCode() };
  }

  // codeList : { code (, code)+ }   filterList : { filter (, filter)* }
  parseCodeOrFilterList() {
    const open = this.consume(TokenType.LCRLY);
    // a filter starts with a code and an operator, or is an "of": something, then '.'
    const t1 = this.current().type;
    const t2 = this.peek().type;
    const isFilter = t1 === TokenType.LCRLY || t1 === TokenType.STAR || t1 === TokenType.URI
      || ((t1 === TokenType.SCODE || t1 === TokenType.QUOTED_VALUE) && (this.isFilterOperator(t2) || t2 === TokenType.DOT));
    if (isFilter) {
      if (++this.depth > MAX_VCL_DEPTH) {
        throw new VCLParseException(`The expression nests more than ${MAX_VCL_DEPTH} levels deep`, open.position);
      }
      const filters = [this.parseListFilter()];
      while (this.current().type === TokenType.COMMA) {
        this.consume(TokenType.COMMA);
        filters.push(this.parseListFilter());
      }
      this.consume(TokenType.RCRLY);
      this.depth--;
      return { filters };
    }
    const codes = [this.parseCode()];
    while (this.current().type === TokenType.COMMA) {
      this.consume(TokenType.COMMA);
      codes.push(this.parseCode());
    }
    if (codes.length < 2) {
      throw new VCLParseException('A list of codes has at least two', open.position);
    }
    this.consume(TokenType.RCRLY);
    return { codes };
  }

  parseListFilter() {
    const e = this.parseSimpleExpr();
    if (e.t !== 'filter' && e.t !== 'of') {
      throw new VCLParseException('Expected a filter', this.current().position);
    }
    return e;
  }

  parseCode() {
    const tok = this.current();
    if (tok.type === TokenType.QUOTED_VALUE && tok.value === '') {
      // a code, a property or a value can't be empty: the compose would have a concept with no code, or a filter
      // with no property or value
      throw new VCLParseException('A quoted code or value can\'t be empty', tok.position);
    }
    if (tok.type === TokenType.SCODE || tok.type === TokenType.QUOTED_VALUE) {
      this.pos++;
      return tok.value;
    }
    throw new VCLParseException('Expected code', tok.position);
  }

  // ---- the compose -------------------------------------------------------------------------

  parse() {
    try {
      const tree = this.parseExpr();
      if (this.current().type !== TokenType.EOF) {
        throw new VCLParseException(`Expected EOF but got ${this.current().type}`, this.current().position);
      }
      const valueSet = this.createValueSet();
      const compose = toCompose(tree, this.defaultSystem);
      valueSet.compose.include = compose.include;
      valueSet.compose.exclude = compose.exclude;
      return cleanupEmptyArrays(valueSet);
    } catch (error) {
      if (error instanceof VCLParseException) {
        throw error;
      }
      throw new VCLParseException(`Parse error: ${error.message}`);
    }
  }
}

// ---- tree -> compose ---------------------------------------------------------------------------

const NO_SCOPE = { system: '', version: '' };

/**
 * an include (or exclude) with codes or filters needs a system, and one with no value set does too: a compose
 * can't say what the codes are without one
 */
function isSystemless(cs) {
  return !cs.system && (cs.concept.length > 0 || cs.filter.length > 0 || cs.valueSet.length === 0);
}

function noSystem() {
  return new VCLParseException('A code or a filter in the expression has no code system: give it one with (system), or parse it with a default system');
}

/**
 * e, as an implicit value set with no system of its own: an error if it would have a code or filter with no system.
 * Worked out once for each node (an implicit value set inside another is checked when its URL is made)
 */
function checkHasSystem(e) {
  if (systemless(e)) {
    throw noSystem();
  }
}

/**
 * Whether e has a code, filter, "of" or * with no system: one that isn't inside a (system). Worked out from the
 * tree, once for each node, so that checking each implicit value set inside another isn't quadratic in the depth.
 * (A filter's value needs no separate walk: the filter itself is one that needs a system)
 */
function systemless(e) {
  if (e._systemless === undefined) {
    switch (e.t) {
      case 'code':
      case 'filter':
      case 'of':
      case 'star':
        e._systemless = true;
        break;
      case 'and':
      case 'or':
        e._systemless = e.parts.some(systemless);
        break;
      case 'minus':
        e._systemless = systemless(e.a) || systemless(e.b);
        break;
      default:
        // a scope gives what's in it a system, and a value set needs none
        e._systemless = false;
    }
  }
  return e._systemless;
}

/** the includes, with an error if one has no system */
function checked(list) {
  if (list.some(isSystemless)) {
    throw noSystem();
  }
  return list;
}

/** the compose: a top-level exclusion is the excludes. defaultSystem: url or url|version, for what has no system */
function toCompose(tree, defaultSystem = null) {
  let e = tree;
  let scope = defaultSystem ? splitSystemUri(defaultSystem) : NO_SCOPE;
  while (e.t === 'scope') {
    scope = { system: e.system, version: e.version };
    e = e.e;
  }
  if (e.t === 'minus') {
    return { include: checked(includes(e.a, scope)), exclude: checked(includes(e.b, scope)) };
  }
  return { include: checked(includes(e, scope)), exclude: [] };
}

/** the includes whose union is e */
function includes(e, scope) {
  switch (e.t) {
    case 'scope':
      return includes(e.e, { system: e.system, version: e.version });
    case 'or': {
      const list = [];
      // codes only, in the same system and version: one include. Found by key, and the codes
      // de-duplicated with a set, so a long list of codes doesn't take quadratic time
      const codesOnly = new Map(); // system|version -> { cs, seen }
      for (const p of e.parts) {
        for (const cs of includes(p, scope)) {
          const key = isCodesOnly(cs) ? (cs.system || '') + '|' + (cs.version || '') : null;
          const same = key !== null ? codesOnly.get(key) : undefined;
          if (same) {
            for (const c of cs.concept) {
              if (!same.seen.has(c.code)) {
                same.seen.add(c.code);
                same.cs.concept.push(c);
              }
            }
          } else {
            list.push(cs);
            if (key !== null) {
              codesOnly.set(key, { cs, seen: new Set(cs.concept.map(c => c.code)) });
            }
          }
        }
      }
      return list;
    }
    case 'minus':
      return [implicitSet(e, scope)];
    default:
      return [single(e, scope)];
  }
}

function isCodesOnly(cs) {
  return cs.concept.length > 0 && cs.filter.length === 0 && cs.valueSet.length === 0;
}

function newSet(scope) {
  // (in the order FHIR has them)
  return { system: scope.system, version: scope.version || undefined, concept: [], filter: [], valueSet: [] };
}

/** an include of the implicit value set for e */
function implicitSet(e, scope) {
  const cs = newSet(NO_SCOPE);
  cs.valueSet.push(implicitUrl(e, scope));
  return cs;
}

/** one include for e (a leaf, or an intersection, or a union of codes in one system) */
function single(e, scope) {
  switch (e.t) {
    case 'scope':
      return single(e.e, { system: e.system, version: e.version });
    case 'star':
      return newSet(scope);
    case 'code': {
      const cs = newSet(scope);
      cs.concept.push({ code: e.code });
      return cs;
    }
    case 'filter': {
      const cs = newSet(scope);
      cs.filter.push({ property: e.property, op: e.op, value: filterValue(e.value, scope) });
      return cs;
    }
    case 'of': {
      const cs = newSet(scope);
      cs.filter.push(ofFilter(e, scope));
      return cs;
    }
    case 'vs': {
      const cs = newSet(scope);
      cs.valueSet.push(e.uri);
      return cs;
    }
    case 'and': {
      let acc = null;
      for (const p of e.parts) {
        const cs = asSingle(p, scope);
        if (acc === null) {
          acc = cs || implicitSet(p, scope);
        } else if (!cs || !merge(acc, cs)) {
          acc.valueSet.push(implicitUrl(p, scope));
        }
      }
      return acc;
    }
    default: // or, minus: one include only as the implicit value set
      return implicitSet(e, scope);
  }
}

/** e as one include, if it is one (a union is, only if it is codes in one system) */
function asSingle(e, scope) {
  if (e.t === 'scope') {
    return asSingle(e.e, { system: e.system, version: e.version });
  }
  if (e.t === 'minus') {
    return null;
  }
  if (e.t === 'or') {
    const list = includes(e, scope);
    return list.length === 1 && isCodesOnly(list[0]) ? list[0] : null;
  }
  return single(e, scope);
}

/** adds cs to acc (an intersection), if one include can hold both */
function merge(acc, cs) {
  if (cs.system && acc.system && (cs.system !== acc.system || (cs.version || '') !== (acc.version || ''))) {
    return false;
  }
  if (cs.concept.length > 0 && acc.concept.length > 0) {
    const codes = new Set(cs.concept.map(c => c.code));
    const both = acc.concept.filter(c => codes.has(c.code));
    if (both.length === 0) {
      return false; // nothing in common: the implicit value set says so (an include can't be empty)
    }
    acc.concept = both;
  } else if (cs.concept.length > 0) {
    acc.concept = cs.concept;
  }
  if (cs.system && !acc.system) {
    acc.system = cs.system;
    acc.version = cs.version;
  }
  acc.filter.push(...cs.filter);
  acc.valueSet.push(...cs.valueSet);
  return true;
}

function filterValue(value, scope) {
  if (value.code !== undefined) {
    return value.code;
  } else if (value.str !== undefined) {
    return value.str;
  } else if (value.codes) {
    return value.codes.join(',');
  } else if (value.uri) {
    return value.uri;
  } else if (value.filters) {
    // the codes that pass the filters: their implicit value set
    return implicitUrl({ t: 'and', parts: value.filters }, scope);
  }
  return '';
}

function ofFilter(e, scope) {
  return {
    property: e.property,
    op: FilterOperator.EQUAL,
    _op: {
      extension: [{
        // WARNING: pre-adopting an extension that may change before R6
        url: OF_EXTENSION,
        valueCode: 'of'
      }]
    },
    value: e.source.star ? '*' : filterValue(e.source, scope)
  };
}

// ---- implicit value sets -------------------------------------------------------------------------

/**
 * The implicit value set URL for e: its canonical VCL, with its system, percent-encoded.
 *
 * Rendering is memoised on the tree, and the encoded form is built from the encoded forms of the
 * parts (percent-encoding a concatenation is the concatenation of the encodings), so that building
 * the URLs for nested sub-expressions doesn't take time in proportion to their depth times their size.
 */
function implicitUrl(e, scope) {
  if (!scope.system) {
    // the implicit value set has no system of its own, so it has to have one inside it
    checkHasSystem(e);
  }
  if (scope.system && e.t !== 'scope') {
    return VCL_URI + percentEncode('(' + scope.system + (scope.version ? '|' + scope.version : '') + ')(') + render(e, true) + percentEncode(')');
  }
  return VCL_URI + render(e, true);
}

/** every character but the unreserved ones (RFC 3986: A-Z a-z 0-9 - . _ ~) as %XX, UTF-8 */
function percentEncode(s) {
  // encodeURIComponent leaves ! ' ( ) * as they are; a lone surrogate becomes U+FFFD
  const wf = typeof s.toWellFormed === 'function' ? s.toWellFormed() : s;
  return encodeURIComponent(wf).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

const SIMPLE_CODE = /^[a-zA-Z0-9][-_a-zA-Z0-9]*$/;

function quote(s) {
  return '"' + s.replace(/[\\"]/g, m => '\\' + m) + '"';
}

function renderCode(code) {
  return SIMPLE_CODE.test(code) ? code : quote(code);
}

function renderValue(v, enc) {
  const L = enc ? percentEncode : (x => x);
  if (v.code !== undefined) {
    return L(renderCode(v.code));
  } else if (v.str !== undefined) {
    return L(quote(v.str));
  } else if (v.codes) {
    return L('{' + v.codes.map(renderCode).join(',') + '}');
  } else if (v.uri) {
    return L(v.uri);
  } else if (v.filters) {
    return L('{') + v.filters.map(f => render(f, enc)).join(L(',')) + L('}');
  } else if (v.star) {
    return L('*');
  }
  return '';
}

function opSymbol(op) {
  for (const [sym, fop] of Object.values(OPERATORS)) {
    if (fop === op) {
      return sym;
    }
  }
  return op;
}

const COMPOUND = ['or', 'and', 'minus'];

/**
 * canonical VCL for e: no white space (but a space between a URI and the '.' of an "of"); a union, intersection or exclusion inside another in brackets;
 * each side of an exclusion in brackets. enc: percent-encoded. Memoised on the node.
 */
function render(e, enc = false) {
  const key = enc ? '_vclEnc' : '_vcl';
  if (e[key] !== undefined) {
    return e[key];
  }
  const L = enc ? percentEncode : (x => x);
  const bracketed = (p) => L('(') + render(p, enc) + L(')');
  const inner = (p) => (COMPOUND.includes(p.t) ? bracketed(p) : render(p, enc));
  let r;
  switch (e.t) {
    case 'or':
      r = e.parts.map(inner).join(L(';'));
      break;
    case 'and':
      r = e.parts.map(inner).join(L(','));
      break;
    case 'minus':
      r = bracketed(e.a) + L('-') + bracketed(e.b);
      break;
    case 'scope':
      r = L('(' + e.system + (e.version ? '|' + e.version : '') + ')') + (COMPOUND.includes(e.e.t) || e.e.t === 'scope' ? bracketed(e.e) : render(e.e, enc));
      break;
    case 'star':
      r = L('*');
      break;
    case 'code':
      r = L(renderCode(e.code));
      break;
    case 'filter':
      r = L(renderCode(e.property) + opSymbol(e.op)) + renderValue(e.value, enc);
      break;
    case 'of':
      // a URI source is followed by a space: without it, the '.' and the property would be read as part of the URI
      // (or of its version)
      r = renderValue(e.source, enc) + L((e.source.uri ? ' .' : '.') + renderCode(e.property));
      break;
    case 'vs':
      r = L('^' + e.uri);
      break;
    default:
      r = '';
  }
  e[key] = r;
  return r;
}

function cleanupEmptyArrays(obj) {
  if (Array.isArray(obj)) {
    return obj.map(item => cleanupEmptyArrays(item));
  } else if (obj && typeof obj === 'object') {
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          cleaned[key] = cleanupEmptyArrays(value);
        }
      } else if (value && typeof value === 'object') {
        cleaned[key] = cleanupEmptyArrays(value);
      } else if (value !== undefined && value !== null && value !== '') {
        cleaned[key] = value;
      }
    }
    return cleaned;
  }
  return obj;
}

// ---- the API ---------------------------------------------------------------------------------------

/**
 * The value set an expression is. defaultSystem (a url, or url|version) is the code system of whatever in it has
 * none of its own - as if the expression were (defaultSystem)(expression). Without one, a code or a filter with no
 * code system is an error: a compose can't say what such codes are
 */
function parseVCL(vclExpression, fhirFactory = null, defaultSystem = null) {
  if (typeof vclExpression !== 'string') {
    // e.g. a repeated request parameter, which arrives as an array
    throw new VCLParseException('VCL expression must be a string');
  }
  if (vclExpression.trim() === '') {
    throw new VCLParseException('VCL expression cannot be empty');
  }
  const tokens = new VCLLexer(vclExpression).tokenize();
  const parser = new VCLParserClass(tokens, fhirFactory);
  parser.defaultSystem = defaultSystem;
  const result = parser.parse();
  if (!result) {
    throw new VCLParseException('Parser returned null result');
  }
  return result;
}

function parseVCLAndSetId(vclExpression, fhirFactory = null, defaultSystem = null) {
  const valueSet = parseVCL(vclExpression, fhirFactory, defaultSystem);
  // a hash of the content (as the Java version): the same expression always has the same url
  valueSet.url = `cid:${simpleHash(JSON.stringify(valueSet))}`;
  return valueSet;
}

/**
 * The VCL expression of an implicit VCL value set URL (http://fhir.org/VCL?v1=...), percent-decoded,
 * or null if the url isn't one
 */
function vclFromImplicitUrl(url) {
  if (typeof url !== 'string' || !url.startsWith(VCL_URI)) {
    return null;
  }
  try {
    return decodeURIComponent(url.substring(VCL_URI.length));
  } catch (e) {
    throw new VCLParseException('The VCL in the URL is not validly percent-encoded');
  }
}

function validateVCLExpression(vclExpression) {
  try {
    parseVCL(vclExpression);
    return true;
  } catch (e) {
    return false;
  }
}

function createVCLValueSet(id, name, description) {
  const valueSet = {
    resourceType: 'ValueSet',
    status: 'draft',
    experimental: true,
    compose: {
      include: [],
      exclude: []
    }
  };
  if (id) valueSet.id = id;
  if (name) valueSet.name = name;
  if (description) valueSet.description = description;
  return valueSet;
}

function splitSystemUri(systemUri) {
  const pipePos = systemUri.indexOf('|');
  if (pipePos >= 0) {
    return { system: systemUri.substring(0, pipePos), version: systemUri.substring(pipePos + 1) };
  }
  return { system: systemUri, version: '' };
}

function isVCLCompatible(valueSet) {
  if (!valueSet.compose) {
    return false;
  }
  const supportedOps = Object.values(FilterOperator);
  for (const list of [valueSet.compose.include || [], valueSet.compose.exclude || []]) {
    for (const cs of list) {
      for (const filter of cs.filter || []) {
        if (!supportedOps.includes(filter.op)) {
          return false;
        }
      }
    }
  }
  return true;
}

// Simple hash function for generating IDs
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

module.exports = {
  parseVCL,
  parseVCLAndSetId,
  validateVCLExpression,
  vclFromImplicitUrl,
  createVCLValueSet,
  splitSystemUri,
  isVCLCompatible,
  VCLParseException,
  MAX_VCL_DEPTH,
  VCL_URI,
  TokenType,
  FilterOperator,
  VCLLexer,
  VCLParserClass,
  simpleHash
};
