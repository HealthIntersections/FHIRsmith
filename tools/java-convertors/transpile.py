#!/usr/bin/env python3
#
# Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
#
# Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
#
"""
Transpiles the Java version convertors (org.hl7.fhir.convertors, in the core repo) to JavaScript
that runs on library/fhir/convertors/java/runtime.js (see that file for how the Java model is
represented over FHIR JSON).

The JavaScript is the Java, statement by statement: the model methods are the same calls
(runtime.js makes them from the type models), and the rest is the Java library the convertors use.
What changes:

- overloaded methods become one function per overload (name$1, name$2...), and a call goes straight to
  the overload the types of its arguments say it is (as javac decides it), from the declared types of
  variables, parameters, casts and new objects, and the types the model getters return (model-meta.json).
  A function with the method's own name picks the overload by its arguments when it's called, for calls
  from outside, and for a call whose argument types can't be told (the transpiler notes those: say the
  type in the Java, with a typed variable or lambda parameter, or a cast)
- enum constants become their codes (an Enumeration's value is its code), from the Java model
  sources (see model-meta.json)
- new X() of a model class becomes $J.create(version, type) - $J.prim() for primitives,
  $J.enumeration() for Enumerations
- instanceof and casts to model classes are checked ($J.isInstance, $J.cast)
- a pattern variable (x instanceof T t) becomes a variable of the method, assigned as the test is made
- the Java methods whose meaning depends on what they're called on (equals, contains, size, get,
  isEmpty...) go through $J.m()

Usage: transpile.py <java source folder> <model-meta.json> <output folder> [files...]

The java source folder is org.hl7.fhir.convertors/src/main/java/org/hl7/fhir/convertors in the core
repo: the conv40_N folder and VersionConvertorConstants.java are transpiled (TRANSPILED). The output
folder is library/fhir/convertors/java. model-meta.json comes from model-meta.py. Naming files
transpiles just those (for working on the transpiler). See README.md (regenerate.sh does it all).
"""

import json
import os
import re
import sys

import javalang
from javalang import tree as T
from javalang import parser as _jp


class Paren(T.Primary):
    """A parenthesised expression whose own operators or selectors javalang would otherwise drop"""
    attrs = ('expression',)


def _parse_primary(self, _orig=_jp.Parser.parse_primary):
    # javalang's parse_expression_3 overwrites the prefix/postfix operators and selectors of what parse_primary
    # returns, so (!x), (i++) and (a.b().c()) lose their '!', '++' and '.c()': keep them in a Paren
    paren = self.tokens.look().value == '('
    e = _orig(self)
    if paren and any(getattr(e, a, None) for a in ('prefix_operators', 'postfix_operators', 'selectors')):
        e = Paren(expression=e)
    return e


_jp.Parser.parse_primary = _parse_primary


def _parse_expression_2_rest(self):
    # as javalang's, with the pattern variable of Java 16's instanceof (x instanceof T t), which it doesn't
    # know: the name is kept on the type (pattern_name)
    parts = list()
    token = self.tokens.look()
    while token.value in _jp.Operator.INFIX or token.value == 'instanceof':
        if self.try_accept('instanceof'):
            self.try_accept('final')
            comparison_type = self.parse_type()
            if isinstance(self.tokens.look(), _jp.Identifier):
                comparison_type.pattern_name = self.tokens.next().value
            parts.extend(('instanceof', comparison_type))
        else:
            operator = self.parse_infix_operator()
            expression = self.parse_expression_3()
            parts.extend((operator, expression))
        token = self.tokens.look()
    return parts


_jp.Parser.parse_expression_2_rest = _parse_expression_2_rest

# ---------------------------------------------------------------------------------------------
# what we know

JS_RESERVED = {'function', 'arguments', 'var', 'let', 'in', 'delete', 'typeof', 'yield', 'await', 'export', 'with',
               'debugger', 'eval', 'undefined', 'NaN', 'Infinity', 'Symbol', 'Map', 'Set', 'Array', 'Object', 'String',
               'Number', 'Boolean', 'Date', 'Math', 'JSON', 'Error', 'require', 'module', 'exports', 'console', 'process',
               'global', 'Promise', 'RegExp'}

# the Java methods whose meaning depends on what they're called on
AMBIGUOUS = {'equals', 'equalsIgnoreCase', 'contains', 'containsAll', 'isEmpty', 'length', 'size', 'get', 'add', 'addAll',
             'remove', 'removeIf', 'clear', 'set', 'indexOf', 'stream', 'iterator', 'replace', 'replaceAll',
             'replaceFirst', 'split', 'matches', 'compareTo', 'hashCode', 'toString', 'put', 'putIfAbsent',
             'containsKey', 'containsValue', 'keySet', 'values', 'entrySet', 'getOrDefault', 'computeIfAbsent',
             'forEach', 'toArray', 'subList', 'getFirst', 'getLast', 'intValue', 'longValue', 'doubleValue',
             'booleanValue', 'name', 'toCode', 'isBlank', 'strip', 'intern', 'concat', 'chars', 'toCharArray',
             'sort'}

JAVA_LANG = {'String', 'Integer', 'Long', 'Boolean', 'Character', 'Object', 'Math', 'Double', 'Number',
             'Exception', 'RuntimeException', 'Error', 'IllegalArgumentException', 'IllegalStateException',
             'NullPointerException', 'ClassCastException', 'UnsupportedOperationException', 'NumberFormatException',
             'IndexOutOfBoundsException', 'StringBuilder', 'Throwable', 'Runnable', 'Iterable', 'Enum', 'Override',
             'SuppressWarnings', 'Deprecated', 'Class', 'Void', 'Comparable', 'CharSequence'}

EXCEPTIONS = {'FHIRException', 'FHIRFormatError', 'DefinitionException', 'Exception', 'RuntimeException', 'Error',
              'IllegalArgumentException', 'IllegalStateException', 'NullPointerException', 'ClassCastException',
              'UnsupportedOperationException', 'NumberFormatException', 'IndexOutOfBoundsException', 'Throwable'}

# java.util and friends, by simple name: how they're made
COLLECTIONS = {
    'ArrayList': '$J.JList', 'LinkedList': '$J.JList', 'List': '$J.JList', 'Vector': '$J.JList',
    'HashSet': 'Set', 'TreeSet': 'Set', 'LinkedHashSet': 'Set', 'Set': 'Set',
    'HashMap': 'Map', 'TreeMap': 'Map', 'LinkedHashMap': 'Map', 'ConcurrentHashMap': 'Map', 'Map': 'Map',
}

# static classes of the Java library -> the runtime's version
STATICS = {
    'Utilities': '$J.Utilities', 'Character': '$J.Character', 'Integer': '$J.Integer', 'String': '$J.JString',
    'Objects': '$J.Objects', 'Arrays': '$J.Arrays', 'Collections': '$J.Collections', 'Collectors': '$J.Collectors',
    'List': '$J.ListStatic', 'Set': '$J.SetStatic', 'Map': '$J.MapStatic', 'ToolingExtensions': '$J.Extensions',
    'ExtensionUtilities': '$J.Extensions', 'ExtensionDefinitions': '$J.Extensions', 'ExtensionHelper': '$J.Extensions',
    'Math': 'Math', 'Boolean': '$J.JBoolean', 'Long': '$J.Integer', 'Validate': '$J.Validate',
    'FHIRPathConstant': '$J.FHIRPathConstant', 'Optional': '$J.OptionalStatic', 'StringUtils': '$J.StringUtils',
    'ThreadLocal': '$J.ThreadLocal', 'TemporalPrecisionEnum': '$J.TemporalPrecisionEnum',
    'VersionConvertorFactory_40_N': "$J.factory('40_N')",
}

# the model's abstract classes and interfaces, and the Java class names runtime.isInstance knows
ABSTRACT = {'Base', 'Element', 'DataType', 'Type', 'BackboneElement', 'BackboneType', 'Resource', 'DomainResource',
            'PrimitiveType', 'Enumeration', 'CanonicalResource', 'MetadataResource', 'IBase', 'IBaseDatatype',
            'IPrimitiveType', 'BaseDateTimeType', 'BaseExtension', 'IBaseResource', 'IDomainResource'}

PRIMITIVE_CLASSES = {
    'StringType': 'string', 'CodeType': 'code', 'MarkdownType': 'markdown', 'IdType': 'id', 'UriType': 'uri',
    'UrlType': 'url', 'CanonicalType': 'canonical', 'OidType': 'oid', 'UuidType': 'uuid', 'IntegerType': 'integer',
    'PositiveIntType': 'positiveInt', 'UnsignedIntType': 'unsignedInt', 'Integer64Type': 'integer64',
    'DecimalType': 'decimal', 'BooleanType': 'boolean', 'DateType': 'date', 'DateTimeType': 'dateTime',
    'InstantType': 'instant', 'TimeType': 'time', 'Base64BinaryType': 'base64Binary', 'XhtmlNode': 'xhtml'
}

QUANTITY_PROFILES = {'SimpleQuantity', 'MoneyQuantity'}

# classes in the model packages that aren't model types
NON_MODEL = {'Property', 'Factory', 'ResourceFactory', 'ExtensionHelper', 'Configuration', 'IModelContext', 'ModelContext'}

EXTERNAL_CONVERTOR_CLASSES = {'ConversionContext40_N', 'ConversionContext40_50', 'ConversionContext50_N', 'BaseAdvisor_40_N', 'BaseAdvisor', 'BaseAdvisorN', 'VersionConvertorFactory_40_N'}


def ver_of(fqn):
    if fqn.startswith('org.hl7.fhir.r4.'):
        return 'r4'
    if fqn.startswith('org.hl7.fhir.r5.'):
        return 'r5'
    if fqn.startswith('org.hl7.fhir.model.'):
        return 'r6'
    if fqn.startswith('org.hl7.fhir.utilities.xhtml.'):
        return None
    return None


def is_model_package(fqn):
    if re.match(r'org\.hl7\.fhir\.model\.(extensions|utilities)\.', fqn):
        return False
    return bool(re.match(r'org\.hl7\.fhir\.(r4\.model|r5\.model|model)\.', fqn))


