#!/usr/bin/env python3
#
# Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
#
# Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
#
"""
Writes library/fhir/convertors/r6-additional-resources.json: the R6 resources that aren't in the R6
core package, but come from IGs (GraphDefinition, StructureMap, TestPlan, TestReport, TestScript),
as the Java model (org.hl7.fhir.model) has them. conversion-models.js adds them to the R6 model.

For each type (and backbone element), the elements in the form of the FhirModel type lists, read
from the Java classes' listChildren(); and for each resource, the resourceDefinition the Java JSON
composer writes in it.

Usage: additional-resources.py <core repo> <r6-additional-resources.json>
"""

import json
import os
import re
import sys

# the resources, and their Java sources (in org.hl7.fhir.model)
FILES = {
    'GraphDefinition': 'api/GraphDefinition.java',
    'StructureMap': 'fml/StructureMap.java',
    'TestPlan': 'testing/TestPlan.java',
    'TestReport': 'testing/TestReport.java',
    'TestScript': 'testing/TestScript.java'
}
ARRAY, CHOICE = 1, 4


def split_types(tc):
    """The type codes of a Property's type (Reference(Patient|Group)|string), and the target profiles"""
    parts = []
    d = 0
    cur = ''
    for ch in tc:
        if ch == '(':
            d += 1
        if ch == ')':
            d -= 1
        if ch == '|' and d == 0:
            parts.append(cur)
            cur = ''
        else:
            cur += ch
    if cur:
        parts.append(cur)
    codes = []
    targets = {}
    for t in parts:
        m = re.match(r'(\w+)(?:\((.*)\))?$', t.strip())
        if not m:
            continue
        codes.append(m.group(1))
        if m.group(2):
            targets[m.group(1)] = ['http://hl7.org/fhir/StructureDefinition/' + x for x in m.group(2).split('|')]
    return codes, targets


def main():
    core, out = sys.argv[1], sys.argv[2]
    base = os.path.join(core, 'org.hl7.fhir.model/src/main/java/org/hl7/fhir/model')
    types = {}
    info = {}
    resources = []
    definitions = {}
    for rt, f in FILES.items():
        s = open(os.path.join(base, f), encoding='utf-8').read()
        prev = 0
        for m0 in re.finditer(r'protected void listChildren\(List<Property> children\) \{', s):
            ft = re.compile(r'public String fhirType\(\)\s*\{\s*return\s+"([^"]+)"').search(s, m0.end())
            path = ft.group(1)
            fields = {}
            for m in re.finditer(r'protected (?:List<(\w+)>|([\w<>.]+)) (\w+);', s[prev:m0.start()]):
                fields[m.group(3)] = m.group(1) or m.group(2)
            body_end = s.index('\n      }', m0.end()) if s[m0.start() - 6:m0.start()] == '      ' else s.index('\n  }', m0.end())
            lc = s[m0.end():body_end]
            prev = ft.end()
            entries = []
            for m in re.finditer(r'children\.add\(new Property\("([^"]+)", "([^"]*)", "(?:[^"\\]|\\.)*", (\d+), ([^,]+), (\w+)\)\);', lc):
                name, tc, mn, mx, field = m.groups()
                flags = 0
                if name.endswith('[x]'):
                    name = name[:-3]
                    flags |= CHOICE
                if mx.strip() != '1':
                    flags |= ARRAY
                codes, targets = split_types(tc)
                ref = None
                fname = field[:-4] if field.endswith('List') and field[:-4] in fields else field
                jc = fields.get(fname)
                details = {}
                if int(mn) > 0:
                    details['n'] = int(mn)
                if targets:
                    details['t'] = targets
                if not codes:
                    # a backbone element: its own type, or (contentReference) another's
                    codes = ['BackboneElement']
                    cm = re.search(r'class ' + jc + r' extends BackboneElement[^{]*\{.*?public String fhirType\(\)\s*\{\s*return\s+"([^"]+)"', s, re.S) if jc else None
                    cp = cm.group(1) if cm else None
                    if cp and cp != path + '.' + name:
                        ref = cp
                    if not cp:
                        print('no class for', path, name, jc)
                e = [name, flags, codes, ref]
                if details:
                    e.append(details)
                entries.append(e)
            types[path] = entries
        # (its base, as the Java class has it: most are CanonicalResources)
        bm = re.search(r'public class ' + rt + r' extends (\w+)', s)
        info[rt] = {'k': 'resource', 'b': bm.group(1) if bm else 'DomainResource'}
        resources.append(rt)
    # the resourceDefinition the JSON composers write (in the parsers beside the resources)
    for dp, dn, fn in os.walk(base):
        for f in fn:
            if f.endswith('JsonParser.java'):
                src = open(os.path.join(dp, f), encoding='utf-8').read()
                for m in re.finditer(r'prop\("resourceDefinition", "(http://hl7.org/fhir/StructureDefinition/(\w+)\|[^"]+)"\)', src):
                    if m.group(2) in FILES:
                        definitions[m.group(2)] = m.group(1)
    with open(out, 'w') as fo:
        json.dump({'types': types, 'info': info, 'resources': resources, 'definitions': dict(sorted(definitions.items()))}, fo, separators=(',', ':'))
    print({k: len(v) for k, v in types.items()}, definitions)


if __name__ == '__main__':
    main()
