# Transpiling the Java version convertors

FHIRsmith's R4 <-> R6 convertors (`library/fhir/convertors`) are the Java ones from core
(`org.hl7.fhir.convertors`, `conv40_N`), transpiled to JavaScript, so that they convert as Java
does and stay that way as the Java changes. The tools here make them:

- `transpile.py` turns the Java into JavaScript (`library/fhir/convertors/java/conv40_N`, with
  `VersionConvertorConstants.js`, `enums.js` and `element-enums.js`). See its header for what it
  changes, and `library/fhir/convertors/java/README.md` for what the JavaScript runs on.
- `model-meta.py` reads what the transpiler needs to know about the Java model classes (their FHIR
  types, the enums and their codes, the enum of each Enumeration element) from the model sources.
- `additional-resources.py` writes `library/fhir/convertors/r6-additional-resources.json`: the R6
  resources that come from IGs rather than the R6 core package (GraphDefinition, StructureMap,
  TestPlan, TestReport, TestScript), as the Java model has them.
- `regenerate.sh` runs all three.

## When the Java changes

1. Get the Java convertors right, with their tests passing (`RoundTrip40_NTest`, against a local
   fhir-test-cases checkout), and the fhir-test-cases `conversion/roundtrip40_N` cases regenerated
   where the output changes.
2. `tools/java-convertors/regenerate.sh ../core` (needs Python 3 and `pip install javalang`).
3. `npm test -- tests/library/fhir/convertors` (with `FHIR_TEST_CASES` set to the fhir-test-cases
   checkout, until the new cases are pushed). The round trip suite runs every case.

Don't edit the generated files: change the Java, the transpiler, or `runtime.js`, and regenerate.
If the transpiler reports `unresolved` names or notes, the generated code probably needs a look.