class TranspileError(Exception):
    pass


# ---------------------------------------------------------------------------------------------
# the source files and what's in them

class Index:
    """All the classes being transpiled (and the external ones the code refers to)"""

    def __init__(self, root, meta):
        self.root = root
        self.meta = meta
        self.classes = {}  # fqn -> {'path': module path (no .js), 'kind': 'converter'}
        self.enums = {}
        self.model_classes = {}
        for v in ['r4', 'r5', 'r6']:
            self.enums.update(meta.get(v + 'enums', {}))
            self.model_classes.update(meta.get(v + 'classes', {}))
        self.extra_enums = {}
        self.const_codes = {}
        for fqn, consts in self.enums.items():
            for c, code in consts.items():
                self.const_codes.setdefault(c, set()).add(code)
        self.unresolved = set()
        self.used_enums = set()
        self.getters = {}  # model class -> {getter: return class (X[] for a list)}
        self.extends = {}  # model class -> the class it extends
        for v in ['r4', 'r6']:
            g = meta.get(v + 'getters') or {}
            self.getters.update(g.get('getters', {}))
            self.extends.update(g.get('extends', {}))
        self.overloads = {}  # (class fqn, method name) -> [{impl, params, varargs, returns}]
        self.static_returns = {}  # (class fqn, method name) -> return JType, for the ones that aren't overloaded
        self.overload_calls = {'direct': 0, 'dispatched': 0}

    def enum_prefixes(self, fqn):
        if not hasattr(self, '_outer'):
            self._outer = {}
            for k in list(self.enums) + list(self.model_classes):
                parts = k.split('.')
                for i in range(1, len(parts)):
                    self._outer.setdefault('.'.join(parts[:i]), []).append(k)
        return self._outer.get(fqn, [])

    def register_overloads(self, ft, t, fqn):
        groups = {}
        for m in t.body:
            if isinstance(m, T.MethodDeclaration) and 'static' in m.modifiers:
                groups.setdefault(m.name, []).append(m)
        for name, ms in groups.items():
            if len(ms) == 1:
                self.static_returns[(fqn, name)] = ft.jtype(ms[0].return_type)
            if len(ms) > 1:
                self.overloads[(fqn, name)] = [
                    {'impl': i + 1, 'params': [ft.jtype(p.type) for p in m.parameters],
                     'varargs': bool(m.parameters) and m.parameters[-1].varargs, 'returns': ft.jtype(m.return_type)}
                    for i, m in enumerate(ms)]
        for m in t.body:
            if isinstance(m, T.ClassDeclaration):
                self.register_overloads(ft, m, fqn + '.' + m.name)

    def use_enum(self, fqn):
        if fqn in self.enums:
            self.used_enums.add(fqn)
        return fqn

    def add_converter(self, fqn, module):
        self.classes[fqn] = {'module': module}

    def enum_code(self, fqn, const):
        if const == 'NULL':
            return None
        e = self.enums.get(fqn)
        if e is not None and const in e:
            return e[const]
        # an enum the model sources don't have: by the constant alone, if that's certain
        codes = self.const_codes.get(const)
        if codes and len(codes) == 1:
            return next(iter(codes))
        guess = const.lower().replace('_', '-')
        self.unresolved.add('enum ' + fqn + '.' + const + ' (guessed ' + guess + ')')
        return guess


# ---------------------------------------------------------------------------------------------
# types

class JType:
    """A Java type: its fully qualified name, and its type arguments"""

    def __init__(self, fqn, args=None, dims=0):
        self.fqn = fqn
        self.args = args or []
        self.dims = dims

    @property
    def simple(self):
        return self.fqn.split('.')[-1]

    def __repr__(self):
        return self.fqn + ('<' + ','.join(repr(a) for a in self.args) + '>' if self.args else '') + '[]' * self.dims


def flatten_type(t):
    """A javalang type as a dotted name, its type arguments, and its array dimensions"""
    if t is None:
        return None, [], 0
    if isinstance(t, T.BasicType):
        return t.name, [], len(t.dimensions or [])
    names = []
    args = []
    dims = len(t.dimensions or [])
    cur = t
    while cur is not None:
        names.append(cur.name)
        if cur.arguments:
            args = [a.type for a in cur.arguments if getattr(a, 'type', None) is not None]
        if cur.dimensions:
            dims = len(cur.dimensions)
        cur = cur.sub_type
    return '.'.join(names), args, dims


# ---------------------------------------------------------------------------------------------
# the transpiler, per file

