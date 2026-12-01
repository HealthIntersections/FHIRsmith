#!/bin/bash
#
# Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
#
# Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
#
# Regenerates the transpiled Java convertors (library/fhir/convertors/java) and the R6 additional
# resources model from a core repo checkout. See README.md.
#
# Usage: tools/java-convertors/regenerate.sh [core repo]   (default: ../core beside FHIRsmith)

set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
core="${1:-$root/../core}"
src="$core/org.hl7.fhir.convertors/src/main/java/org/hl7/fhir/convertors"
out="$root/library/fhir/convertors/java"
if [ ! -d "$src/conv40_N" ]; then
  echo "No convertors in $core (give the core repo as the argument)" >&2
  exit 1
fi
python3 -c 'import javalang' 2>/dev/null || { echo "The transpiler needs javalang: pip install javalang" >&2; exit 1; }

meta="$(mktemp)"
trap 'rm -f "$meta"' EXIT
python3 "$here/model-meta.py" "$core" "$meta"
python3 "$here/additional-resources.py" "$core" "$root/library/fhir/convertors/r6-additional-resources.json"
# what the transpiler writes (runtime.js and entry40_N.js are written by hand, and stay)
rm -rf "$out/conv40_N" "$out/VersionConvertorConstants.js" "$out/enums.js" "$out/element-enums.js"
python3 "$here/transpile.py" "$src" "$meta" "$out"
