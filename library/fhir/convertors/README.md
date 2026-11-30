# Version convertors

A port of `org.hl7.fhir.convertors` (Java core) to FHIR JSON, so that the output is what the
Java convertors produce, and stays that way as both change. So far: R4 <-> R6 (`conv40_N`),
with the shared machinery, the datatypes ConceptMap needs, and ConceptMap.

## Layout and naming

The folders and files mirror the Java packages and classes (`conv40_N/datatypes40_N/general40_N/Coding40_N.js`
is `Coding40_N.java`), and the functions keep their Java names, with `ToR6` or `ToR4` added for
the direction, since JS can't overload on type (`convertCoding` -> `convertCodingToR6` /
`convertCodingToR4`). The primitive convertors are all in `primitive40_N/index.js`, as objects
named for the Java classes (`String40_N.convertStringToR6`).

Port a Java function statement by statement, in the same order: the order the Java adds
extensions in is the order they come out in, and the round trip cases check it.

## How JSON stands in for the Java model

See `conversion-support.js` for the details:

- **primitives** are handled as one object, `{ value, id, extension, text }`: `getPrimitive` /
  `setPrimitive` (and the list versions) join and split the JSON `name` / `_name` pair.
  `text` keeps a decimal's precision (`library/fhir/fhir-json.js`).
- **typed values** `{ type, v }` are what Java's `fhirType()` tells it: choice values, extension
  values, and the generic code. A primitive type starts with a lower case letter.
- **`if (src.hasX()) tgt.setX(convert(src.getX()))`** is `copyPrimitive(src, tgt, 'x', convert)`
  for a primitive, and `if (!S.isEmpty(src.x)) S.setComplex(tgt, 'x', convert(src.x))` otherwise.
- **reflection** (`getChildren()`, `getChildByName()`, `setProperty()`, `addChild()`) is
  `model-access.js`, over the R4, R5 and R6 models from the core packages' StructureDefinitions
  (`conversion-models.js`). Java uses an object's `fhirType()`; the JS functions take its path.
- **the conversion context**: `ConversionContext40_N` holds the convertor doing the conversion,
  so the module functions reach its advisor and models, as the Java static functions do.

Every convertor builds new objects: nothing in the output is shared with the input, and the
input isn't changed. The tests check both.

## Adding a resource or datatype

1. Port the Java class into the matching file.
2. Register it: a resource in `RESOURCES` (`resources40_N/Resource40_N.js`), a datatype in
   `TYPES` (`datatypes40_N/Type40_N.js`), taking it out of `NOT_YET_PORTED`.
3. The round trip test picks up the cases for any registered resource type from fhir-test-cases
   `conversion/roundtrip40_N` (it needs a clone: `$FHIR_TEST_CASES`, or `../test-cases`). Port
   any Java unit tests for the class into `tests/library/fhir/convertors`.