class FileTranspiler:
    def __init__(self, index, cu, fqn, module):
        self.index = index
        self.cu = cu
        self.pkg = cu.package.name if cu.package else ''
        self.fqn = fqn
        self.module = module
        self.imports = {}
        self.wildcards = []
        for imp in cu.imports:
            if imp.static:
                continue
            if imp.wildcard:
                self.wildcards.append(imp.path)
            else:
                self.imports[imp.path.split('.')[-1]] = imp.path
        self.requires = {}  # alias -> module path
        self.out = []
        self.cls_stack = []
        self.notes = []
        self.tmp = 0

    # ---- names and classes ----

    def require(self, fqn):
        """The alias of the module a converter class is in (None: this module)"""
        info = self.index.classes.get(fqn)
        if not info:
            return None
        if info['module'] == self.module:
            return None
        if info.get('nested'):
            return self.require(fqn.rsplit('.', 1)[0])
        alias = fqn.split('.')[-1]
        self.requires[alias] = info['module']
        return alias

    def class_ref(self, fqn):
        """A converter class as a JS expression (a class, or a module of functions)"""
        info = self.index.classes.get(fqn)
        simple = fqn.split('.')[-1]
        alias = self.require(fqn)
        if info.get('nested'):
            return (alias + '.' if alias else '') + simple
        if info.get('module_class'):
            return alias or 'module.exports'
        return (alias + '.' if alias else '') + simple

    def class_exists(self, fqn):
        if fqn in self.index.classes or fqn in self.index.enums or fqn in self.index.model_classes:
            return True
        last = fqn.split('.')[-1]
        if not last[:1].isupper() or (last.upper() == last and len(last) > 1):
            # a package, a field or a constant, not a class
            return False
        if fqn.startswith('org.hl7.fhir.convertors'):
            return last in EXTERNAL_CONVERTOR_CLASSES
        if is_model_package(fqn):
            simple = last
            if simple in PRIMITIVE_CLASSES or simple in ABSTRACT or simple in NON_MODEL or simple in QUANTITY_PROFILES or \
                    simple in ('Enumeration', 'Enumerations', 'ResourceType', 'Factory') or simple.endswith('EnumFactory'):
                return True
            # a class that holds enums (Enumerations), or one the model sources have
            return any(k.startswith(fqn + '.') for k in self.index.enum_prefixes(fqn))
        if fqn.startswith('java.'):
            return last in JAVA_LANG or last in COLLECTIONS or last in STATICS or last in ('Optional', 'ThreadLocal', 'IdentityHashMap', 'Iterator', 'Collection', 'Comparator', 'Stream', 'EnumSet')
        if fqn.startswith(('org.hl7.fhir.utilities', 'org.hl7.fhir.exceptions', 'org.hl7.fhir.r4.utils', 'org.hl7.fhir.r5.', 'org.apache', 'ca.uhn.fhir',
                           'org.hl7.fhir.model.extensions', 'org.hl7.fhir.model.utilities')):
            return True
        return False

    def resolve_class(self, name):
        """A class name as written (simple, partly or fully qualified) -> its fully qualified name, or None"""
        if not name:
            return None
        parts = name.split('.')
        if parts[0] in ('org', 'java', 'javax', 'com', 'ca'):
            return name if self.class_exists(name) else None
        first = parts[0]
        rest = parts[1:]
        tail = ('.' + '.'.join(rest)) if rest else ''
        cands = []
        # nested classes of the class being transpiled
        for c in reversed(self.cls_stack):
            if c['name'] == first:
                cands.append(c['fqn'] + tail)
            if first in c.get('nested', {}):
                cands.append(c['nested'][first] + tail)
        if first in self.imports:
            cands.append(self.imports[first] + tail)
        cands.append(self.pkg + '.' + name)
        for w in self.wildcards:
            cands.append(w + '.' + name)
        for c in cands:
            if self.class_exists(c):
                return c
        if not rest and (first in JAVA_LANG or first in COLLECTIONS or first in STATICS):
            return 'java.lang.' + name
        return None

    def jtype(self, t):
        name, args, dims = flatten_type(t)
        if name is None:
            return None
        fqn = self.resolve_class(name) or name
        return JType(fqn, [self.jtype(a) for a in args], dims)

    def model_class(self, fqn):
        """(version, key or Java class, kind) for a model class fqn, else None.
        kind: complex | primitive | enumeration | enum | abstract"""
        ver = ver_of(fqn)
        simple = fqn.split('.')[-1]
        if fqn.startswith('org.hl7.fhir.utilities.xhtml.XhtmlNode'):
            return ('r6', 'xhtml', 'primitive')
        if not ver or not is_model_package(fqn):
            if ver == 'r5' and fqn in self.index.enums:
                return (ver, fqn, 'enum')
            return None
        if fqn in self.index.enums:
            return (ver, fqn, 'enum')
        if simple in ('Property', 'Narrative.NarrativeStatus') or simple in NON_MODEL:
            return (ver, simple, 'support')
        if simple == 'Enumeration':
            return (ver, 'Enumeration', 'enumeration')
        if simple in PRIMITIVE_CLASSES and fqn.count('.') <= 5:
            return (ver, PRIMITIVE_CLASSES[simple], 'primitive')
        if simple in ABSTRACT:
            return (ver, simple, 'abstract')
        if simple in QUANTITY_PROFILES:
            return (ver, 'Quantity', 'complex', simple)
        key = self.index.model_classes.get(fqn)
        if key:
            return (ver, key, 'complex')
        if simple.endswith('EnumFactory'):
            return (ver, fqn[:-len('EnumFactory')], 'factory')
        return (ver, simple, 'complex')

    # ---- output ----

    def note(self, s):
        self.notes.append(s)

    def fresh(self, base='$t'):
        self.tmp += 1
        return base + str(self.tmp)

    # ---- the file ----

    def transpile(self):
        body = []
        for t in self.cu.types:
            body.extend(self.type_decl(t, top=True))
        head = ["'use strict';", '']
        text = '\n'.join(body)
        if '$J' in text:
            head.append("const $J = require('" + self.rel('runtime') + "');")
        for alias in sorted(self.requires):
            head.append('const ' + alias + " = require('" + self.rel(self.requires[alias]) + "');")
        # an empty block in the Java (if (x) {} else ...): say so, rather than leave it empty
        text = re.sub(r'\{\n(\s*)\}', lambda m: '{\n' + m.group(1) + '  // (nothing - as in the Java)\n' + m.group(1) + '}', text)
        return '\n'.join(head) + '\n\n' + text + '\n'

    def rel(self, target):
        # module paths are relative to the java folder
        here = os.path.dirname(self.module)
        r = os.path.relpath(target, here) if here else target
        if not r.startswith('.'):
            r = './' + r
        return r

    def type_decl(self, t, top=False, outer=None):
        if isinstance(t, T.EnumDeclaration):
            return self.enum_decl(t, top)
        if isinstance(t, T.InterfaceDeclaration):
            return ['// interface ' + t.name + ' (not needed)']
        fqn = (outer['fqn'] + '.' + t.name) if outer else self.fqn
        info = {'name': t.name, 'fqn': fqn, 'nested': {}, 'static_methods': set(), 'instance_methods': set(),
                'static_fields': {}, 'instance_fields': set(), 'top': top, 'is_static': top or 'static' in t.modifiers}
        if getattr(t, 'extends', None) is not None and not isinstance(t.extends, list):
            et = self.jtype(t.extends)
            info['extends'] = et.fqn if et else None
        for m in t.body:
            if isinstance(m, (T.ClassDeclaration, T.EnumDeclaration, T.InterfaceDeclaration)):
                info['nested'][m.name] = fqn + '.' + m.name
        for m in t.body:
            if isinstance(m, T.MethodDeclaration):
                (info['static_methods'] if 'static' in m.modifiers or top else info['instance_methods']).add(m.name)
                if top and 'static' not in m.modifiers:
                    info['static_methods'].discard(m.name)
                    info['instance_methods'].add(m.name)
            elif isinstance(m, T.FieldDeclaration):
                for d in m.declarators:
                    if 'static' in m.modifiers:
                        info['static_fields'][d.name] = m
                    else:
                        info['instance_fields'].add(d.name)
        self.cls_stack.append(info)
        try:
            if top and not info['instance_methods'] and not any(isinstance(m, T.ConstructorDeclaration) for m in t.body):
                info['as_module'] = True
                return self.module_class(t, info)
            return self.js_class(t, info, top)
        finally:
            self.cls_stack.pop()

    def enum_decl(self, t, top):
        consts = [c.name for c in t.body.constants]
        lines = ['// enum ' + t.name + ': ' + ', '.join(consts)]
        if top:
            lines.append('Object.assign(module.exports, { ' + ', '.join(c + ": '" + c + "'" for c in consts) + ' });')
        return lines

    def module_class(self, t, info):
        """A class of static methods and fields: a module of functions"""
        lines = []
        exports = []
        # static fields, in order
        for m in t.body:
            if isinstance(m, T.FieldDeclaration):
                for d in m.declarators:
                    jt = self.jtype(m.type)
                    init = self.expr(d.initializer, {}, jt) if d.initializer is not None else self.default_value(jt)
                    lines.append(('let ' if 'final' not in m.modifiers else 'const ') + self.name(d.name) + ' = ' + init + ';')
                    exports.append(self.name(d.name))
        # static initializers
        for m in t.body:
            if isinstance(m, list):
                lines.append('(() => {')
                scope = {}
                for st in m:
                    lines.extend(self.indent(self.stmt(st, scope)))
                lines.append('})();')
        # nested classes
        for m in t.body:
            if isinstance(m, (T.ClassDeclaration, T.EnumDeclaration, T.InterfaceDeclaration)):
                lines.extend(self.type_decl(m, outer=info))
                if isinstance(m, T.ClassDeclaration):
                    exports.append(m.name)
        lines.append('')
        # methods
        groups = {}
        for m in t.body:
            if isinstance(m, T.MethodDeclaration):
                groups.setdefault(m.name, []).append(m)
        for name, ms in groups.items():
            lines.extend(self.method_group(name, ms, static=True))
            exports.append(self.name(name))
            if len(ms) > 1:
                # (the overloads too, for calls that know which one they want)
                exports.extend(self.name(name) + '$' + str(i + 1) for i in range(len(ms)))
        lines.append('Object.assign(module.exports, {')
        lines.append('  ' + ',\n  '.join(exports))
        lines.append('});')
        return lines

    def js_class(self, t, info, top):
        lines = []
        extends = ''
        if t.extends:
            st = self.jtype(t.extends)
            if st and st.fqn in self.index.classes and not self.index.classes[st.fqn].get('module_class'):
                extends = ' extends ' + self.class_ref(st.fqn)
        lines.append('class ' + t.name + extends + ' {')
        ctors = [m for m in t.body if isinstance(m, T.ConstructorDeclaration)]
        fields = [m for m in t.body if isinstance(m, T.FieldDeclaration) and 'static' not in m.modifiers]
        if ctors or fields:
            lines.extend(self.indent(self.constructor(ctors, fields, bool(extends))))
        groups = {}
        for m in t.body:
            if isinstance(m, T.MethodDeclaration):
                groups.setdefault(m.name, []).append(m)
        for name, ms in groups.items():
            static = all('static' in m.modifiers for m in ms)
            lines.extend(self.indent(self.method_group(name, ms, static=static, in_class=True)))
        lines.append('}')
        # static fields of an inner class
        for m in t.body:
            if isinstance(m, T.FieldDeclaration) and 'static' in m.modifiers:
                for d in m.declarators:
                    jt = self.jtype(m.type)
                    init = self.expr(d.initializer, {}, jt) if d.initializer is not None else self.default_value(jt)
                    lines.append(t.name + '.' + d.name + ' = ' + init + ';')
        for m in t.body:
            if isinstance(m, (T.ClassDeclaration, T.EnumDeclaration)):
                lines.extend(self.type_decl(m, outer=info))
        if top:
            statics = sorted(n for n, ms in groups.items() if all('static' in m.modifiers for m in ms))
            fields = sorted(d.name for m in t.body if isinstance(m, T.FieldDeclaration) and 'static' in m.modifiers for d in m.declarators)
            exp = [t.name] + [n + ': ' + t.name + '.' + n for n in statics + fields]
            lines.append('Object.assign(module.exports, { ' + ', '.join(exp) + ' });')
        return lines

    def constructor(self, ctors, fields, has_super):
        lines = []
        if len(ctors) > 1:
            # by the number of arguments
            lines.append('constructor(...args) {')
            body = []
            first = True
            sup = None
            for c in sorted(ctors, key=lambda c: -len(c.parameters)):
                scope = {p.name: self.jtype(p.type) for p in c.parameters}
                cond = 'args.length >= ' + str(len(c.parameters))
                inner = ['const [' + ', '.join(self.vname(p.name) for p in c.parameters) + '] = args;'] if c.parameters else []
                st, sup_call = self.ctor_body(c, scope)
                sup = sup or sup_call
                inner.extend(st)
                body.append(('if (' if first else '} else if (') + cond + ') {')
                body.extend(self.indent(inner))
                first = False
            body.append('}')
            if has_super:
                lines.extend(self.indent([sup or 'super();']))
            lines.extend(self.indent(self.field_inits(fields)))
            lines.extend(self.indent(body))
            lines.append('}')
            return lines
        params = ctors[0].parameters if ctors else []
        scope = {p.name: self.jtype(p.type) for p in params}
        lines.append('constructor(' + ', '.join(self.vname(p.name) for p in params) + ') {')
        st, sup = self.ctor_body(ctors[0], scope) if ctors else ([], None)
        if has_super:
            lines.extend(self.indent([sup or 'super();']))
        lines.extend(self.indent(self.field_inits(fields)))
        lines.extend(self.indent(st))
        lines.append('}')
        return lines

    def ctor_body(self, c, scope):
        out = []
        sup = None
        for st in c.body or []:
            if isinstance(st, T.StatementExpression) and isinstance(st.expression, T.SuperConstructorInvocation):
                sup = 'super(' + ', '.join(self.expr(a, scope) for a in st.expression.arguments) + ');'
                continue
            if isinstance(st, T.StatementExpression) and isinstance(st.expression, T.ExplicitConstructorInvocation):
                self.note('this(...) constructor call')
                out.append('// TODO-PORT: this(...) ' + str(st.expression))
                continue
            out.extend(self.stmt(st, scope))
        return out, sup

    def field_name(self, c, n):
        # a field with the name of a method (Java keeps them apart; JS doesn't)
        if n in c['instance_methods'] or n in c['static_methods']:
            return '$' + n
        return self.name(n)

    def field_inits(self, fields):
        out = []
        c = self.cls_stack[-1]
        for f in fields:
            jt = self.jtype(f.type)
            for d in f.declarators:
                init = self.expr(d.initializer, {}, jt) if d.initializer is not None else self.default_value(jt)
                out.append('this.' + self.field_name(c, d.name) + ' = ' + init + ';')
        return out

    def default_value(self, jt):
        if jt is None:
            return 'null'
        if jt.dims:
            return 'null'
        if jt.fqn in ('int', 'long', 'short', 'byte', 'double', 'float'):
            return '0'
        if jt.fqn == 'boolean':
            return 'false'
        return 'null'

    # ---- methods and overloads ----

    def method_group(self, name, ms, static, in_class=False):
        lines = []
        jsname = self.name(name)
        if len(ms) == 1:
            lines.extend(self.method(ms[0], jsname, static, in_class))
            return lines
        impls = []
        for i, m in enumerate(ms):
            impl = jsname + '$' + str(i + 1)
            impls.append((impl, m))
            lines.extend(self.method(m, impl, static, in_class))
        lines.extend(self.dispatcher(jsname, impls, static, in_class))
        return lines

    def param_test(self, p, arg):
        jt = self.jtype(p.type)
        if jt is None:
            return None, 0
        if jt.dims and not p.varargs:
            return 'Array.isArray(' + arg + ')', 1
        if p.varargs:
            return None, 0
        fqn = jt.fqn
        simple = jt.simple
        if fqn in ('java.lang.String', 'String'):
            return "typeof " + arg + " === 'string'", 2
        if fqn in ('int', 'long', 'double', 'float', 'java.lang.Integer', 'java.lang.Long', 'java.lang.Double'):
            return "typeof " + arg + " === 'number'", 2
        if fqn in ('boolean', 'java.lang.Boolean'):
            return "typeof " + arg + " === 'boolean'", 2
        if simple in ('List', 'ArrayList', 'Collection') and not is_model_package(fqn):
            return "$J.isInstance(" + arg + ", null, 'java:List')", 1
        mc = self.model_class(fqn)
        if mc:
            ver, key, kind = mc[0], mc[1], mc[2]
            if kind == 'enum':
                return "typeof " + arg + " === 'string'", 1
            if kind == 'enumeration':
                return "$J.isInstance(" + arg + ", '" + ver + "', 'PrimitiveType')", 2
            if kind == 'abstract':
                return "$J.isInstance(" + arg + ", '" + ver + "', '" + key + "')", 1
            if kind == 'support':
                return "$J.isInstance(" + arg + ", null, '" + key + "')", 2
            cls = mc[3] if len(mc) > 3 else (key if kind == 'complex' else simple)
            return "$J.isInstance(" + arg + ", '" + ver + "', '" + cls + "')", 3
        if fqn in self.index.classes:
            return arg + ' instanceof ' + self.class_ref(fqn), 2
        return None, 0

    def dispatcher(self, jsname, impls, static, in_class):
        lines = []
        cands = []
        for impl, m in impls:
            ps = m.parameters
            varargs = bool(ps) and ps[-1].varargs
            tests = []
            score = 0
            for i, p in enumerate(ps):
                t, s = self.param_test(p, 'a[' + str(i) + ']')
                if t:
                    tests.append('(a[' + str(i) + '] == null || ' + t + ')')
                    score += s
            n = len(ps)
            arity = ('a.length >= ' + str(n - 1)) if varargs else ('a.length === ' + str(n))
            cands.append((score, n, varargs, impl, arity, tests, m))
        # the most specific first (and null arguments match anything)
        cands.sort(key=lambda c: (-c[0], c[2], -c[1]))
        prefix = '' if not in_class else ('static ' if static else '')
        call = (('this.' if not static else (self.cls_stack[-1]['name'] + '.')) if in_class else '')
        if in_class:
            lines.append(prefix + jsname + '(...a) {')
        else:
            lines.append('function ' + jsname + '(...a) {')
        for score, n, varargs, impl, arity, tests, m in cands:
            cond = ' && '.join([arity] + tests)
            lines.append('  if (' + cond + ') {')
            lines.append('    return ' + call + impl + '(...a);')
            lines.append('  }')
        lines.append("  throw new $J.IllegalArgumentException('No overload of " + jsname + " for ' + $J.describeArgs(a));")
        lines.append('}')
        return lines

    def method(self, m, jsname, static, in_class):
        scope = {}
        params = []
        pre = []
        for p in m.parameters:
            scope[p.name] = self.jtype(p.type)
            if p.varargs:
                params.append('...' + self.vname(p.name))
                pre.append(self.vname(p.name) + ' = $J.varargs(' + self.vname(p.name) + ');')
                scope[p.name] = JType(scope[p.name].fqn, scope[p.name].args, 1)
            else:
                params.append(self.vname(p.name))
        self.cur_method = m
        self.cur_return = self.jtype(m.return_type) if m.return_type else None
        self.pattern_vars = []
        body = self.stmts(m.body or [], scope)
        # the pattern variables of instanceof: Java scopes them by flow, so they are variables of the method here
        body = pre + ['let ' + n + ';' for n in self.pattern_vars] + body
        self.pattern_vars = None
        if in_class:
            head = ('static ' if static else '') + jsname + '(' + ', '.join(params) + ') {'
        else:
            head = 'function ' + jsname + '(' + ', '.join(params) + ') {'
        return [head] + self.indent(body) + ['}', '']

    # ---- statements ----

    def indent(self, lines, n=1):
        return [('  ' * n + l) if l else l for l in lines]

    def stmts(self, sts, scope):
        out = []
        for st in sts:
            out.extend(self.stmt(st, scope))
        return out

    def block(self, st, scope):
        inner = dict(scope)
        if isinstance(st, T.BlockStatement):
            return self.stmts(st.statements or [], inner)
        return self.stmt(st, inner)

    def stmt(self, st, scope):
        if st is None:
            return []
        label = getattr(st, 'label', None)
        res = self.stmt_(st, scope)
        if label:
            res = [label + ':'] + res
        return res

    def stmt_(self, st, scope):
        if type(st) is T.Statement:
            # ; on its own
            return []
        if isinstance(st, T.LocalVariableDeclaration) or isinstance(st, T.VariableDeclaration):
            jt = self.jtype(st.type)
            out = []
            for d in st.declarators:
                scope[d.name] = jt
                if d.initializer is not None:
                    out.append('let ' + self.vname(d.name) + ' = ' + self.expr(d.initializer, scope, jt) + ';')
                else:
                    out.append('let ' + self.vname(d.name) + ';')
            return out
        if isinstance(st, T.StatementExpression):
            return [self.expr(st.expression, scope) + ';']
        if isinstance(st, T.IfStatement):
            out = ['if (' + self.cond(st.condition, scope) + ') {']
            out.extend(self.indent(self.block(st.then_statement, scope)))
            e = st.else_statement
            while e is not None:
                if isinstance(e, T.IfStatement) and not getattr(e, 'label', None):
                    out.append('} else if (' + self.cond(e.condition, scope) + ') {')
                    out.extend(self.indent(self.block(e.then_statement, scope)))
                    e = e.else_statement
                else:
                    out.append('} else {')
                    out.extend(self.indent(self.block(e, scope)))
                    e = None
            out.append('}')
            return out
        if isinstance(st, T.BlockStatement):
            return ['{'] + self.indent(self.block(st, scope)) + ['}']
        if isinstance(st, T.ReturnStatement):
            if st.expression is None:
                return ['return;']
            return ['return ' + self.expr(st.expression, scope, self.cur_return) + ';']
        if isinstance(st, T.ThrowStatement):
            return ['throw ' + self.expr(st.expression, scope) + ';']
        if isinstance(st, T.ForStatement):
            return self.for_stmt(st, scope)
        if isinstance(st, T.WhileStatement):
            return ['while (' + self.cond(st.condition, scope) + ') {'] + self.indent(self.block(st.body, scope)) + ['}']
        if isinstance(st, T.DoStatement):
            return ['do {'] + self.indent(self.block(st.body, scope)) + ['} while (' + self.cond(st.condition, scope) + ');']
        if isinstance(st, T.BreakStatement):
            return ['break' + (' ' + st.goto if st.goto else '') + ';']
        if isinstance(st, T.ContinueStatement):
            return ['continue' + (' ' + st.goto if st.goto else '') + ';']
        if isinstance(st, T.SwitchStatement):
            return self.switch_stmt(st, scope)
        if isinstance(st, T.TryStatement):
            return self.try_stmt(st, scope)
        if isinstance(st, T.SynchronizedStatement):
            return self.stmts(st.block, scope)
        if isinstance(st, T.AssertStatement):
            return []
        if isinstance(st, T.Statement) and type(st) is T.Statement:
            return [';']
        if isinstance(st, (T.ClassDeclaration,)):
            return self.type_decl(st, outer=self.cls_stack[-1])
        self.note('statement ' + type(st).__name__)
        return ['// TODO-PORT: ' + type(st).__name__]

    def for_stmt(self, st, scope):
        c = st.control
        inner = dict(scope)
        if isinstance(c, T.EnhancedForControl):
            jt = self.jtype(c.var.type)
            name = c.var.declarators[0].name
            inner[name] = jt
            it = self.expr(c.iterable, scope)
            head = 'for (let ' + self.vname(name) + ' of $J.iter(' + it + ')) {'
            return [head] + self.indent(self.block(st.body, inner)) + ['}']
        init = ''
        if c.init is not None:
            if isinstance(c.init, (T.VariableDeclaration, T.LocalVariableDeclaration)):
                jt = self.jtype(c.init.type)
                parts = []
                for d in c.init.declarators:
                    inner[d.name] = jt
                    parts.append(self.vname(d.name) + (' = ' + self.expr(d.initializer, inner, jt) if d.initializer is not None else ''))
                init = 'let ' + ', '.join(parts)
            else:
                inits = c.init if isinstance(c.init, list) else [c.init]
                init = ', '.join(self.expr(x, inner) for x in inits)
        cond = self.cond(c.condition, inner) if c.condition is not None else ''
        upd = ', '.join(self.expr(u, inner) for u in (c.update or []))
        return ['for (' + init + '; ' + cond + '; ' + upd + ') {'] + self.indent(self.block(st.body, inner)) + ['}']

    def switch_subject_enum(self, e, scope):
        """The enum a switch subject is (its fqn), if that can be told"""
        jt = self.expr_type(e, scope)
        if jt is not None:
            if jt.fqn in self.index.enums or (self.model_class(jt.fqn) or (None, None, None))[2] == 'enum':
                return jt.fqn
        return None

    def switch_stmt(self, st, scope):
        subj = st.expression
        enum = self.switch_subject_enum(subj, scope)
        if not enum:
            # the enums that have all the constants the cases name
            consts = set()
            for c in st.cases:
                for lab in c.case:
                    if isinstance(lab, str):
                        consts.add(lab)
                    elif isinstance(lab, T.MemberReference) and not lab.qualifier and lab.member not in scope:
                        consts.add(lab.member)
            consts.discard('NULL')
            if consts:
                cands = [f for f, e in self.index.enums.items() if consts <= set(e.keys())]
                ver = self.switch_version(subj, scope)
                if ver:
                    vc = [f for f in cands if ver_of(f) == ver]
                    cands = vc or cands
                if cands:
                    agree = all(all(self.index.enums[f][k] == self.index.enums[cands[0]][k] for k in consts) for f in cands)
                    if agree:
                        enum = cands[0]
                    else:
                        self.note('switch with ambiguous enum constants ' + ','.join(sorted(consts)))
        out = ['switch (' + self.expr(subj, scope) + ') {']
        inner = dict(scope)
        for c in st.cases:
            if not c.case:
                out.append('  default:')
            for lab in c.case:
                const = lab if isinstance(lab, str) else (lab.member if isinstance(lab, T.MemberReference) and not lab.qualifier and lab.member not in scope else None)
                if const is not None:
                    code = self.index.enum_code(enum or '?', const)
                    out.append('  case ' + (json.dumps(code) if code is not None else 'null') + ':')
                else:
                    out.append('  case ' + self.expr(lab, scope) + ':')
            body = self.stmts(c.statements or [], inner)
            if any(b.startswith(('let ', 'const ')) for b in body):
                # (a declaration in a case: JS needs the case in a block of its own)
                body = ['{'] + self.indent(body) + ['}']
            out.extend(self.indent(body, 2))
        out.append('}')
        return out

    def switch_version(self, subj, scope):
        # the version of the switch subject: of the variable it starts from
        q = None
        if isinstance(subj, T.MethodInvocation) and subj.qualifier:
            q = subj.qualifier.split('.')[0]
        elif isinstance(subj, T.MemberReference):
            q = subj.member if not subj.qualifier else subj.qualifier.split('.')[0]
        t = scope.get(q) if q else None
        if isinstance(t, JType):
            v = ver_of(t.fqn)
            if v:
                return v
            for a in t.args:
                v = ver_of(a.fqn)
                if v:
                    return v
        return None

    def try_stmt(self, st, scope):
        out = ['try {'] + self.indent(self.stmts(st.block or [], dict(scope)))
        if st.catches:
            out.append('} catch ($e) {')
            first = True
            for cc in st.catches:
                names = [n.split('.')[-1] for n in cc.parameter.types]
                inner = dict(scope)
                inner[cc.parameter.name] = JType(names[0])
                cond = '$J.isException($e, ' + json.dumps(names) + ')'
                out.append('  ' + ('if' if first else '} else if') + ' (' + cond + ') {')
                cbody = self.stmts(cc.block or [], inner)
                cvar = self.vname(cc.parameter.name)
                if re.search(r'(?<![\w$])' + re.escape(cvar) + r'(?![\w$])', '\n'.join(cbody)):
                    out.append('    const ' + cvar + ' = $e;')
                out.extend(self.indent(cbody, 2))
                first = False
            out.append('  } else {')
            out.append('    throw $e;')
            out.append('  }')
        if st.finally_block:
            out.append('} finally {')
            out.extend(self.indent(self.stmts(st.finally_block, dict(scope))))
        out.append('}')
        return out

    # ---- expressions ----

    def cond(self, e, scope):
        s = self.expr(e, scope)
        if s.startswith('(') and s.endswith(')') and self.balanced(s[1:-1]):
            return s[1:-1]
        return s

    @staticmethod
    def balanced(s):
        d = 0
        q = None
        for i, ch in enumerate(s):
            if q:
                if ch == '\\':
                    continue
                if ch == q and s[i - 1] != '\\':
                    q = None
                continue
            if ch in '"\'`':
                q = ch
            elif ch == '(':
                d += 1
            elif ch == ')':
                d -= 1
                if d < 0:
                    return False
        return d == 0

    def name(self, n):
        return n + '_' if n in JS_RESERVED else n

    def vname(self, n):
        """A local variable or parameter: renamed if it's the name of a function or module here (Java keeps them apart)"""
        n = self.name(n)
        for c in self.cls_stack:
            if n in c['static_methods'] or n in c['instance_methods'] or n in c['static_fields'] or n in c['nested']:
                return n + '$'
        if n in self.requires or n in ('$J', 'module', 'exports'):
            return n + '$'
        return n

    def wrap_ops(self, node, core, compound):
        pre = getattr(node, 'prefix_operators', None) or []
        sels = node.__dict__.get('selectors') or []
        post = getattr(node, 'postfix_operators', None) or []
        if (pre or sels or post) and compound:
            core = '(' + core + ')'
        return core, pre, sels, post

    def expr(self, e, scope, expected=None):
        if e is None:
            return 'null'
        compound = isinstance(e, (T.BinaryOperation, T.TernaryExpression, T.Cast, T.Assignment, T.LambdaExpression))
        core, rtype = self.expr_core(e, scope, expected)
        pre = getattr(e, 'prefix_operators', None) or []
        sels = e.__dict__.get('selectors') or []
        post = getattr(e, 'postfix_operators', None) or []
        if (pre or sels or post) and compound:
            core = '(' + core + ')'
        if sels:
            core, rtype = self.apply_selectors(core, rtype, sels, scope)
        for p in post:
            core = core + p
        for p in reversed(pre):
            if p == '!' and not (core.startswith('(') and core.endswith(')') and self.balanced(core[1:-1])) and \
                    re.search(r'[=<>&|?]', self.strip_strings(core)):
                core = '!(' + core + ')'
            else:
                core = p + core
        return core

    @staticmethod
    def strip_strings(s):
        return re.sub(r"'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\"", "''", s)

    def expr_version(self, e, scope):
        """The model version (r4, r5, r6) of what an expression is, if that can be told: a variable of a model
        type, what a model object's methods return (the same version), a cast, a new model object, or what a
        converter returns. None if it can't (or it isn't a model object)"""
        if isinstance(e, Paren):
            return self.expr_version(e.expression, scope)
        if isinstance(e, T.Cast):
            jt = self.jtype(e.type)
            return ver_of(jt.fqn) if jt and is_model_package(jt.fqn) else None
        if isinstance(e, T.ClassCreator):
            jt = self.jtype(e.type)
            return ver_of(jt.fqn) if jt and is_model_package(jt.fqn) else None
        if isinstance(e, T.MemberReference) and not e.qualifier:
            jt = scope.get(e.member)
            return self.model_version(jt)
        if isinstance(e, T.MethodInvocation):
            q = e.qualifier
            jt = self.expr_jtype(e, scope)
            if jt is not None and self.model_version(jt):
                return self.model_version(jt)
            if q and '.' not in q and q in scope:
                # a model object's methods return objects of its version (getX(), copy()...)
                return self.model_version(scope.get(q))
            # a converter: what the overload it calls returns
            target = self.call_target(e)
            if target:
                ov = self.resolve_overload(target[0], target[1], e.arguments or [], scope)
                if ov:
                    return self.model_version(ov['returns'])
                ms = self.index.overloads.get(target)
                if not ms:
                    ret = self.index.static_returns.get(target)
                    return self.model_version(ret)
        return None

    def ancestors(self, fqn):
        res = [fqn]
        while fqn in self.index.extends:
            fqn = self.index.extends[fqn]
            res.append(fqn)
        return res

    def getter_type(self, jt, name):
        """The type a model object's getter returns (as the model sources say), or None"""
        if not isinstance(jt, JType) or jt.dims:
            return None
        if jt.simple == 'Property' and name in ('getTypeCode', 'getName', 'getDefinition'):
            return JType('java.lang.String')
        if is_model_package(jt.fqn) and name in ('fhirType', 'primitiveValue', 'getValueAsString', 'getIdBase'):
            return JType('java.lang.String')
        for c in self.ancestors(jt.fqn):
            r = self.index.getters.get(c, {}).get(name)
            if r:
                return JType(r[:-2], [], 1) if r.endswith('[]') else JType(r)
        return None

    def expr_jtype(self, e, scope):
        """The Java type of an expression, if that can be told (for picking an overload)"""
        if isinstance(e, Paren):
            return self.expr_jtype(e.expression, scope)
        if isinstance(e, (T.Cast, T.ClassCreator)):
            return self.jtype(e.type)
        if isinstance(e, T.MemberReference) and not e.qualifier and not e.__dict__.get('selectors'):
            jt = scope.get(e.member)
            return jt if isinstance(jt, JType) else None
        if isinstance(e, T.MethodInvocation):
            q = e.qualifier
            jt = None
            if q and '.' not in q and q in scope:
                jt = self.getter_type(scope.get(q), e.member)
                if jt is None and e.member in ('getChildByName', 'getNamedProperty'):
                    # (Base reflection: a Property, of the object's version)
                    v = self.model_version(scope.get(q))
                    jt = JType('org.hl7.fhir.r4.model.Property' if v == 'r4' else 'org.hl7.fhir.model.Property') if v else None
            elif not q or (q and q not in scope):
                target = self.call_target(e)
                if target:
                    ov = self.resolve_overload(target[0], target[1], e.arguments or [], scope)
                    jt = ov['returns'] if ov else (None if target in self.index.overloads else self.index.static_returns.get(target))
            for sel in e.__dict__.get('selectors') or []:
                if jt is None:
                    return None
                if isinstance(sel, T.MethodInvocation) and not sel.arguments:
                    jt = self.getter_type(jt, sel.member)
                else:
                    return None
            return jt
        return None

    def assignable(self, arg, param):
        """Whether a value of type arg can be passed as param (None: can't tell)"""
        if not isinstance(arg, JType) or not isinstance(param, JType):
            return None
        if param.simple in ('List', 'ArrayList', 'Collection', 'Iterable') and param.args:
            # (a model list: a getter's X[] here)
            if arg.dims == 1:
                return self.assignable(JType(arg.fqn), param.args[0])
            if arg.simple in ('List', 'ArrayList') and arg.args:
                return self.assignable(arg.args[0], param.args[0])
            if is_model_package(arg.fqn):
                return False
            return None
        if arg.dims != param.dims:
            return False if (arg.dims or param.dims) else None
        java = ('java.lang.String', 'String', 'java.lang.Boolean', 'boolean', 'java.lang.Integer', 'int', 'long', 'java.lang.Long')
        if is_model_package(arg.fqn) and param.fqn in java or is_model_package(param.fqn) and arg.fqn in java:
            # (a model object isn't a String, and the other way round)
            return False
        if arg.fqn in java and param.fqn in java:
            return arg.simple.lower()[:3] == param.simple.lower()[:3]
        if arg.fqn in ('java.lang.String', 'String') and param.simple not in ('Object', 'CharSequence'):
            # (a String is nothing else)
            return False
        if not is_model_package(arg.fqn) or not is_model_package(param.fqn):
            return None
        if ver_of(arg.fqn) != ver_of(param.fqn):
            return False
        anc = self.ancestors(arg.fqn)
        if param.fqn in anc:
            return True
        if anc[-1].split('.')[-1] == 'Base':
            # (the whole line of classes is known, up to Base: param isn't in it)
            return False
        return None

    def model_version(self, jt):
        if isinstance(jt, JType) and not jt.dims and is_model_package(jt.fqn):
            return ver_of(jt.fqn)
        if isinstance(jt, JType) and jt.simple in ('List', 'ArrayList') and jt.args:
            return None
        return None

    def call_target(self, e):
        """(class fqn, method) of a static call (Class.method() or an unqualified call in its class), or None"""
        q = e.qualifier
        if not q:
            for c in reversed(self.cls_stack):
                if e.member in c['static_methods']:
                    return (c['fqn'], e.member)
            return None
        if '.' in q:
            fqn = self.resolve_class(q)
        else:
            fqn = self.resolve_class(q)
        if fqn and fqn in self.index.classes:
            return (fqn, e.member)
        return None

    def resolve_overload(self, fqn, name, arg_nodes, scope):
        """The one overload of a static method the arguments' versions say a call is to, or None"""
        ms = self.index.overloads.get((fqn, name))
        if not ms:
            return None
        n = len(arg_nodes)
        cands = [m for m in ms if (len(m['params']) == n and not m['varargs']) or (m['varargs'] and n >= len(m['params']) - 1)]
        if len(cands) == 1:
            return cands[0]
        vers = [self.expr_version(a, scope) for a in arg_nodes]
        types = [self.expr_jtype(a, scope) for a in arg_nodes]
        res = []
        for m in cands:
            ok = True
            for i, a in enumerate(arg_nodes):
                if i >= len(m['params']):
                    break
                p = m['params'][i]
                if m['varargs'] and i == len(m['params']) - 1 and isinstance(types[i], JType) and types[i].dims == p.dims + 1:
                    # (the array for the varargs)
                    p = JType(p.fqn, p.args, p.dims + 1)
                pv = self.model_version(p)
                if pv and vers[i] and pv != vers[i]:
                    ok = False
                    break
                if self.assignable(types[i], p) is False:
                    ok = False
                    break
            if ok:
                res.append(m)
        if len(res) > 1:
            # as Java does, the most specific: the one whose parameters can all be passed to the others'
            best = [m for m in res if all(o is m or all(self.assignable(p, q) is True for p, q in zip(m['params'], o['params'])) for o in res)]
            if len(best) == 1 and all(t is not None for t in types):
                return best[0]
        return res[0] if len(res) == 1 else None

    def expr_type(self, e, scope):
        """What we can tell of an expression's type (for enum switches): a JType, or None"""
        if isinstance(e, T.MemberReference) and not e.qualifier and not (e.__dict__.get('selectors')):
            return scope.get(e.member) if isinstance(scope.get(e.member), JType) else None
        if isinstance(e, T.MethodInvocation):
            sels = e.__dict__.get('selectors') or []
            if e.qualifier and '.' not in e.qualifier and e.qualifier in scope and isinstance(scope[e.qualifier], JType):
                t = scope[e.qualifier]
                if e.member == 'getValue' and not sels and t.simple == 'Enumeration' and t.args:
                    return t.args[0]
        return None

    def literal(self, v):
        if v in ('null', 'true', 'false'):
            return v
        if v.startswith('"'):
            return v
        if v.startswith("'"):
            inner = v[1:-1]
            return json.dumps(bytes(inner, 'utf-8').decode('unicode_escape')) if '\\' in inner else "'" + inner.replace("'", "\\'") + "'"
        s = v.rstrip('lLfFdD') if not v.lower().startswith('0x') else v.rstrip('lL')
        return s

    def expr_core(self, e, scope, expected=None):
        """(js, type) of an expression without its selectors and operators"""
        if isinstance(e, T.Literal):
            return self.literal(e.value), None
        if isinstance(e, Paren):
            return '(' + self.expr(e.expression, scope, expected) + ')', self.expr_type(e.expression, scope)
        if isinstance(e, T.MemberReference):
            return self.member_ref(e, scope)
        if isinstance(e, T.MethodInvocation):
            return self.method_call(e, scope)
        if isinstance(e, T.This):
            return 'this', None
        if isinstance(e, T.SuperMethodInvocation):
            return 'super.' + e.member + '(' + self.args(e.arguments, scope) + ')', None
        if isinstance(e, T.BinaryOperation):
            return self.binary(e, scope), None
        if isinstance(e, T.TernaryExpression):
            return self.sub(e.condition, scope) + ' ? ' + self.sub(e.if_true, scope, expected) + ' : ' + self.sub(e.if_false, scope, expected), None
        if isinstance(e, T.Assignment):
            l = self.expr(e.expressionl, scope)
            ltype = self.expr_type(e.expressionl, scope)
            return l + ' ' + e.type + ' ' + self.expr(e.value, scope, ltype), None
        if isinstance(e, T.Cast):
            return self.cast(e, scope)
        if isinstance(e, T.ClassCreator):
            return self.creator(e, scope)
        if isinstance(e, T.ArrayCreator):
            if e.initializer is not None:
                return self.array_init(e.initializer, scope), None
            dims = e.dimensions[0] if e.dimensions else None
            if dims is None:
                return '[]', None
            return 'new Array(' + self.expr(dims, scope) + ').fill(null)', None
        if isinstance(e, T.ArrayInitializer):
            return self.array_init(e, scope), None
        if isinstance(e, T.LambdaExpression):
            return self.lambda_(e, scope), None
        if isinstance(e, T.MethodReference):
            return self.method_ref(e, scope), None
        if isinstance(e, T.ClassReference):
            jt = self.jtype(e.type)
            return json.dumps(jt.fqn if jt else '?'), None
        self.note('expression ' + type(e).__name__)
        return '/* TODO-PORT: ' + type(e).__name__ + ' */ null', None

    def sub(self, e, scope, expected=None):
        s = self.expr(e, scope, expected)
        if isinstance(e, (T.BinaryOperation, T.TernaryExpression, T.Assignment, T.LambdaExpression)) and not (
                s.startswith('(') and s.endswith(')') and self.balanced(s[1:-1])):
            return '(' + s + ')'
        return s

    def array_init(self, init, scope):
        return '[' + ', '.join(self.expr(x, scope) for x in init.initializers or []) + ']'

    def args(self, args, scope):
        return ', '.join(self.expr(a, scope) for a in (args or []))

    def binary(self, e, scope):
        op = e.operator
        if op == 'instanceof':
            jt = self.jtype(e.operandr)
            v = self.sub(e.operandl, scope)
            name = getattr(e.operandr, 'pattern_name', None)
            if name:
                if getattr(self, 'pattern_vars', None) is None:
                    self.note('pattern variable ' + name + ' outside a method')
                else:
                    if name in scope and self.vname(name) not in self.pattern_vars:
                        self.note('pattern variable ' + name + ' has the name of another variable')
                    scope[name] = jt
                    if self.vname(name) not in self.pattern_vars:
                        self.pattern_vars.append(self.vname(name))
                    v = '(' + self.vname(name) + ' = ' + v + ')'
            return self.instanceof(v, jt)
        l = self.sub(e.operandl, scope)
        r = self.sub(e.operandr, scope)
        if op in ('==', '!='):
            if l == 'null' or r == 'null':
                return l + ' ' + op + ' ' + r
            if self.is_literal(l) or self.is_literal(r):
                return l + ' ' + op + '= ' + r
            # Java's == on objects is identity: of the JSON, for model values (whose views are made as needed)
            return ('' if op == '==' else '!') + '$J.same(' + l + ', ' + r + ')'
        if op in ('&', '|') and False:
            pass
        return l + ' ' + op + ' ' + r

    @staticmethod
    def is_literal(s):
        return bool(re.match(r'^(-?\d[\d.]*|true|false|"(?:[^"\\]|\\.)*"|\'(?:[^\'\\]|\\.)*\')$', s))

    def instanceof(self, v, jt):
        if jt is None:
            return 'false'
        mc = self.model_class(jt.fqn)
        if mc:
            ver, key, kind = mc[0], mc[1], mc[2]
            if kind == 'enum':
                return "(typeof " + v + " === 'string')"
            if kind == 'primitive':
                return "$J.isInstance(" + v + ", '" + ver + "', '" + jt.simple + "')"
            cls = mc[3] if len(mc) > 3 else key
            return "$J.isInstance(" + v + ", '" + ver + "', '" + cls + "')"
        simple = jt.simple
        if jt.fqn in self.index.classes:
            return '(' + v + ' instanceof ' + self.class_ref(jt.fqn) + ')'
        if simple in EXCEPTIONS:
            return '$J.isException(' + v + ', ' + json.dumps([simple]) + ')'
        return "$J.isInstance(" + v + ", null, 'java:" + simple + "')"

    def cast(self, e, scope):
        jt = self.jtype(e.type)
        v = self.expr(e.expression, scope)
        if jt is None:
            return v, None
        mc = self.model_class(jt.fqn)
        if mc and mc[2] in ('complex', 'primitive'):
            cls = mc[3] if len(mc) > 3 else (mc[1] if mc[2] == 'complex' else jt.simple)
            return "$J.cast(" + v + ", '" + mc[0] + "', '" + cls + "')", jt
        if mc and mc[2] == 'abstract' and mc[1] not in ('Base', 'DataType', 'Type', 'Element'):
            return "$J.cast(" + v + ", '" + mc[0] + "', '" + mc[1] + "')", jt
        return v, jt

    def lambda_(self, e, scope):
        inner = dict(scope)
        ps = []
        for p in e.parameters or []:
            n = p.member if isinstance(p, T.MemberReference) else p.name
            ps.append(self.vname(n))
            inner[n] = self.jtype(p.type) if getattr(p, 'type', None) is not None else None
        head = '(' + ', '.join(ps) + ') => '
        if isinstance(e.body, list):
            return head + '{ ' + ' '.join(self.stmts(e.body, inner)) + ' }'
        return head + self.sub(e.body, inner)

    def method_ref(self, e, scope):
        target = e.expression
        mname = e.method.member if isinstance(e.method, T.MemberReference) else str(e.method)
        if isinstance(target, T.This):
            return '(...a) => this.' + mname + '(...a)'
        tname = target.member if isinstance(target, T.MemberReference) and not target.qualifier else None
        if isinstance(target, T.MemberReference) and target.qualifier:
            tname = target.qualifier + '.' + target.member
        if tname and tname in scope:
            return '(...a) => ' + self.mcall(self.vname(tname), mname, ['...a'])
        fqn = self.resolve_class(tname) if tname else None
        if fqn:
            if fqn in self.index.classes:
                alias = self.require(fqn)
                if mname == 'new':
                    return '(...a) => new ' + (alias or fqn.split('.')[-1]) + '(...a)'
                return '(...a) => ' + (alias + '.' if alias else '') + self.name(mname) + '(...a)'
            simple = fqn.split('.')[-1]
            if simple in STATICS and not is_model_package(fqn):
                if mname in ('valueOf', 'toString', 'trim', 'toUpperCase', 'toLowerCase', 'isEmpty', 'length'):
                    pass
                return '(x, ...a) => (' + STATICS[simple] + '.' + mname + ' ? ' + STATICS[simple] + '.' + mname + '(x, ...a) : $J.m(x, ' + json.dumps(mname) + ', ...a))'
            # an instance method of a class: called on the argument
            return '(x, ...a) => ' + self.mcall('x', mname, ['...a'])
        self.note('method reference ' + str(tname) + '::' + mname)
        return '/* TODO-PORT: ' + str(tname) + '::' + mname + ' */ null'

    def mcall(self, recv, mname, args):
        if mname in AMBIGUOUS:
            return '$J.m(' + recv + ', ' + json.dumps(mname) + (', ' + ', '.join(args) if args else '') + ')'
        return recv + '.' + mname + '(' + ', '.join(args) + ')'

    def apply_selectors(self, core, rtype, sels, scope):
        for s in sels:
            if isinstance(s, T.MethodInvocation):
                core = self.mcall(core, s.member, [self.expr(a, scope) for a in s.arguments or []])
                rtype = None
                # the selector's own selectors (javalang nests some)
                inner = s.__dict__.get('selectors') or []
                if inner:
                    core, rtype = self.apply_selectors(core, rtype, inner, scope)
            elif isinstance(s, T.MemberReference):
                if core == 'this' and self.cls_stack:
                    core = 'this.' + self.field_name(self.cls_stack[-1], s.member)
                else:
                    core = core + '.' + s.member
                rtype = None
            elif isinstance(s, T.ArraySelector):
                core = core + '[' + self.expr(s.index, scope) + ']'
                rtype = None
            else:
                self.note('selector ' + type(s).__name__)
                core = core + '/* TODO-PORT: selector */'
        return core, rtype

    # names: a variable, a field, a class, or a constant
    def current_class(self):
        return self.cls_stack[-1] if self.cls_stack else None

    def field_ref(self, n):
        """A field of the class being transpiled (or an outer one)"""
        for c in reversed(self.cls_stack):
            if n in c['static_fields']:
                if c.get('as_module'):
                    return self.name(n)
                return c['name'] + '.' + n
            if n in c['instance_fields']:
                return 'this.' + self.field_name(c, n)
        return None

    def member_ref(self, e, scope):
        q = e.qualifier
        m = e.member
        if not q:
            if m in scope:
                return self.vname(m), scope.get(m)
            f = self.field_ref(m)
            if f:
                return f, None
            fqn = self.resolve_class(m)
            if fqn:
                return json.dumps(fqn), None
            self.note('unknown name ' + m)
            return self.name(m), None
        parts = q.split('.')
        if parts[0] in scope:
            return '.'.join([self.vname(parts[0])] + parts[1:] + [m]), None
        f = self.field_ref(parts[0]) if parts[0] not in ('this',) else None
        if f:
            return '.'.join([f] + parts[1:] + [m]), None
        fqn = self.resolve_class(q)
        if fqn:
            return self.static_member(fqn, m), None
        self.note('unknown qualifier ' + q + '.' + m)
        return q + '.' + m, None

    def static_member(self, fqn, m):
        simple = fqn.split('.')[-1]
        if simple == 'Base' and m.startswith('COPY_'):
            return 'null'
        if simple.startswith('ConversionContext') and m == 'INSTANCE':
            return "$J.context('" + simple[len('ConversionContext'):] + "')"
        mc = self.model_class(fqn)
        if mc and mc[2] == 'enum':
            code = self.index.enum_code(fqn, m)
            return json.dumps(code) if code is not None else 'null'
        if fqn in self.index.enums:
            code = self.index.enum_code(fqn, m)
            return json.dumps(code) if code is not None else 'null'
        if fqn in self.index.classes:
            info = self.index.classes[fqn]
            alias = self.require(fqn)
            if info.get('nested'):
                return self.class_ref(fqn) + '.' + m
            if alias is None:
                # this class
                return self.field_ref(m) or self.name(m)
            return alias + '.' + m
        if simple in STATICS:
            return STATICS[simple] + '.' + m
        if simple == 'ResourceType' or fqn.endswith('.ResourceType'):
            return json.dumps(m)
        if mc and mc[2] == 'factory':
            return json.dumps(m)
        # an enum the sources don't have (r5 utils): by the constant
        if is_model_package(fqn) or fqn.startswith('org.hl7.fhir.r5') or fqn.startswith('org.hl7.fhir.r4'):
            code = self.index.enum_code(fqn, m)
            return json.dumps(code) if code is not None else 'null'
        self.note('unknown static ' + fqn + '.' + m)
        return '/* TODO-PORT: ' + fqn + '.' + m + ' */ null'

    def method_call(self, e, scope):
        q = e.qualifier
        m = e.member
        args = [self.expr(a, scope) for a in e.arguments or []]
        if not q:
            # a method of this class (or an outer one)
            for c in reversed(self.cls_stack):
                if m in c['instance_methods']:
                    return 'this.' + self.name(m) + '(' + ', '.join(args) + ')', None
                if m in c['static_methods']:
                    jm = self.overload_name(c['fqn'], m, e.arguments or [], scope)
                    if c.get('as_module'):
                        return jm + '(' + ', '.join(args) + ')', None
                    return c['name'] + '.' + jm + '(' + ', '.join(args) + ')', None
            for c in reversed(self.cls_stack):
                sup = c.get('extends')
                if sup and sup in self.index.classes:
                    alias = self.require(sup)
                    return (alias + '.' if alias else '') + self.name(m) + '(' + ', '.join(args) + ')', None
            self.note('unknown method ' + m)
            return self.name(m) + '(' + ', '.join(args) + ')', None
        parts = q.split('.')
        if parts[0] in scope:
            recv = '.'.join([self.vname(parts[0])] + parts[1:])
            return self.mcall(recv, m, args), None
        f = self.field_ref(parts[0])
        if f:
            recv = '.'.join([f] + parts[1:])
            return self.mcall(recv, m, args), None
        # Class.method(...), or Class.FIELD.method(...)
        for i in range(len(parts), 0, -1):
            fqn = self.resolve_class('.'.join(parts[:i]))
            if fqn:
                rest = parts[i:]
                if rest:
                    recv = self.static_member(fqn, rest[0])
                    for r in rest[1:]:
                        recv = recv + '.' + r
                    return self.mcall(recv, m, args), None
                return self.static_call(fqn, m, args, e.arguments or [], scope), None
        self.note('unknown call ' + q + '.' + m)
        return q + '.' + m + '(' + ', '.join(args) + ')', None

    def overload_name(self, fqn, m, arg_nodes, scope):
        """The JS name to call a static method by: its overload's, if the call says which that is, else the
        dispatcher's"""
        if (fqn, m) not in self.index.overloads:
            return self.name(m)
        ov = self.resolve_overload(fqn, m, arg_nodes, scope)
        if ov:
            self.index.overload_calls['direct'] += 1
            return self.name(m) + '$' + str(ov['impl'])
        self.index.overload_calls['dispatched'] += 1
        # (it works - the dispatcher picks the overload when it's called - but it's slower, and it's worth
        # saying in the Java what the argument is: a typed variable or lambda parameter, or a cast)
        self.note('call to overloaded %s.%s that the argument types don\'t settle' % (fqn.split('.')[-1], m))
        return self.name(m)

    def static_call(self, fqn, m, args, arg_nodes=None, scope=None):
        simple = fqn.split('.')[-1]
        if simple in STATICS and fqn.startswith(('org.hl7.fhir.convertors', 'ca.uhn', 'java.')):
            return STATICS[simple] + '.' + m + '(' + ', '.join(args) + ')'
        if fqn in self.index.classes:
            info = self.index.classes[fqn]
            alias = self.require(fqn)
            jm = self.overload_name(fqn, m, arg_nodes or [], scope or {})
            if info.get('nested'):
                return self.class_ref(fqn) + '.' + jm + '(' + ', '.join(args) + ')'
            if alias is None:
                return jm + '(' + ', '.join(args) + ')'
            return alias + '.' + jm + '(' + ', '.join(args) + ')'
        mc = self.model_class(fqn)
        if mc and mc[2] == 'enum' or fqn in self.index.enums:
            if m == 'fromCode':
                return "$J.enumFromCode('" + self.index.use_enum(fqn) + "', " + ', '.join(args) + ')'
            if m == 'values':
                codes = [c for c in self.index.enums.get(fqn, {}).values()]
                return '$J.JList.from(' + json.dumps(codes) + ')'
            if m == 'valueOf':
                return '$J.enumValueOf(' + json.dumps(self.index.enums.get(fqn, {})) + ', ' + ', '.join(args) + ')'
        if simple == 'ResourceFactory':
            ver = ver_of(fqn)
            return '$J.' + m + "('" + ver + "', " + ', '.join(args) + ')'
        if mc and mc[2] == 'factory':
            if m == 'fromCode':
                return "$J.enumFromCode('" + self.index.use_enum(mc[1]) + "', " + ', '.join(args) + ')'
        if simple in STATICS:
            return STATICS[simple] + '.' + m + '(' + ', '.join(args) + ')'
        if mc and is_model_package(fqn) and m == 'fromCode':
            return "$J.enumFromCode('" + self.index.use_enum(fqn) + "', " + ', '.join(args) + ')'
        self.note('unknown static call ' + fqn + '.' + m)
        return '/* TODO-PORT: ' + fqn + '.' + m + ' */ $J.missing(' + json.dumps(fqn + '.' + m) + ')(' + ', '.join(args) + ')'

    def creator(self, e, scope):
        jt = self.jtype(e.type)
        args = [self.expr(a, scope) for a in e.arguments or []]
        if e.body:
            self.note('anonymous class ' + (jt.fqn if jt else '?'))
            return '/* TODO-PORT: anonymous class */ null', jt
        simple = jt.simple if jt else '?'
        fqn = jt.fqn if jt else '?'
        if fqn in self.index.classes:
            if self.index.classes[fqn].get('module_class'):
                # a class of static methods: its module
                return self.class_ref(fqn), jt
            return 'new ' + self.class_ref(fqn) + '(' + ', '.join(args) + ')', jt
        mc = self.model_class(fqn)
        if mc:
            ver, key, kind = mc[0], mc[1], mc[2]
            if kind == 'complex':
                cls = mc[3] if len(mc) > 3 else None
                if args:
                    return "$J.construct('" + ver + "', '" + key + "', " + json.dumps(cls) + ', ' + ', '.join(args) + ')', jt
                return "$J.create('" + ver + "', '" + key + "'" + (", '" + cls + "'" if cls else '') + ')', jt
            if kind == 'primitive':
                return "$J.prim('" + ver + "', '" + key + "'" + (', ' + args[0] if args else '') + ')', jt
            if kind == 'enumeration':
                # new Enumeration<>(new XEnumFactory()[, value])
                enum = 'enum'
                if e.arguments and isinstance(e.arguments[0], T.ClassCreator):
                    ft = self.jtype(e.arguments[0].type)
                    if ft and ft.fqn.endswith('EnumFactory'):
                        enum = ft.fqn[:-len('EnumFactory')]
                return "$J.enumeration('" + ver + "', '" + self.index.use_enum(enum) + "'" + (', ' + args[1] if len(args) > 1 else '') + ')', jt
            if kind == 'factory':
                return 'null', jt
            if kind == 'support':
                return "$J.support('" + ver + "', '" + key + "')", jt
            if kind == 'abstract':
                self.note('new abstract ' + fqn)
        if simple in EXCEPTIONS:
            cls = '$J.FHIRException' if simple in ('FHIRException', 'FHIRFormatError', 'DefinitionException') else ('$J.' + simple if simple not in ('Exception', 'RuntimeException', 'Error', 'Throwable', 'NullPointerException') else 'Error')
            return 'new ' + cls + '(' + ', '.join(args) + ')', jt
        if simple in COLLECTIONS:
            c = COLLECTIONS[simple]
            if c == '$J.JList':
                return ('$J.JList.from(' + args[0] + ')' if args and not re.match(r'^\d+$', args[0]) else 'new $J.JList()'), jt
            if c == 'Set':
                return ('new $J.JSet($J.iter(' + args[0] + '))' if args else 'new $J.JSet()'), jt
            return ('new Map(' + args[0] + ')' if args else 'new Map()'), jt
        if simple == 'IdentityHashMap':
            return 'new $J.IdentityMap()', jt
        if simple == 'Object':
            return '({})', jt
        if simple == 'StringBuilder' or simple == 'StringBuffer':
            return 'new $J.StringBuilder(' + ', '.join(args) + ')', jt
        if simple == 'CanonicalPair':
            return 'new $J.CanonicalPair(' + ', '.join(args) + ')', jt
        if simple == 'String':
            return '$J.JString.valueOf(' + ', '.join(args) + ')', jt
        if simple in ('BigDecimal', 'Integer', 'Long'):
            return 'Number(' + ', '.join(args) + ')', jt
        if simple == 'XhtmlNode':
            return "''", jt
        self.note('unknown class new ' + fqn)
        return '/* TODO-PORT: new ' + fqn + ' */ null', jt


