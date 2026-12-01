#!/usr/bin/env python3
#
# Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
#
# Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
#
"""
Reads what transpile.py needs to know about the Java models from their sources in the core repo:

- r4classes, r5classes, r6classes: each model class's FHIR type (its fhirType(): Patient,
  Claim.supportingInfo...), by the class's Java name
- r4enums, r5enums, r6enums: each enum's constants and the codes they stand for (from toCode())
- r4fields, r6fields: the Java enum of each Enumeration element, by FHIR type and element name
  (R4 RequestGroup.intent is a RequestGroup.RequestIntent), so that the runtime refuses a code the
  enum doesn't have, as Java does

The R4 model is org.hl7.fhir.r4, R6 is org.hl7.fhir.model, and R5 (org.hl7.fhir.r5, with its utils)
is there for the few R5 classes the convertors use.

Usage: model-meta.py <core repo> <model-meta.json>
"""

import json
import os
import re
import sys

STR = re.compile(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'')
DECL = re.compile(r'\b(class|enum|interface)\s+(\w+)\b[^;{()]*\{')
TOKENS = re.compile(r'\b(?:class|enum|interface)\s+\w+\b[^;{()]*\{|\{|\}'
                    r'|public String fhirType\(\)\s*\{\s*return\s+"@(\d+)"'
                    r'|public String toCode\(\)\s*\{'
                    r'|case\s+([A-Z_0-9]+)\s*:\s*return\s+"@(\d+)"'
                    r'|protected\s+(?:List<)?Enumeration<([\w.]+)>>?\s+(\w+)\s*;')


def clean(s):
    """The source without comments, and with its strings replaced by "@n" (returned in a list)"""
    out = []
    strings = []
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if s.startswith('//', i):
            j = s.find('\n', i)
            i = n if j < 0 else j
            continue
        if s.startswith('/*', i):
            j = s.find('*/', i + 2)
            i = n if j < 0 else j + 2
            continue
        if c == '"' or c == "'":
            m = STR.match(s, i)
            if m:
                strings.append(m.group(0))
                out.append('"@%d"' % (len(strings) - 1))
                i = m.end()
                continue
        out.append(c)
        i += 1
    return ''.join(out), strings


def scan(root):
    """(classes, enums, fields) of the Java sources under root"""
    classes = {}
    enums = {}
    fields = {}
    for dp, dn, fn in os.walk(root):
        for f in fn:
            if not f.endswith('.java'):
                continue
            src = open(os.path.join(dp, f), encoding='utf-8', errors='replace').read()
            m = re.search(r'^package ([\w.]+);', src, re.M)
            if not m:
                continue
            pkg = m.group(1)
            s, strings = clean(src)
            stack = []  # (name, kind, depth) of the classes the scan is in
            depth = 0
            tocode_depth = None
            for t in TOKENS.finditer(s):
                g = t.group(0)
                if g == '{':
                    depth += 1
                    continue
                if g == '}':
                    if tocode_depth is not None and depth == tocode_depth:
                        tocode_depth = None
                    if stack and stack[-1][2] == depth:
                        stack.pop()
                    depth -= 1
                    continue
                dm = DECL.match(g)
                if dm:
                    depth += 1
                    stack.append((dm.group(2), dm.group(1), depth))
                    continue
                if g.startswith('public String fhirType'):
                    depth += 1
                    if stack:
                        classes.setdefault(pkg + '.' + '.'.join(x[0] for x in stack), strings[int(t.group(1))][1:-1])
                    continue
                if g.startswith('public String toCode'):
                    depth += 1
                    if stack and stack[-1][1] == 'enum':
                        tocode_depth = depth
                    continue
                if t.group(4) and stack:
                    fields.setdefault(pkg + '.' + '.'.join(x[0] for x in stack), {})[t.group(5)] = (pkg, [x[0] for x in stack], t.group(4))
                    continue
                if t.group(2) and tocode_depth is not None:
                    enums.setdefault(pkg + '.' + '.'.join(x[0] for x in stack), {})[t.group(2)] = strings[int(t.group(3))][1:-1]
    # the enum of each Enumeration field, by the class's FHIR type and the field name: the enum is
    # nested in the class (or a class it's in), or in Enumerations
    element_enums = {}
    for cls, fs in fields.items():
        key = classes.get(cls)
        if not key:
            continue
        for f, (pkg, stack, en) in fs.items():
            candidates = [pkg + '.' + en] if '.' in en else []
            for i in range(len(stack), 0, -1):
                candidates.append(pkg + '.' + '.'.join(stack[:i]) + '.' + en)
            candidates.append(pkg + '.Enumerations.' + en)
            for c in candidates:
                if c in enums:
                    element_enums.setdefault(key, {})[f] = c
                    break
    return classes, enums, element_enums


def main():
    core, out = sys.argv[1], sys.argv[2]
    r4c, r4e, r4f = scan(os.path.join(core, 'org.hl7.fhir.r4/src/main/java/org/hl7/fhir/r4/model'))
    r6c, r6e, r6f = scan(os.path.join(core, 'org.hl7.fhir.model/src/main/java/org/hl7/fhir/model'))
    r5c, r5e, _ = scan(os.path.join(core, 'org.hl7.fhir.r5/src/main/java/org/hl7/fhir/r5/model'))
    _, r5ue, _ = scan(os.path.join(core, 'org.hl7.fhir.r5/src/main/java/org/hl7/fhir/r5/utils'))
    r5e.update(r5ue)
    with open(out, 'w') as f:
        json.dump({'r4classes': r4c, 'r4enums': r4e, 'r6classes': r6c, 'r6enums': r6e, 'r5classes': r5c, 'r5enums': r5e,
                   'r4fields': r4f, 'r6fields': r6f}, f)
    print('classes: R4 %d, R6 %d, R5 %d; enums: R4 %d, R6 %d, R5 %d' % (len(r4c), len(r6c), len(r5c), len(r4e), len(r6e), len(r5e)))


if __name__ == '__main__':
    main()
