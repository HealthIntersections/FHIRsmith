# Version convertors

R4 (4.0.1) <-> R6 conversion of FHIR JSON resources and values, for the JS validator, the R4/R6
proxy and `$versions`. These are the Java convertors from core (`org.hl7.fhir.convertors`,
`conv40_N`), transpiled to JavaScript (`java/`, made by `tools/java-convertors`), so the output is
what the Java convertors produce, and stays that way as they change.

```js
const { loadConversionModels } = require('./conversion-models');
const { VersionConvertor_40_N } = require('./conv40_N/VersionConvertor_40_N');

const convertor = new VersionConvertor_40_N(await loadConversionModels({ packageManager, cacheFolder }));
const r6 = convertor.convertResourceToR6(r4Resource);
const r4 = convertor.convertResourceToR4(r6Resource);
const v = convertor.convertTypeToR6({ type: 'Coding', v: { system, code } });
```

- `conv40_N/VersionConvertor_40_N.js`: the API. The output is new objects (nothing in it is shared
  with the input), the input isn't changed, and decimals keep their precision
  (`library/fhir/fhir-json.js`).
- `advisors/BaseAdvisor_40_N.js`: what a caller can change (failing on what can't be converted,
  leaving extensions out, converting them itself). Subclass it.
- `conversion-models.js`: the R4, R5 and R6 type models the convertors work from, made from the core
  packages' StructureDefinitions, with the R6 resources that come from IGs
  (`r6-additional-resources.json`, made by `tools/java-convertors/additional-resources.py`).
- `conversion-support.js`: FHIR JSON helpers (primitives as `{ value, id, extension }` holders,
  typed values as `{ type, v }`).
- `java/`: the transpiled convertors and their runtime: see its README.

## Tests

`tests/library/fhir/convertors`: `roundtrip40_N.test.js` runs every case in fhir-test-cases
`conversion/roundtrip40_N` (the cases the Java `RoundTrip40_NTest` runs: the conversion, and the
conversion back, must be what Java produced), and `conv40_N.test.js` has the ports of the other
Java convertor tests, and checks what the JS API promises. The cases come from a fhir-test-cases
clone (`$FHIR_TEST_CASES`, or `fhirTestCasesPath` in `~/.fhir/fhir-settings.json`), or are downloaded
into `test-cache` (`tests/helpers/fhir-test-cases.js`).

## When the Java changes

See `tools/java-convertors/README.md`: fix the Java first, regenerate the cases, then regenerate
the JavaScript.