# ---------------------------------------------------------------------------------------------

HEADER = """//
// Generated from {source} (org.hl7.fhir.core, Copyright (c) 2011+, HL7, Inc., BSD-3) by
// tools/java-convertors/transpile.py: don't edit it here; change the Java, or the transpiler, and run it again.
//
"""


def module_path(rel_java):
    # conv40_N/datatypes40_N/general40_N/Coding40_N.java -> conv40_N/datatypes40_N/general40_N/Coding40_N
    return rel_java[:-5]


# what's transpiled, in the java source folder (a folder ends with /)
TRANSPILED = ('conv40_N/', 'VersionConvertorConstants.java')


def main():
    root, meta_file, out = sys.argv[1], sys.argv[2], sys.argv[3]
    only = set(sys.argv[4:])
    meta = json.load(open(meta_file))
    index = Index(root, meta)
    files = []
    for dp, dn, fn in os.walk(root):
        for f in sorted(fn):
            if f.endswith('.java'):
                rel = os.path.relpath(os.path.join(dp, f), root).replace(os.sep, '/')
                if rel in TRANSPILED or rel.startswith(tuple(t for t in TRANSPILED if t.endswith('/'))):
                    files.append(rel)
    files.sort()
    units = {}
    for rel in files:
        src = open(os.path.join(root, rel), encoding='utf-8').read()
        cu = javalang.parse.parse(src)
        pkg = cu.package.name
        for t in cu.types:
            fqn = pkg + '.' + t.name
            index.add_converter(fqn, module_path(rel))
            # nested classes and enums
            def nested(decl, prefix):
                for m in decl.body if isinstance(decl.body, list) else []:
                    if isinstance(m, (T.ClassDeclaration, T.EnumDeclaration)):
                        index.classes[prefix + '.' + m.name] = {'module': module_path(rel), 'nested': True}
                        if isinstance(m, T.ClassDeclaration):
                            nested(m, prefix + '.' + m.name)
            if isinstance(t, T.ClassDeclaration):
                nested(t, fqn)
                has_instance = any(isinstance(m, T.ConstructorDeclaration) or (isinstance(m, T.MethodDeclaration) and 'static' not in m.modifiers) for m in t.body)
                index.classes[fqn]['module_class'] = not has_instance
        units[rel] = (cu, pkg + '.' + cu.types[0].name)
    # the signatures of the overloaded static methods (so that a call can go straight to its overload when the
    # versions of its arguments say which it is)
    for rel, (cu, fqn) in units.items():
        ft = FileTranspiler(index, cu, fqn, module_path(rel))
        for t in cu.types:
            if isinstance(t, T.ClassDeclaration):
                index.register_overloads(ft, t, cu.package.name + '.' + t.name)
    notes = {}
    for rel, (cu, fqn) in units.items():
        if only and os.path.basename(rel) not in only and rel not in only:
            continue
        ft = FileTranspiler(index, cu, fqn, module_path(rel))
        try:
            js = ft.transpile()
        except Exception as ex:
            print('FAILED', rel, repr(ex))
            raise
        target = os.path.join(out, module_path(rel) + '.js')
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, 'w') as f:
            f.write(HEADER.format(source=rel) + js)
        if ft.notes:
            notes[rel] = sorted(set(ft.notes))
    # the Java enumeration of each Enumeration element of the models (R4 RequestGroup.intent is a RequestIntent), so
    # that the runtime's getXElement().setValueAsString() refuses a code the enumeration doesn't have, as Java does
    element_enums = {}
    for v in ['r4', 'r6']:
        for key, fields in sorted(meta.get(v + 'fields', {}).items()):
            for field, fqn in sorted(fields.items()):
                element_enums.setdefault(v, {}).setdefault(key, {})[field.strip('_')] = index.use_enum(fqn)
    with open(os.path.join(out, 'element-enums.js'), 'w') as f:
        f.write(HEADER.format(source='the Java model classes (model-meta.json)') + "'use strict';\n\n")
        f.write('// for each version, type (or backbone element) and element, the Java enumeration (in enums.js) of an Enumeration element\n')
        f.write('module.exports = ' + json.dumps(element_enums, indent=2) + ';\n')
    with open(os.path.join(out, 'enums.js'), 'w') as f:
        f.write(HEADER.format(source='the Java model enums (model-meta.json)') + "'use strict';\n\n")
        f.write('// the enumerations the convertors use: their constants, and the codes they stand for\n')
        f.write('module.exports = ' + json.dumps({k: index.enums[k] for k in sorted(index.used_enums)}, indent=2) + ';\n')
    for rel, ns in notes.items():
        print(rel)
        for n in ns:
            print('   ', n)
    print('overloaded calls: %(direct)d to their overload, %(dispatched)d through the dispatcher' % index.overload_calls)
    if index.unresolved:
        print('unresolved:')
        for u in sorted(index.unresolved):
            print('   ', u)


if __name__ == '__main__':
    main()
